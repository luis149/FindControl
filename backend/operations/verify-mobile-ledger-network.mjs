// DEC046: Android Angular/fetch -> HTTPS real -> PostgreSQL SOLO test.
// Sin .env de desarrollo, MainActivity, sesión habitual o mocks de API.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID, randomBytes } from 'node:crypto';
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
import { createOperationalLog } from '../dist/shared/operational-log.js';
import { MobileLedgerScope, trialTables, check, same, digest } from './mobile-ledger-scope.mjs';

const root = new URL('../../', import.meta.url);
export function requireMobileLedgerAuthorization(args, platform) {
  check(platform === 'win32' && args.length === 1 && args[0] === '--confirm-test-mobile-ledger-https-own-cleanup',
    'EXPLICIT_MOBILE_LEDGER_AUTHORIZATION_REQUIRED');
}
export async function runMobileLedger(args = process.argv.slice(2), platform = process.platform) {
  const id = randomUUID(), password = randomBytes(32).toString('base64url');
  const emails = [`network-a-${id}@example.test`, `network-b-${id}@example.test`];
  const report = { phase: 7, decision: 'DEC-046', trial: id, status: 'EN_PROGRESO', stage: 'preflight',
    database: 'fincontrol_test', physical_android: true, real_https: true, real_postgres: true,
    api_mocked: false, native_session_used: false, production_MainActivity_opened: false,
    development_accessed: false, owner_account_modified: false, credentials_modified: false,
    migration_committed: false, own_objects_removed: false, failure_preserves_sql_state: true, checks: [] };
  const scope = new MobileLedgerScope(report), logs = [], keys = new Set(), hashes = new Set();
  const createdMovements = new Set(), deletedMovements = new Set(), createdCategories = new Set(), deletedCategories = new Set();
  const audit = [];
  const adb = path.join(homedir(), 'AppData/Local/Android/Sdk/platform-tools/adb.exe'), run = promisify(execFile);
  const fixture = `ledger-network-${id}.json`;
  let serial, app, database, mapped = false, fixtureOwned = false, child, ca, aId, bId, lostKey, lostReplay = false;
  const done = code => report.checks.push(code);
  async function device(args) {
    try {
      return (await run(adb, [...(serial ? ['-s', serial] : []), ...args],
        { timeout: 15000, maxBuffer: 1024 * 1024, windowsHide: true })).stdout;
    } catch { throw Error('DEVICE_COMMAND_FAILED'); }
  }
  async function freePort() {
    const server = createServer();
    await new Promise((resolve, reject) => {
      server.once('error', () => reject(Error('HTTPS_PORT_BUSY')));
      server.listen(3443, '127.0.0.1', () => server.close(error => error ? reject(Error('HTTPS_PORT_CHECK_FAILED')) : resolve()));
    });
  }
  function http(method, endpoint, body, token, key) {
    return new Promise((resolve, reject) => {
      const req = request({ hostname: '127.0.0.1', servername: 'localhost', port: 3443, method,
        path: `/v1${endpoint}`, ca, timeout: 10000,
        headers: { ...(body ? { 'content-type': 'application/json' } : {}),
          ...(token ? { authorization: `Bearer ${token}` } : {}), ...(key ? { 'idempotency-key': key } : {}) } }, res => {
        const chunks = []; let bytes = 0;
        res.on('data', part => { bytes += part.length; if (bytes > 65536) req.destroy(); else chunks.push(part); });
        res.on('end', () => {
          try {
            const raw = Buffer.concat(chunks).toString('utf8');
            resolve({ status: res.statusCode, data: raw ? JSON.parse(raw).data : undefined });
          } catch { reject(Error('INVALID_HTTPS_JSON')); }
        });
      });
      req.on('timeout', () => req.destroy()); req.on('error', () => reject(Error('HTTPS_REQUEST_FAILED')));
      req.end(body ? JSON.stringify(body) : undefined);
    });
  }
  async function privateInput(value) {
    child = spawn(adb, ['-s', serial, 'shell', `run-as ec.fincontrol.app sh -c 'umask 077; set -C; cat > files/${fixture}'`],
      { stdio: ['pipe', 'ignore', 'ignore'], shell: false, windowsHide: true });
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => { child.kill(); reject(Error('FIXTURE_WRITE_TIMEOUT')); }, 15000);
      child.on('error', () => { clearTimeout(timer); reject(Error('FIXTURE_WRITE_FAILED')); });
      child.on('exit', code => { clearTimeout(timer); code === 0 ? resolve() : reject(Error('FIXTURE_WRITE_FAILED')); });
      child.stdin.on('error', () => {}); child.stdin.end(value);
    });
  }
  async function instrument() {
    return new Promise((resolve, reject) => {
      child = spawn(adb, ['-s', serial, 'shell', 'am', 'instrument', '-w', '-r', '-e', 'class',
        'ec.fincontrol.app.LedgerNetworkInstrumentedTest', '-e', 'trial', id,
        'ec.fincontrol.app.test/androidx.test.runner.AndroidJUnitRunner'],
      { stdio: ['ignore', 'pipe', 'pipe'], shell: false, windowsHide: true });
      let output = '', bytes = 0;
      const timeout = setTimeout(() => { child.kill(); reject(Error('INSTRUMENT_TIMEOUT')); }, 240000);
      for (const stream of [child.stdout, child.stderr]) stream.on('data', part => {
        bytes += part.length;
        if (bytes <= 1024 * 1024) output += part.toString('utf8'); else child.kill();
      });
      child.on('error', () => { clearTimeout(timeout); reject(Error('INSTRUMENT_START_FAILED')); });
      child.on('exit', code => {
        clearTimeout(timeout);
        report.android_diagnostic = [...new Set(output.match(/(?:LEDGER_NET_|MOCK_TRANSPORT_|FIXTURE_|INCOME_FILTER_|REASSIGNMENT_)[A-Za-z_]+/g) ?? [])];
        report.android_failure_locations = [...new Set(output.match(/LedgerNetworkInstrumentedTest\.java:\d+/g) ?? [])];
        report.android_seconds = Number(output.match(/Time:\s*([\d.]+)/)?.[1] ?? 0);
        report.android_replay_mode = output.includes('LEDGER_NET_RETRY_EXPLICIT') ? 'explicit_ui'
          : output.includes('LEDGER_NET_RETRY_BROWSER') ? 'browser_transparent_candidate_requires_host_replay_check' : 'not_observed';
        if (code === 0 && bytes <= 1024 * 1024 && output.includes('OK (1 test)') && !output.includes('FAILURES')) resolve();
        else reject(Error('PHYSICAL_FINANCIAL_TEST_FAILED'));
      });
    });
  }
  async function validateFixtures() {
    const expected = { users: 2, profiles: 2, preferences: 2, sessions: 3, access_tokens: 3, refresh_tokens: 3,
      categories: 10, transactions: 2, idempotency_operations: 8 };
    for (const table of trialTables) {
      const result = await scope.client.query(`SELECT count(*)::int AS n FROM fincontrol.${table}`);
      check(result.rows[0]?.n === (expected[table] ?? 0), 'UNEXPECTED_COUNTS_REFUSE_CLEANUP');
      if (!['categories', 'users'].includes(table) && (expected[table] ?? 0) > 0) {
        check((await scope.client.query(`SELECT count(*)=0 AS ok FROM fincontrol.${table} WHERE user_id<>ALL($1::uuid[])`,
          [[aId, bId]])).rows[0]?.ok, 'UNEXPECTED_OWNER_REFUSE_CLEANUP');
      }
    }
    const users = await scope.client.query('SELECT id,email_normalized FROM fincontrol.users ORDER BY email_normalized');
    same(users.rows.map(row => row.email_normalized), [...emails].sort(), 'UNEXPECTED_USERS');
    same(users.rows.map(row => row.id).sort(), [aId, bId].sort(), 'UNEXPECTED_USER_IDS');
    const movements = await scope.client.query('SELECT id FROM fincontrol.transactions ORDER BY id');
    same(movements.rows.map(row => row.id), [...createdMovements].filter(id => !deletedMovements.has(id)).sort(), 'UNEXPECTED_MOVEMENT_IDS');
    const history = await scope.client.query('SELECT operation_id FROM fincontrol.idempotency_operations ORDER BY operation_id');
    same(history.rows.map(row => row.operation_id), [...keys].sort(), 'UNEXPECTED_HISTORY_KEYS');
    const tokens = await scope.client.query('SELECT token_hash FROM fincontrol.access_tokens UNION SELECT token_hash FROM fincontrol.refresh_tokens');
    same(tokens.rows.map(row => row.token_hash).sort(), [...hashes].sort(), 'UNEXPECTED_SESSION_TOKENS');
    check((await scope.client.query('SELECT count(*)=0 AS ok FROM fincontrol.categories WHERE user_id IS NOT NULL')).rows[0]?.ok, 'UNEXPECTED_PRIVATE_CATEGORIES');
  }
  try {
    requireMobileLedgerAuthorization(args, platform);
    const devices = (await device(['devices'])).split(/\r?\n/).map(line => line.match(/^(\S+)\s+device$/)?.[1]).filter(Boolean);
    check(devices.length === 1, 'EXACTLY_ONE_AUTHORIZED_PHONE_REQUIRED'); serial = devices[0];
    check((await device(['shell', 'dumpsys', 'power'])).includes('mWakefulness=Awake')
      && /\bshowing=false/.test(await device(['shell', 'dumpsys', 'window', 'policy'])), 'PHONE_AWAKE_UNLOCKED_REQUIRED');
    check(!(await device(['reverse', '--list'])).includes('tcp:3443'), 'EXISTING_REVERSE_REFUSE_OVERRIDE');
    await device(['shell', `run-as ec.fincontrol.app sh -c 'test ! -e files/${fixture}'`]);
    await freePort(); done('phone_unlocked_no_mapping_fixture_or_listener_collision');
    ca = readFileSync(new URL('backend/storage/phase04-prepared/ca.crt', root));
    const tls = { cert: readFileSync(new URL('backend/storage/phase04-prepared/server.pem', root)),
      key: readFileSync(new URL('backend/storage/phase04-prepared/server.key', root)) };
    await scope.open(); done('test_empty_identity_markers_limited_roles_exclusive');
    report.stage = 'migration'; await scope.migrate();
    database = new PostgresDatabase(scope.appConfig());
    check(await database.ready(), 'LIMITED_APP_ROLE_NOT_READY');
    check((await database.pool.query(`SELECT NOT has_database_privilege(current_database(),'CREATE')
      AND NOT has_database_privilege(current_database(),'TEMP') AND NOT pg_has_role(current_user,'fincontrol_test_migrator','MEMBER')
      AND (SELECT NOT has_table_privilege(c.oid,'INSERT,UPDATE,DELETE') FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname='public' AND c.relname='fincontrol_migrations') AS ok`)).rows[0]?.ok, 'APP_ROLE_PRIVILEGES_INVALID');
    const auth = await AuthService.create(new PostgresAuthRepository(database.pool));
    app = await createApp({ database, auth, ledger: new PostgresLedgerRepository(database.pool), origins: ['https://localhost'],
      log: createOperationalLog(line => logs.push(line)) }, tls);
    app.addHook('onSend', async (req, reply, payload) => {
      const endpoint = req.url.split('?')[0], ok = reply.statusCode >= 200 && reply.statusCode < 300;
      if (endpoint === '/v1/auth/login' && ok && typeof payload === 'string') {
        const pair = JSON.parse(payload).data;
        hashes.add(digest(pair.access_token)); hashes.add(digest(pair.refresh_token));
      }
      if (!ok || !['POST', 'PATCH', 'DELETE'].includes(req.method) || !/^\/v1\/(categories|transactions)/.test(endpoint)) return payload;
      const key = req.headers['idempotency-key'];
      if (typeof key === 'string') keys.add(key);
      const data = typeof payload === 'string' && payload ? JSON.parse(payload).data : undefined;
      if (endpoint === '/v1/transactions' && req.method === 'POST') createdMovements.add(data.id);
      if (/^\/v1\/transactions\//.test(endpoint) && req.method === 'DELETE') deletedMovements.add(endpoint.split('/')[3]);
      if (endpoint === '/v1/categories' && req.method === 'POST') createdCategories.add(data.id);
      if (/^\/v1\/categories\//.test(endpoint) && (req.method === 'DELETE' || endpoint.endsWith('/reassign'))) deletedCategories.add(endpoint.split('/')[3]);
      if (aId) {
        const totals = await scope.client.query(`SELECT
          coalesce(sum(amount) FILTER(WHERE type='income'),0.00::numeric)::text AS income,
          coalesce(sum(amount) FILTER(WHERE type='expense'),0.00::numeric)::text AS expense,
          coalesce(sum(CASE WHEN type='income' THEN amount ELSE -amount END),0.00::numeric)::text AS balance
          FROM fincontrol.transactions WHERE user_id=$1`, [aId]);
        audit.push({ method: req.method, resource: endpoint.includes('/transactions') ? 'transactions' : 'categories', ...totals.rows[0] });
      }
      if (lostKey && lostKey === key) lostReplay = true;
      if (!lostKey && endpoint === '/v1/transactions' && req.method === 'POST' && req.body?.description === 'Comida ensayo real') {
        // El repositorio ya hizo COMMIT antes de onSend. Solo el servidor de este
        // ensayo destruye esta respuesta; no modifica el código financiero.
        lostKey = key; report.real_response_destroyed_after_commit = true;
        reply.raw.destroy();
      }
      return payload;
    });
    report.stage = 'https';
    await app.listen({ host: '127.0.0.1', port: 3443 });
    check((await http('GET', '/health/ready')).status === 200, 'HTTPS_POSTGRES_READINESS_FAILED');
    done('real_https_ca_hostname_validation_and_limited_postgres_ready');
    const pairs = [];
    for (const [index, email] of emails.entries()) {
      check((await http('POST', '/auth/register', { email, password, name: index === 0 ? 'Ensayo red A' : 'Ensayo red B' })).status === 202, 'REGISTER_FAILED');
      const login = await http('POST', '/auth/login', { email, password }); check(login.status === 200, 'OPERATOR_LOGIN_FAILED'); pairs.push(login.data);
    }
    report.synthetic_users_committed = true;
    const profileA = await http('GET', '/me', undefined, pairs[0].access_token), profileB = await http('GET', '/me', undefined, pairs[1].access_token);
    check(profileA.status === 200 && profileB.status === 200, 'PROFILES_FAILED'); aId = profileA.data.id; bId = profileB.data.id;
    const categories = await http('GET', '/categories', undefined, pairs[0].access_token);
    check(categories.status === 200 && categories.data.length === 10, 'INITIAL_CATEGORIES_FAILED');
    const incomeCategory = categories.data.find(row => row.type === 'income' && row.name === 'Trabajo')?.id;
    const expenseCategory = categories.data.find(row => row.type === 'expense' && row.name === 'Alimentación')?.id;
    check(incomeCategory && expenseCategory, 'REQUIRED_GLOBAL_CATEGORIES_MISSING');
    const bMovement = await http('POST', '/transactions', { type: 'expense', amount: '7.00', category_id: expenseCategory,
      occurred_at: '2026-11-26T09:30:00-05:00', description: 'Gasto privado ensayo B' }, pairs[1].access_token, randomUUID());
    check(bMovement.status === 201, 'B_MOVEMENT_FAILED');
    check((await http('GET', '/transactions')).status === 401
      && (await http('GET', `/transactions/${bMovement.data.id}`, undefined, pairs[0].access_token)).status === 404, 'INITIAL_AUTHORIZATION_FAILED');
    done('HTTPS_A_B_anonymous_isolation_and_global_categories');
    await device(['reverse', 'tcp:3443', 'tcp:3443']); mapped = true;
    fixtureOwned = true;
    await privateInput(JSON.stringify({ email: emails[0], password, income_category: incomeCategory, expense_category: expenseCategory }));
    report.stage = 'android-financial-ui'; await instrument();
    check(lostKey && lostReplay && report.real_response_destroyed_after_commit, 'REAL_RESPONSE_LOSS_REPLAY_NOT_OBSERVED');
    check(createdMovements.size === 4 && deletedMovements.size === 2 && keys.size === 8, 'DUPLICATE_OR_UNEXPECTED_FINANCIAL_WRITES');
    check(createdCategories.size === 2 && deletedCategories.size === 2, 'CATEGORY_CRUD_REASSIGNMENT_INCOMPLETE');
    check(['80.05', '70.00', '68.99', '100.10'].every(balance => audit.some(state => state.balance === balance)), 'EXACT_BALANCE_SEQUENCE_MISSING');
    report.balance_audit = audit;
    done('physical_Angular_native_fetch_forms_real_HTTPS_Postgres_passed');
    done('real_response_loss_after_COMMIT_same_key_replay_no_duplicate');
    done('CRUD_edit_delete_filters_category_create_rename_reassign_delete');
    done('Postgres_exact_balance_sequence_80_05_70_00_68_99_100_10');
    const aRows = await http('GET', '/transactions', undefined, pairs[0].access_token), bRows = await http('GET', '/transactions', undefined, pairs[1].access_token);
    check(aRows.status === 200 && aRows.data.length === 1 && aRows.data[0].type === 'income' && aRows.data[0].amount === '100.10'
      && aRows.data[0].description === 'Ingreso ensayo real', 'FINAL_A_ROWS_MISMATCH');
    check(bRows.status === 200 && bRows.data.length === 1 && bRows.data[0].id === bMovement.data.id && bRows.data[0].amount === '7.00',
      'B_DATA_CHANGED');
    check((await http('GET', `/transactions/${aRows.data[0].id}`, undefined, pairs[1].access_token)).status === 404, 'FINAL_CROSS_ACCESS_ALLOWED');
    const finalCategories = await http('GET', '/categories', undefined, pairs[0].access_token);
    check(finalCategories.status === 200 && finalCategories.data.length === 10 && finalCategories.data.every(row => row.is_global), 'CATEGORY_FINAL_STATE_MISMATCH');
    check(!logs.some(line => line.includes(password) || emails.some(email => line.includes(email))
      || pairs.some(pair => line.includes(pair.access_token) || line.includes(pair.refresh_token))), 'LOG_SECRETS_FOUND');
    done('final_HTTPS_A_B_state_isolated_categories_clean_logs_no_secrets');
    await app.close(); app = undefined; database = undefined; report.api_closed = true;
    await device(['reverse', '--remove', 'tcp:3443']); mapped = false; report.reverse_removed = true;
    report.stage = 'authorized-own-cleanup'; await scope.removeOwn(validateFixtures);
    done('locked_exact_fixture_IDs_counts_owners_history_tokens_seeds_inventory_own_cleanup_test_empty');
    await freePort(); done('temporary_HTTPS_listener_absent_after_shutdown');
    report.status = 'EN_REVISION'; report.stage = 'completed';
  } catch (error) {
    report.status = 'BLOQUEADA';
    report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'MOBILE_LEDGER_NETWORK_FAILED';
    if (/^[0-9A-Z]{5}$/.test(error?.code ?? '')) report.sqlstate = error.code;
    process.exitCode = 1;
  } finally {
    report.balance_audit = audit;
    report.same_key_replay_observed = lostReplay;
    report.observed_unique_keys = keys.size;
    report.observed_unique_movement_creates = createdMovements.size;
    report.observed_unique_movement_deletes = deletedMovements.size;
    if (child && child.exitCode === null) child.kill();
    if (app) await app.close().then(() => { report.api_closed = true; }).catch(() => { report.api_close_failed = true; });
    else if (database) await database.close().catch(() => { report.database_close_failed = true; });
    if (mapped) await device(['reverse', '--remove', 'tcp:3443']).then(() => { report.reverse_removed = true; })
      .catch(() => { report.reverse_remove_failed = true; });
    if (fixtureOwned) await device(['shell', 'run-as', 'ec.fincontrol.app', 'rm', '-f', `files/${fixture}`])
      .then(() => { report.private_synthetic_fixture_removed = true; }).catch(() => { report.fixture_remove_failed = true; });
    await scope.close();
    report.checked_at = new Date().toISOString();
    const name = `phase-07-mobile-network-${id}.json`;
    writeFileSync(new URL(`docs/test-results/${name}`, root), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    console.log(`Android HTTPS ledger: ${report.status}; etapa: ${report.stage}; informe: ${name}. Sin reintento ni retiradaSQL tras fallo.`);
  }
  return report;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await runMobileLedger();
