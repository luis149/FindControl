import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Fastify from 'fastify';
import { buildOpenApi, openApiFile, serializeOpenApi } from '../operations/generate-openapi.mjs';
import { createApp } from '../dist/app.js';
import { collectOpenApi } from '../dist/shared/openapi.js';
import { healthDocumentation, healthSchemas } from '../dist/shared/api-schema.js';
import { authSchemas } from '../dist/auth/schemas.js';
import { ApiError } from '../dist/shared/errors.js';
import { createSessionCredentials, sessionDeadline } from '../dist/auth/tokens.js';

const database = { ready: async () => false, close: async () => {} };
const identity = { userId: '93af8597-c2aa-4188-88db-bdc4873ca55f', sessionId: '5a9e37ae-754b-431f-aa4a-4d8b49e89bc9' };
const doc = await buildOpenApi();
test('OpenAPI3.1:47 operaciones registradas, sin rutas futuras/demostración/barrera wildcard', () => {
  const operations = Object.values(doc.paths).flatMap(path => Object.values(path));
  assert.equal(doc.openapi, '3.1.0');
  assert.equal(operations.length, 47);
  assert.equal(Object.keys(doc.paths).length, 33);
  assert.equal(new Set(operations.map(operation => operation.operationId)).size, 47);
  assert.deepEqual(Object.keys(doc.paths).sort(), [
    '/v1/auth/login', '/v1/auth/logout', '/v1/auth/logout-all', '/v1/auth/password-reset/confirm',
    '/v1/auth/password-reset/request', '/v1/auth/reauthenticate', '/v1/auth/refresh',
    '/v1/auth/register', '/v1/auth/sessions', '/v1/auth/sessions/{id}', '/v1/health/live', '/v1/health/ready', '/v1/me',
    '/v1/categories', '/v1/categories/{id}', '/v1/categories/{id}/reassign', '/v1/transactions', '/v1/transactions/{id}',
    '/v1/budgets', '/v1/budgets/{id}', '/v1/goals', '/v1/goals/{id}', '/v1/goals/{id}/entries',
    '/v1/notifications', '/v1/notifications/{id}', '/v1/me/preferences',
    '/v1/dashboard', '/v1/reports/summary', '/v1/reports/transactions.csv',
    '/v1/receipts/ocr', '/v1/receipts/extract',
    '/v1/assistant/status', '/v1/assistant/analyze',
  ].sort());
  assert.ok(doc.paths['/v1/me'].get && doc.paths['/v1/me'].patch);
  assert.equal(doc.paths['/v1/auth/sessions/:id'], undefined);
  for (const path of Object.keys(doc.paths)) assert.doesNotMatch(path, /review|export|\*/);
});
test('OpenAPI generado reproducible y sin depender de env, servidor o credenciales', async () => {
  assert.equal(serializeOpenApi(await buildOpenApi()), serializeOpenApi(doc));
  assert.equal(readFileSync(openApiFile, 'utf8'), serializeOpenApi(doc));
  assert.equal(doc.servers[0].url, 'https://127.0.0.1:3443');
  assert.doesNotMatch(serializeOpenApi(doc), /DB_PASSWORD|PRIVATE KEY|password_hash|fincontrol_test_app/);
});
test('OpenAPI expresa Bearer solo en privados, refresh del cuerpo y readiness local', () => {
  assert.deepEqual(doc.paths['/v1/me'].get.security, [{ bearerAuth: [] }]);
  assert.deepEqual(doc.paths['/v1/auth/logout'].post.security, [{ bearerAuth: [] }]);
  assert.deepEqual(doc.paths['/v1/auth/refresh'].post.security, []);
  assert.deepEqual(doc.paths['/v1/auth/password-reset/request'].post.security, []);
  assert.equal(doc.paths['/v1/health/ready'].get['x-local-only'], true);
  const id = doc.paths['/v1/auth/sessions/{id}'].delete.parameters[0];
  assert.equal(id.name, 'id'); assert.equal(id.in, 'path'); assert.equal(id.required, true);
  assert.equal(doc.components.securitySchemes.bearerAuth.scheme, 'bearer');
  for (const path of ['/v1/categories', '/v1/categories/{id}', '/v1/categories/{id}/reassign', '/v1/transactions', '/v1/transactions/{id}']) {
    for (const operation of Object.values(doc.paths[path])) assert.deepEqual(operation.security, [{ bearerAuth: [] }]);
  }
  const create = doc.paths['/v1/transactions'].post;
  assert.ok(create.parameters.some(parameter => parameter.in === 'header' && parameter.name === 'idempotency-key' && parameter.required));
  assert.ok(doc.paths['/v1/transactions'].get.parameters.some(parameter => parameter.in === 'query' && parameter.name === 'from'));
  assert.equal(create.requestBody.content['application/json'].schema.additionalProperties, false);
  assert.equal(create.responses['201'].content['application/json'].schema.properties.data.properties.amount.type, 'string');
  const reassign = doc.paths['/v1/categories/{id}/reassign'].post;
  assert.ok(reassign.parameters.some(parameter => parameter.in === 'header' && parameter.name === 'idempotency-key' && parameter.required));
  assert.equal(reassign.requestBody.content['application/json'].schema.properties.confirm.const, true);
  assert.equal(reassign.responses['204'].content, undefined);
});
test('OpenAPI usa exactamente esquemas de petición reales, campos extra rechazados y204 sin cuerpo', () => {
  const register = doc.paths['/v1/auth/register'].post;
  assert.deepEqual(register.requestBody.content['application/json'].schema, authSchemas.register.body);
  assert.equal(register.requestBody.content['application/json'].schema.additionalProperties, false);
  assert.deepEqual(doc.paths['/v1/me'].patch.requestBody.content['application/json'].schema, authSchemas.updateProfile.body);
  assert.equal(doc.paths['/v1/me'].patch.requestBody.content['application/json'].schema.minProperties, 1);
  assert.equal(doc.paths['/v1/auth/logout'].post.requestBody, undefined);
  assert.equal(doc.paths['/v1/auth/logout'].post.responses['204'].content, undefined);
  assert.ok(register.responses['429'].headers['Retry-After']);
  assert.equal(register.responses['202'].headers['Cache-Control'].schema.const, 'no-store');
  assert.match(doc.paths['/v1/auth/password-reset/request'].post.description, /503 por defecto/);
});
test('serializador real filtra secretos y campos extra de perfil/sesiones/credenciales (servicio doble)', async t => {
  const credentials = createSessionCredentials(sessionDeadline()).response;
  const secret = 'SYNTHETIC_PRIVATE_RESPONSE';
  const app = await createApp({ database, origins: [], auth: {
    authenticate: async () => identity,
    profile: async () => ({ id: identity.userId, email: 'a@example.test', name: 'A', timezone: 'UTC', currency: 'USD', password_hash: secret }),
    sessions: async () => [{ id: identity.sessionId, created_at: new Date('2026-11-30T00:00:00Z'),
      absolute_expires_at: new Date('2026-12-30T00:00:00Z'), is_current: true, token_hash: secret }],
    login: async () => ({ ...credentials, internal_secret: secret }),
    close: async () => {},
  } });
  t.after(() => app.close());
  const headers = { authorization: 'Bearer synthetic' };
  const profile = await app.inject({ url: '/v1/me', headers });
  assert.equal(profile.statusCode, 200);
  assert.deepEqual(Object.keys(profile.json().data).sort(), ['currency','email','id','name','timezone']);
  const sessions = await app.inject({ url: '/v1/auth/sessions', headers });
  assert.equal(sessions.statusCode, 200);
  assert.equal(sessions.json().data[0].created_at, '2026-11-30T00:00:00.000Z');
  const login = await app.inject({ method: 'POST', url: '/v1/auth/login', payload: { email: 'a@example.test', password: 'Contraseña de prueba muy larga' } });
  assert.equal(login.statusCode, 200);
  assert.deepEqual(login.json().data, credentials);
  for (const response of [profile,sessions,login]) assert.equal(response.body.includes(secret), false);
});
test('204 permanece vacío; errores genéricos y denegación privada preceden parseo de cuerpo', async t => {
  const app = await createApp({ database, origins: [], auth: {
    authenticate: async header => { if (header !== 'Bearer allowed') throw new ApiError(401, 'UNAUTHENTICATED', 'Se requiere una sesión válida.'); return identity; },
    logout: async () => {},
    close: async () => {},
  } });
  t.after(() => app.close());
  const closed = await app.inject({ method: 'POST', url: '/v1/auth/logout', headers: { authorization: 'Bearer allowed' } });
  assert.equal(closed.statusCode, 204); assert.equal(closed.body, '');
  const invalid = await app.inject({ method: 'PATCH', url: '/v1/me',
    headers: { 'content-type': 'application/json' }, payload: '{"private-synthetic":' });
  assert.equal(invalid.statusCode, 401);
  assert.equal(invalid.body.includes('private-synthetic'), false);
  assert.deepEqual(Object.keys(invalid.json()).sort(), ['error','request_id']);
});
test('colector falla ante ruta concreta sin contrato o operationId duplicado', async t => {
  const missing = Fastify(); collectOpenApi(missing); t.after(() => missing.close());
  assert.throws(() => missing.get('/v1/missing', () => ({})), /MISSING_OR_DUPLICATE_API_DOCUMENTATION/);
  const duplicate = Fastify(); collectOpenApi(duplicate); t.after(() => duplicate.close());
  duplicate.get('/v1/a', { config: { documentation: healthDocumentation.live }, schema: healthSchemas.live }, () => ({}));
  assert.throws(() => duplicate.get('/v1/b', { config: { documentation: healthDocumentation.live }, schema: healthSchemas.live }, () => ({})),
    /MISSING_OR_DUPLICATE_API_DOCUMENTATION/);
});
test('referencias OpenAPI locales resuelven y todas las operaciones tienen respuestas y parámetros coherentes', () => {
  function visit(value) {
    if (!value || typeof value !== 'object') return;
    if (value.$ref) {
      assert.ok(value.$ref.startsWith('#/components/'));
      const resolved = value.$ref.slice(2).split('/').reduce((current, segment) => current?.[segment], doc);
      assert.ok(resolved);
    }
    for (const child of Object.values(value)) visit(child);
  }
  visit(doc);
  for (const [path, operations] of Object.entries(doc.paths)) for (const operation of Object.values(operations)) {
    assert.ok(Object.keys(operation.responses).some(status => /^2\d\d$/.test(status)));
    for (const [status, response] of Object.entries(operation.responses)) {
      assert.match(status, /^[1-5]\d\d$/);
      assert.ok(response.description);
      if (status !== '204') {
        const media = path === '/v1/reports/transactions.csv' && status === '200' ? 'text/csv' : 'application/json';
        assert.ok(response.content[media].schema);
      }
    }
    for (const match of path.matchAll(/\{([^}]+)\}/g)) {
      assert.ok(operation.parameters?.some(parameter => parameter.in === 'path' && parameter.name === match[1] && parameter.required));
    }
  }
});
