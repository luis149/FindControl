// Ensayo persistente autorizado: SOLO fincontrol_test inicialmente vacía.
// Cualquier fallo conserva objetos/backup para inspección; no limpieza automática.
import assert from 'node:assert/strict';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, mkdirSync, openSync, closeSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import pg from 'pg';
import { runner, PG_MIGRATE_LOCK_ID } from 'node-pg-migrate';
import { PostgresDatabase, withTransaction } from '../dist/shared/database.js';
import { createApp } from '../dist/app.js';
import { validateTestCredentials, safeRunnerOptions, migrationName, fixtureSql } from '../tests/migration-runner-support.mjs';
import { protectWindowsPayload, unprotectWindowsPayload } from '../tests/windows-test-credentials.mjs';
import { restrictPrivateDirectory, restrictPrivateFile } from './preparation-support.mjs';
import { encryptArchive, decryptArchive } from './archive-support.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const id = randomUUID();
const artifacts = resolve(root, `backend/storage/phase04-validation-${id}`);
const report = {
  status: 'EN_PROGRESO', stage: 'preflight', database: 'fincontrol_test',
  development_modified: false, admin_connection_attempted: false, original_credentials_modified: false,
  real_postgres: true, migration_committed: false, crud_committed: false,
  encrypted_backup_written: false, restore_committed: false, own_objects_removed: false,
  failure_preserves_state: true,
};
const tables = ['access_tokens', 'budgets', 'categories', 'deletion_jobs', 'device_tokens',
  'goal_entries', 'goals', 'idempotency_operations', 'notifications', 'password_reset_tokens',
  'preferences', 'profiles', 'receipts', 'refresh_tokens', 'sessions', 'transactions', 'users'];
// Lista real fijada por la migración aprobada, no inventario ampliado de OCR/push.
const coreTables = tables.filter(name => !['device_tokens', 'receipts'].includes(name));
const tableRefs = [...coreTables.map(name => `fincontrol.${name}`), 'public.fincontrol_migrations'];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const pgBin = 'C:/Program Files/PostgreSQL/18/bin';
let credentials, primary, db, app, backupKey;
let locked = false, inTransaction = false;
const checks = [];
function check(condition, code) { if (!condition) throw Error(code); }
function clientFor(role) {
  const client = new pg.Client({
    host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
    user: credentials[role].user, password: credentials[role].password,
    connectionTimeoutMillis: 5000, statement_timeout: 10000, lock_timeout: 3000,
    application_name: 'fincontrol-phase04-validation',
  });
  client.on('error', () => { report.connection_error = true; });
  return client;
}
async function empty() {
  const result = await primary.query(`
    SELECT to_regnamespace('fincontrol') IS NULL
      AND NOT EXISTS (SELECT FROM pg_namespace WHERE nspname NOT IN ('public','information_schema')
        AND nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema')
          AND n.nspname NOT LIKE 'pg_toast%' AND n.nspname NOT LIKE 'pg_temp%') AS ok
  `);
  check(result.rows[0]?.ok, 'TARGET_NOT_EMPTY');
}
async function snapshot() {
  const data = [];
  for (const table of tableRefs) {
    const rows = await primary.query(`SELECT row_to_json(t)::text AS row FROM ${table} t ORDER BY row_to_json(t)::text`);
    check(rows.rowCount <= 100, 'UNEXPECTED_DATA_VOLUME');
    data.push([table, rows.rows.map(row => row.row)]);
  }
  return hash(JSON.stringify(data));
}
async function inventory() {
  const result = await primary.query(`
    SELECT n.nspname,c.relname,c.relkind,pg_get_userbyid(c.relowner) AS owner
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname NOT IN ('pg_catalog','information_schema')
      AND n.nspname NOT LIKE 'pg_toast%' AND n.nspname NOT LIKE 'pg_temp%'
    ORDER BY n.nspname,c.relname
  `);
  const routines = await primary.query(`
    SELECT n.nspname,p.proname,pg_get_userbyid(p.proowner) AS owner,pg_get_functiondef(p.oid) AS definition
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
    ORDER BY n.nspname,p.proname,p.oid::regprocedure::text
  `);
  const constraints = await primary.query(`
    SELECT n.nspname,c.conname,pg_get_constraintdef(c.oid) AS definition
    FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace
    WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
    ORDER BY n.nspname,c.conname,c.conrelid::regclass::text
  `);
  return hash(JSON.stringify([result.rows, routines.rows, constraints.rows]));
}
function writePrivate(name, bytes) {
  const path = resolve(artifacts, name);
  const fd = openSync(path, 'wx', 0o600);
  try { restrictPrivateFile(path); writeFileSync(fd, bytes); } finally { closeSync(fd); }
}
function pgTool(tool, args, input, needsPassword = false) {
  const result = spawnSync(resolve(pgBin, `${tool}.exe`), args, {
    input, maxBuffer: 40 * 1024 * 1024, timeout: 60000, windowsHide: true,
    env: { ...process.env, PGPASSWORD: needsPassword ? credentials.migrator.password : '',
      PGOPTIONS: '-c statement_timeout=15000 -c lock_timeout=3000', PGCONNECT_TIMEOUT: '5' },
  });
  if (result.error || result.status !== 0) throw Error(`${tool.toUpperCase()}_FAILED`);
  return result.stdout;
}
const connectionArgs = ['--host=127.0.0.1', '--port=5432', '--username=fincontrol_test_migrator', '--no-password'];
async function grant() {
  await primary.query('BEGIN'); inTransaction = true;
  await primary.query(readFileSync(resolve(root, 'backend/tests/role-grants.sql'), 'utf8'));
  await primary.query('COMMIT'); inTransaction = false;
}
async function removeOwnObjects(expectedData, expectedInventory) {
  // Solo llamado tras éxito y autorización expresa; guardias y locks antes de DROP.
  await primary.query('BEGIN'); inTransaction = true;
  await primary.query(`LOCK TABLE ${tableRefs.join(',')} IN ACCESS EXCLUSIVE MODE`);
  check(await inventory() === expectedInventory, 'UNEXPECTED_OBJECTS_REFUSE_CLEANUP');
  check(await snapshot() === expectedData, 'UNEXPECTED_ROWS_REFUSE_CLEANUP');
  const owner = await primary.query(`
    SELECT current_database()='fincontrol_test' AND current_user='fincontrol_test_migrator'
      AND (SELECT pg_get_userbyid(nspowner)=current_user FROM pg_namespace WHERE nspname='fincontrol')
      AND (SELECT pg_get_userbyid(relowner)=current_user FROM pg_class WHERE oid='public.fincontrol_migrations'::regclass)
      AS ok
  `);
  check(owner.rows[0]?.ok, 'OWNERSHIP_CHANGED_REFUSE_CLEANUP');
  await primary.query('DROP SCHEMA fincontrol CASCADE');
  await primary.query('DROP TABLE public.fincontrol_migrations');
  await primary.query('COMMIT'); inTransaction = false;
  await empty();
}
async function expectedFailure(sql, values, code) {
  let observed;
  try { await withTransaction(db.pool, client => client.query(sql, values)); }
  catch (error) { observed = error.code; }
  check(observed === code, 'EXPECTED_SQL_FAILURE_MISMATCH');
  checks.push(code);
}

try {
  check(process.platform === 'win32' && process.argv.length === 3
    && process.argv[2] === '--confirm-test-migrate-backup-restore-cleanup', 'EXPLICIT_TEST_AUTHORIZATION_REQUIRED');
  credentials = JSON.parse(unprotectWindowsPayload(readFileSync(resolve(root, 'backend/.env.test.dpapi'), 'utf8').trim()));
  check(validateTestCredentials(credentials), 'INVALID_TEST_SCOPE');
  assert.deepEqual(readdirSync(resolve(root, 'backend/migrations')).sort(), [`${migrationName}.sql`]);
  const source = readFileSync(resolve(root, `backend/migrations/${migrationName}.sql`));
  check(hash(source) === '6717aa31a4e21b92ffec81ca58815e7724b85c595b08e48d1da5dfecefc02f9b', 'UNREVIEWED_MIGRATION');
  for (const tool of ['pg_dump', 'pg_restore']) {
    check(/^.*18\.7/.test(pgTool(tool, ['--version']).toString()), 'UNREVIEWED_PG_TOOL');
  }
  primary = clientFor('migrator'); await primary.connect();
  const marker = `FinControl isolated test bootstrap ${credentials.marker}`;
  const identity = await primary.query(`
    SELECT current_database()='fincontrol_test' AND current_user='fincontrol_test_migrator'
      AND current_setting('listen_addresses')='localhost'
      AND inet_server_addr() IN ('127.0.0.1'::inet,'::1'::inet)
      AND (SELECT pg_get_userbyid(datdba)=current_user AND shobj_description(oid,'pg_database')=$1
        FROM pg_database WHERE datname=current_database())
      AND (SELECT count(*)=2 FROM pg_roles WHERE rolname IN ('fincontrol_test_migrator','fincontrol_test_app')
        AND shobj_description(oid,'pg_authid')=$1 AND rolcanlogin
        AND NOT(rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit)) AS ok
  `, [marker]);
  check(identity.rows[0]?.ok, 'TEST_IDENTITY_OR_MARKER_MISMATCH');
  const lock = await primary.query('SELECT pg_try_advisory_lock($1::bigint) AS ok', [String(PG_MIGRATE_LOCK_ID)]);
  check(lock.rows[0]?.ok, 'TEST_MIGRATION_ALREADY_RUNNING'); locked = true;
  await empty(); report.initially_empty_verified = true;
  mkdirSync(artifacts, { mode: 0o700 }); restrictPrivateDirectory(artifacts);
  report.private_artifacts = artifacts.slice(root.length).replaceAll('\\', '/');
  report.stage = 'migration';
  await runner({ ...safeRunnerOptions({
    dbClient: primary, directory: resolve(root, 'backend/migrations'), lockValue: PG_MIGRATE_LOCK_ID,
    logger: { info() {}, warn() {}, error() {} },
  }), noLock: true }); // Bloqueo externo retenido en primary durante ensayo entero.
  report.migration_committed = true;
  await grant();
  const names = await primary.query("SELECT tablename FROM pg_tables WHERE schemaname='fincontrol' ORDER BY tablename");
  assert.deepEqual(names.rows.map(row => row.tablename), coreTables);
  const initialInventory = await inventory();
  let notices = 0;
  primary.on('notice', notice => {
    const match = notice.message?.match(/^Restricciones verificadas: (\d+)/); if (match) notices = Number(match[1]);
  });
  report.stage = 'constraints';
  await primary.query('BEGIN'); inTransaction = true;
  await primary.query(fixtureSql(readFileSync(resolve(root, 'backend/tests/schema-constraints.sql'), 'utf8')));
  check(notices === 17, 'CONSTRAINT_CHECKS_MISMATCH');
  await primary.query('ROLLBACK'); inTransaction = false;
  report.constraint_checks = notices;
  db = new PostgresDatabase({
    host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
    user: credentials.application.user, password: credentials.application.password,
  });
  check(await db.ready(), 'TEST_NOT_READY_AFTER_MIGRATION');
  report.stage = 'crud-commit';
  const a = randomUUID(), b = randomUUID(), income = randomUUID(), expense = randomUUID(), foreign = randomUUID();
  const incomeTx = randomUUID(), expenseTx = randomUUID();
  const insertTx = `INSERT INTO fincontrol.transactions(id,user_id,category_id,category_owner_scope,type,amount,occurred_at)
    VALUES($1,$2,$3,$2,$4,$5,'2026-11-01T05:00:00Z')`;
  await withTransaction(db.pool, async client => {
    await client.query("INSERT INTO fincontrol.users(id,email_normalized,password_hash) VALUES($1,$2,'synthetic-not-login'),($3,$4,'synthetic-not-login')",
      [a, `${a}@phase04.invalid`, b, `${b}@phase04.invalid`]);
    await client.query("INSERT INTO fincontrol.categories(id,user_id,name,type) VALUES($1,$2,'Synthetic income','income'),($3,$2,'Synthetic expense','expense'),($4,$5,'Synthetic B','expense')",
      [income, a, expense, foreign, b]);
    await client.query(insertTx, [incomeTx, a, income, 'income', '100.10']);
    await client.query(insertTx, [expenseTx, a, expense, 'expense', '20.05']);
  });
  report.crud_committed = true;
  const observer = clientFor('application');
  try {
    await observer.connect();
    const balance = await observer.query("SELECT sum(CASE type WHEN 'income' THEN amount ELSE -amount END)::text AS balance FROM fincontrol.transactions WHERE user_id=$1", [a]);
    check(balance.rows[0]?.balance === '80.05', 'EXACT_PERSISTED_BALANCE_MISMATCH');
  } finally { await observer.end(); }
  report.new_connection_commit_visible = true;
  await withTransaction(db.pool, async client => {
    const update = await client.query('UPDATE fincontrol.transactions SET amount=$1 WHERE id=$2 AND user_id=$3 RETURNING amount::text',
      ['25.05', expenseTx, a]); check(update.rows[0]?.amount === '25.05', 'UPDATE_FAILED');
    const deletion = await client.query('DELETE FROM fincontrol.transactions WHERE id=$1 AND user_id=$2', [expenseTx, a]);
    check(deletion.rowCount === 1, 'DELETE_FAILED');
    await client.query(insertTx, [expenseTx, a, expense, 'expense', '20.05']);
  });
  report.parameterized_crud_verified = true;
  report.stage = 'rollback-permissions';
  const rolledBack = randomUUID();
  let failedCode;
  try {
    await withTransaction(db.pool, async client => {
      await client.query("INSERT INTO fincontrol.users(id,email_normalized,password_hash) VALUES($1,$2,'synthetic')", [rolledBack, `${rolledBack}@phase04.invalid`]);
      await client.query('SELECT 1/0');
    });
  } catch (error) { failedCode = error.code; }
  check(failedCode === '22012', 'REAL_FAILURE_NOT_SEEN');
  const absent = await db.pool.query('SELECT count(*)::integer AS n FROM fincontrol.users WHERE id=$1', [rolledBack]);
  check(absent.rows[0]?.n === 0 && await db.ready(), 'ROLLBACK_OR_POOL_RECOVERY_FAILED');
  report.real_error_rollback_and_pool_recovery = true;
  await expectedFailure(insertTx, [randomUUID(), a, expense, 'expense', '0.00'], '23514');
  await expectedFailure(insertTx, [randomUUID(), a, expense, 'expense', '-1.00'], '23514');
  await expectedFailure(insertTx, [randomUUID(), a, foreign, 'expense', '1.00'], '23503');
  await expectedFailure('CREATE TABLE fincontrol.phase04_denied(id integer)', [], '42501');
  await expectedFailure('CREATE TABLE public.phase04_denied(id integer)', [], '42501');
  await expectedFailure('TRUNCATE fincontrol.transactions', [], '42501');
  await expectedFailure('SELECT * FROM public.fincontrol_migrations', [], '42501');
  await expectedFailure("UPDATE fincontrol.categories SET name='forbidden' WHERE user_id IS NULL", [], '42501');
  report.negative_sql_checks = checks.length;
  const rights = await db.pool.query(`
    SELECT NOT has_database_privilege(current_user,'fincontrol_dev','CONNECT')
      AND NOT has_database_privilege(current_database(),'CREATE')
      AND NOT has_database_privilege(current_database(),'TEMP')
      AND NOT pg_has_role(current_user,'fincontrol_test_migrator','MEMBER') AS ok
  `);
  check(rights.rows[0]?.ok, 'ROLE_ISOLATION_FAILED');
  app = await createApp({ database: db, origins: [] });
  check((await app.inject('/v1/health/ready')).statusCode === 200, 'API_READY_FAILED');
  for (const method of ['GET', 'POST', 'PATCH', 'DELETE']) {
    check((await app.inject({ method, url: '/v1/transactions', headers: { authorization: 'Bearer synthetic' } })).statusCode === 401,
      'PRIVATE_API_BARRIER_FAILED');
  }
  await app.close(); app = undefined; db = undefined;
  report.private_api_denied = true;
  report.stage = 'backup';
  const dataHash = await snapshot();
  check(await inventory() === initialInventory, 'SCHEMA_CHANGED_BEFORE_BACKUP');
  const dump = pgTool('pg_dump', [...connectionArgs, '--dbname=fincontrol_test', '--format=custom', '--no-owner', '--no-acl', '--no-comments'], undefined, true);
  check(dump.subarray(0, 5).toString() === 'PGDMP', 'INVALID_ARCHIVE');
  backupKey = randomBytes(32);
  writePrivate('backup-key.dpapi', protectWindowsPayload(backupKey.toString('hex')) + '\n');
  writePrivate('synthetic-backup.fcbk', encryptArchive(dump, backupKey));
  backupKey.fill(0);
  backupKey = Buffer.from(unprotectWindowsPayload(readFileSync(resolve(artifacts, 'backup-key.dpapi'), 'utf8').trim()), 'hex');
  const restoredBytes = decryptArchive(readFileSync(resolve(artifacts, 'synthetic-backup.fcbk')), backupKey);
  check(hash(restoredBytes) === hash(dump), 'BACKUP_ROUNDTRIP_FAILED');
  check(pgTool('pg_restore', ['--list'], restoredBytes).length > 0, 'BACKUP_UNREADABLE');
  report.encrypted_backup_written = true;
  report.no_plaintext_dump_written = true;
  report.backup_cipher = 'AES-256-GCM; key Windows DPAPI';
  report.stage = 'restore';
  await removeOwnObjects(dataHash, initialInventory);
  report.pre_restore_target_empty = true;
  pgTool('pg_restore', [...connectionArgs, '--dbname=fincontrol_test', '--no-owner', '--no-acl',
    '--single-transaction', '--exit-on-error'], restoredBytes, true);
  report.restore_committed = true;
  check(await inventory() === initialInventory, 'RESTORED_INVENTORY_MISMATCH');
  check(await snapshot() === dataHash, 'RESTORED_ROWS_MISMATCH');
  await grant();
  const verify = clientFor('application');
  try {
    await verify.connect();
    const value = await verify.query("SELECT sum(CASE type WHEN 'income' THEN amount ELSE -amount END)::text AS balance FROM fincontrol.transactions WHERE user_id=$1", [a]);
    check(value.rows[0]?.balance === '80.05', 'RESTORED_APP_READ_FAILED');
  } finally { await verify.end(); }
  report.restored_inventory_and_all_rows_verified = true;
  report.restored_application_read_verified = true;
  report.stage = 'authorized-cleanup';
  await removeOwnObjects(dataHash, initialInventory);
  report.own_objects_removed = true;
  report.final_test_empty_verified = true;
  report.status = 'EN_REVISION'; report.stage = 'completed';
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'PHASE04_DATABASE_CHECK_FAILED';
  if (/^[0-9A-Z]{5}$/.test(error?.code ?? '')) report.sqlstate = error.code;
  process.exitCode = 1;
} finally {
  if (inTransaction && primary) {
    try { await primary.query('ROLLBACK'); } catch { report.rollback_failed = true; }
  }
  if (app) await app.close().catch(() => { report.app_close_failed = true; });
  else if (db) await db.close().catch(() => { report.pool_close_failed = true; });
  if (locked) {
    try { await primary.query('SELECT pg_advisory_unlock($1::bigint)', [String(PG_MIGRATE_LOCK_ID)]); }
    catch { report.unlock_failed = true; }
  }
  if (primary) await primary.end().catch(() => { report.client_close_failed = true; });
  if (backupKey) backupKey.fill(0);
  if (credentials?.application) credentials.application.password = '';
  if (credentials?.migrator) credentials.migrator.password = '';
  report.checked_at = new Date().toISOString();
  const name = `phase-04-database-validation-${id}.json`;
  writeFileSync(resolve(root, `docs/test-results/${name}`), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Resultado: ${report.status}; etapa: ${report.stage}; informe: ${name}`);
  console.log('Ante fallo: conservar estado, no reintentar/limpiar automáticamente. Nunca apunta a desarrollo.');
}
