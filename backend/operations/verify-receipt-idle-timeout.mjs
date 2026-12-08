// Ensayo HTTPS local: motor/auth/BD DOBLES, ninguna imagen a Google.
import { readFileSync, writeFileSync } from 'node:fs';
import { request } from 'node:https';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { createApp } from '../dist/app.js';

export async function verifyReceiptIdle(args) {
  if (args.length !== 1 || args[0] !== '--confirm-offline-receipt-idle-regression') throw Error('EXPLICIT_OFFLINE_TEST_PERMISSION_REQUIRED');
  const tls = { cert: readFileSync('storage/phase04-prepared/server.pem'), key: readFileSync('storage/phase04-prepared/server.key') };
  const ca = readFileSync('storage/phase04-prepared/ca.crt');
  const report = { id: randomUUID(), real_https: true, google_requests: 0, sql_used: false,
    auth_doubled: true, engine_doubled: true, delay_ms: 11500, status: 'RUNNING' };
  let incoming;
  const app = await createApp({ origins: [], database: { ready: async () => true, close: async () => {} },
    auth: { close: async () => {}, authenticate: async () => ({
      userId: '11111111-1111-4111-8111-111111111111', sessionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    }) },
    receiptOcr: { available: true, close: async () => {}, extract: (_image, signal) => new Promise((resolve, reject) => {
      report.processing_socket_timeout_ms = incoming.raw.socket.timeout;
      const cancel = () => { clearTimeout(timer); reject(Error('SYNTHETIC_CANCELLED')); };
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', cancel);
        resolve({ candidates: { merchant: 'FICTICIO', date: null, total: null, currency: null, category: null },
          warnings: ['MANUAL_REVIEW_REQUIRED', 'CATEGORY_REQUIRED'] });
      }, report.delay_ms);
      signal.addEventListener('abort', cancel, { once: true });
    }) } }, tls);
  app.addHook('preHandler', (req, _reply, done) => { incoming = req; done(); });
  app.addHook('onSend', (req, _reply, payload, done) => {
    report.restored_socket_timeout_ms = req.raw.socket.timeout; done(null, payload);
  });
  try {
    await app.listen({ host: '127.0.0.1', port: 0 });
    const port = app.server.address().port, started = Date.now();
    const payload = JSON.stringify({ consent: true, mime: 'image/jpeg',
      data: Buffer.from([255, 216, 255, 192, 0, 8, 8, 0, 120, 0, 100, 1]).toString('base64') });
    const result = await new Promise((resolve, reject) => {
      const req = request({ hostname: '127.0.0.1', servername: 'localhost', port, path: '/v1/receipts/extract',
        method: 'POST', ca, rejectUnauthorized: true, agent: false,
        headers: { authorization: 'Bearer fixture', 'content-type': 'application/json', 'content-length': Buffer.byteLength(payload) },
        timeout: 20000 }, res => {
        let body = '';
        res.on('data', bytes => { body += bytes; if (body.length > 4096) req.destroy(); });
        res.on('end', () => { try { resolve({ status: res.statusCode, saved: JSON.parse(body).data.saved }); } catch { reject(Error('INVALID_OUTPUT')); } });
        res.on('error', () => reject(Error('SYNTHETIC_RESPONSE_FAILED')));
      });
      req.on('error', () => reject(Error('HTTPS_CONNECTION_INTERRUPTED')));
      req.on('timeout', () => req.destroy()); req.end(payload);
    });
    report.elapsed_ms = Date.now() - started;
    report.http_status = result.status;
    assert.equal(result.status, 200); assert.equal(result.saved, false);
    assert.equal(report.processing_socket_timeout_ms, 35000);
    assert.equal(report.restored_socket_timeout_ms, 10000);
    assert.equal(app.initialConfig.connectionTimeout, 10000);
    assert.ok(report.elapsed_ms >= 11000);
    report.status = 'PASS';
  } catch { report.status = 'FAIL'; process.exitCode = 1; }
  finally {
    await app.close();
    writeFileSync(`../docs/test-results/receipt-idle-regression-${report.id}.json`, JSON.stringify(report, null, 2), { flag: 'wx' });
    console.log(JSON.stringify(report, null, 2));
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await verifyReceiptIdle(process.argv.slice(2)).catch(() => { console.error('OFFLINE_IDLE_REGRESSION_NOT_STARTED'); process.exitCode = 1; });
}
