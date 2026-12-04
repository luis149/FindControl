import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { parseOptions, Algorithm, Version } from '@node-rs/argon2';
import { Argon2Passwords, isValidPassword, isCurrentPasswordHash, passwordPolicy } from '../dist/auth/passwords.js';
import { HashWorkQueue } from '../dist/auth/hash-work-queue.js';
import { createOpaqueToken, hashOpaqueToken, isOpaqueToken, createSessionCredentials, sessionDeadline, sessionDurations } from '../dist/auth/tokens.js';

test('contraseña15–128 puntosUnicode, sin truncar/normalizar y máximo512bytes', () => {
  assert.equal(isValidPassword('a'.repeat(14)), false);
  assert.equal(isValidPassword('a'.repeat(15)), true);
  assert.equal(isValidPassword('🧾'.repeat(128)), true);
  assert.equal(isValidPassword('🧾'.repeat(129)), false);
  assert.equal(isValidPassword('a'.repeat(129)), false);
  assert.equal(isValidPassword('a'.repeat(14) + '\ud800'), false);
  assert.equal(isValidPassword('a'.repeat(14) + '\udc00'), false);
  assert.equal(isValidPassword(null), false);
  assert.equal(isValidPassword({ password: 'a'.repeat(15) }), false);
  assert.equal(isValidPassword(' '.repeat(15)), true); // No regla silenciosa de símbolos/trim.
  assert.equal(passwordPolicy.memoryKiB, 65536);
});
test('Argon2id nativo real: parámetros, salt aleatorio y contraseña correcta/errónea', async () => {
  const passwords = new Argon2Passwords();
  const value = '  contraseña sintética 🧾  ';
  const first = await passwords.hash(value), second = await passwords.hash(value);
  const options = parseOptions(first);
  assert.equal(options.algorithm, Algorithm.Argon2id);
  assert.equal(options.version, Version.V0x13);
  assert.equal(options.memoryCost, 65536);
  assert.equal(options.timeCost, 3);
  assert.equal(options.parallelism, 1);
  assert.equal(options.saltLen, 16);
  assert.equal(options.outputLen, 32);
  const require = createRequire(import.meta.url);
  assert.ok(Object.keys(require.cache).some(path => path.includes('@node-rs') && /argon2[^/\\]*\.node$/.test(path)),
    'Se requiere binding nativo cargado, no un doble o fallback WASM.');
  assert.notEqual(first, second);
  assert.equal(first.includes(value), false);
  assert.equal(isCurrentPasswordHash(first), true);
  assert.equal(await passwords.verify(value, first), true);
  assert.equal(await passwords.verify(value.trim(), first), false);
  assert.equal(await passwords.verify('otra contraseña sintética', first), false);
});
test('hash Unicode no equipara representaciones normalizadas diferentes ni trunca', async () => {
  const passwords = new Argon2Passwords();
  const decomposed = 'clave larga cafe\u0301 sintética';
  const encoded = await passwords.hash(decomposed);
  assert.equal(await passwords.verify(decomposed, encoded), true);
  assert.equal(await passwords.verify(decomposed.normalize('NFC'), encoded), false);
  const long = '🧾'.repeat(128);
  assert.equal(await passwords.verify(long, await passwords.hash(long)), true);
  const withNull = 'contraseña sintética\0A';
  const nullHash = await passwords.hash(withNull);
  assert.equal(await passwords.verify(withNull, nullHash), true);
  assert.equal(await passwords.verify('contraseña sintética\0B', nullHash), false);
});
test('PHC ajeno, costes arbitrarios y contraseñas inválidas fallan sin ejecutar hash arbitrario', async () => {
  const passwords = new Argon2Passwords();
  const encoded = await passwords.hash('una contraseña sintética');
  for (const bad of ['synthetic', encoded.replace('m=65536', 'm=4294967295'),
    encoded.replace('t=3', 't=1'), encoded.replace('argon2id', 'argon2i'), encoded + '\n']) {
    assert.equal(isCurrentPasswordHash(bad), false);
    assert.equal(await passwords.verify('una contraseña sintética', bad), false);
  }
  await assert.rejects(passwords.hash('short'), error => error.statusCode === 422);
  assert.equal(await passwords.verify('short', encoded), false);
});
test('cola reserva y transfiere puestos, limita espera y libera tras error', async () => {
  const queue = new HashWorkQueue(1, 1);
  let releaseFirst;
  const first = queue.run(() => new Promise(resolve => { releaseFirst = resolve; }));
  await Promise.resolve();
  let secondStarted = false;
  const second = queue.run(async () => { secondStarted = true; return 'second'; });
  await assert.rejects(queue.run(async () => 'overflow'), error => error.statusCode === 503);
  assert.equal(secondStarted, false);
  releaseFirst('first');
  assert.equal(await first, 'first');
  assert.equal(await second, 'second');
  await assert.rejects(queue.run(async () => { throw Error('synthetic'); }), /synthetic/);
  assert.equal(await queue.run(async () => 'recovered'), 'recovered');
  assert.throws(() => new HashWorkQueue(0, 1));
  assert.throws(() => new HashWorkQueue(1, 33));
});
test('cola sin espera no admite llamada nueva antes de liberar tarea anterior', async () => {
  const queue = new HashWorkQueue(1, 0);
  const first = queue.run(async () => 1);
  await assert.rejects(queue.run(async () => 2), error => error.statusCode === 503);
  assert.equal(await first, 1);
  assert.equal(await queue.run(async () => 3), 3);
});
test('tokens CSPRNG32bytes base64url canónico; persistencia solo SHA256', () => {
  const tokens = Array.from({ length: 128 }, () => createOpaqueToken());
  assert.equal(new Set(tokens).size, 128);
  for (const token of tokens) {
    assert.equal(isOpaqueToken(token), true);
    assert.equal(Buffer.from(token, 'base64url').length, 32);
    assert.equal(hashOpaqueToken(token), createHash('sha256').update(token).digest('hex'));
    assert.match(hashOpaqueToken(token), /^[0-9a-f]{64}$/);
  }
  for (const bad of [null, '', 'A'.repeat(42), 'A'.repeat(44), 'A'.repeat(42) + 'B', tokens[0] + '=', { token: tokens[0] }]) {
    assert.equal(isOpaqueToken(bad), false);
    assert.throws(() => hashOpaqueToken(bad));
  }
});
test('expiraciones15min/7d limitadas por30d absoluto sin extender al rotar', () => {
  const now = new Date('2026-11-27T12:00:00Z'), deadline = sessionDeadline(now);
  assert.equal(deadline.toISOString(), '2026-12-27T12:00:00.000Z');
  const first = createSessionCredentials(deadline, now);
  assert.equal(first.response.access_expires_at, '2026-11-27T12:15:00.000Z');
  assert.equal(first.response.refresh_expires_at, '2026-12-04T12:00:00.000Z');
  assert.notEqual(first.response.access_token, first.response.refresh_token);
  assert.equal(first.persistence.accessHash, hashOpaqueToken(first.response.access_token));
  assert.equal(first.persistence.refreshHash, hashOpaqueToken(first.response.refresh_token));
  assert.equal(JSON.stringify(first.persistence).includes(first.response.access_token), false);
  const nearEnd = new Date(deadline.getTime() - 1);
  const last = createSessionCredentials(deadline, nearEnd);
  assert.equal(last.response.access_expires_at, deadline.toISOString());
  assert.equal(last.response.refresh_expires_at, deadline.toISOString());
  assert.equal(last.response.session_expires_at, first.response.session_expires_at);
  assert.throws(() => createSessionCredentials(deadline, deadline));
  assert.throws(() => createSessionCredentials(new Date(now.getTime() + sessionDurations.sessionMs + 1), now));
  assert.throws(() => sessionDeadline(new Date('invalid')));
});
