// Cuenta dev sintética separada. Sin SMTP, SQL directo, reloj alterado ni datos habituales.
import { loadEnvFile } from 'node:process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { randomUUID, randomBytes } from 'node:crypto';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';
import { request } from 'node:https';
import { loadConfig } from '../dist/config.js';
import { createApp } from '../dist/app.js';
import { PostgresDatabase } from '../dist/shared/database.js';
import { PostgresAuthRepository } from '../dist/auth/repository.js';
import { AuthService } from '../dist/auth/service.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';

const realAccessExpiry = process.argv[2] === '--confirm-isolated-real-access-expiry';
const screenReturnControl = process.argv[2] === '--confirm-isolated-screen-return-control';
const coordinatedExpiry = process.argv[2] === '--confirm-coordinated-access-expiry';
if (process.argv.length !== 3 || !['--confirm-isolated-mobile-lifecycle', '--confirm-isolated-real-access-expiry', '--confirm-isolated-screen-return-control', '--confirm-coordinated-access-expiry'].includes(process.argv[2])) throw Error('EXPLICIT_AUTHORIZATION_REQUIRED');
loadEnvFile('.env');
const config = loadConfig(process.env);
if (config.database.database !== 'fincontrol_dev' || config.database.user !== 'fincontrol_dev_app' || config.port !== 3443 || config.recovery) throw Error('INVALID_SCOPE');
const id = randomUUID(), email = `mobile-lifecycle-${id}@example.test`, password = randomBytes(32).toString('base64url');
const adb = 'C:\\Users\\Hp\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe', serial = '148027057P015192';
const run = promisify(execFile), logs = [];
const report = { phase: 6, status: 'EN_PROGRESO', trial: id, synthetic_email: email, checks: [],
  real_https: true, real_postgresql: true, physical_android: true, smtp_activated: false, owner_account_modified: false,
  real_access_expiry_mode: realAccessExpiry || coordinatedExpiry, coordinated_human_return: coordinatedExpiry,
  screen_return_control: screenReturnControl, absolute_session_expiry_tested: false };
const coordinationPath = `storage/mobile-coordinated-expiry/${id}.json`;
let coordinationOwned = false;
function coordination(status, extra = {}) {
  if (!coordinatedExpiry) return;
  if (!coordinationOwned) {
    mkdirSync('storage/mobile-coordinated-expiry', { recursive: true });
    writeFileSync(coordinationPath, JSON.stringify({ status, trial: id, ...extra }), { flag: 'wx' });
    coordinationOwned = true;
    console.log(JSON.stringify({ coordination: coordinationPath, status, ...extra }));
  } else writeFileSync(coordinationPath, JSON.stringify({ status, trial: id, ...extra }));
}
let signedInAt, successfulRefreshesAfterLogin = 0, successfulRefreshesAfterAccessTtl = 0;
let app, database, operatorToken, mapped = false, child, monitorStopped = false, monitor, fixtureOwned = false;
function check(ok, name) { if (!ok) throw Error(name); report.checks.push(name); }
async function device(args) {
  try { return (await run(adb, ['-s', serial, ...args], { timeout: 15000, maxBuffer: 1024 * 1024, windowsHide: true })).stdout; }
  catch { throw Error('DEVICE_COMMAND_FAILED'); }
}
async function privateInput(path, value) {
  const child = spawn(adb, ['-s', serial, 'shell',
    `run-as ec.fincontrol.app sh -c 'umask 077; mkdir -p files; cat > files/${path}'`],
  { stdio: ['pipe', 'ignore', 'ignore'], shell: false });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { child.kill(); reject(Error('PRIVATE_INPUT_TIMEOUT')); }, 15000);
    child.on('error', () => { clearTimeout(timer); reject(Error('PRIVATE_INPUT_FAILED')); });
    child.on('exit', code => { clearTimeout(timer); if (code === 0) resolve(); else reject(Error('PRIVATE_INPUT_FAILED')); });
    child.stdin.on('error', () => {});
    child.stdin.end(value);
  });
}
const tls = { cert: readFileSync(config.certFile), key: readFileSync(config.keyFile) };
const ca = readFileSync('storage/phase04-prepared/ca.crt');
function post(path, body, token) {
  return new Promise((resolve, reject) => {
    const req = request({ hostname: '127.0.0.1', servername: 'localhost', port: 3443,
      path: `/v1${path}`, method: 'POST', ca, timeout: 15000,
      headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) } }, res => {
      const chunks = [];
      res.on('data', part => chunks.push(part));
      res.on('end', () => { try { const raw = Buffer.concat(chunks).toString('utf8'); resolve({ status: res.statusCode, data: raw ? JSON.parse(raw).data : undefined }); } catch { reject(Error('INVALID_RESPONSE')); } });
    });
    req.on('error', () => reject(Error('HTTPS_FAILED')));
    req.on('timeout', () => req.destroy());
    req.end(body ? JSON.stringify(body) : undefined);
  });
}
async function instrument() {
  return await new Promise((resolve, reject) => {
    child = spawn(adb, ['-s', serial, 'shell', 'am', 'instrument', '-w', '-r',
      ...(realAccessExpiry || screenReturnControl ? ['-e', 'realAccessExpiry', 'true'] : []),
      ...(screenReturnControl ? ['-e', 'screenReturnControl', 'true'] : []),
      ...(coordinatedExpiry ? ['-e', 'coordinatedExpiry', 'true'] : []), '-e', 'class',
      'ec.fincontrol.app.AuthenticatedLifecycleInstrumentedTest', 'ec.fincontrol.app.test/androidx.test.runner.AndroidJUnitRunner'],
    { stdio: ['ignore', 'pipe', 'pipe'], shell: false });
    let output = '', bytes = 0;
    const timeout = setTimeout(() => {
      report.android_diagnostic = [...new Set(output.match(/(?:ACCESS_REQUIRED|SYNTHETIC_LOGIN|PROFILE_NOT|PROFILE_RELOAD|RETURN_NOT|OFFLINE_ERROR|PRIVATE_OUTLET|RETRY_DID|REVOKED_SESSION|OLD_PROFILE|HOST_PHASE|JS_CALLBACK)[A-Z_]*/g) ?? [])];
      child.kill(); reject(Error('INSTRUMENT_TIMEOUT'));
    }, coordinatedExpiry ? 2400000 : realAccessExpiry ? 1200000 : 180000);
    for (const stream of [child.stdout, child.stderr]) stream.on('data', part => {
      bytes += part.length;
      if (bytes <= 1024 * 1024) output += part.toString('utf8'); else child.kill();
    });
    child.on('error', () => { clearTimeout(timeout); reject(Error('INSTRUMENT_START_FAILED')); });
    child.on('exit', code => { clearTimeout(timeout); if (code === 0 && bytes <= 1024 * 1024) resolve(output); else reject(Error('INSTRUMENT_FAILED')); });
  });
}
try {
  const power = await device(['shell', 'dumpsys', 'power']);
  const window = await device(['shell', 'dumpsys', 'window']);
  check(power.includes('mWakefulness=Awake') && window.includes('mDreamingLockscreen=false'), 'phone_awake_unlocked');
  check(!(await device(['reverse', '--list'])).includes('tcp:3443'), 'no_existing_reverse_3443');
  check((await device(['shell', "run-as ec.fincontrol.app sh -c 'for f in lifecycle-fixture.json lifecycle-request lifecycle-response lifecycle-progress lifecycle-visual-keyboard.png lifecycle-visual-login-error.png lifecycle-visual-home.png lifecycle-visual-profile.png lifecycle-visual-offline.png; do test ! -e files/$f || exit 1; done; echo CLEAN'"])).includes('CLEAN'), 'no_existing_fixture');
  database = new PostgresDatabase(config.database);
  check(await database.ready(), 'development_database_ready');
  const auth = await AuthService.create(new PostgresAuthRepository(database.pool));
  app = await createApp({ database, auth, origins: ['https://localhost'], log: createOperationalLog(line => logs.push(line)) }, tls);
  app.addHook('onResponse', async (req, reply) => {
    if (signedInAt && req.url === '/v1/auth/refresh' && reply.statusCode === 200) {
      successfulRefreshesAfterLogin++;
      if (Date.now() >= signedInAt + 15 * 60 * 1000) successfulRefreshesAfterAccessTtl++;
    }
  });
  await app.listen({ host: '127.0.0.1', port: 3443 });
  check((await post('/auth/register', { email, password, name: 'Ensayo separado ciclo de vida' })).status === 202, 'synthetic_account_registered');
  const login = await post('/auth/login', { email, password });
  check(login.status === 200, 'synthetic_operator_login');
  operatorToken = login.data.access_token;
  await device(['reverse', 'tcp:3443', 'tcp:3443']); mapped = true;
  fixtureOwned = true; // Preflight confirmó ausencia; desde aquí solo archivos de este ensayo.
  await privateInput('lifecycle-fixture.json', JSON.stringify({ email, password }));
  const phases = ['signed-in', ...(coordinatedExpiry ? ['await-human-return'] : []), 'offline', 'online', 'revoke', 'done'];
  let next = 0;
  // IPC de fases del ensayo, no sondeo de progreso de herramientas ni acceso a datos privados.
  monitor = (async () => {
    while (!monitorStopped) {
      const value = (await device(['shell', "run-as ec.fincontrol.app sh -c 'if test -f files/lifecycle-request; then cat files/lifecycle-request; fi'"])).trim();
      if (value === phases[next]) {
        if (value === 'signed-in') signedInAt = Date.now();
        if (value === 'await-human-return') {
          const readyAt = signedInAt + 16 * 60 * 1000;
          coordination('WAITING_TTL', { ready_at: new Date(readyAt).toISOString(),
            expires_at: new Date(readyAt + 15 * 60 * 1000).toISOString() });
          console.log(JSON.stringify({ coordinated_state: coordinationPath, stage: 'WAITING_TTL' }));
          // Espera semántica del ensayo, no sondeo de la herramienta de fondo.
          await delay(Math.max(0, readyAt - Date.now()));
          coordination('READY_FOR_HUMAN', { ready_at: new Date(readyAt).toISOString(),
            expires_at: new Date(readyAt + 15 * 60 * 1000).toISOString() });
          while (!existsSync(`${coordinationPath}.resume`)) {
            if (Date.now() > readyAt + 15 * 60 * 1000) throw Error('HUMAN_RETURN_WINDOW_EXPIRED');
            await delay(1000); // IPC de autorización humana, sin datos ni comandos arbitrarios.
          }
          const power = await device(['shell', 'dumpsys', 'power']);
          const window = await device(['shell', 'dumpsys', 'window']);
          check(power.includes('mWakefulness=Awake') && window.includes('mDreamingLockscreen=false'), 'human_phone_awake_unlocked');
          check((await device(['shell', 'dumpsys', 'window'])).includes('ec.fincontrol.app'), 'human_fincontrol_window_present');
          coordination('VERIFYING_RETURN');
        }
        if (value === 'offline') {
          await device(['reverse', '--remove', 'tcp:3443']); mapped = false;
          // Quitar el listener reverse no garantiza cortar sockets keep-alive ya abiertos.
          // API de este ensayo exclusivamente; no detener PostgreSQL ni servicios ajenos.
          app.server.closeAllConnections();
          report.offline_transport = 'own_reverse_removed_and_trial_https_connections_closed';
        }
        if (value === 'online') { await device(['reverse', 'tcp:3443', 'tcp:3443']); mapped = true; }
        if (value === 'revoke') {
          // En modo16min también caducó el acceso del operador. Reautenticar solo
          // nuestra cuenta sintética; no confundir ese401 con un fallo del móvil.
          const operator = await post('/auth/login', { email, password });
          check(operator.status === 200, 'synthetic_operator_reauthenticated_before_revoke');
          operatorToken = operator.data.access_token;
          check((await post('/auth/logout-all', undefined, operatorToken)).status === 204, 'synthetic_sessions_revoked');
        }
        await privateInput('lifecycle-response', value);
        report.checks.push(`android_phase_${value}`);
        next++;
        if (next === phases.length) return;
      }
      await delay(200);
    }
  })();
  // Monitor siempre observado; no rechazo no manejado mientras instrumentación corre.
  const execution = instrument();
  await Promise.race([monitor.then(() => execution), execution]);
  const output = await execution;
  report.test_failure_locations = [...new Set(output.match(/AuthenticatedLifecycleInstrumentedTest\.java:\d+/g) ?? [])];
  report.generic_exception_types = [...new Set(output.match(/(?:SecurityException|IllegalStateException|AssertionError|RuntimeException)/g) ?? [])];
  report.android_diagnostic = [...new Set(output.match(/(?:ACCESS_REQUIRED|SYNTHETIC_LOGIN|PROFILE_NOT|PROFILE_RELOAD|RETURN_NOT|OFFLINE_ERROR|PRIVATE_OUTLET|RETRY_DID|REVOKED_SESSION|OLD_PROFILE|HOST_PHASE|JS_CALLBACK)[A-Z_]*/g) ?? [])];
  check(output.includes('OK (1 test)') && !output.includes('FAILURES'), 'physical_authenticated_lifecycle_passed');
  check(next === phases.length, 'all_phases_completed');
  if (realAccessExpiry || coordinatedExpiry) {
    report.elapsed_since_mobile_login_ms = Date.now() - signedInAt;
    report.successful_refreshes_after_mobile_login = successfulRefreshesAfterLogin;
    check(report.elapsed_since_mobile_login_ms >= 16 * 60 * 1000 && successfulRefreshesAfterAccessTtl >= 1, 'real_access_ttl_elapsed_and_mobile_refresh_succeeded');
  }
  check(!logs.some(line => line.includes(password) || line.includes(operatorToken)), 'logs_exclude_fixture_secrets');
  report.status = 'EN_REVISION';
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure = error instanceof Error && /^[A-Za-z_]+$/.test(error.message) ? error.message : 'LIFECYCLE_TRIAL_FAILED';
  process.exitCode = 1;
} finally {
  if (realAccessExpiry || coordinatedExpiry) {
    report.elapsed_since_mobile_login_ms = signedInAt ? Date.now() - signedInAt : null;
    report.successful_refreshes_after_mobile_login = successfulRefreshesAfterLogin;
    report.successful_refreshes_after_access_ttl = successfulRefreshesAfterAccessTtl;
    try {
      report.phone_awake_at_end = (await device(['shell', 'dumpsys', 'power'])).includes('mWakefulness=Awake');
      report.phone_unlocked_at_end = (await device(['shell', 'dumpsys', 'window'])).includes('mDreamingLockscreen=false');
    } catch { report.phone_state_at_end = 'unavailable'; }
  }
  monitorStopped = true;
  if (child && child.exitCode === null) child.kill();
  if (monitor) await monitor.catch(() => {});
  if (fixtureOwned) {
    report.visual_captures = [];
    const target = `../docs/test-results/phase-06-lifecycle-visual-${id}`;
    for (const name of ['keyboard', 'login-error', 'home', 'profile', 'offline']) {
      try {
        const { stdout } = await run(adb, ['-s', serial, 'exec-out', 'run-as', 'ec.fincontrol.app',
          'cat', `files/lifecycle-visual-${name}.png`], { encoding: 'buffer', timeout: 15000, maxBuffer: 5 * 1024 * 1024 });
        if (!stdout.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) throw Error('INVALID_CAPTURE');
        mkdirSync(target, { recursive: true });
        writeFileSync(`${target}/${name}.png`, stdout, { flag: 'wx' });
        await device(['shell', `run-as ec.fincontrol.app rm -f files/lifecycle-visual-${name}.png`]);
        report.visual_captures.push(`${target}/${name}.png`);
      } catch { /* Una pantalla aún no alcanzada no tiene captura; no fabricar evidencia. */ }
    }
    try {
      const progress = (await device(['shell', "run-as ec.fincontrol.app sh -c 'if test -f files/lifecycle-progress; then cat files/lifecycle-progress; fi'"])).trim();
      if (/^[a-z-]{1,80}$/.test(progress)) report.android_progress = progress;
      // Detener solo la app con nuestra sesión sintética si el test agotó su plazo.
      if (report.failure === 'INSTRUMENT_TIMEOUT' && report.checks.includes('android_phase_signed-in')) {
        await device(['shell', 'am', 'force-stop', 'ec.fincontrol.app']);
        report.synthetic_trial_app_stopped = true;
      }
    } catch { report.android_progress = 'unavailable'; }
  }
  if (app && operatorToken) {
    try {
      // Cuenta única del propio ensayo, no credenciales del propietario.
      const login = await post('/auth/login', { email, password });
      report.synthetic_cleanup_status = login.status === 200 ? (await post('/auth/logout-all', undefined, login.data.access_token)).status : 'not_confirmed';
    } catch { report.synthetic_cleanup_status = 'not_confirmed'; }
  }
  if (app) await app.close(); else if (database) await database.close();
  if (mapped) { try { await device(['reverse', '--remove', 'tcp:3443']); report.reverse_removed = true; } catch { report.reverse_removed = false; } }
  if (fixtureOwned) {
    try {
      await device(['shell', 'run-as ec.fincontrol.app rm -f files/lifecycle-fixture.json files/lifecycle-request files/lifecycle-response files/lifecycle-progress']);
      report.private_fixture_removed = true;
    } catch { report.private_fixture_removed = false; }
  }
  report.services_closed = true;
  coordination('CLOSED', { result: report.status, services_closed: true });
  report.synthetic_account_retained = report.checks.includes('synthetic_account_registered');
  report.http_statuses = logs.map(line => { try { return JSON.parse(line).status_code; } catch { return undefined; } }).filter(Number.isInteger);
  const path = `../docs/test-results/phase-06-mobile-lifecycle-${id}.json`;
  writeFileSync(path, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ status: report.status, report: path, checks: report.checks.length, services_closed: true }));
}
