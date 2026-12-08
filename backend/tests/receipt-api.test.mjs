import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createApp } from '../dist/app.js';
import { ApiError } from '../dist/shared/errors.js';
import { loadConfig } from '../dist/config.js';
import { readFileSync } from 'node:fs';
import { requireReceiptHttpsAuthorization, validateReceiptFixtureRows } from '../operations/verify-receipt-https.mjs';
import { requireReceiptRecoveryAuthorization, validateReceiptRecoveryRows, receiptRecoveryId } from '../operations/recover-receipt-a6c5b2a2.mjs';

// Fastify real; autenticación y motor DOBLES. No certificar SQL/HTTPS/Android.
const identities = { A: { userId: randomUUID(), sessionId: randomUUID() }, B: { userId: randomUUID(), sessionId: randomUUID() } };
const bytes = Buffer.from([255, 216, 255, 192, 0, 8, 8, 0, 120, 0, 100, 1]);
const payload = () => ({ consent: true, mime: 'image/jpeg', data: bytes.toString('base64') });
const result = () => ({ candidates: { merchant: 'FICTICIO', date: '2026-12-04', total: '20.05', currency: 'USD', category: null },
  warnings: ['MANUAL_REVIEW_REQUIRED', 'CATEGORY_REQUIRED'], raw_text: 'PRIVATE_ENGINE_TEXT', elapsedMs: 100 });
async function fixture(t, overrides = {}) {
  const calls = []; let revoked = false;
  const engine = { available: true, extract: async input => { calls.push(Buffer.from(input)); return result(); }, close: async () => {}, ...overrides };
  const app = await createApp({ origins: ['https://localhost'], receiptOcr: engine,
    database: { ready: async () => true, close: async () => {} },
    auth: { close: async () => {}, authenticate: async header => {
      const user = header === 'Bearer synthetic-A' ? identities.A : header === 'Bearer synthetic-B' ? identities.B : undefined;
      if (!user || revoked) throw new ApiError(401, 'UNAUTHENTICATED', 'Se requiere una sesión válida.');
      return user;
    } } });
  t.after(() => app.close());
  const post = (user = 'A', body = payload(), extra = {}) => app.inject({ method: 'POST', url: '/v1/receipts/extract',
    headers: user ? { authorization: `Bearer synthetic-${user}` } : {}, payload: body, ...extra });
  return { app, post, calls, revoke: () => { revoked = true; } };
}
test('OCR API autentica antes de leer JSON y disponibilidad disabled no toca motor', async t => {
  const f = await fixture(t, { available: false });
  const anon = await f.app.inject({ method: 'POST', url: '/v1/receipts/extract', headers: { 'content-type': 'application/json' }, payload: '{invalid' });
  assert.equal(anon.statusCode, 401);
  assert.equal((await f.post()).statusCode, 503);
  const status = await f.app.inject({ url: '/v1/receipts/ocr', headers: { authorization: 'Bearer synthetic-A' } });
  assert.equal(status.json().data.available, false); assert.equal(f.calls.length, 0);
});
test('OCR API A/B no comparte resultados, filtra métricas/texto crudo y no guarda', async t => {
  const f = await fixture(t);
  for (const user of ['A', 'B']) {
    const response = await f.post(user);
    assert.equal(response.statusCode, 200);
    assert.equal(response.json().data.saved, false);
    assert.equal(response.json().data.candidates.total, '20.05');
    assert.doesNotMatch(response.body, /PRIVATE_ENGINE_TEXT|elapsedMs|userId|sessionId/);
    assert.equal(response.headers['cache-control'], 'no-store');
  }
  assert.equal(f.calls.length, 2); assert.deepEqual(f.calls[0], bytes);
});
test('OCR API exige consentimiento literal y esquema exacto, MIME/base64/firma/dimensiones válidos', async t => {
  const f = await fixture(t);
  for (const extra of [{ consent: false }, { consent: 'true' }, { user_id: identities.B.userId }, { mime: 'image/svg+xml' }, { path: 'file:///a' }]) {
    assert.equal((await f.post('A', { ...payload(), ...extra })).statusCode, 400);
  }
  assert.equal(f.calls.length, 0);
  // Otro usuario para no consumir cuota ya probada por las cinco entradas inválidas.
  assert.equal((await f.post('B', { ...payload(), data: 'file:///a.jpg' })).statusCode, 422);
  assert.equal((await f.post('B', { ...payload(), mime: 'image/png' })).statusCode, 422);
  assert.equal((await f.post('B', { ...payload(), data: Buffer.from('not-a-jpeg').toString('base64') })).statusCode, 422);
  assert.equal((await f.post('B', payload(), { url: '/v1/receipts/extract?user_id=x' })).statusCode, 400);
});
test('OCR API reserva capacidad antes de parsear, busy429 y libera tras fallo de validación', async t => {
  let complete, entered;
  const started = new Promise(resolve => { entered = resolve; });
  const f = await fixture(t, { extract: () => new Promise(resolve => { complete = resolve; entered(); }) });
  const pending = f.post().then(response => response);
  await started;
  const rejected = await f.post('B', payload());
  assert.equal(rejected.statusCode, 429);
  complete(result()); assert.equal((await pending).statusCode, 200);
  assert.equal((await f.post('B', { consent: false })).statusCode, 400);
});
test('OCR API reautentica antes de entregar, no filtra errores ni salida inválida', async t => {
  let f;
  f = await fixture(t, { extract: async () => { f.revoke(); return result(); } });
  assert.equal((await f.post()).statusCode, 401);
  const invalid = await fixture(t, { extract: async () => ({ ...result(), candidates: { ...result().candidates, category: 'guess' } }) });
  assert.equal((await invalid.post()).statusCode, 503);
  const failed = await fixture(t, { extract: async () => { throw Error('SECRET_PATH'); } });
  const response = await failed.post(); assert.equal(response.statusCode, 503); assert.doesNotMatch(response.body, /SECRET_PATH/);
});
test('OCR API cuota cinco entradas por usuario y rechazo de cuerpos excesivos sin cambiar límite general', async t => {
  const f = await fixture(t);
  for (let i = 0; i < 5; i++) assert.equal((await f.post()).statusCode, 200);
  assert.equal((await f.post()).statusCode, 429);
  const huge = await f.post('B', { ...payload(), data: 'A'.repeat(7 * 1024 * 1024) });
  assert.equal(huge.statusCode, 413);
  assert.equal((await f.post('B')).statusCode, 200);
});
test('OCR amplía solo espera del motor tras validar imagen y restaura idle global incluso tras error', async t => {
  for (const fail of [false, true]) {
    let socket;
    const timeouts = [];
    const f = await fixture(t, { extract: async () => {
      assert.equal(socket.timeout, 35000);
      if (fail) throw Error('SYNTHETIC_FAILURE');
      return result();
    } });
    f.app.addHook('preHandler', (request, _reply, done) => {
      socket = request.raw.socket;
      socket.timeout = 10000;
      socket.setTimeout = value => { socket.timeout = value; timeouts.push(value); return socket; };
      done();
    });
    const response = await f.post();
    assert.equal(response.statusCode, fail ? 503 : 200);
    assert.deepEqual(timeouts, [35000, 10000]);
    assert.equal(f.app.initialConfig.connectionTimeout, 10000);
  }
});
test('config OCR disabled por defecto y rechaza modos/proveedores no aprobados', () => {
  const env = { NODE_ENV: 'test', DB_HOST: '127.0.0.1', DB_PORT: '5432', DB_NAME: 'fincontrol_test',
    DB_USER: 'fincontrol_test_app', DB_PASSWORD: 'synthetic', TLS_CERT_FILE: 'x', TLS_KEY_FILE: 'y' };
  assert.equal(loadConfig(env).receiptOcr, undefined);
  assert.equal(loadConfig({ ...env, RECEIPT_OCR_MODE: 'local' }).receiptOcr, 'local');
  assert.throws(() => loadConfig({ ...env, RECEIPT_OCR_MODE: 'external' }), /INVALID_RECEIPT_OCR_MODE/);
});
test('OCR API desconexión simulada aborta motor y retiene cupo hasta asentarse el trabajo', async t => {
  let request, complete, entered, signal;
  const started = new Promise(resolve => { entered = resolve; });
  const f = await fixture(t, { extract: (_input, receivedSignal) => {
    signal = receivedSignal;
    return new Promise(resolve => { complete = resolve; entered(); });
  } });
  f.app.addHook('preHandler', (incoming, _reply, done) => { request = incoming; done(); });
  const pending = f.post().then(response => response);
  await started;
  request.raw.emit('aborted'); // Evento DOBLE; no socket/TLS real.
  assert.equal(signal.aborted, true);
  assert.equal((await f.post('B')).statusCode, 429);
  complete(result());
  assert.equal((await pending).statusCode, 503);
  // Liberado solo después de asentarse el motor.
  assert.equal((await f.post('B', { consent: false })).statusCode, 400);
});
test('ensayo HTTPS OCR exige permiso exacto/Windows antes de claves, esquema y listener', () => {
  const flag = '--confirm-test-receipt-https-own-cleanup';
  requireReceiptHttpsAuthorization([flag], 'win32');
  for (const args of [[], [flag, flag], ['--confirm-synthetic-receipt-api']]) {
    assert.throws(() => requireReceiptHttpsAuthorization(args, 'win32'), /EXPLICIT_RECEIPT_HTTPS/);
  }
  assert.throws(() => requireReceiptHttpsAuthorization([flag], 'linux'), /EXPLICIT_RECEIPT_HTTPS/);
  const source = readFileSync(new URL('../operations/verify-receipt-https.mjs', import.meta.url), 'utf8');
  assert.ok(source.indexOf('requireReceiptHttpsAuthorization(args, platform);') < source.indexOf('ca = readFileSync'));
  assert.match(source, /host: '127.0.0.1', port: 0/);
  assert.match(source, /rejectUnauthorized: true/);
  assert.doesNotMatch(source, /NODE_TLS_REJECT_UNAUTHORIZED|rejectUnauthorized: false|dotenv|startRuntime|adb.exe/);
});
test('retirada OCR HTTPS rechaza datos ajenos/finanzas/tokens y sesiones activas (validador doble)', () => {
  const ids = [randomUUID(), randomUUID()], emails = ['a@example.test', 'b@example.test'], hashes = ['a', 'b', 'c', 'd'];
  const rows = { users: ids.map((id, i) => ({ id, email_normalized: emails[i] })),
    profiles: ids.map(user_id => ({ user_id })), preferences: ids.map(user_id => ({ user_id })),
    sessions: ids.map(user_id => ({ user_id, revoked_at: '2026-12-04T00:00:00Z' })),
    access_tokens: ids.map((user_id, i) => ({ user_id, token_hash: hashes[i] })),
    refresh_tokens: ids.map((user_id, i) => ({ user_id, token_hash: hashes[i + 2] })),
    categories: Array.from({ length: 10 }, () => ({ user_id: null })),
    transactions: [], budgets: [], goals: [], goal_entries: [], notifications: [], deletion_jobs: [],
    idempotency_operations: [], password_reset_tokens: [] };
  validateReceiptFixtureRows(rows, ids, emails, hashes);
  for (const change of [
    value => value.transactions.push({ user_id: ids[0] }),
    value => value.users[0].email_normalized = 'foreign@example.test',
    value => value.profiles[0].user_id = randomUUID(),
    value => value.access_tokens[0].token_hash = 'unknown',
    value => value.sessions[0].revoked_at = null,
  ]) {
    const altered = structuredClone(rows); change(altered);
    assert.throws(() => validateReceiptFixtureRows(altered, ids, emails, hashes), /REFUSE_CLEANUP/);
  }
});
test('ensayo OCR HTTPS preserva SQL tras fallos; retirada solo tras snapshot/fixtures y cierre API', () => {
  const source = readFileSync(new URL('../operations/verify-receipt-https.mjs', import.meta.url), 'utf8');
  assert.ok(source.indexOf('await app.close(); appClosed = true;') < source.indexOf('await scope.removeOwn(validateFixtures)'));
  assert.match(source, /snapshot = await scope.snapshot\(\); await validateFixtures\(\)/);
  const failure = source.slice(source.indexOf('  } catch (error) {'));
  assert.doesNotMatch(failure, /removeOwn|DROP |\.migrate\(/);
  assert.match(source, /flag: 'wx'/);
  assert.match(source, /freemem\(\) >= 768/);
  assert.ok(source.indexOf('SYNTHETIC_OCR_FIXTURE_MISMATCH') < source.indexOf('await scope.open()'));
});
test('recuperación OCR exige permiso de UUID fijo/Windows y no migra ni relaja guardia de vacío', () => {
  const flag = '--confirm-recover-receipt-a6c5b2a2-own-test-cleanup';
  requireReceiptRecoveryAuthorization([flag], 'win32');
  for (const args of [[], [flag, flag], ['--confirm-test-receipt-https-own-cleanup']]) {
    assert.throws(() => requireReceiptRecoveryAuthorization(args, 'win32'), /EXPLICIT_RECEIPT_RECOVERY/);
  }
  assert.throws(() => requireReceiptRecoveryAuthorization([flag], 'linux'), /EXPLICIT_RECEIPT_RECOVERY/);
  const source = readFileSync(new URL('../operations/recover-receipt-a6c5b2a2.mjs', import.meta.url), 'utf8');
  assert.match(source, /scope.snapshot\(\) === expectedSnapshot/);
  assert.match(source, /scope.inventory\(\) === expectedInventory/);
  assert.match(source, /await scope.removeOwn\(validate\)/);
  assert.doesNotMatch(source, /scope\.migrate\(|scope\.open\(|DROP |fincontrol_dev/);
  assert.doesNotMatch(source.slice(source.indexOf('  } catch {')), /removeOwn/);
});
test('recuperación rechaza finanzas/usuarios/propiedad/sesiones cambiados (solo validador doble)', () => {
  const ids = [randomUUID(), randomUUID()];
  const rows = { users: ids.map((id, i) => ({ id, status: 'active',
    email_normalized: `receipt-https-${i === 0 ? 'a' : 'b'}-${receiptRecoveryId}@example.test` })),
    profiles: ids.map(user_id => ({ user_id })), preferences: ids.map(user_id => ({ user_id })),
    sessions: ids.map(user_id => ({ user_id, revoked_at: null })),
    access_tokens: ids.map(user_id => ({ user_id })), refresh_tokens: ids.map(user_id => ({ user_id })),
    categories: Array.from({ length: 10 }, () => ({ user_id: null })), transactions: [],
    budgets: [], goals: [], goal_entries: [], notifications: [], deletion_jobs: [],
    idempotency_operations: [], password_reset_tokens: [] };
  validateReceiptRecoveryRows(rows);
  for (const change of [
    value => value.transactions.push({ user_id: ids[0] }),
    value => value.users[0].email_normalized = 'foreign@example.test',
    value => value.profiles[0].user_id = randomUUID(),
    value => value.sessions[0].revoked_at = '2026-12-04',
    value => value.users[0].status = 'disabled',
  ]) {
    const altered = structuredClone(rows); change(altered);
    assert.throws(() => validateReceiptRecoveryRows(altered), /REFUSE_RECOVERY/);
  }
});
