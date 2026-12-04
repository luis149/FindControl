import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { runner, PG_MIGRATE_LOCK_ID } from 'node-pg-migrate';
import { unprotectWindowsPayload } from './windows-test-credentials.mjs';
import {
  fixtureSql, migrationName, rollbackOnlyClient, safeRunnerOptions, validateTestCredentials,
} from './migration-runner-support.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(import.meta.url);
const installedRunner = require('node-pg-migrate/package.json').version;
const installedDriver = require('pg/package.json').version;
const reportFile = resolve(root, `docs/test-results/phase-02-runner-${randomUUID()}.json`);
const report = {
  started_at: new Date().toISOString(), status: 'EN_PROGRESO', stage: 'preflight',
  database: 'fincontrol_test', host: '127.0.0.1',
  runner_version: installedRunner, driver_version: installedDriver,
  runner_uses_real_postgres: true,
  transaction_mode: 'outer ROLLBACK; runner BEGIN/COMMIT mapped to savepoints',
  first_migrations: null, second_migrations: null,
  constraint_checks: 0, lock_contention_verified: false,
  migration_failure_rolled_back: false, effective_grants_verified: false,
  application_authenticated: false, application_crud_executed: false,
  outer_rollback_verified: false, locks_released: false,
  limitation: 'Ensayo externo con ROLLBACK; no COMMIT persistente, CRUD de aplicación ni API A/B/anónimo.',
};
const counters = { savepoints: 0, releases: 0, rollbacks: 0 };
const messages = { info: 0, warn: 0, error: 0 };
const logger = Object.fromEntries(Object.keys(messages).map((level) => [
  level, () => { messages[level] += 1; },
]));
const clients = [];
let credentials;
let primary;
let blocker;
let outerTransaction = false;
let blockerHoldsLock = false;

function check(value, code) {
  if (!value) throw new Error(code);
}

function connectAs(role) {
  const client = new pg.Client({
    host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
    user: credentials[role].user, password: credentials[role].password,
    connectionTimeoutMillis: 5000, statement_timeout: 10000, lock_timeout: 3000,
    application_name: 'fincontrol-phase02-runner',
  });
  client.on('error', () => { report.connection_error = true; });
  clients.push(client);
  return client;
}

async function emptyTarget(client) {
  const result = await client.query(`
    SELECT current_database() = 'fincontrol_test'
      AND current_user = 'fincontrol_test_migrator'
      AND NOT EXISTS (SELECT FROM pg_namespace WHERE nspname = 'fincontrol')
      AND NOT EXISTS (
        SELECT FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
          AND n.nspname NOT LIKE 'pg_toast%' AND n.nspname NOT LIKE 'pg_temp%'
      ) AS ok
  `);
  check(result.rows[0]?.ok === true, 'TARGET_NOT_EMPTY');
}

async function main() {
  check(process.argv.length === 2 && process.platform === 'win32', 'WINDOWS_NO_ARGUMENTS_REQUIRED');
  check(installedRunner === '9.0.0' && installedDriver === '8.23.1', 'UNREVIEWED_DEPENDENCY_VERSION');
  try {
    credentials = JSON.parse(unprotectWindowsPayload(readFileSync(
      resolve(root, 'backend/.env.test.dpapi'), 'utf8',
    ).trim()));
  } catch {
    throw new Error('LOCAL_CREDENTIALS_UNAVAILABLE');
  }
  check(validateTestCredentials(credentials), 'UNAUTHORIZED_CREDENTIAL_SCOPE');
  const directory = resolve(root, 'backend/migrations');
  assert.deepEqual(readdirSync(directory).sort(), [`${migrationName}.sql`]);
  const migrationPath = resolve(directory, `${migrationName}.sql`);
  const failurePath = resolve(root, 'backend/tests/fixtures/1795651200001_failure.sql');
  const migrationSource = readFileSync(migrationPath, 'utf8').replace(/--[^\n]*/g, '');
  check(!/\b(?:COMMIT|ROLLBACK|SAVEPOINT|RELEASE|CREATE\s+DATABASE|DROP|TRUNCATE)\b/i.test(migrationSource), 'UNSAFE_MIGRATION');
  primary = connectAs('migrator');
  await primary.connect();
  const marker = `FinControl isolated test bootstrap ${credentials.marker}`;
  const preflight = await primary.query(`
    SELECT current_user = 'fincontrol_test_migrator'
      AND current_setting('listen_addresses') = 'localhost'
      AND (SELECT pg_get_userbyid(datdba) = current_user
             AND shobj_description(oid, 'pg_database') = $1
           FROM pg_database WHERE datname = current_database())
      AND (SELECT count(*) = 2 FROM pg_roles
           WHERE rolname IN ('fincontrol_test_migrator', 'fincontrol_test_app')
             AND shobj_description(oid, 'pg_authid') = $1 AND rolcanlogin
             AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit))
      AS ok
  `, [marker]);
  check(preflight.rows[0]?.ok === true, 'OWNER_MARKER_OR_ROLE_MISMATCH');
  await emptyTarget(primary);
  blocker = connectAs('migrator');
  await blocker.connect();
  const application = connectAs('application');
  await application.connect();
  const applicationRights = await application.query(`
    SELECT current_user = 'fincontrol_test_app'
      AND NOT has_database_privilege(current_database(), 'CREATE')
      AND NOT has_database_privilege(current_database(), 'TEMP')
      AND NOT has_schema_privilege('public', 'CREATE')
      AND NOT pg_has_role(current_user, 'fincontrol_test_migrator', 'MEMBER') AS ok
  `);
  check(applicationRights.rows[0]?.ok === true, 'APPLICATION_PRIVILEGES_UNSAFE');
  report.application_authenticated = true;
  await primary.query('BEGIN');
  outerTransaction = true;
  await primary.query('SET LOCAL statement_timeout = 10000');
  const dbClient = rollbackOnlyClient(primary, counters);
  const options = safeRunnerOptions({
    dbClient, directory, logger, lockValue: PG_MIGRATE_LOCK_ID,
  });

  report.stage = 'runner-lock';
  await blocker.query('SELECT pg_advisory_lock($1::bigint)', [String(PG_MIGRATE_LOCK_ID)]);
  blockerHoldsLock = true;
  let rejectedForLock = false;
  try {
    await runner(options);
  } catch (error) {
    rejectedForLock = error instanceof Error && error.message.includes('Another migration is already running');
  }
  check(rejectedForLock, 'RUNNER_DID_NOT_REJECT_LOCK_CONTENTION');
  const stillLocked = await primary.query('SELECT pg_try_advisory_lock($1::bigint) AS acquired', [String(PG_MIGRATE_LOCK_ID)]);
  check(stillLocked.rows[0]?.acquired === false, 'BLOCKER_LOCK_UNEXPECTEDLY_RELEASED');
  await blocker.query('SELECT pg_advisory_unlock($1::bigint)', [String(PG_MIGRATE_LOCK_ID)]);
  blockerHoldsLock = false;
  report.lock_contention_verified = true;

  report.stage = 'runner-up';
  const first = await runner(options);
  assert.deepEqual(first.map((item) => item.name), [migrationName]);
  report.first_migrations = first.length;
  const versions = await primary.query('SELECT name FROM public.fincontrol_migrations ORDER BY id');
  assert.deepEqual(versions.rows.map((row) => row.name), [migrationName]);
  report.version_table_verified = true;
  const tables = await primary.query("SELECT count(*)::integer AS count FROM pg_tables WHERE schemaname = 'fincontrol'");
  check(tables.rows[0]?.count === 15, 'SCHEMA_INVENTORY_MISMATCH');
  report.schema_tables = 15;

  report.stage = 'constraints';
  let noticeCount = 0;
  primary.on('notice', (notice) => {
    const match = notice.message?.match(/^Restricciones verificadas: (\d+)/);
    if (match) noticeCount = Number(match[1]);
  });
  await primary.query(fixtureSql(readFileSync(resolve(root, 'backend/tests/schema-constraints.sql'), 'utf8')));
  check(noticeCount === 17, 'CONSTRAINT_CHECK_COUNT_MISMATCH');
  report.constraint_checks = noticeCount;

  report.stage = 'runner-second-up';
  const second = await runner(options);
  check(second.length === 0, 'SECOND_RUN_NOT_EMPTY');
  const versionCount = await primary.query('SELECT count(*)::integer AS count FROM public.fincontrol_migrations');
  check(versionCount.rows[0]?.count === 1, 'VERSION_DUPLICATED');
  report.second_migrations = 0;

  report.stage = 'runner-failure-rollback';
  let expectedFailure = false;
  try {
    await runner({
      ...options,
      dir: [migrationPath, failurePath].map((file) => file.replaceAll('\\', '/')),
      useGlob: true,
    });
  } catch (error) {
    expectedFailure = error?.code === '22012';
  }
  check(expectedFailure, 'EXPECTED_DATABASE_FAILURE_NOT_OBSERVED');
  const failureRollback = await primary.query(`
    SELECT to_regclass('fincontrol.runner_failure_probe') IS NULL
      AND (SELECT count(*) FROM public.fincontrol_migrations) = 1 AS ok
  `);
  check(failureRollback.rows[0]?.ok === true && counters.rollbacks === 1, 'FAILED_MIGRATION_NOT_ROLLED_BACK');
  report.migration_failure_rolled_back = true;

  report.stage = 'effective-grants';
  await primary.query(readFileSync(resolve(root, 'backend/tests/role-grants.sql'), 'utf8'));
  const rights = await primary.query(`
    SELECT
      (SELECT bool_and(has_table_privilege('fincontrol_test_app', format('%I.%I', schemaname, tablename), privilege))
       FROM pg_tables CROSS JOIN (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE')) AS p(privilege)
       WHERE schemaname = 'fincontrol')
      AND (SELECT NOT bool_or(has_table_privilege('fincontrol_test_app', format('%I.%I', schemaname, tablename), privilege))
       FROM pg_tables CROSS JOIN (VALUES ('TRUNCATE'),('REFERENCES'),('TRIGGER')) AS p(privilege)
       WHERE schemaname = 'fincontrol')
      AND has_schema_privilege('fincontrol_test_app', 'fincontrol', 'USAGE')
      AND NOT has_schema_privilege('fincontrol_test_app', 'fincontrol', 'CREATE')
      AND NOT has_table_privilege('fincontrol_test_app', 'public.fincontrol_migrations', 'SELECT')
      AND NOT has_table_privilege('fincontrol_test_app', 'public.fincontrol_migrations', 'INSERT')
      AS ok
  `);
  check(rights.rows[0]?.ok === true, 'EFFECTIVE_GRANTS_MISMATCH');
  report.effective_grants_verified = true;
  // Otra sesión no puede ver DDL sin confirmar. No fingir CRUD del rol app aquí.
  const invisible = await application.query("SELECT to_regnamespace('fincontrol') IS NULL AS invisible");
  check(invisible.rows[0]?.invisible === true, 'UNCOMMITTED_SCHEMA_VISIBLE');
  report.uncommitted_schema_invisible = true;

  report.stage = 'outer-rollback';
  await primary.query('ROLLBACK');
  outerTransaction = false;
  await emptyTarget(blocker);
  report.outer_rollback_verified = true;
  for (const client of [primary, blocker]) {
    const locks = await client.query("SELECT count(*)::integer AS count FROM pg_locks WHERE pid = pg_backend_pid() AND locktype = 'advisory'");
    check(locks.rows[0]?.count === 0, 'ADVISORY_LOCK_REMAINS');
  }
  report.locks_released = true;
  report.status = 'EN_REVISION';
  report.stage = 'completed';
}

try {
  await main();
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure_code = /^[0-9A-Z_]+$/.test(error?.message ?? '')
    ? error.message : error?.code ?? 'UNCLASSIFIED_FAILURE';
  process.exitCode = 1;
} finally {
  if (outerTransaction && primary) {
    try { await primary.query('ROLLBACK'); report.cleanup_rollback_issued = true; }
    catch { report.cleanup_rollback_failed = true; }
  }
  if (blockerHoldsLock && blocker) {
    try { await blocker.query('SELECT pg_advisory_unlock($1::bigint)', [String(PG_MIGRATE_LOCK_ID)]); }
    catch { report.cleanup_unlock_failed = true; }
  }
  for (const client of clients) {
    try { await client.end(); } catch { report.client_close_failed = true; }
  }
  if (credentials?.migrator) credentials.migrator.password = '';
  if (credentials?.application) credentials.application.password = '';
  report.boundaries = counters;
  report.logger_counts = messages;
  report.finished_at = new Date().toISOString();
  writeFileSync(reportFile, `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' });
  console.log(`Resultado: ${report.status}; etapa: ${report.stage}.`);
  console.log(`Informe sin secretos: ${reportFile.slice(root.length + 1)}`);
}
