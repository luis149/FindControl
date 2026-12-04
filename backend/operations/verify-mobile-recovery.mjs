// Ensayo expresamente autorizado: usuario sintético separado, SMTP TLS local,
// formulario Angular real en teléfono. No usa ni cambia contraseña del propietario.
import { loadEnvFile } from 'node:process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomUUID, randomBytes } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { request } from 'node:https';
import { resolve } from 'node:path';
import { loadConfig } from '../dist/config.js';
import { createApp } from '../dist/app.js';
import { PostgresDatabase } from '../dist/shared/database.js';
import { PostgresAuthRepository } from '../dist/auth/repository.js';
import { AuthService } from '../dist/auth/service.js';
import { LocalMailCapture } from '../dist/auth/local-mail.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-isolated-mobile-reset') throw Error('EXPLICIT_RESET_AUTHORIZATION_REQUIRED');
loadEnvFile('.env');
const config = loadConfig(process.env);
if (config.database.database !== 'fincontrol_dev' || config.database.user !== 'fincontrol_dev_app' || config.port !== 3443 || config.recovery) throw Error('INVALID_RESET_SCOPE');
const id = randomUUID();
const email = `mobile-reset-${id}@example.test`;
const oldPassword = randomBytes(32).toString('base64url');
const newPassword = randomBytes(32).toString('base64url');
const adb = 'C:\\Users\\Hp\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe';
const serial = '148027057P015192'; // Teléfono de desarrollo autorizado en esta etapa.
const report = { phase: 6, status: 'EN_PROGRESO', trial: id, synthetic_email: email,
  database: 'fincontrol_dev', real_https: true, real_smtp_tls: true, physical_android: true,
  owner_account_password_changed: false, external_mail_sent: false, checks: [] };
const logLines = [];
let app, capture, database, token, access;
function check(condition, name) { if (!condition) throw Error(name); report.checks.push(name); }
const tls = { cert: readFileSync(config.certFile), key: readFileSync(config.keyFile),
  ca: readFileSync('storage/phase04-prepared/ca.crt') };
function post(path, payload, bearer) {
  return new Promise((resolveRequest, reject) => {
    const text = payload ? JSON.stringify(payload) : undefined;
    const req = request({ hostname: '127.0.0.1', servername: 'localhost', port: 3443,
      path: '/v1' + path, method: 'POST', ca: tls.ca, timeout: 15000,
      headers: { ...(text ? { 'content-type': 'application/json' } : {}), ...(bearer ? { authorization: `Bearer ${bearer}` } : {}) } },
    res => { const chunks = []; res.on('data', part => chunks.push(part)); res.on('end', () => {
      const bytes = Buffer.concat(chunks).toString('utf8');
      resolveRequest({ status: res.statusCode, data: bytes ? JSON.parse(bytes).data : undefined });
    }); });
    req.on('error', () => reject(Error('HTTPS_TRIAL_FAILED')));
    req.on('timeout', () => req.destroy());
    req.end(text);
  });
}
function device(args, input) {
  const result = spawnSync(adb, ['-s', serial, ...args], { input, encoding: 'utf8', timeout: 120000, maxBuffer: 1024 * 1024 });
  if (result.error || result.status !== 0) throw Error('DEVICE_TRIAL_COMMAND_FAILED');
  return result.stdout;
}
function instrumentAsync() {
  // No spawnSync aquí: bloquearía el event loop del mismo servidor HTTPS
  // mientras el formulario del teléfono espera su respuesta.
  return new Promise((resolveRun, reject) => {
    const child = spawn(adb, ['-s', serial, 'shell', 'am', 'instrument', '-w', '-r', '-e', 'class',
      'ec.fincontrol.app.RecoveryFlowInstrumentedTest', 'ec.fincontrol.app.test/androidx.test.runner.AndroidJUnitRunner'],
    { stdio: ['ignore', 'pipe', 'pipe'], shell: false });
    let text = '', size = 0;
    const deadline = setTimeout(() => { child.kill(); reject(Error('DEVICE_TRIAL_TIMEOUT')); }, 120000);
    for (const stream of [child.stdout, child.stderr]) stream.on('data', bytes => {
      size += bytes.length;
      if (size > 1024 * 1024) { child.kill(); return; }
      text += bytes.toString('utf8');
    });
    child.on('error', () => { clearTimeout(deadline); reject(Error('DEVICE_TRIAL_START_FAILED')); });
    child.on('exit', code => {
      clearTimeout(deadline);
      if (code !== 0 || size > 1024 * 1024) reject(Error('DEVICE_TRIAL_COMMAND_FAILED'));
      else resolveRun(text);
    });
  });
}
try {
  database = new PostgresDatabase(config.database);
  check(await database.ready(), 'development_database_ready');
  capture = await LocalMailCapture.start(tls, 'https://127.0.0.1:3443');
  const auth = await AuthService.create(new PostgresAuthRepository(database.pool), { mailer: capture });
  app = await createApp({ database, auth, origins: ['https://localhost'],
    log: createOperationalLog(line => logLines.push(line)) }, tls);
  await app.listen({ host: '127.0.0.1', port: 3443 });
  check((await post('/auth/register', { email, password: oldPassword, name: 'Ensayo separado recuperación móvil' })).status === 202, 'synthetic_account_registered');
  const login = await post('/auth/login', { email, password: oldPassword });
  check(login.status === 200, 'synthetic_old_password_login');
  access = login.data.access_token;
  const refresh = login.data.refresh_token;
  check((await post('/auth/password-reset/request', { email })).status === 202, 'request_uniform_202');
  await auth.recoveryIdle();
  const mails = capture.takeMessages();
  check(mails.length === 1 && mails[0].recipient === email, 'real_local_smtp_captured_only_synthetic_recipient');
  const raw = mails[0].raw.toString('utf8');
  const body = Buffer.from(raw.split(/\r?\n\r?\n/).slice(1).join('\n').replace(/\s/g, ''), 'base64').toString('utf8');
  token = body.match(/https:\/\/127\.0\.0\.1:3443\/reset-password#token=([A-Za-z0-9_-]{43})/)?.[1];
  check(!!token, 'captured_link_extracted_in_memory');
  for (const mail of mails) mail.raw.fill(0);
  const fixture = JSON.stringify({ link: `https://127.0.0.1:3443/reset-password#token=${token}`, password: newPassword });
  // ADB stdin -> archivo PRIVADO de app; no /sdcard, clipboard, logs ni argumentos secretos.
  device(['shell', "run-as ec.fincontrol.app sh -c 'umask 077; mkdir -p files; test ! -e files/recovery-probe.json && cat > files/recovery-probe.json'"], fixture);
  report.stage = 'physical_form';
  const output = await instrumentAsync();
  report.android_diagnostic = [...new Set(output.match(/RESET_FORM_[A-Z_]+|JS_CALLBACK_TIMEOUT|SENSITIVE_FIELDS_NOT_CLEARED/g) ?? [])];
  check(output.includes('OK (1 test)') && !output.includes('FAILURES'), 'real_angular_reset_form_android_passed');
  check((await post('/auth/login', { email, password: oldPassword })).status === 401, 'old_password_rejected');
  const newLogin = await post('/auth/login', { email, password: newPassword });
  check(newLogin.status === 200, 'new_password_accepted');
  check((await post('/auth/refresh', { refresh_token: refresh })).status === 401, 'old_refresh_revoked');
  check((await post('/auth/password-reset/confirm', { token, new_password: newPassword })).status === 422, 'reset_token_single_use');
  check((await post('/auth/logout-all', undefined, newLogin.data.access_token)).status === 204, 'synthetic_sessions_closed_after_trial');
  const forbidden = [oldPassword, newPassword, token, access];
  check(!forbidden.some(secret => logLines.some(line => line.includes(secret))), 'logs_exclude_trial_secrets');
  report.status = 'EN_REVISION';
  report.synthetic_account_retained = true; // Sin borrar cuentas/BD; jamás toca propietario.
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure = error instanceof Error && /^[A-Za-z_]+$/.test(error.message) ? error.message : 'MOBILE_RECOVERY_FAILED';
  process.exitCode = 1;
} finally {
  // Revocar únicamente las sesiones del usuario sintético del propio ensayo.
  if (app && access) {
    try { report.synthetic_cleanup_status = (await post('/auth/logout-all', undefined, access)).status; }
    catch { report.synthetic_cleanup_status = 'not_confirmed'; }
  }
  report.http_statuses = logLines.map(line => { try { return JSON.parse(line).status_code; } catch { return undefined; } }).filter(Number.isInteger);
  if (app) await app.close(); else if (database) await database.close();
  if (capture) await capture.close();
  // El archivo solo contiene fixture de este ensayo, lo borra el test al leer.
  // Si falla antes del test, retirar exclusivamente ese fixture privado.
  try { device(['shell', "run-as ec.fincontrol.app rm -f files/recovery-probe.json"]); report.private_fixture_removed = true; }
  catch { report.private_fixture_removed = false; }
  report.services_closed = true;
  const target = resolve('../docs/test-results', `phase-06-mobile-reset-${id}.json`);
  if (existsSync(target)) throw Error('REPORT_ALREADY_EXISTS');
  writeFileSync(target, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ status: report.status, report: `docs/test-results/phase-06-mobile-reset-${id}.json`, checks: report.checks.length,
    services_closed: true, owner_account_modified: false }));
}
