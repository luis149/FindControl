import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../dist/app.js';
import { loadConfig } from '../dist/config.js';
import { withTransaction } from '../dist/shared/database.js';

// Dobles unitarios explícitos: estas pruebas no certifican PostgreSQL/TLS.
const database = (ready = false) => ({ ready: async () => ready, close: async () => {} });
const env = {
  NODE_ENV: 'test', DB_HOST: '127.0.0.1', DB_PORT: '5432',
  DB_NAME: 'fincontrol_test', DB_USER: 'fincontrol_test_app', DB_PASSWORD: 'synthetic-only',
  TLS_CERT_FILE: 'synthetic-cert', TLS_KEY_FILE: 'synthetic-key',
};
test('configuración solo admite loopback, rol de ejecución y TLS obligatorio', () => {
  assert.equal(loadConfig(env).database.database, 'fincontrol_test');
  for (const change of [
    { DB_HOST: 'example.test' }, { DB_USER: 'postgres' }, { DB_NAME: 'fincontrol_dev' },
    { DB_PASSWORD: '' }, { TLS_KEY_FILE: '' }, { API_PORT: '0' },
    { CORS_ORIGINS: '*' }, { CORS_ORIGINS: 'http://localhost' }, { CORS_ORIGINS: 'https://example.test/path' },
  ]) assert.throws(() => loadConfig({ ...env, ...change }));
});
test('liveness no revela versión, BD o configuración; cabeceras seguras', async t => {
  const app = await createApp({ database: database(), origins: [] });
  t.after(() => app.close());
  const response = await app.inject('/v1/health/live');
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { data: { status: 'ok' } });
  assert.equal(response.headers['cache-control'], 'no-store');
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
  assert.ok(response.headers['strict-transport-security']);
});
test('readiness 503 genérico cuando la dependencia no está lista', async t => {
  const app = await createApp({ database: database(), origins: [] });
  t.after(() => app.close());
  const response = await app.inject('/v1/health/ready');
  assert.equal(response.statusCode, 503);
  assert.equal(response.json().error.code, 'DEPENDENCY_UNAVAILABLE');
  assert.doesNotMatch(response.body, /postgres|5432|password/i);
});
test('readiness local no confía en X-Forwarded-For', async t => {
  const app = await createApp({ database: database(true), origins: [] });
  t.after(() => app.close());
  assert.equal((await app.inject('/v1/health/ready')).statusCode, 200);
  const response = await app.inject({ url: '/v1/health/ready', remoteAddress: '192.0.2.10', headers: { 'x-forwarded-for': '127.0.0.1' } });
  assert.equal(response.statusCode, 404);
});
test('privados bloqueados antes de parsear cuerpo aunque inventen Bearer/user_id', async t => {
  const app = await createApp({ database: database(), origins: [] });
  t.after(() => app.close());
  for (const [method, url] of [['GET', '/v1/me'], ['POST', '/v1/transactions'], ['PATCH', '/v1/goals/synthetic'], ['DELETE', '/v1/me']]) {
    const response = await app.inject({
      method, url, headers: { authorization: 'Bearer synthetic-invalid', 'content-type': 'application/json', 'x-request-id': 'untrusted' },
      ...(method === 'GET' ? {} : { payload: '{"user_id":"synthetic-private", malformed' }),
    });
    assert.equal(response.statusCode, 401);
    assert.equal(response.json().error.code, 'UNAUTHENTICATED');
    assert.notEqual(response.json().request_id, 'untrusted');
    assert.doesNotMatch(response.body, /synthetic-private|synthetic-invalid|malformed/);
  }
});
test('CORS exacto, sin credenciales ni comodín', async t => {
  const app = await createApp({ database: database(), origins: ['https://localhost'] });
  t.after(() => app.close());
  const allowed = await app.inject({ url: '/v1/health/live', headers: { origin: 'https://localhost' } });
  assert.equal(allowed.headers['access-control-allow-origin'], 'https://localhost');
  assert.equal(allowed.headers['access-control-allow-credentials'], undefined);
  const denied = await app.inject({ url: '/v1/health/live', headers: { origin: 'https://localhost.attacker.test' } });
  assert.equal(denied.headers['access-control-allow-origin'], undefined);
});
test('errores de validación y excepciones no reflejan PII ni stack', async t => {
  const app = await createApp({ database: database(), origins: [] });
  t.after(() => app.close());
  app.post('/synthetic-validation', {
    schema: { body: { type: 'object', additionalProperties: false, required: ['name'], properties: { name: { type: 'string' } } } },
  }, async () => ({ data: {} }));
  app.get('/synthetic-error', async () => { throw new Error('SECRET_SYNTHETIC_DATABASE'); });
  for (const payload of ['{"name":', JSON.stringify({ name: 'a', user_id: 'sensitive-synthetic' })]) {
    const response = await app.inject({ method: 'POST', url: '/synthetic-validation', headers: { 'content-type': 'application/json' }, payload });
    assert.equal(response.statusCode, 400);
    assert.equal(response.json().error.code, 'INVALID_REQUEST');
    assert.doesNotMatch(response.body, /sensitive-synthetic/);
  }
  const response = await app.inject('/synthetic-error');
  assert.equal(response.statusCode, 500);
  assert.doesNotMatch(response.body, /SECRET_SYNTHETIC|stack|node_modules/);
});
test('64 KiB máximo y rate limit operativo con Retry-After', async t => {
  const app = await createApp({ database: database(), origins: [] });
  t.after(() => app.close());
  app.post('/synthetic-body', async () => ({ data: {} }));
  const large = await app.inject({ method: 'POST', url: '/synthetic-body', payload: { text: 'a'.repeat(65536) } });
  assert.equal(large.statusCode, 413);
  app.log.info('Sin cuerpos ni secretos en logging de peticiones.');
  let response;
  for (let index = 0; index < 61; index++) response = await app.inject('/v1/health/live');
  assert.equal(response.statusCode, 429);
  assert.ok(response.headers['retry-after']);
  assert.equal(response.json().error.code, 'RATE_LIMITED');
});
test('unidad de trabajo usa el mismo cliente y libera tras COMMIT', async () => {
  const commands = [];
  const client = { query: async text => { commands.push(text); }, release: value => commands.push(`release:${value}`) };
  const result = await withTransaction({ connect: async () => client }, async c => { assert.equal(c, client); await c.query('SELECT $1'); return 42; });
  assert.equal(result, 42);
  assert.deepEqual(commands, ['BEGIN', 'SELECT $1', 'COMMIT', 'release:false']);
});
test('unidad de trabajo revierte y descarta cliente si también falla rollback', async () => {
  const commands = [];
  const client = { query: async text => { commands.push(text); if (text === 'ROLLBACK') throw Error('synthetic'); }, release: value => commands.push(`release:${value}`) };
  await assert.rejects(withTransaction({ connect: async () => client }, async () => { throw Error('operation'); }), /operation/);
  assert.deepEqual(commands, ['BEGIN', 'ROLLBACK', 'release:true']);
});
