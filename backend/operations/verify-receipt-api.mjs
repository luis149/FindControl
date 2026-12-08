// Fastify + motor reales, autenticación y BD DOBLES. No socket/SQL/Android.
import { randomUUID, createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createApp } from '../dist/app.js';
import { createLocalReceiptOcr } from '../dist/modules/receipts/local-engine.js';
import { ApiError } from '../dist/shared/errors.js';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-synthetic-receipt-api') throw Error('EXPLICIT_SYNTHETIC_RECEIPT_API_REQUIRED');
const id = randomUUID(), A = { userId: randomUUID(), sessionId: randomUUID() }, B = { userId: randomUUID(), sessionId: randomUUID() };
const engine = await createLocalReceiptOcr();
const app = await createApp({ receiptOcr: engine, origins: [],
  database: { ready: async () => true, close: async () => {} },
  auth: { close: async () => {}, authenticate: async header => {
    if (header === 'Bearer synthetic-A') return A;
    if (header === 'Bearer synthetic-B') return B;
    throw new ApiError(401, 'UNAUTHENTICATED', 'Se requiere una sesión válida.');
  } } });
const report = { id, status: 'running', realFastify: true, realOcrEngine: true, syntheticOnly: true,
  realAuthentication: false, realDatabase: false, realHttpsSocket: false, android: false,
  financialWrites: false, checks: [] };
let image;
try {
  image = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="650"><rect width="100%" height="100%" fill="white"/><g font-family="Arial" font-size="44"><text x="60" y="100">FACTURA FICTICIA</text><text x="60" y="200">COMERCIO: TIENDA FICTICIA</text><text x="60" y="300">FECHA: 2026-12-04</text><text x="60" y="400">TOTAL: USD 20.05</text></g></svg>')).jpeg().toBuffer();
  report.inputSha256 = createHash('sha256').update(image).digest('hex');
  const payload = { consent: true, mime: 'image/jpeg', data: image.toString('base64') };
  assert.equal((await app.inject({ method: 'POST', url: '/v1/receipts/extract', payload })).statusCode, 401);
  report.checks.push('anonymous_denied');
  assert.equal((await app.inject({ method: 'POST', url: '/v1/receipts/extract', headers: { authorization: 'Bearer synthetic-A' },
    payload: { ...payload, consent: false } })).statusCode, 400);
  report.checks.push('explicit_consent_required');
  for (const user of ['A', 'B']) {
    const response = await app.inject({ method: 'POST', url: '/v1/receipts/extract', headers: { authorization: `Bearer synthetic-${user}` }, payload });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json().data.candidates, { merchant: 'TIENDA FICTICIA', date: '2026-12-04', total: '20.05', currency: 'USD', category: null });
    assert.equal(response.json().data.saved, false);
    assert.equal(response.headers['cache-control'], 'no-store');
    assert.doesNotMatch(response.body, /raw_text|sampledRssBytes|elapsedMs|sessionId|userId/);
    report.checks.push(`synthetic_${user}_real_extraction_no_save`);
  }
  report.status = 'completed';
} catch {
  report.status = 'failed'; report.failure = 'SYNTHETIC_RECEIPT_API_CHECK_FAILED'; process.exitCode = 1;
} finally {
  image?.fill(0); await app.close();
  writeFileSync(new URL(`../../docs/test-results/phase-10-receipt-api-${id}.json`, import.meta.url), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ id, status: report.status, checks: report.checks.length }));
}
