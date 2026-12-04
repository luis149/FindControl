// Permiso específico: migración/COMMIT sintético/retirada propia SOLO test.
// Fallos conservan el estado; nunca limpiar/reintentar automáticamente.
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import pg from 'pg';
import { runner, PG_MIGRATE_LOCK_ID } from 'node-pg-migrate';
import { PostgresDatabase } from '../dist/shared/database.js';
import { PostgresAuthRepository } from '../dist/auth/repository.js';
import { AuthService } from '../dist/auth/service.js';
import { hashOpaqueToken } from '../dist/auth/tokens.js';
import { createApp } from '../dist/app.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';
import { LocalMailCapture } from '../dist/auth/local-mail.js';
import { Argon2Passwords } from '../dist/auth/passwords.js';
import { validateTestCredentials, safeRunnerOptions, migrationName } from '../tests/migration-runner-support.mjs';
import { unprotectWindowsPayload } from '../tests/windows-test-credentials.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const id = randomUUID();
const hash = value => createHash('sha256').update(value).digest('hex');
const coreTables = ['access_tokens', 'budgets', 'categories', 'deletion_jobs', 'goal_entries', 'goals',
  'idempotency_operations', 'notifications', 'password_reset_tokens', 'preferences', 'profiles',
  'refresh_tokens', 'sessions', 'transactions', 'users'];
const tableRefs = [...coreTables.map(table => `fincontrol.${table}`), 'public.fincontrol_migrations'];
const report = {
  status: 'EN_PROGRESO', stage: 'preflight', database: 'fincontrol_test',
  real_postgres: true, real_argon2: true, http_transport: 'Fastify inject; no socket HTTPS ni Android',
  development_modified: false, credentials_modified: false, smtp_started: false,
  migration_committed: false, synthetic_auth_committed: false, own_objects_removed: false,
  failure_preserves_state: true, checks: [],
};
let credentials, primary, database, app, capture, locked = false, inTransaction = false;
const resetMode = process.argv[2] === '--confirm-test-reset-smtp-commit-cleanup';
const resetHashes = [];
const issued = [];
let loginCount = 0;
const logLines = [];
function check(condition, code) { if (!condition) throw Error(code); }
function done(code) { report.checks.push(code); }
async function empty() {
  const result = await primary.query(`
    SELECT to_regnamespace('fincontrol') IS NULL
      AND NOT EXISTS (SELECT FROM pg_namespace WHERE nspname NOT IN ('public','information_schema') AND nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema')
          AND n.nspname NOT LIKE 'pg_toast%' AND n.nspname NOT LIKE 'pg_temp%') AS ok`);
  check(result.rows[0]?.ok, 'TARGET_NOT_EMPTY');
}
async function inventory() {
  const objects = await primary.query(`
    SELECT n.nspname,c.relname,c.relkind,pg_get_userbyid(c.relowner) AS owner
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
    ORDER BY n.nspname,c.relname`);
  const routines = await primary.query(`
    SELECT n.nspname,p.proname,pg_get_userbyid(p.proowner) AS owner,pg_get_functiondef(p.oid) AS definition
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
    ORDER BY n.nspname,p.proname,p.oid::regprocedure::text`);
  const constraints = await primary.query(`
    SELECT n.nspname,c.conname,pg_get_constraintdef(c.oid) AS definition
    FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace
    WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
    ORDER BY n.nspname,c.conname,c.conrelid::regclass::text`);
  return hash(JSON.stringify([objects.rows, routines.rows, constraints.rows]));
}
async function snapshot() {
  const data = [];
  for (const table of tableRefs) {
    const rows = await primary.query(`SELECT row_to_json(t)::text AS row FROM ${table} t ORDER BY row_to_json(t)::text`);
    check(rows.rowCount <= 100, 'UNEXPECTED_ROW_VOLUME');
    data.push([table, rows.rows.map(row => row.row)]);
  }
  return hash(JSON.stringify(data));
}
async function request(method, path, payload, token, ip = '192.0.2.10') {
  return app.inject({
    method, url: `/v1${path}`, remoteAddress: ip,
    ...(payload === undefined ? {} : { payload }),
    ...(token ? { headers: { authorization: `Bearer ${token}` } } : {}),
  });
}
const password = `Clave de ensayo sintético ${id}`;
const emails = [`a-${id}@example.test`, `b-${id}@example.test`];
async function login(email, ip, currentPassword = password) {
  const response = await request('POST', '/auth/login', { email, password: currentPassword }, undefined, ip);
  check(response.statusCode === 200, 'LOGIN_FAILED');
  const pair = response.json().data;
  issued.push(pair); loginCount++;
  return pair;
}
async function requestReset(auth, email) {
  const response = await request('POST', '/auth/password-reset/request', { email });
  check(response.statusCode === 202, 'RESET_REQUEST_NOT_ACCEPTED');
  await auth.recoveryIdle();
  const mails = capture.takeMessages();
  check(mails.length === 1 && mails[0].recipient === email, 'RESET_SMTP_NOT_CAPTURED');
  const raw = mails[0].raw.toString('utf8');
  const encoded = raw.split(/\r?\n\r?\n/).slice(1).join('\n').replace(/\s/g, '');
  const token = Buffer.from(encoded, 'base64').toString('utf8')
    .match(/https:\/\/127\.0\.0\.1:3443\/reset-password#token=([A-Za-z0-9_-]{43})/)?.[1];
  for (const mail of mails) mail.raw.fill(0);
  check(token, 'RESET_SMTP_LINK_MISSING');
  resetHashes.push(hashOpaqueToken(token));
  check(!response.body.includes(token), 'RESET_SECRET_IN_RESPONSE');
  return token;
}
async function expectMe(pair, status) {
  const response = await request('GET', '/me', undefined, pair.access_token);
  check(response.statusCode === status, 'PROFILE_AUTH_MISMATCH');
  return response;
}
async function sessionId(pair) {
  const response = await request('GET', '/auth/sessions', undefined, pair.access_token);
  check(response.statusCode === 200, 'SESSION_LIST_FAILED');
  check(!/token|hash|email/.test(JSON.stringify(response.json().data)), 'SESSION_LIST_SECRET');
  return response.json().data.find(session => session.is_current)?.id;
}

try {
  check(process.platform === 'win32' && process.argv.length === 3
    && ['--confirm-test-auth-commit-cleanup', '--confirm-test-reset-smtp-commit-cleanup'].includes(process.argv[2]),
  'EXPLICIT_TEST_AUTHORIZATION_REQUIRED');
  report.reset_smtp_mode = resetMode;
  credentials = JSON.parse(unprotectWindowsPayload(readFileSync(resolve(root, 'backend/.env.test.dpapi'), 'utf8').trim()));
  check(validateTestCredentials(credentials), 'INVALID_TEST_SCOPE');
  assert.deepEqual(readdirSync(resolve(root, 'backend/migrations')).sort(), [`${migrationName}.sql`]);
  check(hash(readFileSync(resolve(root, `backend/migrations/${migrationName}.sql`)))
    === '6717aa31a4e21b92ffec81ca58815e7724b85c595b08e48d1da5dfecefc02f9b', 'UNREVIEWED_MIGRATION');
  primary = new pg.Client({
    host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
    user: credentials.migrator.user, password: credentials.migrator.password,
    connectionTimeoutMillis: 5000, statement_timeout: 10000, lock_timeout: 3000,
    application_name: 'fincontrol-phase05-auth-validation',
  });
  primary.on('error', () => { report.connection_error = true; });
  await primary.connect();
  const marker = `FinControl isolated test bootstrap ${credentials.marker}`;
  const identity = await primary.query(`
    SELECT current_database()='fincontrol_test' AND current_user='fincontrol_test_migrator'
      AND current_setting('listen_addresses')='localhost'
      AND inet_server_addr() IN ('127.0.0.1'::inet,'::1'::inet)
      AND (SELECT pg_get_userbyid(datdba)=current_user AND shobj_description(oid,'pg_database')=$1
        FROM pg_database WHERE datname=current_database())
      AND (SELECT count(*)=2 FROM pg_roles WHERE rolname IN ('fincontrol_test_migrator','fincontrol_test_app')
        AND shobj_description(oid,'pg_authid')=$1 AND rolcanlogin
        AND NOT(rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit)) AS ok`, [marker]);
  check(identity.rows[0]?.ok, 'TEST_IDENTITY_OR_MARKER_MISMATCH');
  const lock = await primary.query('SELECT pg_try_advisory_lock($1::bigint) AS ok', [String(PG_MIGRATE_LOCK_ID)]);
  check(lock.rows[0]?.ok, 'MIGRATION_ALREADY_RUNNING'); locked = true;
  await empty(); done('initial_test_empty');
  report.stage = 'migration';
  await runner({ ...safeRunnerOptions({
    dbClient: primary, directory: resolve(root, 'backend/migrations'), lockValue: PG_MIGRATE_LOCK_ID,
    logger: { info() {}, warn() {}, error() {} },
  }), noLock: true });
  report.migration_committed = true;
  await primary.query('BEGIN'); inTransaction = true;
  await primary.query(readFileSync(resolve(root, 'backend/tests/role-grants.sql'), 'utf8'));
  await primary.query('COMMIT'); inTransaction = false;
  const names = await primary.query("SELECT tablename FROM pg_tables WHERE schemaname='fincontrol' ORDER BY tablename");
  assert.deepEqual(names.rows.map(row => row.tablename), coreTables);
  const initialInventory = await inventory();
  database = new PostgresDatabase({
    host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
    user: credentials.application.user, password: credentials.application.password,
  });
  check(await database.ready(), 'APP_ROLE_NOT_READY');
  const rights = await database.pool.query(`
    SELECT NOT has_database_privilege(current_user,'fincontrol_dev','CONNECT')
      AND NOT has_database_privilege(current_database(),'CREATE')
      AND NOT has_database_privilege(current_database(),'TEMP')
      AND NOT pg_has_role(current_user,'fincontrol_test_migrator','MEMBER') AS ok`);
  check(rights.rows[0]?.ok, 'ROLE_ISOLATION_FAILED'); done('limited_app_role_no_dev_or_ddl');
  if (resetMode) {
    const prepared = resolve(root, 'backend/storage/phase04-prepared');
    capture = await LocalMailCapture.start({
      cert: readFileSync(resolve(prepared, 'server.pem')), key: readFileSync(resolve(prepared, 'server.key')),
      ca: readFileSync(resolve(prepared, 'ca.crt')),
    }, 'https://127.0.0.1:3443');
    report.real_smtp_tls = true;
    report.smtp_started = true;
  }
  const auth = await AuthService.create(new PostgresAuthRepository(database.pool), capture ? {
    mailer: capture, failed: () => { report.smtp_delivery_failed = true; },
  } : undefined);
  app = await createApp({ database, origins: [], auth, log: createOperationalLog(line => logLines.push(line)) });
  report.stage = 'registration';
  const register = email => request('POST', '/auth/register', { email, password, name: 'Persona sintética' });
  const aRegister = await register(emails[0]), duplicate = await register(emails[0]), bRegister = await register(emails[1]);
  check(aRegister.statusCode === 202 && bRegister.statusCode === 202, 'REGISTER_FAILED');
  assert.deepEqual(aRegister.json(), duplicate.json());
  const counts = await primary.query(`SELECT (SELECT count(*) FROM fincontrol.users)=2
    AND (SELECT count(*) FROM fincontrol.profiles)=2 AND (SELECT count(*) FROM fincontrol.preferences)=2 AS ok`);
  check(counts.rows[0]?.ok, 'REGISTRATION_NOT_ATOMIC');
  report.synthetic_auth_committed = true; done('registration_duplicate_uniform_and_atomic');
  report.stage = 'sessions';
  const a = await login(emails[0]), b = await login(emails[1]), concurrent = await login(emails[0]);
  const aProfile = (await expectMe(a, 200)).json().data, bProfile = (await expectMe(b, 200)).json().data;
  check(aProfile.id !== bProfile.id && aProfile.email === emails[0] && bProfile.email === emails[1], 'PROFILE_ISOLATION_FAILED');
  check((await request('GET', '/me')).statusCode === 401, 'ANONYMOUS_ALLOWED');
  check((await request('PATCH', '/me', { user_id: bProfile.id }, a.access_token)).statusCode === 400, 'IDENTITY_INJECTION_ALLOWED');
  const patch = await request('PATCH', '/me', { name: 'Solo A', timezone: 'UTC' }, a.access_token);
  check(patch.statusCode === 200 && patch.json().data.name === 'Solo A', 'PROFILE_UPDATE_FAILED');
  check((await expectMe(b, 200)).json().data.name === 'Persona sintética', 'CROSS_PROFILE_MODIFIED');
  const bSession = await sessionId(b);
  check((await request('DELETE', `/auth/sessions/${bSession}`, undefined, a.access_token)).statusCode === 404, 'CROSS_SESSION_REVOKED');
  check((await request('POST', '/auth/reauthenticate', { password }, a.access_token)).statusCode === 204, 'REAUTH_FAILED');
  const reauth = await primary.query('SELECT reauthenticated_at IS NOT NULL AS ok FROM fincontrol.sessions WHERE id=$1', [await sessionId(a)]);
  check(reauth.rows[0]?.ok, 'REAUTH_TIMESTAMP_NOT_PERSISTED');
  done('profile_sessions_A_B_anonymous_and_reauth');
  report.stage = 'refresh';
  const rotated = await request('POST', '/auth/refresh', { refresh_token: a.refresh_token });
  check(rotated.statusCode === 200, 'REFRESH_FAILED');
  const next = rotated.json().data; issued.push(next);
  check(next.session_expires_at === a.session_expires_at, 'SESSION_ABSOLUTE_EXTENDED');
  await expectMe(a, 200); await expectMe(next, 200);
  check((await request('POST', '/auth/refresh', { refresh_token: a.refresh_token })).statusCode === 401, 'REUSE_ALLOWED');
  await expectMe(a, 401); await expectMe(next, 401);
  done('refresh_rotation_reuse_revokes_all_accesses');
  const simultaneous = await Promise.all([1, 2].map(() =>
    request('POST', '/auth/refresh', { refresh_token: concurrent.refresh_token })));
  assert.deepEqual(simultaneous.map(response => response.statusCode).sort(), [200, 401]);
  const winner = simultaneous.find(response => response.statusCode === 200).json().data; issued.push(winner);
  await expectMe(winner, 401); await expectMe(concurrent, 401);
  done('concurrent_refresh_one_success_then_family_revoked');
  report.stage = 'expiration';
  const expiring = await login(emails[0]);
  await database.pool.query(`UPDATE fincontrol.access_tokens SET created_at=clock_timestamp()-interval '1 hour',
    expires_at=clock_timestamp()-interval '1 second' WHERE token_hash=$1`, [hashOpaqueToken(expiring.access_token)]);
  await expectMe(expiring, 401);
  await database.pool.query(`UPDATE fincontrol.refresh_tokens SET created_at=clock_timestamp()-interval '1 hour',
    expires_at=clock_timestamp()-interval '1 second' WHERE token_hash=$1`, [hashOpaqueToken(expiring.refresh_token)]);
  check((await request('POST', '/auth/refresh', { refresh_token: expiring.refresh_token })).statusCode === 401, 'EXPIRED_REFRESH_ALLOWED');
  const absolute = await login(emails[0]);
  const absoluteId = await sessionId(absolute);
  await database.pool.query(`UPDATE fincontrol.sessions SET created_at=clock_timestamp()-interval '2 days',
    absolute_expires_at=clock_timestamp()-interval '1 day' WHERE id=$1`, [absoluteId]);
  await expectMe(absolute, 401);
  check((await request('POST', '/auth/refresh', { refresh_token: absolute.refresh_token })).statusCode === 401, 'EXPIRED_SESSION_REFRESH_ALLOWED');
  done('access_refresh_absolute_expiry');
  if (resetMode) {
    report.stage = 'reset-smtp-real';
    const oldA = await login(emails[0]), otherA = await login(emails[0]);
    const first = await requestReset(auth, emails[0]);
    const unknown = await request('POST', '/auth/password-reset/request', { email: `unknown-${id}@example.test` });
    check(unknown.statusCode === 202 && unknown.json().data.status === 'accepted', 'RESET_ENUMERATION_RESPONSE');
    await auth.recoveryIdle();
    check(capture.takeMessages().length === 0, 'UNKNOWN_USER_MAIL_CREATED');
    const second = await requestReset(auth, emails[0]);
    const newPassword = `Nueva contraseña de recuperación ${id}`;
    const confirm = token => request('POST', '/auth/password-reset/confirm', { token, new_password: newPassword });
    check((await confirm(first)).statusCode === 422, 'SUPERSEDED_RESET_ALLOWED');
    const concurrentReset = await Promise.all([confirm(second), confirm(second)]);
    assert.deepEqual(concurrentReset.map(response => response.statusCode).sort(), [204, 422]);
    await expectMe(oldA, 401); await expectMe(otherA, 401); await expectMe(b, 200);
    check((await request('POST', '/auth/refresh', { refresh_token: oldA.refresh_token })).statusCode === 401,
      'RESET_DID_NOT_REVOKE_REFRESH');
    const revoked = await primary.query('SELECT bool_and(revoked_at IS NOT NULL) AS ok FROM fincontrol.sessions WHERE user_id=$1', [aProfile.id]);
    check(revoked.rows[0]?.ok, 'RESET_NOT_ALL_SESSIONS_REVOKED');
    const oldLogin = await request('POST', '/auth/login', { email: emails[0], password });
    check(oldLogin.statusCode === 401, 'OLD_PASSWORD_ALLOWED_AFTER_RESET');
    const changed = await login(emails[0], '192.0.2.11', newPassword);
    const storedPassword = await primary.query('SELECT password_hash FROM fincontrol.users WHERE id=$1', [aProfile.id]);
    check(await new Argon2Passwords().verify(newPassword, storedPassword.rows[0]?.password_hash), 'RESET_HASH_NOT_PERSISTED');
    done('SMTP_real_new_request_invalidates_old_reset_single_use_concurrent');
    done('reset_revokes_all_A_sessions_refresh_and_old_password_not_B');
    const expired = await requestReset(auth, emails[0]);
    // Fixture vencido que conserva también la ventana original de 15 minutos.
    await database.pool.query(`UPDATE fincontrol.password_reset_tokens SET created_at=clock_timestamp()-interval '16 minutes',
      expires_at=clock_timestamp()-interval '1 minute' WHERE token_hash=$1`, [hashOpaqueToken(expired)]);
    check((await confirm(expired)).statusCode === 422, 'EXPIRED_RESET_ALLOWED');
    await expectMe(changed, 200);
    const tokenB = await requestReset(auth, emails[1]);
    check(tokenB !== expired && (await confirm(second)).statusCode === 422, 'USED_RESET_ALLOWED');
    await expectMe(b, 200);
    const resetRows = await primary.query('SELECT token_hash, expires_at <= created_at + interval \'15 minutes 1 second\' AS bounded FROM fincontrol.password_reset_tokens');
    assert.deepEqual(resetRows.rows.map(row => row.token_hash).sort(), [...resetHashes].sort());
    check(resetRows.rows.every(row => row.bounded && /^[0-9a-f]{64}$/.test(row.token_hash)), 'RESET_PERSISTENCE_NOT_HASH_OR_BOUNDED');
    check(!report.smtp_delivery_failed, 'SMTP_DELIVERY_FAILURE');
    check(!logLines.some(line => [first, second, expired, tokenB, newPassword].some(secret => line.includes(secret))), 'RESET_LOG_SECRET');
    done('reset_expiry_hash_only_15min_and_no_log_secrets');
  }
  report.stage = 'logout-limits';
  const otherB = await login(emails[1]);
  check((await request('POST', '/auth/logout', undefined, otherB.access_token)).statusCode === 204, 'LOGOUT_FAILED');
  await expectMe(otherB, 401); await expectMe(b, 200);
  check((await request('POST', '/auth/logout-all', undefined, b.access_token)).statusCode === 204, 'LOGOUT_ALL_FAILED');
  await expectMe(b, 401);
  done('logout_and_logout_all_durable');
  for (const email of [emails[1], `unknown-${id}@example.test`]) {
    for (let index = 0; index < 5; index++) {
      const invalid = await request('POST', '/auth/login', { email, password: 'Contraseña sintética equivocada' }, undefined, '192.0.2.20');
      check(invalid.statusCode === 401, 'LOGIN_ERROR_NOT_UNIFORM');
    }
  }
  const blocked = await request('POST', '/auth/login', { email: emails[1], password }, undefined, '192.0.2.21');
  check(blocked.statusCode === 401, 'IDENTIFIER_LIMIT_BYPASSED_BY_IP');
  if (!resetMode) check((await request('POST', '/auth/password-reset/request', { email: emails[0] })).statusCode === 503, 'RECOVERY_FALSE_SUCCESS');
  done(resetMode ? 'failed_identifier_quota_across_IP' : 'failed_identifier_quota_across_IP_and_recovery_unavailable');
  report.stage = 'storage-logs';
  const stored = await primary.query('SELECT token_hash FROM fincontrol.access_tokens UNION ALL SELECT token_hash FROM fincontrol.refresh_tokens');
  const expectedHashes = issued.flatMap(pair => [hashOpaqueToken(pair.access_token), hashOpaqueToken(pair.refresh_token)]).sort();
  assert.deepEqual(stored.rows.map(row => row.token_hash).sort(), expectedHashes);
  check(stored.rows.every(row => /^[0-9a-f]{64}$/.test(row.token_hash)), 'RAW_TOKENS_STORED');
  check(!logLines.some(line => issued.some(pair => line.includes(pair.access_token) || line.includes(pair.refresh_token))
    || emails.some(email => line.includes(email)) || line.includes(password)), 'LOG_SECRET_FOUND');
  done('only_token_hashes_persisted_and_no_secrets_in_logs');
  // Inventario esperado explícito antes de adoptar snapshot para retirada propia.
  const users = await primary.query('SELECT id FROM fincontrol.users ORDER BY id');
  assert.deepEqual(users.rows.map(user => user.id), [aProfile.id, bProfile.id].sort());
  const sessions = await primary.query('SELECT user_id FROM fincontrol.sessions');
  check(sessions.rowCount === loginCount && sessions.rows.every(row => [aProfile.id, bProfile.id].includes(row.user_id)),
    'UNEXPECTED_SESSIONS_REFUSE_CLEANUP');
  for (const table of coreTables.filter(table => !['access_tokens', 'refresh_tokens', 'sessions', 'users'].includes(table))) {
    const result = await primary.query(`SELECT count(*)::integer AS n FROM fincontrol.${table}`);
    const expected = table === 'categories' ? 10 : ['profiles', 'preferences'].includes(table) ? 2
      : table === 'password_reset_tokens' ? resetHashes.length : 0;
    check(result.rows[0]?.n === expected, 'UNEXPECTED_ROWS_REFUSE_CLEANUP');
  }
  await app.close(); app = undefined; database = undefined;
  if (capture) { await capture.close(); capture = undefined; report.smtp_closed = true; }
  const finalData = await snapshot();
  check(await inventory() === initialInventory, 'UNEXPECTED_SCHEMA_REFUSE_CLEANUP');
  report.stage = 'authorized-cleanup';
  await primary.query('BEGIN'); inTransaction = true;
  await primary.query(`LOCK TABLE ${tableRefs.join(',')} IN ACCESS EXCLUSIVE MODE`);
  check(await inventory() === initialInventory && await snapshot() === finalData, 'STATE_CHANGED_REFUSE_CLEANUP');
  const owner = await primary.query(`
    SELECT current_database()='fincontrol_test' AND current_user='fincontrol_test_migrator'
      AND (SELECT pg_get_userbyid(nspowner)=current_user FROM pg_namespace WHERE nspname='fincontrol')
      AND (SELECT pg_get_userbyid(relowner)=current_user FROM pg_class WHERE oid='public.fincontrol_migrations'::regclass) AS ok`);
  check(owner.rows[0]?.ok, 'OWNER_CHANGED_REFUSE_CLEANUP');
  await primary.query('DROP SCHEMA fincontrol CASCADE');
  await primary.query('DROP TABLE public.fincontrol_migrations');
  await primary.query('COMMIT'); inTransaction = false;
  await empty();
  report.own_objects_removed = true; report.final_test_empty_verified = true;
  report.status = 'EN_REVISION'; report.stage = 'completed';
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'PHASE05_AUTH_CHECK_FAILED';
  if (/^[0-9A-Z]{5}$/.test(error?.code ?? '')) report.sqlstate = error.code;
  process.exitCode = 1;
} finally {
  if (inTransaction && primary) await primary.query('ROLLBACK').catch(() => { report.rollback_failed = true; });
  if (app) await app.close().catch(() => { report.close_failed = true; });
  else if (database) await database.close().catch(() => { report.close_failed = true; });
  if (capture) await capture.close().catch(() => { report.smtp_close_failed = true; });
  if (locked) await primary.query('SELECT pg_advisory_unlock($1::bigint)', [String(PG_MIGRATE_LOCK_ID)])
    .catch(() => { report.unlock_failed = true; });
  if (primary) await primary.end().catch(() => { report.close_failed = true; });
  if (credentials?.application) credentials.application.password = '';
  if (credentials?.migrator) credentials.migrator.password = '';
  report.checked_at = new Date().toISOString();
  const name = `phase-05-${resetMode ? 'reset' : 'auth'}-database-${id}.json`;
  writeFileSync(resolve(root, `docs/test-results/${name}`), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Auth: ${report.status}; etapa: ${report.stage}; informe: ${name}. No reintentar ni limpiar tras fallo.`);
}
