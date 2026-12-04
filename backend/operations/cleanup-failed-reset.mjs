// Autorización humana específica del ensayo 83a5153c. NO limpieza genérica.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import pg from 'pg';
import { PG_MIGRATE_LOCK_ID } from 'node-pg-migrate';
import { validateTestCredentials } from '../tests/migration-runner-support.mjs';
import { unprotectWindowsPayload } from '../tests/windows-test-credentials.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const failedId = '83a5153c-93c5-40e2-9ab9-58dbc3e646da';
const report = { status: 'EN_PROGRESO', failed_run: failedId, development_modified: false,
  own_objects_removed: false, new_test_started: false, failure_preserves_state: true };
const tables = ['access_tokens', 'budgets', 'categories', 'deletion_jobs', 'goal_entries', 'goals',
  'idempotency_operations', 'notifications', 'password_reset_tokens', 'preferences', 'profiles',
  'refresh_tokens', 'sessions', 'transactions', 'users'];
const counts = { users: 2, profiles: 2, preferences: 2, sessions: 8, access_tokens: 10, refresh_tokens: 10,
  password_reset_tokens: 4, categories: 10 };
let credentials, client, locked = false, transaction = false;
function check(value, code) { if (!value) throw Error(code); }
async function fingerprint() {
  const result = await client.query(`
    SELECT n.nspname,c.relname,c.relkind,pg_get_userbyid(c.relowner) AS owner
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname IN ('public','fincontrol') ORDER BY n.nspname,c.relname`);
  const routines = await client.query(`SELECT pg_get_functiondef(p.oid) AS definition
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='fincontrol' ORDER BY p.oid`);
  const constraints = await client.query(`SELECT conname,pg_get_constraintdef(oid) AS definition
    FROM pg_constraint WHERE connamespace='fincontrol'::regnamespace ORDER BY conname,conrelid`);
  return createHash('sha256').update(JSON.stringify([result.rows, routines.rows, constraints.rows])).digest('hex');
}
try {
  check(process.argv.length === 3 && process.argv[2] === '--confirm-own-83a5153c-cleanup', 'EXPLICIT_RECOVERY_AUTHORIZATION_REQUIRED');
  const failed = JSON.parse(readFileSync(resolve(root, `docs/test-results/phase-05-reset-database-${failedId}.json`), 'utf8'));
  check(failed.status === 'BLOQUEADA' && failed.failure_code === 'RESET_PERSISTENCE_NOT_HASH_OR_BOUNDED'
    && failed.migration_committed && !failed.own_objects_removed && failed.database === 'fincontrol_test', 'FAILED_REPORT_MISMATCH');
  credentials = JSON.parse(unprotectWindowsPayload(readFileSync(resolve(root, 'backend/.env.test.dpapi'), 'utf8').trim()));
  check(validateTestCredentials(credentials), 'INVALID_TEST_SCOPE');
  client = new pg.Client({ host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
    user: credentials.migrator.user, password: credentials.migrator.password,
    connectionTimeoutMillis: 3000, statement_timeout: 10000, lock_timeout: 3000 });
  await client.connect();
  const identity = await client.query(`SELECT current_database()='fincontrol_test' AND current_user='fincontrol_test_migrator'
    AND current_setting('listen_addresses')='localhost'
    AND (SELECT pg_get_userbyid(datdba)=current_user AND shobj_description(oid,'pg_database')=$1
      FROM pg_database WHERE datname=current_database())
    AND (SELECT count(*)=2 FROM pg_roles WHERE rolname IN ('fincontrol_test_migrator','fincontrol_test_app')
      AND shobj_description(oid,'pg_authid')=$1 AND NOT(rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit))
    AND (SELECT pg_get_userbyid(nspowner)=current_user FROM pg_namespace WHERE nspname='fincontrol') AS ok`,
  [`FinControl isolated test bootstrap ${credentials.marker}`]);
  check(identity.rows[0]?.ok, 'IDENTITY_OWNER_OR_MARKER_MISMATCH');
  const lock = await client.query('SELECT pg_try_advisory_lock($1::bigint) AS ok', [String(PG_MIGRATE_LOCK_ID)]);
  check(lock.rows[0]?.ok, 'MIGRATION_ALREADY_RUNNING'); locked = true;
  const before = await fingerprint();
  await client.query('BEGIN'); transaction = true;
  await client.query(`LOCK TABLE ${[...tables.map(table => `fincontrol.${table}`), 'public.fincontrol_migrations'].join(',')} IN ACCESS EXCLUSIVE MODE`);
  check(await fingerprint() === before, 'INVENTORY_CHANGED');
  const unrelated = await client.query(`SELECT
    NOT EXISTS (SELECT FROM pg_namespace WHERE nspname NOT IN ('public','information_schema','fincontrol') AND nspname NOT LIKE 'pg_%')
    AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname IN ('fincontrol','public') AND pg_get_userbyid(c.relowner)<>current_user)
    AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relname NOT IN ('fincontrol_migrations','fincontrol_migrations_pkey','fincontrol_migrations_id_seq'))
    AND (SELECT count(*)=1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname='fincontrol' AND p.proname='protect_global_categories' AND pg_get_userbyid(p.proowner)=current_user)
    AND (SELECT count(*)=1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%') AS ok`);
  check(unrelated.rows[0]?.ok, 'UNRELATED_OBJECTS_REFUSE_CLEANUP');
  const classes = await client.query(`SELECT relkind,count(*)::integer AS n FROM pg_class WHERE relnamespace='fincontrol'::regnamespace GROUP BY relkind ORDER BY relkind`);
  assert.deepEqual(classes.rows, [{ relkind: 'i', n: 42 }, { relkind: 'r', n: 15 }]);
  const names = await client.query("SELECT tablename FROM pg_tables WHERE schemaname='fincontrol' ORDER BY tablename");
  assert.deepEqual(names.rows.map(row => row.tablename), tables);
  for (const table of tables) {
    const result = await client.query(`SELECT count(*)::integer AS n FROM fincontrol.${table}`);
    check(result.rows[0]?.n === (counts[table] ?? 0), 'UNEXPECTED_ROWS_REFUSE_CLEANUP');
  }
  const users = await client.query('SELECT email_normalized FROM fincontrol.users ORDER BY email_normalized');
  assert.deepEqual(users.rows.map(row => row.email_normalized), [`a-${failedId}@example.test`, `b-${failedId}@example.test`]);
  const seeds = await client.query("SELECT name,type FROM fincontrol.categories WHERE user_id IS NULL ORDER BY type,name");
  const expectedSeeds = [['Alimentación', 'expense'], ['Transporte', 'expense'], ['Educación', 'expense'], ['Entretenimiento', 'expense'],
    ['Salud', 'expense'], ['Vivienda', 'expense'], ['Compras', 'expense'], ['Otros', 'expense'], ['Trabajo', 'income'], ['Otros', 'income']];
  assert.deepEqual(seeds.rows.map(row => `${row.type}:${row.name}`).sort(), expectedSeeds.map(([name,type]) => `${type}:${name}`).sort());
  const versions = await client.query('SELECT name FROM public.fincontrol_migrations');
  assert.deepEqual(versions.rows.map(row => row.name), ['1795651200000_core']);
  check(await fingerprint() === before, 'INVENTORY_CHANGED_BEFORE_DROP');
  await client.query('DROP SCHEMA fincontrol CASCADE');
  await client.query('DROP TABLE public.fincontrol_migrations');
  await client.query('COMMIT'); transaction = false;
  const empty = await client.query(`SELECT to_regnamespace('fincontrol') IS NULL
    AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public') AS ok`);
  check(empty.rows[0]?.ok, 'POST_CLEANUP_NOT_EMPTY');
  report.own_objects_removed = true; report.final_test_empty_verified = true; report.status = 'EN_REVISION';
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'CLEANUP_GUARD_FAILED';
  process.exitCode = 1;
} finally {
  if (transaction) await client.query('ROLLBACK').catch(() => { report.rollback_failed = true; });
  if (locked) await client.query('SELECT pg_advisory_unlock($1::bigint)', [String(PG_MIGRATE_LOCK_ID)]).catch(() => {});
  if (client) await client.end().catch(() => {});
  if (credentials) { credentials.migrator.password = ''; credentials.application.password = ''; }
  report.checked_at = new Date().toISOString();
  const name = `phase-05-reset-cleanup-${randomUUID()}.json`;
  writeFileSync(resolve(root, `docs/test-results/${name}`), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Limpieza específica: ${report.status}; informe: ${name}. Sin reintento automático.`);
}
