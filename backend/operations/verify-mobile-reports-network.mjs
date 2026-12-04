// DEC-068: ensayo NUEVO Android/HTTPS/PG test; no ejecuta el ensayo SQL consumado DEC-063.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID, randomBytes, X509Certificate, createPrivateKey, createPublicKey } from 'node:crypto';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { request } from 'node:https';
import { createServer } from 'node:net';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../dist/app.js';
import { PostgresDatabase } from '../dist/shared/database.js';
import { PostgresAuthRepository } from '../dist/auth/repository.js';
import { AuthService } from '../dist/auth/service.js';
import { PostgresLedgerRepository } from '../dist/modules/ledger/repository.js';
import { PostgresPlanningRepository } from '../dist/modules/planning/repository.js';
import { PostgresReportsRepository } from '../dist/modules/reports/repository.js';
import { movementCsvLine, transactionsCsvHeader } from '../dist/modules/reports/csv.js';
import { operationFingerprint } from '../dist/modules/ledger/operation-fingerprint.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';
import { ReportsTrialScope, tables, check, same, digest } from './reports-trial-scope.mjs';

const root = new URL('../../', import.meta.url);
export function requireMobileReportsAuthorization(args, platform) {
  check(platform === 'win32' && args.length === 1 && args[0] === '--confirm-test-mobile-reports-https-own-cleanup',
    'EXPLICIT_MOBILE_REPORTS_AUTHORIZATION_REQUIRED');
}
export function requireReportsNoInstrumentation(output) {
  check(typeof output === 'string' && /^ACTIVITY MANAGER\b/m.test(output)
    && !/Unknown command:|Bad activity command/m.test(output), 'INVALID_ACTIVITY_DIAGNOSTIC');
  check(!/ActiveInstrumentation\{/.test(output), 'OTHER_INSTRUMENTATION_ACTIVE');
}
/** OPTIONS de CORS no es la descarga: no tiene cuerpo CSV ni acredita recepción. */
export function verifyAndroidCsvResponse(method, url, status, query, payload, expectedCsv) {
  if (method !== 'GET' || status !== 200 || url.split('?')[0] !== '/v1/reports/transactions.csv') return false;
  check(query.type === 'expense' && digest(payload) === digest(expectedCsv), 'ANDROID_CSV_FILTER_OR_BYTES_MISMATCH');
  return true;
}
export async function runMobileReports(args = process.argv.slice(2), platform = process.platform) {
  const id = randomUUID(), password = randomBytes(32).toString('base64url');
  const emails = ['a', 'b'].map(letter => `mobile-reports-${letter}-${id}@example.test`);
  const report = { id, phase: 9, decision: 'DEC-068', status: 'EN_PROGRESO', stage: 'preflight',
    database: 'fincontrol_test', api_mocked: false, real_https: true, real_postgres: true,
    session_storage: 'explicit_debug_RAM_double_no_SessionVault', native_csv: 'real_CsvExportPlugin',
    development_accessed: false, owner_account_modified: false, external_document_created: false,
    recipient_delivery_claimed: false, migration_committed: false, own_objects_removed: false,
    failure_preserves_sql_state: true, checks: [] };
  const scope = new ReportsTrialScope(report), run = promisify(execFile);
  const adb = path.join(homedir(), 'AppData/Local/Android/Sdk/platform-tools/adb.exe');
  const fixture = `reports-network-${id}.json`, fixtures = new Set();
  const logs = [], tokens = new Map(), tokenHashes = new Set(), history = new Map(), movements = [];
  let serial, app, database, ca, mapped = false, child, aId, bId, expectedCsv, safeSnapshot;
  const done = value => report.checks.push(value);
  async function device(args_) {
    try { return (await run(adb, [...(serial ? ['-s', serial] : []), ...args_],
      { timeout: 15000, maxBuffer: 8 * 1024 * 1024, windowsHide: true })).stdout; }
    catch { throw Error('DEVICE_COMMAND_FAILED'); }
  }
  async function freePort() {
    const listener = createServer();
    await new Promise((resolve, reject) => {
      listener.once('error', () => reject(Error('HTTPS_PORT_BUSY')));
      listener.listen(3443, '127.0.0.1', () => listener.close(error => error ? reject(Error('PORT_CHECK_FAILED')) : resolve()));
    });
  }
  function http(method, endpoint, body, token, key) {
    return new Promise((resolve, reject) => {
      const req = request({ hostname: '127.0.0.1', servername: 'localhost', port: 3443, path: `/v1${endpoint}`,
        method, ca, timeout: 10000, headers: {
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
          ...(token ? { authorization: `Bearer ${token}` } : {}), ...(key ? { 'idempotency-key': key } : {}) } }, res => {
        const chunks = []; let bytes = 0;
        res.on('data', part => { bytes += part.length; if (bytes > 131072) req.destroy(); else chunks.push(part); });
        res.on('end', () => {
          try {
            const text = Buffer.concat(chunks).toString('utf8'), csv = String(res.headers['content-type']).startsWith('text/csv');
            resolve({ status: res.statusCode, text, body: text && !csv ? JSON.parse(text) : null });
          } catch { reject(Error('INVALID_HTTPS_RESPONSE')); }
        });
        res.on('error', () => reject(Error('HTTPS_RESPONSE_INTERRUPTED')));
      });
      req.on('error', () => reject(Error('HTTPS_REQUEST_FAILED'))); req.on('timeout', () => req.destroy());
      req.end(body === undefined ? undefined : JSON.stringify(body));
    });
  }
  async function privateFixture(value) {
    await device(['shell', `run-as ec.fincontrol.app sh -c 'test ! -e files/${fixture}'`]);
    const writer = spawn(adb, ['-s', serial, 'shell', `run-as ec.fincontrol.app sh -c 'umask 077; set -C; cat > files/${fixture}'`],
      { shell: false, windowsHide: true, stdio: ['pipe', 'ignore', 'ignore'] });
    fixtures.add(fixture);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => { writer.kill(); reject(Error('PRIVATE_FIXTURE_TIMEOUT')); }, 15000);
      writer.on('error', () => { clearTimeout(timer); reject(Error('PRIVATE_FIXTURE_FAILED')); });
      writer.on('exit', code => { clearTimeout(timer); code === 0 ? resolve() : reject(Error('PRIVATE_FIXTURE_FAILED')); });
      writer.stdin.on('error', () => {}); writer.stdin.end(JSON.stringify(value));
    });
  }
  async function instrument() {
    return await new Promise((resolve, reject) => {
      child = spawn(adb, ['-s', serial, 'shell', 'am', 'instrument', '-w', '-r',
        '-e', 'class', 'ec.fincontrol.app.ReportsNetworkInstrumentedTest',
        '-e', 'syntheticReportsReview', 'true', '-e', 'trial', id,
        'ec.fincontrol.app.test/androidx.test.runner.AndroidJUnitRunner'],
      { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
      let output = '';
      const timer = setTimeout(() => { child.kill(); reject(Error('ANDROID_REPORTS_TIMEOUT')); }, 270000);
      const collect = chunk => { output += chunk.toString('utf8'); if (output.length > 1024 * 1024) child.kill(); };
      child.stdout.on('data', collect); child.stderr.on('data', collect);
      child.on('error', () => { clearTimeout(timer); reject(Error('ANDROID_REPORTS_START_FAILED')); });
      child.on('exit', code => {
        clearTimeout(timer);
        report.android_diagnostic = [...new Set(output.match(/REPORTS_[A-Z_]+/g) ?? [])];
        report.android_failure_locations = [...new Set(output.match(/ReportsNetworkInstrumentedTest\.java:\d+/g) ?? [])];
        report.android_seconds = Number(output.match(/Time:\s*([\d.]+)/)?.[1] ?? 0);
        const checks = ['real_dashboard_exact_historical_and_month_totals', 'real_empty_month', 'real_summary_filters',
          'real_https_csv_native_cache_bytes_and_applied_filter', 'real_picker_cancel_and_private_cleanup', 'real_logout_and_cache_empty'];
        for (const key of checks) report[key] = new RegExp(`INSTRUMENTATION_RESULT: ${key}=true`).test(output);
        report.android_junit_passed = code === 0 && /OK \(1 test\)/.test(output)
          && !/FAILURES|Process crashed|INSTRUMENTATION_FAILED/.test(output);
        if (report.android_junit_passed && checks.every(key => report[key])) resolve();
        else reject(Error('PHYSICAL_REPORTS_TEST_FAILED'));
      });
    });
  }
  async function validateFixtures() {
    check(safeSnapshot && await scope.snapshot() === safeSnapshot, 'FINAL_FIXTURES_CHANGED_REFUSE_CLEANUP');
    const users = await scope.client.query('SELECT id,email_normalized FROM fincontrol.users ORDER BY email_normalized');
    same(users.rows.map(row => row.email_normalized), [...emails].sort(), 'FOREIGN_TEST_USER_REFUSE_CLEANUP');
    same(users.rows.map(row => row.id).sort(), [aId, bId].sort(), 'FOREIGN_TEST_ID_REFUSE_CLEANUP');
    for (const table of tables) {
      if (table === 'users') continue;
      const where = table === 'categories' ? 'WHERE user_id IS NOT NULL AND user_id<>ALL($1::uuid[])' : 'WHERE user_id<>ALL($1::uuid[])';
      check((await scope.client.query(`SELECT count(*)=0 AS ok FROM fincontrol.${table} ${where}`, [[aId, bId]])).rows[0]?.ok,
        'FOREIGN_OWNER_REFUSE_CLEANUP');
    }
    const expected = { users: 2, profiles: 2, preferences: 2, sessions: 3, access_tokens: 3, refresh_tokens: 3,
      categories: 10, transactions: 4, idempotency_operations: 4 };
    for (const table of tables) check((await scope.client.query(`SELECT count(*)::int AS n FROM fincontrol.${table}`)).rows[0]?.n
      === (expected[table] ?? 0), 'UNEXPECTED_FIXTURE_COUNT_REFUSE_CLEANUP');
    const actualHistory = await scope.client.query(`SELECT user_id,operation_id,request_hash,response_status,response_body
      FROM fincontrol.idempotency_operations ORDER BY user_id,operation_id`);
    same(actualHistory.rows, [...history.values()].sort((a, b) => a.user_id.localeCompare(b.user_id) || a.operation_id.localeCompare(b.operation_id)),
      'UNEXPECTED_HISTORY_REFUSE_CLEANUP');
    const actualTokens = await scope.client.query('SELECT token_hash FROM fincontrol.access_tokens UNION SELECT token_hash FROM fincontrol.refresh_tokens');
    same(actualTokens.rows.map(row => row.token_hash).sort(), [...tokenHashes].sort(), 'UNEXPECTED_TOKENS_REFUSE_CLEANUP');
    const actualMovements = await scope.client.query(`SELECT id,user_id,type,category_id,amount::text,
      to_char(occurred_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS occurred_at,description
      FROM fincontrol.transactions ORDER BY id`);
    same(actualMovements.rows, [...movements].sort((a, b) => a.id.localeCompare(b.id)), 'UNEXPECTED_MOVEMENTS_REFUSE_CLEANUP');
  }
  try {
    requireMobileReportsAuthorization(args, platform);
    console.log(`Ensayo nuevo Android/reportes ${id}: sin resultado todavía.`);
    const devices = (await device(['devices'])).split(/\r?\n/).map(line => line.match(/^(\S+)\s+device$/)?.[1]).filter(Boolean);
    check(devices.length === 1, 'EXACTLY_ONE_AUTHORIZED_DEVICE_REQUIRED'); serial = devices[0];
    const policy = await device(['shell', 'dumpsys', 'window', 'policy']);
    check(policy.includes('interactiveState=INTERACTIVE_STATE_AWAKE') && /\bshowing=false/.test(policy), 'PHONE_AWAKE_UNLOCKED_REQUIRED');
    requireReportsNoInstrumentation(await device(['shell', 'dumpsys', 'activity']));
    check(!(await device(['reverse', '--list'])).includes('tcp:3443'), 'EXISTING_REVERSE_REFUSE_OVERRIDE');
    await freePort();
    await device(['shell', `run-as ec.fincontrol.app sh -c 'test ! -e files/${fixture}'`]);
    // Negarse antes de SQL si hay exportaciones anteriores, incluso de otra tarea.
    await device(['shell', "run-as ec.fincontrol.app sh -c 'test ! -d cache/csv-exports || test -z \"$(ls -A cache/csv-exports | grep -v \"^\\.fincontrol-csv-owner$\")\"'"]);
    ca = readFileSync(new URL('backend/storage/phase04-prepared/ca.crt', root));
    const tls = { cert: readFileSync(new URL('backend/storage/phase04-prepared/server.pem', root)),
      key: readFileSync(new URL('backend/storage/phase04-prepared/server.key', root)) };
    const certificate = new X509Certificate(tls.cert), authority = new X509Certificate(ca), now = Date.now();
    check(authority.ca && !certificate.ca && certificate.verify(authority.publicKey) && certificate.checkIP('127.0.0.1')
      && certificate.checkHost('localhost') && now < Date.parse(certificate.validTo) && now >= Date.parse(certificate.validFrom)
      && now < Date.parse(authority.validTo), 'TLS_PREFLIGHT_FAILED');
    same(certificate.publicKey.export({ type: 'spki', format: 'der' }),
      createPublicKey(createPrivateKey(tls.key)).export({ type: 'spki', format: 'der' }), 'TLS_KEY_MISMATCH');
    done('device_empty_export_cache_no_instrumentation_mapping_listener_and_current_TLS');
    await scope.open(); done('own_empty_test_database_limited_roles_markers_and_lock');
    report.stage = 'migration'; await scope.migrate();
    database = new PostgresDatabase(scope.appConfig()); check(await database.ready(), 'APP_ROLE_NOT_READY');
    check((await database.pool.query(`SELECT NOT has_database_privilege(current_user,'fincontrol_dev','CONNECT')
      AND NOT pg_has_role(current_user,'fincontrol_test_migrator','MEMBER') AS ok`)).rows[0]?.ok, 'APP_ROLE_ISOLATION_FAILED');
    const auth = await AuthService.create(new PostgresAuthRepository(database.pool));
    app = await createApp({ database, auth, ledger: new PostgresLedgerRepository(database.pool),
      planning: new PostgresPlanningRepository(database.pool), reports: new PostgresReportsRepository(database.pool),
      origins: ['https://localhost'], log: createOperationalLog(line => logs.push(line)) }, tls);
    app.addHook('onSend', async (req, reply, payload) => {
      const endpoint = req.url.split('?')[0];
      if (reply.statusCode < 200 || reply.statusCode >= 300) return payload;
      if (endpoint === '/v1/reports/transactions.csv') {
        if (report.stage === 'android' && req.method === 'OPTIONS' && reply.statusCode === 204)
          report.phone_csv_preflight_succeeded = true; // No acredita descarga ni bytes.
        if (report.stage === 'android' && verifyAndroidCsvResponse(req.method, req.url, reply.statusCode, req.query, payload, expectedCsv)) {
          report.real_csv_server_request_verified = true;
        }
        return payload;
      }
      if (endpoint === '/v1/auth/logout' && report.stage === 'android') report.phone_logout_seen_by_real_server = true;
      if (typeof payload !== 'string' || !payload) return payload;
      const parsed = JSON.parse(payload);
      if (endpoint === '/v1/auth/login') {
        tokens.set(parsed.data.access_token, req.body.email);
        tokenHashes.add(digest(parsed.data.access_token)); tokenHashes.add(digest(parsed.data.refresh_token));
        if (report.stage === 'android') report.phone_real_login_verified = true;
      }
      const key = req.headers['idempotency-key'];
      if (typeof key === 'string') {
        const email = tokens.get(req.headers.authorization?.replace(/^Bearer /, ''));
        check(emails.includes(email) && endpoint === '/v1/transactions' && req.method === 'POST', 'UNTRACKED_FINANCIAL_WRITER');
        history.set(key, { user_id: email === emails[0] ? aId : bId, operation_id: key,
          request_hash: operationFingerprint(req.method, endpoint, req.body ?? null),
          response_status: reply.statusCode, response_body: parsed });
      }
      return payload;
    });
    report.stage = 'https'; await app.listen({ host: '127.0.0.1', port: 3443 });
    check((await http('GET', '/health/ready')).status === 200, 'HTTPS_DATABASE_NOT_READY');
    const pairs = [];
    for (const email of emails) {
      check((await http('POST', '/auth/register', { email, password, name: 'Ensayo reportes HTTPS' })).status === 202, 'REGISTER_FAILED');
      const login = await http('POST', '/auth/login', { email, password });
      check(login.status === 200, 'LOGIN_FAILED'); pairs.push(login.body.data);
    }
    const [a, b] = pairs.map(pair => pair.access_token);
    aId = (await http('GET', '/me', undefined, a)).body.data.id;
    bId = (await http('GET', '/me', undefined, b)).body.data.id;
    const categories = (await http('GET', '/categories', undefined, a)).body.data;
    const expense = categories.find(row => row.type === 'expense' && row.name === 'Educación');
    const income = categories.find(row => row.type === 'income' && row.name === 'Trabajo');
    check(expense && income && categories.length === 10, 'GLOBAL_CATEGORIES_MISSING');
    const seeds = [
      [a, aId, income.id, 'income', '50.00', '2026-11-01T15:00:00.123456Z', 'Histórico ficticio'],
      [a, aId, income.id, 'income', '100.10', '2026-12-01T15:00:00.123456Z', 'Ingreso ficticio'],
      [a, aId, expense.id, 'expense', '20.05', '2026-12-02T15:00:00.123456Z', '=1+1, "ficticio"\r\nEducación 🌿'],
      [b, bId, income.id, 'income', '999.00', '2026-12-01T15:00:00.123456Z', 'Exclusivo usuario B ficticio'],
    ];
    for (const [token, user_id, category_id, type, amount, occurred_at, description] of seeds) {
      const response = await http('POST', '/transactions', { category_id, type, amount, occurred_at, description }, token, randomUUID());
      check(response.status === 201, 'SYNTHETIC_MOVEMENT_CREATE_FAILED');
      movements.push({ id: response.body.data.id, user_id, category_id, type, amount, occurred_at, description });
    }
    const query = `/reports/transactions.csv?from=2026-12-01&to=2027-01-01&type=expense&category_id=${expense.id}`;
    expectedCsv = transactionsCsvHeader + movementCsvLine({ ...movements[2], category_name: expense.name });
    const csv = await http('GET', query, undefined, a);
    check(csv.status === 200 && csv.text === expectedCsv, 'HOST_CSV_SERIALIZER_MISMATCH');
    check((await http('GET', query, undefined, b)).text === transactionsCsvHeader, 'B_CSV_CONTAINS_A_DATA');
    for (const endpoint of ['/dashboard?month=2026-12', '/reports/summary?from=2026-12-01&to=2027-01-01', query])
      check((await http('GET', endpoint)).status === 401, 'ANONYMOUS_REPORTS_ALLOWED');
    done('four_real_API_fixtures_A_B_anonymous_and_exact_CSV_serialization');
    await device(['reverse', '--no-rebind', 'tcp:3443', 'tcp:3443']); mapped = true;
    await privateFixture({ email: emails[0], password, expense_category: expense.id, csv_sha256: digest(expectedCsv) });
    report.stage = 'android'; await instrument();
    check(report.phone_real_login_verified && report.phone_logout_seen_by_real_server && report.real_csv_server_request_verified,
      'ANDROID_REAL_REQUESTS_NOT_OBSERVED');
    done('real_Android_Angular_HTTPS_Postgres_reports_and_CSV_native_picker_cancel_logout');
    const dashboard = (await http('GET', '/dashboard?month=2026-12', undefined, a)).body.data;
    check(dashboard.balance.amount === '130.05' && dashboard.totals.net === '80.05', 'FINAL_A_TOTALS_CHANGED');
    check((await http('GET', '/dashboard?month=2026-12', undefined, b)).body.data.balance.amount === '999.00', 'FINAL_B_CHANGED');
    check((await scope.client.query('SELECT count(*)::int AS n FROM fincontrol.sessions WHERE revoked_at IS NOT NULL')).rows[0]?.n === 1,
      'REAL_PHONE_SESSION_NOT_REVOKED');
    check(!logs.some(line => line.includes(password) || emails.some(email => line.includes(email))
      || [...tokens.keys()].some(token => line.includes(token))), 'LOG_SECRETS_FOUND');
    done('unchanged_A_B_totals_real_session_revocation_and_safe_logs');
    await app.close(); app = undefined; database = undefined; report.api_closed = true;
    await device(['reverse', '--remove', 'tcp:3443']); mapped = false; report.reverse_removed = true;
    safeSnapshot = await scope.snapshot(); report.stage = 'own-cleanup';
    await scope.removeOwn(validateFixtures); done('locked_exact_own_fixtures_history_tokens_snapshot_cleanup_test_empty');
    await freePort(); report.stage = 'completed'; report.status = 'EN_REVISION';
  } catch (error) {
    report.status = 'BLOQUEADA';
    report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'MOBILE_REPORTS_FAILED';
    if (/^[0-9A-Z]{5}$/.test(error?.code ?? '')) report.sqlstate = error.code;
    process.exitCode = 1;
  } finally {
    if (child && child.exitCode === null) child.kill();
    if (app) await app.close().then(() => { report.api_closed = true; }).catch(() => { report.api_close_failed = true; });
    else if (database) await database.close().catch(() => { report.database_close_failed = true; });
    if (mapped) await device(['reverse', '--remove', 'tcp:3443']).then(() => { report.reverse_removed = true; })
      .catch(() => { report.reverse_remove_failed = true; });
    for (const name of fixtures) await device(['shell', 'run-as', 'ec.fincontrol.app', 'rm', '-f', `files/${name}`])
      .catch(() => { report.private_fixture_remove_failed = true; });
    report.private_synthetic_fixtures_removed = fixtures.size > 0 && !report.private_fixture_remove_failed;
    await scope.close();
    report.checked_at = new Date().toISOString();
    writeFileSync(new URL(`docs/test-results/phase-09-mobile-reports-network-${id}.json`, root), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    console.log(`Reportes Android HTTPS: ${report.status}; etapa ${report.stage}; informe phase-09-mobile-reports-network-${id}.json. Sin reintento/retiradaSQL tras fallo.`);
  }
  return report;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await runMobileReports();
