import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiClient, ApiFailure } from '../dist/tests/api-client.js';
import { MemorySession } from '../dist/tests/session.js';
import { parsePublicConfig } from '../operations/public-config.mjs';

const now = Date.parse('2026-11-30T00:00:00Z');
const iso = delta => new Date(now + delta).toISOString();
const data = (access = 'a', expires = 600000) => ({ data: {
  access_token: access.repeat(43), refresh_token: 'r'.repeat(43),
  access_expires_at: iso(expires), refresh_expires_at: iso(3600000), session_expires_at: iso(7200000),
} });
const reply = value => new Response(JSON.stringify(value), { status: 200, headers: { 'content-type': 'application/json' } });
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };

test('cliente no pasa ApiClient como receptor this al fetch nativo', async () => {
  let calls = 0;
  const client = new ApiClient('https://a.test', function () {
    assert.equal(this, undefined, 'Un transporte WebIDL no acepta ApiClient como receptor');
    calls++;
    return Promise.resolve(reply({ data: { status: 'accepted' } }));
  });
  await client.request('/auth/register', 'POST', { synthetic: true });
  assert.equal(calls, 1);
});

test('configuración pública: allowlist, HTTPS y rechazo de secretos/query/rutas/duplicados', () => {
  assert.throws(() => parsePublicConfig(''), /API_BASE_URL_REQUIRED/);
  assert.throws(() => parsePublicConfig('# sin configuración'), /API_BASE_URL_REQUIRED/);
  assert.deepEqual(parsePublicConfig('# comentario\nAPI_BASE_URL=https://api.example.test/'), { apiBaseUrl: 'https://api.example.test' });
  for (const text of ['DATABASE_URL=x', 'API_BASE_URL=http://localhost:3443', 'API_BASE_URL=https://a.test/v1',
    'API_BASE_URL=https://user:password@a.test', 'API_BASE_URL=https://a.test/?token=x',
    'API_BASE_URL=https://a.test/#x', "API_BASE_URL=https://a'test", 'API_BASE_URL=https://a.test\nAPI_BASE_URL=https://b.test']) {
    assert.throws(() => parsePublicConfig(text));
  }
});
test('cliente: URL limitada, Bearer solo explícito, sin cookies, caché, redirecciones ni reintentos', async () => {
  const calls = [];
  const client = new ApiClient('https://api.example.test', async (url, init) => {
    calls.push({ url, init });
    return reply({ data: {} });
  });
  await client.request('/me', 'GET', undefined, 'synthetic-token');
  assert.equal(calls[0].url, 'https://api.example.test/v1/me');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer synthetic-token');
  assert.equal(calls[0].init.credentials, 'omit');
  assert.equal(calls[0].init.redirect, 'error');
  assert.equal(calls[0].init.cache, 'no-store');
  assert.equal(calls[0].init.referrerPolicy, 'no-referrer');
  assert.ok(calls[0].init.signal instanceof AbortSignal);
  await assert.rejects(client.request('https://other.example.test', 'GET'), /INVALID_API_PATH/);
  assert.equal(calls.length, 1);
});
test('cliente: errores no exponen cuerpo interno ni contraseña ni stack remoto', async () => {
  const client = new ApiClient('https://a.test', async () => new Response('private-synthetic', { status: 401 }));
  await assert.rejects(client.request('/auth/login', 'POST', { password: 'synthetic' }),
    error => error instanceof ApiFailure && error.status === 401 && !error.message.includes('private'));
  const network = new ApiClient('https://a.test', async () => { throw Error('private transport error'); });
  await assert.rejects(network.request('/me', 'GET'), error => error.status === 0 && !error.message.includes('private'));
});
test('cliente: 204 vacío y JSON inválido manejados sin éxito falso', async () => {
  const client = new ApiClient('https://a.test', async () => new Response(null, { status: 204 }));
  assert.equal(await client.request('/auth/logout', 'POST'), undefined);
  const broken = new ApiClient('https://a.test', async () => new Response('not-json'));
  await assert.rejects(broken.request('/me', 'GET'), { status: 502 });
});
test('sesión: login normaliza correo, preserva contraseña y no expone tokens en perfil', async () => {
  const calls = [];
  const client = new ApiClient('https://a.test', async (url, init) => {
    calls.push({ url, init });
    return reply(url.endsWith('/login') ? data() : { data: {
      name: 'Usuario ficticio', email: 'a@example.test', timezone: 'America/Guayaquil', internal_secret: 'not-for-ui',
    } });
  });
  const session = new MemorySession(client, () => now);
  await session.login(' A@EXAMPLE.TEST ', ' password with spaces ');
  assert.deepEqual(JSON.parse(calls[0].init.body), { email: 'a@example.test', password: ' password with spaces ' });
  assert.equal(calls[0].init.headers.Authorization, undefined);
  assert.equal(session.active, true);
  assert.deepEqual(await session.profile(), { name: 'Usuario ficticio', email: 'a@example.test', timezone: 'America/Guayaquil' });
});
test('sesión: dos lecturas paralelas comparten un único refresh de token próximo a vencer', async () => {
  let refreshes = 0; let profiles = 0;
  const gate = deferred();
  const session = new MemorySession(new ApiClient('https://a.test', async (url, init) => {
    if (url.endsWith('/login')) return reply(data('a', 1000));
    if (url.endsWith('/refresh')) {
      refreshes++; assert.equal(init.headers.Authorization, undefined);
      assert.deepEqual(JSON.parse(init.body), { refresh_token: 'r'.repeat(43) });
      await gate.promise; return reply(data('b'));
    }
    profiles++; assert.equal(init.headers.Authorization, `Bearer ${'b'.repeat(43)}`);
    return reply({ data: { name: 'A', email: 'a@example.test', timezone: 'UTC' } });
  }), () => now);
  await session.login('a@example.test', 'synthetic password');
  const a = session.profile(); const b = session.profile();
  assert.equal(refreshes, 1); gate.resolve();
  await Promise.all([a, b]); assert.equal(refreshes, 1); assert.equal(profiles, 2);
});
test('sesión: refresh con respuesta perdida invalida localmente y nunca se reintenta', async () => {
  let count = 0;
  const session = new MemorySession(new ApiClient('https://a.test', async url => {
    if (url.endsWith('/login')) return reply(data('a', 1000));
    count++; throw Error('lost response');
  }), () => now);
  await session.login('a@example.test', 'synthetic password');
  await assert.rejects(session.profile(), { status: 0 });
  assert.equal(session.active, false);
  await assert.rejects(session.profile(), { status: 401 });
  assert.equal(count, 1);
});
test('sesión: logout borra localmente antes de esperar red e informa revocación no confirmada', async () => {
  const gate = deferred();
  const session = new MemorySession(new ApiClient('https://a.test', async url => {
    if (url.endsWith('/login')) return reply(data());
    await gate.promise; throw Error('offline');
  }), () => now);
  await session.login('a@example.test', 'synthetic password');
  const closed = session.logout();
  assert.equal(session.active, false); gate.resolve();
  assert.equal(await closed, false);
});
test('sesión: refresh tardío no restaura sesión después de logout', async () => {
  const gate = deferred();
  const session = new MemorySession(new ApiClient('https://a.test', async url => {
    if (url.endsWith('/login')) return reply(data('a', 1000));
    if (url.endsWith('/refresh')) { await gate.promise; return reply(data('b')); }
    return new Response(null, { status: 204 });
  }), () => now);
  await session.login('a@example.test', 'synthetic password');
  const read = session.profile(); const rejection = assert.rejects(read, { status: 401 });
  assert.equal(await session.logout(), true); gate.resolve();
  await rejection; assert.equal(session.active, false);
});
test('sesión: login tardío invalidado por borrado no reabre acceso', async () => {
  const gate = deferred();
  const session = new MemorySession(new ApiClient('https://a.test', async () => {
    await gate.promise; return reply(data());
  }), () => now);
  const login = session.login('a@example.test', 'synthetic password');
  const rejection = assert.rejects(login, { status: 401 });
  session.clear(); gate.resolve(); await rejection; assert.equal(session.active, false);
});
test('sesión: expiración absoluta y refresh vencido rechazan antes de GET privado', async () => {
  let clock = now; let reads = 0;
  const session = new MemorySession(new ApiClient('https://a.test', async url => {
    if (url.endsWith('/login')) return reply(data());
    reads++; return reply({});
  }), () => clock);
  await session.login('a@example.test', 'synthetic password');
  clock += 7200001;
  await assert.rejects(session.profile(), { status: 401 });
  assert.equal(reads, 0); assert.equal(session.active, false);
});
test('sesión: perfil pendiente se descarta al cerrar, 401 invalida sesión', async () => {
  const gate = deferred();
  const session = new MemorySession(new ApiClient('https://a.test', async url => {
    if (url.endsWith('/login')) return reply(data());
    await gate.promise; return reply({ data: { name: 'A', email: 'a@example.test', timezone: 'UTC' } });
  }), () => now);
  await session.login('a@example.test', 'synthetic password');
  const reading = session.profile(); const rejection = assert.rejects(reading, { status: 401 });
  session.clear(); gate.resolve(); await rejection;
  const unauthorized = new MemorySession(new ApiClient('https://a.test', async url =>
    url.endsWith('/login') ? reply(data()) : new Response(null, { status: 401 })), () => now);
  await unauthorized.login('a@example.test', 'synthetic password');
  await assert.rejects(unauthorized.profile(), { status: 401 });
  assert.equal(unauthorized.active, false);
});
test('sesión: respuestas de credenciales/perfil malformadas no dan acceso falso', async () => {
  const malformed = new MemorySession(new ApiClient('https://a.test', async () => reply({ data: { access_token: 'bad' } })), () => now);
  await assert.rejects(malformed.login('a@example.test', 'synthetic password'), { status: 502 });
  assert.equal(malformed.active, false);
  const profile = new MemorySession(new ApiClient('https://a.test', async url => reply(url.endsWith('/login') ? data() : { data: { name: 'A' } })), () => now);
  await profile.login('a@example.test', 'synthetic password');
  await assert.rejects(profile.profile(), { status: 502 });
});
