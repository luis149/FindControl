import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ApiClient } from '../dist/tests/api-client.js';
import { MemorySession } from '../dist/tests/session.js';
import { SecureStorageFailure } from '../dist/tests/session-store.js';

// Dobles explícitos: estos tests NO acreditan AndroidKeyStore.
const now = Date.parse('2026-11-30T00:00:00Z');
const iso = ms => new Date(now + ms).toISOString();
const tokens = (letter = 'a', access = 600000) => ({ data: {
  access_token: letter.repeat(43), refresh_token: letter.toUpperCase().repeat(43),
  access_expires_at: iso(access), refresh_expires_at: iso(3600000), session_expires_at: iso(7200000),
} });
const saved = (extra = {}) => ({ version: 1, origin: 'https://a.test', refresh_token: 'A'.repeat(43),
  refresh_expires_at: iso(3600000), session_expires_at: iso(7200000), ...extra });
const reply = value => new Response(JSON.stringify(value), { status: 200 });
const defer = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
function fixture(value = null) {
  let data = value;
  const events = [];
  return { events, get value() { return data; }, store: {
    read: () => { events.push('read'); return Promise.resolve(structuredClone(data)); },
    write: item => { events.push('write'); data = structuredClone(item); return Promise.resolve(); },
    clear: () => { events.push('clear'); data = null; return Promise.resolve(); },
  } };
}
test('persistencia guarda solo refresh/fechas/origen, jamás access/password/perfil', async () => {
  const disk = fixture();
  const session = new MemorySession(new ApiClient('https://a.test', async () => reply(tokens())), () => now, disk.store);
  await session.login('a@example.test', 'synthetic-password');
  assert.equal(session.active, true);
  assert.deepEqual(disk.value, saved());
  assert.doesNotMatch(JSON.stringify(disk.value), /access_token|synthetic-password|example.test/);
  assert.deepEqual(disk.events, ['clear', 'write']);
});
test('restauración siempre rota en API tras borrar generación guardada', async () => {
  const disk = fixture(saved());
  let requests = 0;
  const session = new MemorySession(new ApiClient('https://a.test', async (url, init) => {
    requests++; assert.ok(url.endsWith('/auth/refresh'));
    assert.equal(disk.value, null);
    assert.deepEqual(JSON.parse(init.body), { refresh_token: 'A'.repeat(43) });
    assert.equal(init.headers.Authorization, undefined);
    return reply(tokens('b'));
  }), () => now, disk.store);
  assert.equal(await session.restore(), true);
  assert.equal(requests, 1);
  assert.equal(disk.value.refresh_token, 'B'.repeat(43));
  assert.deepEqual(disk.events, ['read', 'clear', 'write']);
});
test('sin registro persistido no se crea sesión ni llama a API', async () => {
  const disk = fixture();
  const session = new MemorySession(new ApiClient('https://a.test', () => { throw Error('unexpected'); }), () => now, disk.store);
  assert.equal(await session.restore(), false); assert.equal(session.active, false);
  assert.deepEqual(disk.events, ['read']);
});
test('registro corrupto, expirado, de otro origen o con campos extra se borra sin red', async () => {
  for (const record of [
    {}, saved({ origin: 'https://other.test' }), saved({ version: 2 }),
    saved({ refresh_token: 'bad' }), saved({ refresh_expires_at: iso(-1000) }),
    saved({ session_expires_at: iso(-1000) }), saved({ password: 'must-not-accept' }),
    saved({ refresh_expires_at: iso(8000000) }),
  ]) {
    const disk = fixture(record);
    const session = new MemorySession(new ApiClient('https://a.test', () => { throw Error('unexpected'); }), () => now, disk.store);
    assert.equal(await session.restore(), false); assert.equal(session.active, false);
    assert.equal(disk.value, null);
  }
});
test('restauración sin red o token revocado no reutiliza credencial al reiniciar', async () => {
  for (const transport of [
    async () => { throw Error('lost-response'); },
    async () => new Response(null, { status: 401 }),
  ]) {
    const disk = fixture(saved());
    const session = new MemorySession(new ApiClient('https://a.test', transport), () => now, disk.store);
    assert.equal(await session.restore(), false); assert.equal(disk.value, null);
    assert.equal(session.active, false);
    const restarted = new MemorySession(new ApiClient('https://a.test', () => { throw Error('unexpected'); }), () => now, disk.store);
    assert.equal(await restarted.restore(), false);
  }
});
test('fallo de escritura impide acceso y limpia registro sin fallback web', async () => {
  const disk = fixture();
  const session = new MemorySession(new ApiClient('https://a.test', async () => reply(tokens())), () => now, {
    ...disk.store, write: () => Promise.reject(Error('synthetic I/O')),
  });
  await assert.rejects(session.login('a@example.test', 'synthetic-password'), SecureStorageFailure);
  assert.equal(session.active, false); assert.equal(disk.value, null);
});
test('si borrar previo a login falla no se envían credenciales al servidor', async () => {
  let calls = 0;
  const session = new MemorySession(new ApiClient('https://a.test', () => { calls++; throw Error('unexpected'); }), () => now, {
    read: () => Promise.resolve(null), write: () => Promise.resolve(), clear: () => Promise.reject(Error('synthetic I/O')),
  });
  await assert.rejects(session.login('a@example.test', 'synthetic-password'), SecureStorageFailure);
  assert.equal(calls, 0); assert.equal(session.active, false);
});
test('logout borra durablemente y RAM incluso con API caída', async () => {
  const disk = fixture();
  const session = new MemorySession(new ApiClient('https://a.test', async url => {
    if (url.endsWith('/login')) return reply(tokens());
    throw Error('offline');
  }), () => now, disk.store);
  await session.login('a@example.test', 'synthetic-password');
  const result = session.logout(); assert.equal(session.active, false);
  assert.equal(await result, false); assert.equal(disk.value, null);
});
test('logout intenta revocar API pero no anuncia borrado durable si storage falla', async () => {
  let fail = false; let revoked = false;
  const disk = fixture();
  const session = new MemorySession(new ApiClient('https://a.test', async url => {
    if (url.endsWith('/login')) return reply(tokens());
    revoked = true; return new Response(null, { status: 204 });
  }), () => now, { ...disk.store, clear: () => fail ? Promise.reject(Error('synthetic I/O')) : disk.store.clear() });
  await session.login('a@example.test', 'synthetic-password'); fail = true;
  await assert.rejects(session.logout(), SecureStorageFailure);
  assert.equal(revoked, true); assert.equal(session.active, false);
});
test('refresh tardío tras logout no vuelve a escribir secretos ni reabrir acceso', async () => {
  const disk = fixture(); const entered = defer(); const gate = defer();
  const session = new MemorySession(new ApiClient('https://a.test', async url => {
    if (url.endsWith('/login')) return reply(tokens('a', 1000));
    if (url.endsWith('/refresh')) { entered.resolve(); await gate.promise; return reply(tokens('b')); }
    return new Response(null, { status: 204 });
  }), () => now, disk.store);
  await session.login('a@example.test', 'synthetic-password');
  const read = session.profile(); const rejected = assert.rejects(read, { status: 401 });
  await entered.promise;
  await session.logout(); gate.resolve(); await rejected;
  assert.equal(disk.value, null); assert.equal(session.active, false);
  assert.equal(disk.events.filter(event => event === 'write').length, 1);
});
test('logout durante escritura espera su fin y borra después; respuesta vieja no restaura', async () => {
  const disk = fixture(); const entered = defer(); const gate = defer();
  const session = new MemorySession(new ApiClient('https://a.test', async () => reply(tokens())), () => now, {
    ...disk.store, write: async value => { entered.resolve(); await gate.promise; await disk.store.write(value); },
  });
  const login = session.login('a@example.test', 'synthetic-password');
  const rejected = assert.rejects(login);
  await entered.promise;
  const logout = session.logout(); gate.resolve(); await logout; await rejected;
  assert.equal(disk.value, null); assert.equal(session.active, false);
  assert.deepEqual(disk.events, ['clear', 'write', 'clear']);
});
test('native hardening: Keystore/noBackup/AES-GCM, backup y logging/inspección desactivados', () => {
  const root = new URL('../android/app/src/main/', import.meta.url);
  const vault = readFileSync(new URL('java/ec/fincontrol/app/SessionVault.java', root), 'utf8');
  const plugin = readFileSync(new URL('java/ec/fincontrol/app/SecureSessionPlugin.java', root), 'utf8');
  const manifest = readFileSync(new URL('AndroidManifest.xml', root), 'utf8');
  assert.match(vault, /AndroidKeyStore/); assert.match(vault, /getNoBackupFilesDir/);
  assert.match(vault, /setRandomizedEncryptionRequired\(true\)/);
  assert.ok(vault.indexOf('store.deleteEntry(alias)') < vault.indexOf('file.delete()'));
  assert.doesNotMatch(plugin + vault, /Log\.|printStackTrace|SharedPreferences|setUserAuthenticationRequired\(false\)/);
  assert.match(plugin, /new ArrayBlockingQueue<>\(16\)/);
  assert.match(manifest, /android:allowBackup="false"/); assert.match(manifest, /android:usesCleartextTraffic="false"/);
  const config = JSON.parse(readFileSync(new URL('../capacitor.config.json', import.meta.url), 'utf8'));
  assert.equal(config.loggingBehavior, 'none'); assert.equal(config.android.webContentsDebuggingEnabled, false);
  assert.doesNotMatch(readFileSync(new URL('res/xml/network_security_config.xml', root), 'utf8'), /src="user"/);
});
