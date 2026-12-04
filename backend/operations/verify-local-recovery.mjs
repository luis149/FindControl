// Captura SMTP TLS y API HTTPS reales, BD DOBLE explícita; sin PostgreSQL.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { request as httpsRequest } from 'node:https';
import { connect } from 'node:tls';
import { createTransport } from 'nodemailer';
import { LocalMailCapture } from '../dist/auth/local-mail.js';
import { AuthService } from '../dist/auth/service.js';
import { Argon2Passwords } from '../dist/auth/passwords.js';
import { createOpaqueToken } from '../dist/auth/tokens.js';
import { createApp } from '../dist/app.js';
import { RecoveryFixture } from '../tests/recovery-fixture.mjs';
import { createOperationalLog } from '../dist/shared/operational-log.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const id = randomUUID();
const report = {
  status: 'EN_PROGRESO', stage: 'preflight', real_smtp_tls: true, real_https: true,
  database: 'explicit in-memory double; no PostgreSQL access',
  real_email_sent: false, external_smtp_or_dns: false, private_config_modified: false,
  android_modified: false, checks: [],
};
let capture, app, port, smtpPort;
const logs = [], secrets = [];
function check(condition, code) { if (!condition) throw Error(code); }
function tlsConnect(port, ca, servername = 'localhost') {
  return new Promise((resolveTls, reject) => {
    const socket = connect({ host: '127.0.0.1', port, ca, servername, rejectUnauthorized: true, timeout: 3000 });
    socket.once('secureConnect', () => { const authorized = socket.authorized; socket.destroy(); resolveTls(authorized); });
    socket.once('error', reject); socket.once('timeout', () => socket.destroy(Error('TIMEOUT')));
  });
}
function post(ca, path, payload) {
  return new Promise((resolveRequest, reject) => {
    const body = JSON.stringify(payload);
    const request = httpsRequest({
      host: '127.0.0.1', port, path: `/v1/auth/password-reset/${path}`, method: 'POST',
      ca, rejectUnauthorized: true, timeout: 5000,
      headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) },
    }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolveRequest({ status: response.statusCode, body: Buffer.concat(chunks).toString() }));
    });
    request.on('error', reject); request.on('timeout', () => request.destroy(Error('TIMEOUT')));
    request.end(body);
  });
}
try {
  assert.equal(process.argv.length, 2);
  const prepared = resolve(root, 'backend/storage/phase04-prepared');
  // Solo PEM servidor y CA pública necesarios; no .env, CAkey ni DPAPI.
  const tls = {
    cert: readFileSync(resolve(prepared, 'server.pem')),
    key: readFileSync(resolve(prepared, 'server.key')),
    ca: readFileSync(resolve(prepared, 'ca.crt')),
  };
  capture = await LocalMailCapture.start(tls, 'https://127.0.0.1:3443');
  smtpPort = capture.port;
  check(await tlsConnect(smtpPort, tls.ca), 'SMTP_TLS_NOT_AUTHORIZED');
  await assert.rejects(tlsConnect(smtpPort, undefined));
  await assert.rejects(tlsConnect(smtpPort, tls.ca, 'invalid.example.test'));
  report.checks.push('SMTP_TLS_trusted_CA_and_negative_chain_hostname');
  const repository = new RecoveryFixture();
  const auth = await AuthService.create(repository, { mailer: capture });
  app = await createApp({
    database: { ready: async () => true, close: async () => {} }, auth, origins: [],
    log: createOperationalLog(line => logs.push(line)),
  }, tls);
  await app.listen({ host: '127.0.0.1', port: 0 });
  const address = app.server.address();
  check(address?.address === '127.0.0.1', 'API_NOT_LOOPBACK'); port = address.port;
  report.stage = 'HTTPS-request-SMTP-capture';
  const response = await post(tls.ca, 'request', { email: repository.email });
  check(response.status === 202, 'RESET_REQUEST_FAILED');
  await auth.recoveryIdle();
  const mails = capture.takeMessages();
  check(mails.length === 1 && mails[0].recipient === repository.email, 'SMTP_MESSAGE_NOT_CAPTURED');
  const raw = mails[0].raw.toString('utf8');
  const encoded = raw.split(/\r?\n\r?\n/).slice(1).join('\n').replace(/\s/g, '');
  const text = Buffer.from(encoded, 'base64').toString('utf8');
  const token = text.match(/https:\/\/127\.0\.0\.1:3443\/reset-password#token=([A-Za-z0-9_-]{43})/)?.[1];
  check(token, 'SMTP_RESET_LINK_MISSING'); secrets.push(token);
  for (const mail of mails) mail.raw.fill(0);
  check(!response.body.includes(token), 'HTTP_TOKEN_DISCLOSED');
  report.checks.push('HTTPS_request_received_real_SMTP_message_link_fragment');
  const password = `Nueva contraseña sintética ${id}`; secrets.push(password);
  const confirm = await post(tls.ca, 'confirm', { token, new_password: password });
  check(confirm.status === 204, 'RESET_CONFIRM_FAILED');
  check(await new Argon2Passwords().verify(password, repository.passwordHash), 'PASSWORD_HASH_MISMATCH');
  check((await post(tls.ca, 'confirm', { token, new_password: password })).status === 422, 'RESET_REUSE_ALLOWED');
  report.checks.push('HTTPS_confirm_hash_and_single_use_in_explicit_database_double');
  report.stage = 'SMTP-negative-limits';
  const sender = createTransport({
    host: '127.0.0.1', port: smtpPort, secure: true,
    tls: { ca: tls.ca, servername: 'localhost', rejectUnauthorized: true },
    connectionTimeout: 3000, socketTimeout: 3000, logger: false, debug: false,
    disableFileAccess: true, disableUrlAccess: true,
  });
  try {
    await assert.rejects(sender.sendMail({
      envelope: { from: 'fincontrol@example.test', to: ['not-real@example.com'] }, raw: 'Subject: Synthetic\r\n\r\nTest',
    }));
    await assert.rejects(sender.sendMail({
      envelope: { from: 'fincontrol@example.test', to: ['a@example.test'] },
      raw: `Subject: Synthetic\r\n\r\n${'a'.repeat(17000)}`,
    }));
    for (let index = 0; index < 20; index++) await capture.sendReset('a@example.test', createOpaqueToken());
    await assert.rejects(capture.sendReset('a@example.test', createOpaqueToken()));
    check(capture.takeMessages().every(mail => { mail.raw.fill(0); return true; }), 'CAPTURE_CLEANUP_FAILED');
  } finally { sender.close(); }
  report.checks.push('SMTP_external_recipient_oversize_and_capacity_rejected');
  check(!logs.some(line => secrets.some(secret => line.includes(secret)) || line.includes(repository.email)
    || /\/reset-password|password_hash|argon2/.test(line)), 'LOG_SECRET_DISCLOSED');
  report.checks.push('no_tokens_passwords_or_email_in_operational_logs');
  await app.close(); app = undefined;
  await capture.close(); await capture.close(); capture = undefined;
  await assert.rejects(tlsConnect(port, tls.ca), error => error.code === 'ECONNREFUSED');
  await assert.rejects(tlsConnect(smtpPort, tls.ca), error => error.code === 'ECONNREFUSED');
  report.listeners_closed = true; report.capture_memory_cleared = true;
  report.checks.push('HTTPS_SMTP_closed_and_ports_refuse_connections');
  report.status = 'EN_REVISION'; report.stage = 'completed';
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'LOCAL_RECOVERY_CHECK_FAILED';
  process.exitCode = 1;
} finally {
  if (app) await app.close().catch(() => { report.api_close_failed = true; });
  if (capture) await capture.close().catch(() => { report.smtp_close_failed = true; });
  report.checked_at = new Date().toISOString();
  const name = `phase-05-local-recovery-${id}.json`;
  writeFileSync(resolve(root, `docs/test-results/${name}`), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Recuperación local: ${report.status}; etapa: ${report.stage}; informe: ${name}. Sin correo externo ni PostgreSQL.`);
}
