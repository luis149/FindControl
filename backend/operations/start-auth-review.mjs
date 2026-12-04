// Demostración humana separada. No se inicia desde npm start/CI.
// Solo activar con permiso nuevo para migrar test vacío, revisión y limpieza propia.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import pg from 'pg';
import { runner, PG_MIGRATE_LOCK_ID } from 'node-pg-migrate';
import { createApp } from '../dist/app.js';
import { PostgresDatabase } from '../dist/shared/database.js';
import { PostgresAuthRepository } from '../dist/auth/repository.js';
import { AuthService } from '../dist/auth/service.js';
import { LocalMailCapture } from '../dist/auth/local-mail.js';
import { registerAuthReview } from '../dist/review/auth-review.js';
import { validateTestCredentials, safeRunnerOptions, migrationName } from '../tests/migration-runner-support.mjs';
import { unprotectWindowsPayload } from '../tests/windows-test-credentials.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const id = randomUUID(), origin = 'https://127.0.0.1:3445';
const tables = ['access_tokens', 'budgets', 'categories', 'deletion_jobs', 'goal_entries', 'goals',
  'idempotency_operations', 'notifications', 'password_reset_tokens', 'preferences', 'profiles',
  'refresh_tokens', 'sessions', 'transactions', 'users'];
const refs = [...tables.map(table => `fincontrol.${table}`), 'public.fincontrol_migrations'];
const report = { status: 'EN_PROGRESO', phase: 5, run_id: id, stage: 'preflight', database: 'fincontrol_test',
  development_modified: false, human_approval: 'PENDIENTE', review_marks_persisted: false,
  migration_committed: false, own_objects_removed: false, failure_preserves_state: true };
let credentials, primary, database, capture, app, review, locked = false, transaction = false, timer, stopping;
function check(condition, code) { if (!condition) throw Error(code); }
const hash = value => createHash('sha256').update(value).digest('hex');
async function empty() {
  const result = await primary.query(`SELECT to_regnamespace('fincontrol') IS NULL
    AND NOT EXISTS(SELECT FROM pg_namespace WHERE nspname NOT IN('public','information_schema') AND nspname NOT LIKE 'pg_%')
    AND NOT EXISTS(SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname NOT IN('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%')
    AND NOT EXISTS(SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname NOT IN('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%') AS ok`);
  check(result.rows[0]?.ok, 'TEST_NOT_EMPTY');
}
async function inventory() {
  const objects = await primary.query(`SELECT n.nspname,c.relname,c.relkind,pg_get_userbyid(c.relowner) AS owner
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname IN('fincontrol','public') ORDER BY n.nspname,c.relname`);
  const functions = await primary.query(`SELECT n.nspname,p.proname,pg_get_functiondef(p.oid) AS definition
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname NOT IN('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
    ORDER BY n.nspname,p.proname,p.oid::regprocedure::text`);
  const constraints = await primary.query(`SELECT conname,pg_get_constraintdef(oid) AS definition FROM pg_constraint
    WHERE connamespace='fincontrol'::regnamespace ORDER BY conname,conrelid`);
  return hash(JSON.stringify([objects.rows, functions.rows, constraints.rows]));
}
async function snapshot() {
  const rows = [];
  for (const table of refs) {
    const result = await primary.query(`SELECT row_to_json(t)::text AS row FROM ${table} t ORDER BY row_to_json(t)::text`);
    check(result.rowCount <= 100, 'UNEXPECTED_VOLUME_REFUSE_CLEANUP');
    rows.push(result.rows);
  }
  return hash(JSON.stringify(rows));
}
async function ownRows() {
  const users = await primary.query('SELECT id,email_normalized FROM fincontrol.users');
  check(users.rowCount <= 2 && users.rows.every(user => review.emails.includes(user.email_normalized)), 'FOREIGN_USER_REFUSE_CLEANUP');
  for (const table of tables) {
    const total = await primary.query(`SELECT count(*)::integer AS n FROM fincontrol.${table}`);
    if (['profiles','preferences'].includes(table)) check(total.rows[0].n === users.rowCount, 'UNEXPECTED_PROFILE_ROWS');
    else if (table === 'categories') check(total.rows[0].n === 10, 'UNEXPECTED_CATEGORY_ROWS');
    else if (!['users','sessions','access_tokens','refresh_tokens','password_reset_tokens'].includes(table)) {
      check(total.rows[0].n === 0, 'FOREIGN_FINANCIAL_ROWS');
    }
  }
}
function writeReport() {
  report.checked_at = new Date().toISOString();
  const name = `phase-05-manual-review-${id}.json`;
  writeFileSync(resolve(root, `docs/test-results/${name}`), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Revisión: ${report.status}; etapa: ${report.stage}; informe: ${name}. Valoración humana pendiente.`);
}
async function stop(authorizedCleanup) {
  if (stopping) return stopping;
  stopping = (async () => {
    if (timer) clearTimeout(timer);
    try {
      if (app) await app.close(); else if (database) await database.close();
      if (capture) await capture.close();
      report.listeners_closed = true;
      if (authorizedCleanup && review && !review.isBlocked()) {
        report.stage = 'authorized-cleanup';
        check(await inventory() === report.initial_inventory, 'UNEXPECTED_INVENTORY_REFUSE_CLEANUP');
        await ownRows();
        const data = await snapshot();
        await primary.query('BEGIN'); transaction = true;
        await primary.query(`LOCK TABLE ${refs.join(',')} IN ACCESS EXCLUSIVE MODE`);
        check(await inventory() === report.initial_inventory && await snapshot() === data, 'STATE_CHANGED_REFUSE_CLEANUP');
        const owner = await primary.query(`SELECT current_database()='fincontrol_test' AND current_user='fincontrol_test_migrator'
          AND (SELECT pg_get_userbyid(nspowner)=current_user FROM pg_namespace WHERE nspname='fincontrol')
          AND (SELECT pg_get_userbyid(relowner)=current_user FROM pg_class WHERE oid='public.fincontrol_migrations'::regclass) AS ok`);
        check(owner.rows[0]?.ok, 'OWNER_CHANGED_REFUSE_CLEANUP');
        await primary.query('DROP SCHEMA fincontrol CASCADE');
        await primary.query('DROP TABLE public.fincontrol_migrations');
        await primary.query('COMMIT'); transaction = false;
        await empty();
        report.own_objects_removed = true; report.final_test_empty = true;
        report.status = 'EN_REVISION'; report.stage = 'completed';
      } else { report.status = 'BLOQUEADA'; report.stage = 'preserved-for-review'; }
      report.observed_cases = review?.outcomes.map(item => ({ id: item.id, matches: item.matches })) ?? [];
    } catch (error) {
      report.status = 'BLOQUEADA';
      report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'REVIEW_SHUTDOWN_FAILED';
      process.exitCode = 1;
    } finally {
      if (transaction) await primary.query('ROLLBACK').catch(() => {});
      if (locked) await primary.query('SELECT pg_advisory_unlock($1::bigint)', [String(PG_MIGRATE_LOCK_ID)]).catch(() => {});
      if (primary) await primary.end().catch(() => {});
      if (credentials) { credentials.application.password = ''; credentials.migrator.password = ''; }
      writeReport();
    }
  })();
  return stopping;
}
try {
  check(process.platform === 'win32' && process.argv.length === 3
    && process.argv[2] === '--confirm-test-human-review-and-own-cleanup', 'NEW_REVIEW_AUTHORIZATION_REQUIRED');
  credentials = JSON.parse(unprotectWindowsPayload(readFileSync(resolve(root, 'backend/.env.test.dpapi'), 'utf8').trim()));
  check(validateTestCredentials(credentials), 'INVALID_TEST_SCOPE');
  assert.deepEqual(readdirSync(resolve(root, 'backend/migrations')).sort(), [`${migrationName}.sql`]);
  check(hash(readFileSync(resolve(root, `backend/migrations/${migrationName}.sql`)))
    === '6717aa31a4e21b92ffec81ca58815e7724b85c595b08e48d1da5dfecefc02f9b', 'UNREVIEWED_MIGRATION');
  primary = new pg.Client({ host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
    user: credentials.migrator.user, password: credentials.migrator.password,
    connectionTimeoutMillis: 3000, statement_timeout: 10000, lock_timeout: 3000 });
  primary.on('error', () => { report.connection_error = true; });
  await primary.connect();
  const identity = await primary.query(`SELECT current_database()='fincontrol_test' AND current_user='fincontrol_test_migrator'
    AND current_setting('listen_addresses')='localhost'
    AND (SELECT pg_get_userbyid(datdba)=current_user AND shobj_description(oid,'pg_database')=$1
      FROM pg_database WHERE datname=current_database())
    AND (SELECT count(*)=2 FROM pg_roles WHERE rolname IN('fincontrol_test_migrator','fincontrol_test_app')
      AND shobj_description(oid,'pg_authid')=$1
      AND NOT(rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit)) AS ok`,
  [`FinControl isolated test bootstrap ${credentials.marker}`]);
  check(identity.rows[0]?.ok, 'TEST_MARKERS_OR_ROLES_MISMATCH');
  const lock = await primary.query('SELECT pg_try_advisory_lock($1::bigint) AS ok', [String(PG_MIGRATE_LOCK_ID)]);
  check(lock.rows[0]?.ok, 'MIGRATION_ALREADY_RUNNING'); locked = true;
  await empty();
  const tlsRoot = resolve(root, 'backend/storage/phase04-prepared');
  const tls = { cert: readFileSync(resolve(tlsRoot, 'server.pem')), key: readFileSync(resolve(tlsRoot, 'server.key')),
    ca: readFileSync(resolve(tlsRoot, 'ca.crt')) };
  report.stage = 'migration';
  await runner({ ...safeRunnerOptions({ dbClient: primary, directory: resolve(root, 'backend/migrations'),
    logger: { info() {}, warn() {}, error() {} }, lockValue: PG_MIGRATE_LOCK_ID }), noLock: true });
  report.migration_committed = true;
  await primary.query('BEGIN'); transaction = true;
  await primary.query(readFileSync(resolve(root, 'backend/tests/role-grants.sql'), 'utf8'));
  await primary.query('COMMIT'); transaction = false;
  report.initial_inventory = await inventory();
  database = new PostgresDatabase({ host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
    user: credentials.application.user, password: credentials.application.password });
  check(await database.ready(), 'APP_ROLE_NOT_READY');
  capture = await LocalMailCapture.start(tls, origin);
  const auth = await AuthService.create(new PostgresAuthRepository(database.pool), { mailer: capture });
  app = await createApp({ database, origins: [], auth }, tls);
  const uiRoot = resolve(root, 'backend/tests/manual-review');
  review = registerAuthReview({ app, auth, capture, origin, runId: id, assets: {
    html: readFileSync(resolve(uiRoot, 'index.html')), css: readFileSync(resolve(uiRoot, 'style.css')),
    script: readFileSync(resolve(uiRoot, 'panel.js')), cases: readFileSync(resolve(uiRoot, 'cases.js')),
  } });
  await app.listen({ host: '127.0.0.1', port: 3445 });
  report.stage = 'waiting-for-human-review';
  console.log('Demo HTTPS loopback activa, solo PostgreSQL test y SMTP local. No es la app Android.');
  console.log(`Abre PRIVADAMENTE en navegador con CA validada: ${origin}/review/#review=${review.key}`);
  console.log('No compartas esa URL ni ignores advertencias TLS. Imprime tus marcas antes de cerrar la pestaña.');
  console.log('Al terminar avisa al operador. Ctrl+C en esta sesión detiene servicios y limpia solo el ensayo propio si no hay fallos.');
  process.once('SIGINT', () => { void stop(true); });
  // Cierre forzado/fallo/timeout conserva BD; solo Ctrl+C normal autoriza cleanup.
  process.once('SIGTERM', () => { void stop(false); });
  process.once('uncaughtException', () => { process.exitCode = 1; void stop(false); });
  process.once('unhandledRejection', () => { process.exitCode = 1; void stop(false); });
  timer = setTimeout(() => { console.log('Tiempo máximo terminado: se cierran servicios y se conserva BD para revisión.'); void stop(false); }, 25 * 60000);
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'REVIEW_START_FAILED';
  process.exitCode = 1;
  await stop(false);
}
