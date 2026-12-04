// PREPARADO, NO ejecutar sin aprobación específica de COMMIT en desarrollo.
// No modifica test, no aprovisiona roles/base ni configura confianza TLS.
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { runner, PG_MIGRATE_LOCK_ID } from 'node-pg-migrate';
import { unprotectWindowsPayload } from '../tests/windows-test-credentials.mjs';
import { developmentGrants, validateDevelopmentCredentials } from './preparation-support.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const report = {
  status: 'EN_PROGRESO', stage: 'preflight', database: 'fincontrol_dev',
  persistent_migration_completed: false, grants_committed: false,
  test_database_modified: false, admin_connection_attempted: false,
};
const reportPath = resolve(root, `docs/test-results/phase-04-development-apply-${randomUUID()}.json`);
let client;
let locked = false;
let grantTransaction = false;
let credentials;
try {
  if (process.argv.length !== 3 || process.argv[2] !== '--confirm-persistent-development') throw Error('EXPLICIT_CONFIRMATION_REQUIRED');
  // No ejecutar de nuevo sobre una migración parcial o destino no vacío.
  if (existsSync(resolve(root, 'backend/.env'))) throw Error('EXISTING_RUNTIME_ENVIRONMENT');
  credentials = JSON.parse(unprotectWindowsPayload(readFileSync(
    resolve(root, 'backend/storage/phase04-prepared/development.dpapi'), 'utf8',
  ).trim()));
  if (!validateDevelopmentCredentials(credentials)) throw Error('INVALID_DEVELOPMENT_SCOPE');
  const directory = resolve(root, 'backend/migrations');
  const migration = '1795651200000_core.sql';
  assert.deepEqual(readdirSync(directory).sort(), [migration]);
  const hash = createHash('sha256').update(readFileSync(resolve(directory, migration))).digest('hex');
  if (hash !== '6717aa31a4e21b92ffec81ca58815e7724b85c595b08e48d1da5dfecefc02f9b') throw Error('MIGRATION_REVIEW_REQUIRED');
  client = new pg.Client({
    host: '127.0.0.1', port: 5432, database: 'fincontrol_dev',
    user: credentials.migrator.user, password: credentials.migrator.password,
    connectionTimeoutMillis: 5000, statement_timeout: 15000, lock_timeout: 3000,
    application_name: 'fincontrol-development-migration',
  });
  client.on('error', () => { report.connection_error = true; });
  await client.connect();
  const lock = await client.query('SELECT pg_try_advisory_lock($1::bigint) AS acquired', [String(PG_MIGRATE_LOCK_ID)]);
  if (!lock.rows[0]?.acquired) throw Error('MIGRATION_ALREADY_RUNNING');
  locked = true;
  const marker = `FinControl isolated development bootstrap ${credentials.marker}`;
  const guard = await client.query(`
    SELECT current_database() = 'fincontrol_dev'
      AND current_user = 'fincontrol_dev_migrator'
      AND current_setting('listen_addresses') = 'localhost'
      AND inet_server_addr() IN ('127.0.0.1'::inet, '::1'::inet)
      AND inet_server_port() = 5432
      AND EXISTS (SELECT FROM pg_database WHERE datname = current_database()
        AND pg_get_userbyid(datdba) = current_user AND shobj_description(oid, 'pg_database') = $1)
      AND (SELECT count(*) = 2 FROM pg_roles
        WHERE rolname IN ('fincontrol_dev_migrator', 'fincontrol_dev_app')
          AND shobj_description(oid, 'pg_authid') = $1 AND rolcanlogin
          AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit))
      AND NOT has_database_privilege('fincontrol_dev_app', current_database(), 'CREATE')
      AND NOT has_database_privilege('fincontrol_dev_app', current_database(), 'TEMP')
      AND NOT has_schema_privilege('fincontrol_dev_app', 'public', 'CREATE')
      AND to_regnamespace('fincontrol') IS NULL
      AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
          AND n.nspname NOT LIKE 'pg_toast%' AND n.nspname NOT LIKE 'pg_temp%')
      AS ok
  `, [marker]);
  if (!guard.rows[0]?.ok) throw Error('TARGET_NOT_OWN_EMPTY_DEVELOPMENT_DATABASE');
  report.stage = 'migration';
  // Bloqueo externo cubre runner+grants. NoLock solo porque ESTE cliente ya lo posee.
  const migrations = await runner({
    dbClient: client, dir: directory, direction: 'up',
    schema: 'public', migrationsSchema: 'public', migrationsTable: 'fincontrol_migrations',
    createSchema: false, createMigrationsSchema: false,
    singleTransaction: true, checkOrder: true, noLock: true,
    logger: { info() {}, warn() {}, error() {} },
  });
  assert.deepEqual(migrations.map(item => item.name), ['1795651200000_core']);
  report.persistent_migration_completed = true;
  report.stage = 'grants';
  await client.query('BEGIN');
  grantTransaction = true;
  await client.query(developmentGrants);
  const inventory = await client.query(`
    SELECT (SELECT count(*) = 15 FROM pg_tables WHERE schemaname = 'fincontrol'
              AND tableowner = 'fincontrol_dev_migrator')
      AND (SELECT count(*) = 1 FROM public.fincontrol_migrations WHERE name = '1795651200000_core')
      AND has_schema_privilege('fincontrol_dev_app', 'fincontrol', 'USAGE')
      AND NOT has_schema_privilege('fincontrol_dev_app', 'fincontrol', 'CREATE')
      AND NOT has_table_privilege('fincontrol_dev_app', 'public.fincontrol_migrations', 'SELECT') AS ok
  `);
  if (!inventory.rows[0]?.ok) throw Error('INVENTORY_OR_GRANTS_MISMATCH');
  await client.query('COMMIT');
  grantTransaction = false;
  report.grants_committed = true;
  report.status = 'EN_REVISION';
  report.stage = 'completed';
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure_code = /^[A-Z_]+$/.test(error?.message ?? '') ? error.message : 'CONTROLLED_MIGRATION_FAILED';
  process.exitCode = 1;
} finally {
  if (grantTransaction) {
    try { await client.query('ROLLBACK'); } catch { report.rollback_failed = true; }
  }
  if (locked) {
    try { await client.query('SELECT pg_advisory_unlock($1::bigint)', [String(PG_MIGRATE_LOCK_ID)]); }
    catch { report.unlock_failed = true; }
  }
  if (client) await client.end().catch(() => { report.close_failed = true; });
  if (credentials?.migrator) credentials.migrator.password = '';
  if (credentials?.application) credentials.application.password = '';
  report.checked_at = new Date().toISOString();
  writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Resultado: ${report.status}; etapa: ${report.stage}. Consultar informe sin secretos.`);
  console.log('Si hubo COMMIT parcial, detenerse e inspeccionar; no reintentar ni borrar objetos automáticamente.');
}
