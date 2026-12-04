// DEC-057: ensayo NUEVO Android -> HTTPS -> PostgreSQL test; no repetición de DEC-053.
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
import { PostgresPlanningRepository } from '../dist/modules/planning/repository.js';
import { operationFingerprint } from '../dist/modules/ledger/operation-fingerprint.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';
import { PlanningTrialScope, tables, check, same, digest } from './planning-trial-scope.mjs';

const root = new URL('../../', import.meta.url);
export function requireMobilePlanningAuthorization(args, platform) {
  check(platform === 'win32' && args.length === 1 && args[0] === '--confirm-test-mobile-planning-human-own-cleanup',
    'EXPLICIT_MOBILE_PLANNING_AUTHORIZATION_REQUIRED');
}
export function requireNoActiveInstrumentation(output) {
  check(typeof output === 'string' && /^ACTIVITY MANAGER\b/m.test(output)
    && !/Unknown command:|Bad activity command/m.test(output), 'INVALID_ACTIVITY_DIAGNOSTIC');
  // mFinished=false también aparece en actividades normales; no basta por sí solo.
  check(!/ActiveInstrumentation\{/.test(output), 'OTHER_INSTRUMENTATION_ACTIVE');
}
export async function runMobilePlanning(args = process.argv.slice(2), platform = process.platform) {
  const id = randomUUID(), password = randomBytes(32).toString('base64url');
  const emails = ['a', 'b'].map(value => `mobile-planning-${value}-${id}@example.test`);
  const report = { id, phase: 8, decision: 'DEC-057', database: 'fincontrol_test', status: 'EN_PROGRESO',
    stage: 'preflight', real_https: true, real_postgres: true, api_mocked: false,
    session_storage: 'explicit_debug_RAM_double_no_SessionVault', native_alerts: 'real_BudgetAlertsPlugin',
    development_accessed: false, owner_account_modified: false, permissions_granted_by_agent: false,
    migration_committed: false, own_objects_removed: false, failure_preserves_sql_state: true, checks: [] };
  const scope = new PlanningTrialScope(report), run = promisify(execFile);
  const adb = path.join(homedir(), 'AppData/Local/Android/Sdk/platform-tools/adb.exe');
  const fixture = `planning-network-${id}.json`, eventsFixture = `planning-events-${id}.json`;
  const fixtureOwned = new Set(), logs = [], tokens = new Map(), tokenHashes = new Set(), history = new Map();
  let serial, app, database, ca, mapped = false, child, aId, bId, lostKey, replay = false, eventsWritten = false;
  let safeSnapshot;
  const done = code => report.checks.push(code);
  async function device(args) {
    try { return (await run(adb, [...(serial ? ['-s', serial] : []), ...args],
      { timeout: 15000, maxBuffer: 1024 * 1024, windowsHide: true })).stdout; }
    catch { throw Error('DEVICE_COMMAND_FAILED'); }
  }
  async function freePort() {
    const server = createServer();
    await new Promise((resolve, reject) => {
      server.once('error', () => reject(Error('HTTPS_PORT_BUSY')));
      server.listen(3443, '127.0.0.1', () => server.close(error => error ? reject(Error('HTTPS_PORT_CHECK_FAILED')) : resolve()));
    });
  }
  function http(method, endpoint, body, token) {
    return new Promise((resolve, reject) => {
      const req = request({ hostname: '127.0.0.1', servername: 'localhost', port: 3443,
        path: `/v1${endpoint}`, method, ca, timeout: 10000, headers: {
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
          ...(token ? { authorization: `Bearer ${token}` } : {}) } }, res => {
        const chunks = []; let bytes = 0;
        res.on('data', part => { bytes += part.length; if (bytes > 131072) req.destroy(); else chunks.push(part); });
        res.on('end', () => {
          try {
            const text = Buffer.concat(chunks).toString('utf8');
            resolve({ status: res.statusCode, body: text ? JSON.parse(text) : null });
          } catch { reject(Error('INVALID_HTTPS_RESPONSE')); }
        });
        res.on('error', () => reject(Error('HTTPS_RESPONSE_INTERRUPTED')));
      });
      req.on('error', () => reject(Error('HTTPS_REQUEST_FAILED'))); req.on('timeout', () => req.destroy());
      req.end(body === undefined ? undefined : JSON.stringify(body));
    });
  }
  async function privateInput(name, value) {
    check([fixture, eventsFixture].includes(name), 'UNSAFE_INTERNAL_FIXTURE_NAME');
    await device(['shell', `run-as ec.fincontrol.app sh -c 'test ! -e files/${name}'`]);
    const writer = spawn(adb, ['-s', serial, 'shell', `run-as ec.fincontrol.app sh -c 'umask 077; set -C; cat > files/${name}'`],
      { stdio: ['pipe', 'ignore', 'ignore'], shell: false, windowsHide: true });
    fixtureOwned.add(name);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => { writer.kill(); reject(Error('PRIVATE_FIXTURE_WRITE_TIMEOUT')); }, 15000);
      writer.on('error', () => { clearTimeout(timer); reject(Error('PRIVATE_FIXTURE_WRITE_FAILED')); });
      writer.on('exit', code => { clearTimeout(timer); code === 0 ? resolve() : reject(Error('PRIVATE_FIXTURE_WRITE_FAILED')); });
      writer.stdin.on('error', () => {}); writer.stdin.end(JSON.stringify(value));
    });
  }
  async function instrument() {
    return await new Promise((resolve, reject) => {
      child = spawn(adb, ['-s', serial, 'shell', 'am', 'instrument', '-w', '-r',
        '-e', 'class', 'ec.fincontrol.app.PlanningNetworkInstrumentedTest',
        '-e', 'manualPlanningReview', 'true', '-e', 'trial', id,
        'ec.fincontrol.app.test/androidx.test.runner.AndroidJUnitRunner'],
      { stdio: ['ignore', 'pipe', 'pipe'], shell: false, windowsHide: true });
      let output = '', waiting = false;
      const timer = setTimeout(() => { child.kill(); reject(Error('ANDROID_REVIEW_TIMEOUT')); }, 930000);
      const collect = chunk => {
        output += chunk.toString('utf8');
        if (output.length > 1024 * 1024) { child.kill(); return; }
        if (!waiting && output.includes('WAITING_FOR_HUMAN_PLANNING_REVIEW')) {
          waiting = true;
          writeFileSync(new URL(`docs/test-results/phase-08-mobile-planning-waiting-${id}.json`, root),
            JSON.stringify({ id, stage: 'WAITING_FOR_HUMAN_PLANNING_REVIEW', manual_minutes: 10,
              instruction: 'Meta Estudios ficticios WiFi: aportar USD10 y terminar revisión; no otros movimientos.' }, null, 2) + '\n', { flag: 'wx' });
          console.log('WAITING_FOR_HUMAN_PLANNING_REVIEW: en Metas aporta USD10 a Estudios ficticios WiFi; verifica USD240/120%; pulsa Terminar revisión de prueba.');
        }
      };
      child.stdout.on('data', collect); child.stderr.on('data', collect);
      child.on('error', () => { clearTimeout(timer); reject(Error('ANDROID_REVIEW_START_FAILED')); });
      child.on('exit', code => {
        clearTimeout(timer);
        // No guardar credenciales ni volcados de pantalla. Solo evidencia del runner JUnit.
        report.android_diagnostic = [...new Set(output.match(/(?:PLANNING_NET_|PRIVATE_FIXTURE_|OWN_|HUMAN_|NATIVE_|REAL_SESSION_)[A-Z_]+/g) ?? [])];
        report.android_failure_locations = [...new Set(output.match(/PlanningNetworkInstrumentedTest\.java:\d+/g) ?? [])];
        report.android_seconds = Number(output.match(/Time:\s*([\d.]+)/)?.[1] ?? 0);
        for (const key of ['planning_angular_https_postgres_ui_passed', 'planning_angular_native_alerts_passed',
          'human_review_finished', 'own_native_cleanup_verified']) {
          report[key] = new RegExp(`INSTRUMENTATION_RESULT: ${key}=true`).test(output);
        }
        report.android_junit_passed = code === 0 && /OK \(1 test\)/.test(output) && !/FAILURES|Process crashed|INSTRUMENTATION_FAILED/.test(output);
        if (report.android_junit_passed && report.own_native_cleanup_verified) resolve();
        else reject(Error('PHYSICAL_PLANNING_TEST_FAILED'));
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
      const where = table === 'categories' ? 'WHERE user_id IS NOT NULL AND user_id<>ALL($1::uuid[])'
        : 'WHERE user_id<>ALL($1::uuid[])';
      check((await scope.client.query(`SELECT count(*)=0 AS ok FROM fincontrol.${table} ${where}`, [[aId, bId]])).rows[0]?.ok,
        'FOREIGN_OWNER_REFUSE_CLEANUP');
    }
    const expected = { users: 2, profiles: 2, preferences: 2, sessions: 3, access_tokens: 3, refresh_tokens: 3,
      categories: 10, budgets: 1, goals: 1, goal_entries: 4, transactions: 2, notifications: 2, idempotency_operations: 9 };
    for (const table of tables) {
      check((await scope.client.query(`SELECT count(*)::int AS n FROM fincontrol.${table}`)).rows[0]?.n === (expected[table] ?? 0),
        'UNEXPECTED_FIXTURE_COUNT_REFUSE_CLEANUP');
    }
    const actualHistory = await scope.client.query(`SELECT user_id,operation_id,request_hash,response_status,response_body
      FROM fincontrol.idempotency_operations ORDER BY user_id,operation_id`);
    same(actualHistory.rows, [...history.values()].sort((a, b) => a.user_id.localeCompare(b.user_id) || a.operation_id.localeCompare(b.operation_id)),
      'UNEXPECTED_HISTORY_REFUSE_CLEANUP');
    const actualTokens = await scope.client.query('SELECT token_hash FROM fincontrol.access_tokens UNION SELECT token_hash FROM fincontrol.refresh_tokens');
    same(actualTokens.rows.map(row => row.token_hash).sort(), [...tokenHashes].sort(), 'UNEXPECTED_TOKENS_REFUSE_CLEANUP');
  }
  try {
    requireMobilePlanningAuthorization(args, platform);
    console.log(`Ensayo móvil planificación ${id}: preparación aislada; todavía sin resultado.`);
    const devices = (await device(['devices'])).split(/\r?\n/).map(line => line.match(/^(\S+)\s+device$/)?.[1]).filter(Boolean);
    check(devices.length === 1, 'EXACTLY_ONE_AUTHORIZED_DEVICE_REQUIRED'); serial = devices[0];
    check((await device(['shell', 'dumpsys', 'power'])).includes('mWakefulness=Awake')
      && /\bshowing=false/.test(await device(['shell', 'dumpsys', 'window', 'policy'])), 'PHONE_AWAKE_UNLOCKED_REQUIRED');
    requireNoActiveInstrumentation(await device(['shell', 'dumpsys', 'activity']));
    check(/android\.permission\.POST_NOTIFICATIONS: granted=true/.test(
      await device(['shell', 'dumpsys', 'package', 'ec.fincontrol.app'])), 'HUMAN_NOTIFICATION_PERMISSION_REQUIRED');
    check(!(await device(['reverse', '--list'])).includes('tcp:3443'), 'EXISTING_REVERSE_REFUSE_OVERRIDE');
    await freePort();
    for (const name of [fixture, eventsFixture]) await device(['shell', `run-as ec.fincontrol.app sh -c 'test ! -e files/${name}'`]);
    done('phone_ready_no_existing_instrumentation_mapping_listener_or_private_fixtures');
    ca = readFileSync(new URL('backend/storage/phase04-prepared/ca.crt', root));
    const tls = { cert: readFileSync(new URL('backend/storage/phase04-prepared/server.pem', root)),
      key: readFileSync(new URL('backend/storage/phase04-prepared/server.key', root)) };
    await scope.open(); done('empty_test_markers_limited_roles_exclusive');
    report.stage = 'migration'; await scope.migrate();
    database = new PostgresDatabase(scope.appConfig()); check(await database.ready(), 'APP_ROLE_NOT_READY');
    check((await database.pool.query(`SELECT NOT has_database_privilege(current_user,'fincontrol_dev','CONNECT')
      AND NOT pg_has_role(current_user,'fincontrol_test_migrator','MEMBER')
      AND (SELECT NOT has_table_privilege(c.oid,'INSERT,UPDATE,DELETE') FROM pg_class c
        JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname='fincontrol_migrations') AS ok`))
      .rows[0]?.ok, 'LIMITED_ROLE_ISOLATION_FAILED');
    const auth = await AuthService.create(new PostgresAuthRepository(database.pool));
    app = await createApp({ database, auth, ledger: new PostgresLedgerRepository(database.pool),
      planning: new PostgresPlanningRepository(database.pool), origins: ['https://localhost'],
      log: createOperationalLog(line => logs.push(line)) }, tls);
    app.addHook('onSend', async (req, reply, payload) => {
      if (reply.statusCode < 200 || reply.statusCode >= 300 || typeof payload !== 'string' || !payload) return payload;
      const endpoint = req.url.split('?')[0], parsed = JSON.parse(payload);
      if (endpoint === '/v1/auth/login') {
        const pair = parsed.data;
        tokens.set(pair.access_token, req.body.email);
        tokenHashes.add(digest(pair.access_token)); tokenHashes.add(digest(pair.refresh_token));
      }
      const email = tokens.get(req.headers.authorization?.replace(/^Bearer /, ''));
      if (endpoint === '/v1/notifications' && req.method === 'GET' && email === emails[0] && parsed.data.length === 2 && !eventsWritten) {
        // La instrumentación recibe los UUID REALES propios antes de activar avisos.
        check(parsed.data.every(row => row.user_id === undefined || row.user_id === aId), 'FOREIGN_ALERT_IN_RESPONSE');
        await privateInput(eventsFixture, { events: parsed.data.map(row => row.id) }); eventsWritten = true;
      }
      const key = req.headers['idempotency-key'];
      if (typeof key === 'string' && ['POST', 'PATCH', 'DELETE'].includes(req.method)) {
        check(email === emails[0], 'UNTRACKED_FINANCIAL_WRITER');
        const value = { user_id: aId, operation_id: key,
          request_hash: operationFingerprint(req.method, endpoint, req.body ?? null),
          response_status: reply.statusCode, response_body: parsed };
        if (history.has(key)) same(history.get(key), value, 'REPLAY_CHANGED_RESULT');
        else history.set(key, value);
        if (lostKey === key) replay = true;
        if (!lostKey && endpoint === '/v1/budgets' && req.method === 'POST') {
          lostKey = key; report.real_response_interrupted_after_commit = true;
          // Enviar cabeceras y JSON incompleto evita presentar un éxito sin cuerpo.
          // No se altera el repositorio; COMMIT ya completado.
          reply.hijack();
          reply.raw.writeHead(reply.statusCode, { ...reply.getHeaders(),
            'content-type': 'application/json', 'content-length': Buffer.byteLength(payload) });
          reply.raw.write('{"data":');
          setTimeout(() => reply.raw.destroy(), 100);
        }
      }
      return payload;
    });
    report.stage = 'https'; await app.listen({ host: '127.0.0.1', port: 3443 });
    check((await http('GET', '/health/ready')).status === 200, 'REAL_HTTPS_DATABASE_NOT_READY');
    const pairs = [];
    for (const email of emails) {
      check((await http('POST', '/auth/register', { email, password, name: 'Ensayo planificación WiFi' })).status === 202, 'REGISTER_FAILED');
      const login = await http('POST', '/auth/login', { email, password });
      check(login.status === 200, 'LOGIN_FAILED'); pairs.push(login.body.data);
    }
    aId = (await http('GET', '/me', undefined, pairs[0].access_token)).body.data.id;
    bId = (await http('GET', '/me', undefined, pairs[1].access_token)).body.data.id;
    const categories = (await http('GET', '/categories', undefined, pairs[0].access_token)).body.data;
    const category = categories.find(row => row.type === 'expense' && row.name === 'Alimentación');
    check(category && categories.length === 10, 'GLOBAL_CATEGORIES_MISSING');
    check((await http('GET', '/budgets?month=2026-12')).status === 401, 'ANONYMOUS_PLANNING_ALLOWED');
    done('real_https_postgres_auth_two_synthetic_users_and_anonymous_denied');
    await device(['reverse', '--no-rebind', 'tcp:3443', 'tcp:3443']); mapped = true;
    await privateInput(fixture, { email: emails[0], password, expense_category: category.id });
    report.stage = 'android-ui-and-human'; await instrument();
    check(replay && lostKey, 'ACTUAL_SAME_KEY_REPLAY_NOT_OBSERVED');
    check(report.planning_angular_https_postgres_ui_passed && report.planning_angular_native_alerts_passed
      && report.human_review_finished, 'INTEGRATION_OR_HUMAN_REVIEW_INCOMPLETE');
    done('Android_Angular_real_forms_HTTPS_Postgres_same_key_retry_and_native_plugin');
    const [a, b] = pairs.map(pair => pair.access_token);
    const budgets = (await http('GET', '/budgets?month=2026-12', undefined, a)).body.data;
    const goals = (await http('GET', '/goals', undefined, a)).body.data;
    const alerts = (await http('GET', '/notifications', undefined, a)).body.data;
    check(budgets.length === 1 && budgets[0].amount === '100.00' && budgets[0].spent === '100.00'
      && budgets[0].percentage === '100.00', 'FINAL_BUDGET_MISMATCH');
    check(goals.length === 1 && goals[0].name === 'Estudios ficticios WiFi' && goals[0].target_amount === '200.00'
      && goals[0].accumulated === '240.00' && goals[0].percentage === '120.00', 'FINAL_GOAL_OR_MANUAL_CONTRIBUTION_MISMATCH');
    check(alerts.length === 2 && alerts.every(row => row.resolved_at === null && row.read_at === null)
      && new Set(alerts.map(row => row.event_type)).size === 2, 'FINAL_ALERTS_MISMATCH');
    const preferences = (await http('GET', '/me/preferences', undefined, a)).body.data;
    check(preferences.notification_enabled === false && preferences.ai_consent === false && preferences.receipt_consent === false,
      'FINAL_PREFERENCES_MISMATCH');
    for (const [resource, resourceId] of [['budgets', budgets[0].id], ['goals', goals[0].id]]) {
      check((await http('GET', `/${resource}/${resourceId}`, undefined, b)).status === 404, 'CROSS_USER_READ_ALLOWED');
    }
    check((await http('GET', '/goals', undefined, b)).body.data.length === 0
      && (await http('GET', '/notifications', undefined, b)).body.data.length === 0, 'B_DATA_CHANGED');
    const balance = await scope.client.query(`SELECT coalesce(sum(CASE WHEN type='income' THEN amount ELSE -amount END),0.00)::text AS value
      FROM fincontrol.transactions WHERE user_id=$1`, [aId]);
    check(balance.rows[0]?.value === '-100.00', 'GOALS_ALTERED_FINANCIAL_BALANCE');
    check(!logs.some(line => line.includes(password) || emails.some(email => line.includes(email))
      || [...tokens.keys()].some(token => line.includes(token))), 'LOG_SECRETS_FOUND');
    report.final_budget = { amount: '100.00', spent: '100.00' };
    report.final_goal = { target: '200.00', accumulated: '240.00', percentage: '120.00' };
    report.final_balance = '-100.00'; report.same_key_replay_verified = true;
    done('real_final_exact_budget_goal_balance_preferences_A_B_isolation_and_no_duplicate_alerts');
    await app.close(); app = undefined; database = undefined; report.api_closed = true;
    await device(['reverse', '--remove', 'tcp:3443']); mapped = false; report.reverse_removed = true;
    safeSnapshot = await scope.snapshot();
    report.stage = 'own-cleanup'; await scope.removeOwn(validateFixtures);
    done('locked_owned_schema_seeds_inventory_exact_counts_history_tokens_snapshot_cleanup_test_empty');
    await freePort();
    report.stage = 'completed'; report.status = 'EN_REVISION';
  } catch (error) {
    report.status = 'BLOQUEADA';
    report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'MOBILE_PLANNING_FAILED';
    if (/^[0-9A-Z]{5}$/.test(error?.code ?? '')) report.sqlstate = error.code;
    process.exitCode = 1;
  } finally {
    if (child && child.exitCode === null) child.kill();
    if (app) await app.close().then(() => { report.api_closed = true; }).catch(() => { report.api_close_failed = true; });
    else if (database) await database.close().catch(() => { report.database_close_failed = true; });
    if (mapped) await device(['reverse', '--remove', 'tcp:3443']).then(() => { report.reverse_removed = true; })
      .catch(() => { report.reverse_remove_failed = true; });
    for (const name of fixtureOwned) {
      await device(['shell', 'run-as', 'ec.fincontrol.app', 'rm', '-f', `files/${name}`])
        .catch(() => { report.private_fixture_remove_failed = true; });
    }
    report.private_synthetic_fixtures_removed = fixtureOwned.size > 0 && !report.private_fixture_remove_failed;
    await scope.close();
    report.checked_at = new Date().toISOString();
    writeFileSync(new URL(`docs/test-results/phase-08-mobile-planning-network-${id}.json`, root),
      JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    console.log(`Android HTTPS planificación: ${report.status}; etapa ${report.stage}; informe phase-08-mobile-planning-network-${id}.json. Sin reintento/retiradaSQL tras fallo.`);
  }
  return report;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await runMobilePlanning();
