import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createApp } from '../dist/app.js';
import { AuthService } from '../dist/auth/service.js';
import { AuthLimits } from '../dist/auth/limits.js';
import { PostgresAuthRepository } from '../dist/auth/repository.js';
import { createSessionCredentials, sessionDeadline, hashOpaqueToken } from '../dist/auth/tokens.js';

// DOBLE explícito: verifica HTTP/servicio con Argon2 real, NO PostgreSQL, TLS
// de socket ni concurrencia real. Ensayos SQL aislados requieren otro permiso.
class MemoryRepository {
  users = new Map();
  active = new Map();
  refreshes = new Map();
  async register(email, password_hash, name) {
    if (!this.users.has(email)) this.users.set(email, {
      id: randomUUID(), password_hash, status: 'active', email, name,
      timezone: 'America/Guayaquil', currency: 'USD',
    });
  }
  async findUser(email) { return this.users.get(email); }
  async password(id) { return [...this.users.values()].find(user => user.id === id); }
  issue(userId, sessionId = randomUUID(), absolute = sessionDeadline()) {
    const credentials = createSessionCredentials(absolute);
    const session = { userId, sessionId, credentials, absolute };
    this.active.set(sessionId, session);
    this.refreshes.set(credentials.persistence.refreshHash, { session, used: false });
    return credentials.response;
  }
  async login(userId, expected) {
    const user = await this.password(userId);
    if (user?.status !== 'active' || user.password_hash !== expected) return undefined;
    return this.issue(userId);
  }
  async authenticate(hash) {
    for (const session of this.active.values()) {
      if (session.credentials.persistence.accessHash === hash) {
        return { userId: session.userId, sessionId: session.sessionId };
      }
    }
  }
  async refresh(hash) {
    const generation = this.refreshes.get(hash);
    if (!generation || !this.active.has(generation.session.sessionId)) return undefined;
    if (generation.used) { this.active.delete(generation.session.sessionId); return undefined; }
    generation.used = true;
    return this.issue(generation.session.userId, generation.session.sessionId, generation.session.absolute);
  }
  async revoke(identity, id) {
    const session = this.active.get(id);
    if (session?.userId !== identity.userId) return false;
    this.active.delete(id);
    return true;
  }
  async revokeAll(identity) {
    for (const [id, session] of this.active) if (session.userId === identity.userId) this.active.delete(id);
  }
  async sessions(identity) {
    return [...this.active.values()].filter(session => session.userId === identity.userId).map(session => ({
      id: session.sessionId, created_at: new Date(), absolute_expires_at: session.absolute,
    }));
  }
  async reauthenticate(identity, expected) {
    return (await this.password(identity.userId))?.password_hash === expected && this.active.has(identity.sessionId);
  }
  async profile(identity, patch) {
    const user = await this.password(identity.userId);
    if (!user) return undefined;
    Object.assign(user, patch);
    const { id, email, name, timezone, currency } = user;
    return { id, email, name, timezone, currency };
  }
}
const password = 'Una clave sintética muy segura 🔐';
const database = { ready: async () => true, close: async () => {} };
async function fixture(t) {
  const repository = new MemoryRepository();
  const auth = await AuthService.create(repository);
  const app = await createApp({ database, origins: [], auth });
  t.after(() => app.close());
  const post = (path, payload, token, ip) => app.inject({
    method: 'POST', url: `/v1/auth/${path}`, ...(payload === undefined ? {} : { payload }),
    ...(token ? { headers: { authorization: `Bearer ${token}` } } : {}),
    ...(ip ? { remoteAddress: ip } : {}),
  });
  const register = (email, ip = '192.0.2.1') => post('register', { email, password, name: 'Persona sintética' }, undefined, ip);
  const login = async email => {
    const response = await post('login', { email, password });
    assert.equal(response.statusCode, 200);
    return response.json().data;
  };
  return { repository, auth, app, post, register, login };
}

test('HTTP: alta normalizada y duplicada uniformes, perfil aislado y sin secretos (BD doble)', async t => {
  const { app, repository, register, login } = await fixture(t);
  const first = await register('  PersonaA@Example.test ');
  const duplicate = await register('personaa@example.test');
  assert.equal(first.statusCode, 202);
  assert.deepEqual(first.json(), duplicate.json());
  assert.equal(repository.users.size, 1);
  assert.equal(first.headers['cache-control'], 'no-store');
  await register('personab@example.test');
  const a = await login('personaa@example.test'), b = await login('personab@example.test');
  const me = async token => app.inject({ url: '/v1/me', headers: { authorization: `Bearer ${token}` } });
  const profile = (await me(a.access_token)).json().data;
  assert.equal(profile.email, 'personaa@example.test');
  assert.deepEqual(Object.keys(profile).sort(), ['currency', 'email', 'id', 'name', 'timezone']);
  assert.notEqual((await me(b.access_token)).json().data.id, profile.id);
  const patch = await app.inject({
    method: 'PATCH', url: '/v1/me', headers: { authorization: `Bearer ${a.access_token}` },
    payload: { name: 'Nombre actualizado', timezone: 'UTC' },
  });
  assert.equal(patch.statusCode, 200);
  assert.equal((await me(b.access_token)).json().data.name, 'Persona sintética');
  assert.doesNotMatch(JSON.stringify(profile), /password|hash|token/);
});

test('HTTP: login inválido, desconocido e inactivo son 401 genérico (Argon2 real, BD doble)', async t => {
  const { repository, register, post } = await fixture(t);
  await register('personaa@example.test');
  const known = await post('login', { email: 'personaa@example.test', password: 'Contraseña equivocada larga' });
  const unknown = await post('login', { email: 'desconocida@example.test', password: 'Contraseña equivocada larga' });
  repository.users.get('personaa@example.test').status = 'deletion_pending';
  const inactive = await post('login', { email: 'personaa@example.test', password });
  const short = await post('login', { email: 'personaa@example.test', password: 'corta' });
  for (const response of [known, unknown, inactive, short]) {
    assert.equal(response.statusCode, 401);
    assert.deepEqual(response.json().error, known.json().error);
    assert.doesNotMatch(response.body, /example\.test|Contraseña|password_hash/);
  }
});

test('HTTP: esquema rechaza identidad/moneda inyectadas, campos extra y zonas inválidas', async t => {
  const { app, post, register, login } = await fixture(t);
  assert.equal((await post('register', {
    email: 'personaa@example.test', password, name: 'Sintético', user_id: randomUUID(),
  })).statusCode, 400);
  assert.equal((await post('register', { email: 'invalido', password, name: 'Sintético' })).statusCode, 422);
  assert.equal((await post('register', { email: 'a@example.test', password: 'corta', name: 'Sintético' })).statusCode, 422);
  await register('personaa@example.test');
  const credentials = await login('personaa@example.test');
  for (const [payload, status] of [[{}, 400], [{ user_id: randomUUID() }, 400],
    [{ currency: 'EUR' }, 400], [{ timezone: 'Zona/Inexistente' }, 422], [{ name: ' ' }, 422]]) {
    const response = await app.inject({
      method: 'PATCH', url: '/v1/me', payload, headers: { authorization: `Bearer ${credentials.access_token}` },
    });
    assert.equal(response.statusCode, status);
  }
  const unauthenticated = await app.inject({
    method: 'PATCH', url: '/v1/me', headers: { 'content-type': 'application/json' }, payload: '{"malformed"',
  });
  assert.equal(unauthenticated.statusCode, 401); // antes de parsear cuerpo
});

test('HTTP: rotación, reutilización, lista propia, cierre y reautenticación (BD doble)', async t => {
  const { app, post, register, login } = await fixture(t);
  await register('a@example.test'); await register('b@example.test');
  const a = await login('a@example.test'), b = await login('b@example.test');
  const list = async token => app.inject({ url: '/v1/auth/sessions', headers: { authorization: `Bearer ${token}` } });
  const aSessions = (await list(a.access_token)).json().data;
  const bSessions = (await list(b.access_token)).json().data;
  assert.equal(aSessions.length, 1);
  assert.equal(aSessions[0].is_current, true);
  assert.doesNotMatch(JSON.stringify(aSessions), /token|hash|email/);
  assert.equal((await app.inject({
    method: 'DELETE', url: `/v1/auth/sessions/${bSessions[0].id}`,
    headers: { authorization: `Bearer ${a.access_token}` },
  })).statusCode, 404);
  assert.equal((await post('reauthenticate', { password }, a.access_token)).statusCode, 204);
  assert.equal((await post('reauthenticate', { password: 'Equivocada pero muy larga' }, a.access_token)).statusCode, 401);
  const rotated = await post('refresh', { refresh_token: a.refresh_token });
  assert.equal(rotated.statusCode, 200);
  const next = rotated.json().data;
  assert.notEqual(next.refresh_token, a.refresh_token);
  assert.equal(next.session_expires_at, a.session_expires_at);
  assert.equal((await post('refresh', { refresh_token: a.refresh_token })).statusCode, 401);
  assert.equal((await list(next.access_token)).statusCode, 401);
  assert.equal((await post('logout', undefined, b.access_token)).statusCode, 204);
  assert.equal((await list(b.access_token)).statusCode, 401);
  const again = await login('b@example.test');
  const other = await login('b@example.test');
  assert.equal((await post('logout-all', undefined, again.access_token)).statusCode, 204);
  assert.equal((await list(other.access_token)).statusCode, 401);
});

test('HTTP: límites por IP, recovery explícitamente no disponible y rutas pendientes cerradas', async t => {
  const { app, post } = await fixture(t);
  for (let i = 0; i < 5; i++) {
    // Inválido semántico no ejecuta Argon2, pero consume cuota por IP.
    assert.equal((await post('register', { email: 'no-valido', password, name: 'Prueba' })).statusCode, 422);
  }
  const limited = await post('register', { email: 'no-valido', password, name: 'Prueba' });
  assert.equal(limited.statusCode, 429);
  assert.ok(limited.headers['retry-after']);
  for (const path of ['request', 'confirm']) {
    const response = await post(`password-reset/${path}`, { email: 'nadie@example.test' });
    assert.equal(response.statusCode, 503);
    assert.equal(response.json().error.code, 'RECOVERY_UNAVAILABLE');
  }
  assert.equal((await app.inject('/v1/transactions')).statusCode, 401);
  for (let i = 0; i < 30; i++) {
    assert.equal((await post('login', { email: 'a@example.test', password: 'corta' })).statusCode, 401);
  }
  assert.equal((await post('login', { email: 'a@example.test', password: 'corta' })).statusCode, 429);
});

test('limitador HMAC: 5 reservas, expiración, éxito y saturación sin expulsar claves vigentes', () => {
  let now = 0;
  const limits = new AuthLimits(() => now, 2);
  for (let i = 0; i < 5; i++) assert.equal(limits.reserveLogin('a@example.test'), true);
  assert.equal(limits.reserveLogin('a@example.test'), false);
  limits.loginSucceeded('a@example.test');
  assert.equal(limits.reserveLogin('a@example.test'), true);
  assert.equal(limits.reserveLogin('b@example.test'), true);
  assert.throws(() => limits.reserveLogin('c@example.test'), { statusCode: 503 });
  now = 900000;
  assert.equal(limits.reserveLogin('c@example.test'), true);
});

// Doble SQL programado: comprueba parámetros/orden/commit, no sintaxis SQL,
// comportamiento de pg ni aislamiento real; no sustituye la futura matriz BD.
function scripted(steps) {
  const commands = [];
  const client = {
    async query(sql, values) {
      const text = sql.replace(/\s+/g, ' ').trim();
      commands.push({ text, values });
      if (text === 'BEGIN' || text === 'COMMIT' || text === 'ROLLBACK') return { rows: [], rowCount: 0 };
      const step = steps.shift();
      assert.ok(step, `consulta inesperada ${text}`);
      assert.match(text, step.match);
      if (step.values) assert.deepEqual(values, step.values);
      if (step.fail) throw Error('SYNTHETIC_FAILURE');
      return { rows: step.rows ?? [], rowCount: step.rowCount ?? step.rows?.length ?? 0 };
    },
    release(destroy) { commands.push({ text: `release:${destroy}` }); },
  };
  return { pool: { connect: async () => client, query: client.query }, commands };
}
test('repositorio: alta atómica parametrizada y rollback ante fallo de preferencias (SQL doble)', async () => {
  const { pool, commands } = scripted([
    { match: /INSERT INTO fincontrol.users.*ON CONFLICT/, rows: [{ id: 'synthetic-id' }],
      values: ["a'@example.test", 'synthetic-hash'] },
    { match: /INSERT INTO fincontrol.profiles/, values: ['synthetic-id', 'Prueba'] },
    { match: /INSERT INTO fincontrol.preferences/, fail: true },
  ]);
  await assert.rejects(new PostgresAuthRepository(pool).register("a'@example.test", 'synthetic-hash', 'Prueba'), /SYNTHETIC_FAILURE/);
  assert.deepEqual(commands.slice(-2).map(c => c.text), ['ROLLBACK', 'release:false']);
  assert.doesNotMatch(commands[1].text, /a'@example/);
});
test('repositorio: registro duplicado no escribe perfil ni preferencias (SQL doble)', async () => {
  const { pool, commands } = scripted([{ match: /INSERT INTO fincontrol.users/, rows: [] }]);
  await new PostgresAuthRepository(pool).register('a@example.test', 'hash', 'Prueba');
  assert.deepEqual(commands.slice(-2).map(c => c.text), ['COMMIT', 'release:false']);
  assert.equal(commands.length, 4);
});
test('repositorio: refresh reutilizado confirma revocación y NO la revierte al devolver 401', async () => {
  const tokenHash = hashOpaqueToken(createSessionCredentials(sessionDeadline()).response.refresh_token);
  const { pool, commands } = scripted([
    { match: /SELECT user_id, session_id/, rows: [{ user_id: 'A', session_id: 'S' }], values: [tokenHash] },
    { match: /FROM fincontrol.users.*FOR UPDATE/, rows: [{ id: 'A', status: 'active', password_hash: 'synthetic' }] },
    { match: /FROM fincontrol.sessions.*FOR UPDATE/, rows: [{ absolute_expires_at: sessionDeadline() }] },
    { match: /FROM fincontrol.refresh_tokens.*FOR UPDATE/, rows: [{ used_at: new Date(), valid: true }] },
    { match: /UPDATE fincontrol.sessions SET revoked_at/, values: ['S', 'A'], rowCount: 1 },
  ]);
  assert.equal(await new PostgresAuthRepository(pool).refresh(tokenHash), undefined);
  assert.deepEqual(commands.slice(-2).map(c => c.text), ['COMMIT', 'release:false']);
  assert.equal(commands.some(c => c.text === 'ROLLBACK'), false);
});
test('repositorio: login revalida hash bajo lock y no emite sesión tras cambio de contraseña', async () => {
  const { pool, commands } = scripted([
    { match: /FROM fincontrol.users.*FOR UPDATE/, rows: [{ id: 'A', status: 'active', password_hash: 'new-hash' }] },
  ]);
  assert.equal(await new PostgresAuthRepository(pool).login('A', 'old-hash'), undefined);
  assert.equal(commands.some(c => c.text.includes('INSERT')), false);
});
test('repositorio: lectura access exige propietario, estado activo, expiraciones y no revocación', async () => {
  const { pool } = scripted([{
    match: /s\.user_id = a\.user_id.*a\.expires_at > clock_timestamp\(\).*s\.absolute_expires_at > clock_timestamp\(\).*s\.revoked_at IS NULL AND u\.status = 'active'/,
    values: ['synthetic-hash'], rows: [],
  }]);
  assert.equal(await new PostgresAuthRepository(pool).authenticate('synthetic-hash'), undefined);
});

test('repositorio: refresh vigente persiste solo hashes y conserva generaciones (SQL doble)', async () => {
  const now = new Date();
  const absolute = sessionDeadline(now);
  const { pool, commands } = scripted([
    { match: /SELECT user_id, session_id/, rows: [{ user_id: 'A', session_id: 'S' }] },
    { match: /FROM fincontrol.users.*FOR UPDATE/, rows: [{ id: 'A', status: 'active' }] },
    { match: /FROM fincontrol.sessions.*FOR UPDATE/, rows: [{ absolute_expires_at: absolute }] },
    { match: /FROM fincontrol.refresh_tokens.*FOR UPDATE/, rows: [{ used_at: null, valid: true }] },
    { match: /UPDATE fincontrol.refresh_tokens SET used_at/, rowCount: 1 },
    { match: /SELECT clock_timestamp/, rows: [{ now }] },
    { match: /INSERT INTO fincontrol.access_tokens/, rowCount: 1 },
    { match: /INSERT INTO fincontrol.refresh_tokens/, rowCount: 1 },
  ]);
  const response = await new PostgresAuthRepository(pool).refresh('synthetic-hash');
  assert.equal(response.session_expires_at, absolute.toISOString());
  const inserts = commands.filter(c => c.text.startsWith('INSERT'));
  assert.equal(inserts[0].values[2], hashOpaqueToken(response.access_token));
  assert.equal(inserts[1].values[2], hashOpaqueToken(response.refresh_token));
  assert.equal(commands.some(c => /DELETE/.test(c.text)), false);
  assert.deepEqual(commands.slice(-2).map(c => c.text), ['COMMIT', 'release:false']);
});
test('repositorio: sesión expira entre lock e inserción sin excepción ni emisión (SQL doble)', async () => {
  const now = new Date();
  const { pool, commands } = scripted([
    { match: /SELECT user_id, session_id/, rows: [{ user_id: 'A', session_id: 'S' }] },
    { match: /FROM fincontrol.users.*FOR UPDATE/, rows: [{ id: 'A', status: 'active' }] },
    { match: /FROM fincontrol.sessions.*FOR UPDATE/, rows: [{ absolute_expires_at: now }] },
    { match: /FROM fincontrol.refresh_tokens.*FOR UPDATE/, rows: [{ used_at: null, valid: true }] },
    { match: /UPDATE fincontrol.refresh_tokens SET used_at/, rowCount: 1 },
    { match: /SELECT clock_timestamp/, rows: [{ now }] },
  ]);
  assert.equal(await new PostgresAuthRepository(pool).refresh('synthetic-hash'), undefined);
  assert.equal(commands.some(c => /INSERT/.test(c.text)), false);
});
test('repositorio: zona no soportada por PostgreSQL revierte sin modificar perfil (SQL doble)', async () => {
  const { pool, commands } = scripted([
    { match: /FROM fincontrol.users.*FOR UPDATE/, rows: [{ id: 'A', status: 'active' }] },
    { match: /FROM fincontrol.sessions.*FOR UPDATE/, rows: [{ id: 'S' }] },
    { match: /FROM pg_timezone_names/, rows: [], values: ['Unsupported/Timezone'] },
  ]);
  await assert.rejects(new PostgresAuthRepository(pool).profile(
    { userId: 'A', sessionId: 'S' }, { timezone: 'Unsupported/Timezone' }), { statusCode: 422 });
  assert.equal(commands.some(c => c.text.startsWith('UPDATE ')), false);
  assert.deepEqual(commands.slice(-2).map(c => c.text), ['ROLLBACK', 'release:false']);
});
test('servicio: Bearer no canónico y refresh malformado no consultan repositorio', async () => {
  const auth = await AuthService.create({
    authenticate() { assert.fail('no debe consultar BD'); },
    refresh() { assert.fail('no debe consultar BD'); },
  });
  for (const header of [undefined, 'Basic a', 'Bearer short', `Bearer ${'A'.repeat(42)}B`]) {
    await assert.rejects(auth.authenticate(header), { statusCode: 401 });
  }
  await assert.rejects(auth.refresh('malformed'), { statusCode: 401 });
});
test('cuota por identificador cuenta también contraseñas semánticamente inválidas', async t => {
  const { register, post } = await fixture(t);
  await register('quota@example.test');
  for (let index = 0; index < 5; index++) {
    assert.equal((await post('login', { email: 'quota@example.test', password: 'corta' }, undefined, `192.0.2.${index + 1}`)).statusCode, 401);
  }
  const denied = await post('login', { email: 'quota@example.test', password }, undefined, '192.0.2.99');
  assert.equal(denied.statusCode, 401); // No se elude cambiando IP ni longitud.
});
