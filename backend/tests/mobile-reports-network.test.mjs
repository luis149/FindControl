import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { requireMobileReportsAuthorization, requireReportsNoInstrumentation, verifyAndroidCsvResponse } from '../operations/verify-mobile-reports-network.mjs';
import { createApp } from '../dist/app.js';
import { movementCsvLine, transactionsCsvHeader } from '../dist/modules/reports/csv.js';

test('ensayo nuevo9 exige autorización específica antes de SQL/credenciales/dispositivo', () => {
  requireMobileReportsAuthorization(['--confirm-test-mobile-reports-https-own-cleanup'], 'win32');
  for (const args of [[], ['--force'], ['--confirm-test-mobile-reports-https-own-cleanup', 'extra']])
    assert.throws(() => requireMobileReportsAuthorization(args, 'win32'));
  assert.throws(() => requireMobileReportsAuthorization(['--confirm-test-mobile-reports-https-own-cleanup'], 'linux'));
  const script = readFileSync(new URL('../operations/verify-mobile-reports-network.mjs', import.meta.url), 'utf8');
  assert.match(script, /ReportsTrialScope/); assert.match(script, /requireMobileReportsAuthorization\(args, platform\)/);
  assert.match(script, /EXACTLY_ONE_AUTHORIZED_DEVICE_REQUIRED/); assert.match(script, /EXISTING_REVERSE_REFUSE_OVERRIDE/);
  assert.match(script, /'--no-rebind'/); assert.match(script, /host: '127.0.0.1'/);
  assert.doesNotMatch(script, /import.*verify-phase09-reports|import.*verify-mobile-planning-network|--env-file|\bpm\s+grant\b|rejectUnauthorized|NODE_TLS_REJECT_UNAUTHORIZED/);
});
test('no usa subcomando inválido de instrumentación ni acepta salida desconocida', () => {
  requireReportsNoInstrumentation('ACTIVITY MANAGER ACTIVITIES\nActivityRecord{synthetic} mFinished=false');
  for (const output of ['', null, 'Unknown command: instrumentation', 'ACTIVITY MANAGER\nActiveInstrumentation{synthetic}'])
    assert.throws(() => requireReportsNoInstrumentation(output));
});
test('retirada exige fixtures exactos/propietario/historial/tokens/snapshot y fallo preserva SQL', () => {
  const script = readFileSync(new URL('../operations/verify-mobile-reports-network.mjs', import.meta.url), 'utf8');
  for (const code of ['FINAL_FIXTURES_CHANGED_REFUSE_CLEANUP', 'FOREIGN_OWNER_REFUSE_CLEANUP', 'UNEXPECTED_HISTORY_REFUSE_CLEANUP',
    'UNEXPECTED_TOKENS_REFUSE_CLEANUP', 'UNEXPECTED_MOVEMENTS_REFUSE_CLEANUP', 'REAL_PHONE_SESSION_NOT_REVOKED'])
    assert.ok(script.includes(code));
  assert.match(script, /await scope.removeOwn\(validateFixtures\)/);
  const finalizer = script.slice(script.lastIndexOf('} finally {'));
  assert.doesNotMatch(finalizer, /scope.removeOwn|DROP SCHEMA|DROP TABLE/);
  assert.match(script, /digest\(payload\) === digest\(expectedCsv\)/);
  assert.match(script, /real_csv_server_request_verified/);
});

test('observador CSV no confunde OPTIONS/errores/otras rutas con descarga GET200 validada', () => {
  const url = '/v1/reports/transactions.csv?type=expense', csv = transactionsCsvHeader;
  for (const [method, endpoint, status] of [['OPTIONS', url, 204], ['GET', url, 401],
    ['GET', url, 500], ['HEAD', url, 200], ['POST', url, 200], ['GET', '/v1/reports/summary', 200]]) {
    assert.equal(verifyAndroidCsvResponse(method, endpoint, status, undefined, undefined, csv), false);
  }
  assert.equal(verifyAndroidCsvResponse('GET', url, 200, { type: 'expense' }, csv, csv), true);
  assert.throws(() => verifyAndroidCsvResponse('GET', url, 200, { type: 'income' }, csv, csv),
    /ANDROID_CSV_FILTER_OR_BYTES_MISMATCH/);
  assert.throws(() => verifyAndroidCsvResponse('GET', url, 200, { type: 'expense' }, csv + 'changed', csv),
    /ANDROID_CSV_FILTER_OR_BYTES_MISMATCH/);
});

test('CORS real de Fastify conserva OPTIONS204 y solo GET200 verifica CSV sintético (sin SQL/Android)', async t => {
  const category = '11111111-1111-4111-8111-111111111111';
  const csv = transactionsCsvHeader + movementCsvLine({ id: category, type: 'expense',
    occurred_at: '2026-12-02T15:00:00.123456Z', amount: '20.05', category_name: 'Educación',
    description: '=1+1, "ficticio"\r\nEducación 🌿' });
  let verified = false, csvCalls = 0;
  // Auth/BD/repositorio son dobles; CORS, ruta, serializador y hook reales.
  const app = await createApp({ origins: ['https://localhost'],
    database: { ready: async () => true, close: async () => {} },
    auth: { authenticate: async () => ({ userId: category, sessionId: category }), close: async () => {} },
    reports: { csv: async () => { csvCalls++; return csv; } } });
  t.after(() => app.close());
  app.addHook('onSend', async (req, reply, payload) => {
    if (verifyAndroidCsvResponse(req.method, req.url, reply.statusCode, req.query, payload, csv)) verified = true;
    return payload;
  });
  const url = `/v1/reports/transactions.csv?from=2026-12-01&to=2027-01-01&type=expense&category_id=${category}`;
  const options = await app.inject({ method: 'OPTIONS', url, headers: { origin: 'https://localhost',
    'access-control-request-method': 'GET', 'access-control-request-headers': 'authorization' } });
  assert.equal(options.statusCode, 204); assert.equal(options.body, '');
  assert.equal(options.headers['access-control-allow-origin'], 'https://localhost');
  assert.match(options.headers['access-control-allow-headers'], /authorization/i);
  assert.equal(verified, false); assert.equal(csvCalls, 0);
  const get = await app.inject({ method: 'GET', url,
    headers: { origin: 'https://localhost', authorization: 'Bearer synthetic-only', accept: 'text/csv' } });
  assert.equal(get.statusCode, 200); assert.equal(get.body, csv);
  assert.equal(get.headers['access-control-allow-origin'], 'https://localhost');
  assert.equal(verified, true); assert.equal(csvCalls, 1);
  const denied = await app.inject({ method: 'OPTIONS', url, headers: { origin: 'https://not-allowed.invalid',
    'access-control-request-method': 'GET', 'access-control-request-headers': 'authorization' } });
  assert.notEqual(denied.headers['access-control-allow-origin'], 'https://not-allowed.invalid');
  assert.equal(csvCalls, 1);
});
