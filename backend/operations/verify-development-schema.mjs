// Comprueba resultado B desde conexiones nuevas read-only, sin escribir fixtures.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { createApp } from '../dist/app.js';
import { PostgresDatabase } from '../dist/shared/database.js';
import { validateDevelopmentCredentials } from './preparation-support.mjs';
import { unprotectWindowsPayload } from '../tests/windows-test-credentials.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const report = {
  status: 'EN_PROGRESO', stage: 'preflight', database: 'fincontrol_dev',
  read_only: true, http_inject: true, real_https: false,
  database_modified: false, admin_connection_attempted: false,
};
let credentials;
let migrator;
let database;
let app;
try {
  if (process.platform !== 'win32' || process.argv.length !== 2) throw Error('WINDOWS_NO_ARGUMENTS_REQUIRED');
  credentials = JSON.parse(unprotectWindowsPayload(readFileSync(
    resolve(root, 'backend/storage/phase04-prepared/development.dpapi'), 'utf8',
  ).trim()));
  if (!validateDevelopmentCredentials(credentials)) throw Error('INVALID_DEVELOPMENT_SCOPE');
  migrator = new pg.Client({
    host: '127.0.0.1', port: 5432, database: 'fincontrol_dev',
    user: credentials.migrator.user, password: credentials.migrator.password,
    options: '-c default_transaction_read_only=on',
    connectionTimeoutMillis: 5000, statement_timeout: 5000,
    application_name: 'fincontrol-development-schema-check',
  });
  migrator.on('error', () => { report.connection_error = true; });
  report.stage = 'inventory';
  await migrator.connect();
  const marker = `FinControl isolated development bootstrap ${credentials.marker}`;
  const identity = await migrator.query(`
    SELECT current_database() = 'fincontrol_dev' AND current_user = 'fincontrol_dev_migrator'
      AND current_setting('transaction_read_only') = 'on'
      AND EXISTS (SELECT FROM pg_database WHERE datname = current_database()
        AND pg_get_userbyid(datdba) = current_user AND shobj_description(oid, 'pg_database') = $1)
      AND EXISTS (SELECT FROM pg_namespace WHERE nspname = 'fincontrol'
        AND pg_get_userbyid(nspowner) = current_user) AS ok
  `, [marker]);
  assert.equal(identity.rows[0]?.ok, true);
  const versions = await migrator.query('SELECT name FROM public.fincontrol_migrations ORDER BY id');
  assert.deepEqual(versions.rows.map(row => row.name), ['1795651200000_core']);
  const inventory = await migrator.query(`
    SELECT count(*)::integer AS tables,
      bool_and(tableowner = 'fincontrol_dev_migrator') AS own
    FROM pg_tables WHERE schemaname = 'fincontrol'
  `);
  assert.equal(inventory.rows[0]?.tables, 15);
  assert.equal(inventory.rows[0]?.own, true);
  report.tables_verified = 15;
  report.migration_versions_verified = 1;
  report.stage = 'application';
  database = new PostgresDatabase({
    host: '127.0.0.1', port: 5432, database: 'fincontrol_dev',
    user: credentials.application.user, password: credentials.application.password,
  }, { readOnly: true });
  const permissions = await database.pool.query(`
    SELECT current_user = 'fincontrol_dev_app'
      AND current_setting('transaction_read_only') = 'on'
      AND (SELECT bool_and(has_table_privilege(format('%I.%I', schemaname, tablename), privilege))
        FROM pg_tables CROSS JOIN (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE')) AS p(privilege)
        WHERE schemaname = 'fincontrol')
      AND (SELECT NOT bool_or(has_table_privilege(format('%I.%I', schemaname, tablename), privilege))
        FROM pg_tables CROSS JOIN (VALUES ('TRUNCATE'),('REFERENCES'),('TRIGGER')) AS p(privilege)
        WHERE schemaname = 'fincontrol')
      AND NOT has_table_privilege('public.fincontrol_migrations', 'SELECT')
      AND NOT has_table_privilege('public.fincontrol_migrations', 'INSERT')
      AND has_function_privilege('fincontrol.protect_global_categories()', 'EXECUTE')
      AND NOT pg_has_role(current_user, 'fincontrol_dev_migrator', 'MEMBER') AS ok
  `);
  assert.equal(permissions.rows[0]?.ok, true);
  assert.equal(await database.ready(), true);
  report.effective_grants_verified = true;
  app = await createApp({ database, origins: [] });
  assert.equal((await app.inject('/v1/health/ready')).statusCode, 200);
  assert.equal((await app.inject('/v1/me')).statusCode, 401);
  report.api_readiness_status = 200;
  report.private_status = 401;
  report.runtime_env_present = existsSync(resolve(root, 'backend/.env'));
  report.status = 'EN_REVISION';
  report.stage = 'completed';
} catch {
  report.status = 'BLOQUEADA';
  report.failure_code = 'DEVELOPMENT_SCHEMA_CHECK_FAILED';
  process.exitCode = 1;
} finally {
  if (app) await app.close(); else if (database) await database.close();
  if (migrator) await migrator.end().catch(() => { report.close_failed = true; });
  if (credentials?.application) credentials.application.password = '';
  if (credentials?.migrator) credentials.migrator.password = '';
  report.checked_at = new Date().toISOString();
  const name = `phase-04-development-schema-${randomUUID()}.json`;
  writeFileSync(resolve(root, `docs/test-results/${name}`), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Resultado: ${report.status}; etapa: ${report.stage}. Informe: ${name}`);
  console.log('Solo lectura; API inyectada, no HTTPS móvil ni CRUD de datos probado.');
}
