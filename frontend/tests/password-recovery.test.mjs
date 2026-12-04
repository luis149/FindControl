import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiClient } from '../dist/tests/api-client.js';
import { recoveryToken, validNewPassword, confirmRecovery } from '../dist/tests/password-recovery.js';

const origin = 'https://127.0.0.1:3443';
const token = 'A'.repeat(43);
const link = `${origin}/reset-password#token=${token}`;
test('recuperación admite solo origen/ruta/fragmento exactos y token canónico', () => {
  assert.equal(recoveryToken(link, origin), token);
  for (const input of [
    link.replace('https:', 'http:'), link.replace('127.0.0.1', 'other.test'),
    link.replace('/reset-password', '/another'), `${origin}/reset-password?token=${token}`,
    `${link}&extra=x`, link.replace('#token=', '#other='), link.slice(0,-1) + 'B',
    link.replace('https://', 'https://user:password@'), 'invalid', 'x'.repeat(2049),
  ]) assert.throws(() => recoveryToken(input, origin), { status: 422 });
});
test('contraseña Unicode sin recorte/normalización, límites reales y confirmación', () => {
  assert.equal(validNewPassword('x'.repeat(14)), false);
  assert.equal(validNewPassword('x'.repeat(15)), true);
  assert.equal(validNewPassword('x'.repeat(129)), false);
  assert.equal(validNewPassword('😀'.repeat(128)), true);
  assert.equal(validNewPassword('x'.repeat(15)+'\ud800'), false);
});
test('confirmación usa POST sin Bearer, token solo cuerpo, sin éxito con contenido supuesto', async () => {
  let count = 0;
  const api = new ApiClient(origin, async (url, init) => {
    count++;
    assert.equal(url, `${origin}/v1/auth/password-reset/confirm`);
    assert.equal(init.method, 'POST');
    assert.equal(init.headers.Authorization, undefined);
    assert.deepEqual(JSON.parse(init.body), { token, new_password: ' a password with spaces ' });
    return new Response(null, { status: 204 });
  });
  await confirmRecovery(api, link, ' a password with spaces ', ' a password with spaces ');
  assert.equal(count, 1);
});
test('validación inválida o confirmación distinta no envía solicitud', async () => {
  let count = 0;
  const api = new ApiClient(origin, () => { count++; throw Error('unexpected'); });
  await assert.rejects(confirmRecovery(api, link, 'short', 'short'), { status: 422 });
  await assert.rejects(confirmRecovery(api, link, 'long enough password', 'different'), { status: 422 });
  await assert.rejects(confirmRecovery(api, 'invalid', 'long enough password', 'long enough password'), { status: 422 });
  assert.equal(count, 0);
});
test('503 deshabilitado y422 usado/vencido se conservan sin reintento', async () => {
  for (const status of [503,422]) {
    let count = 0;
    const api = new ApiClient(origin, async () => { count++; return new Response(null, { status }); });
    await assert.rejects(confirmRecovery(api, link, 'long enough password', 'long enough password'), { status });
    assert.equal(count, 1);
  }
});
test('respuesta perdida no consume token de nuevo ni filtra error privado', async () => {
  let count = 0;
  const api = new ApiClient(origin, () => { count++; throw Error('synthetic-private'); });
  await assert.rejects(confirmRecovery(api, link, 'long enough password', 'long enough password'),
    error => error.status === 0 && !error.message.includes('synthetic-private'));
  assert.equal(count, 1);
});
