// Listener HTTPS efímero en loopback, sin BD y sin instalar confianza.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import https from 'node:https';
import { createApp } from '../dist/app.js';

const directory = new URL('../storage/phase04-prepared/', import.meta.url);
const report = {
  status: 'EN_PROGRESO', stage: 'preflight', real_https_socket: true,
  database_double: true, real_postgres: false, trust_store_modified: false,
  android_tested: false, persistent_listener: false,
};
let app;
function get(port, path, ca, servername) {
  return new Promise((resolve, reject) => {
    const request = https.get({
      hostname: '127.0.0.1', port, path, ca, ...(servername ? { servername } : {}),
      rejectUnauthorized: true, timeout: 5000,
    }, response => { response.resume(); response.on('end', () => resolve(response.statusCode)); });
    request.on('error', reject);
    request.on('timeout', () => request.destroy(new Error('LOCAL_TLS_TIMEOUT')));
  });
}
try {
  if (process.argv.length !== 2) throw Error('NO_ARGUMENTS_REQUIRED');
  const cert = readFileSync(new URL('server.pem', directory));
  const key = readFileSync(new URL('server.key', directory));
  const ca = readFileSync(new URL('ca.crt', directory));
  app = await createApp({ database: { ready: async () => false, close: async () => {} }, origins: [] }, { cert, key });
  await app.listen({ host: '127.0.0.1', port: 0 });
  report.stage = 'https-checks';
  const port = app.server.address().port;
  assert.equal(await get(port, '/v1/health/live', ca), 200);
  assert.equal(await get(port, '/v1/me', ca), 401);
  assert.equal(await get(port, '/v1/health/ready', ca), 503);
  // No CA explícita: la cadena privada todavía NO es confiable por defecto.
  let rejectedUntrusted = false;
  try { await get(port, '/v1/health/live'); } catch (error) {
    rejectedUntrusted = ['UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY', 'SELF_SIGNED_CERT_IN_CHAIN'].includes(error.code);
  }
  assert.equal(rejectedUntrusted, true);
  let rejectedHostname = false;
  try { await get(port, '/v1/health/live', ca, 'invalid.example.test'); } catch (error) {
    rejectedHostname = error.code === 'ERR_TLS_CERT_ALTNAME_INVALID';
  }
  assert.equal(rejectedHostname, true);
  report.valid_chain_and_hostname = true;
  report.untrusted_chain_rejected = true;
  report.wrong_hostname_rejected = true;
  report.liveness_status = 200;
  report.private_status = 401;
  report.readiness_status = 503;
  report.status = 'EN_REVISION';
  report.stage = 'completed';
} catch {
  report.status = 'BLOQUEADA';
  report.failure_code = 'LOCAL_TLS_CHECK_FAILED';
  process.exitCode = 1;
} finally {
  if (app) await app.close();
  report.listener_closed = true;
  report.checked_at = new Date().toISOString();
  const name = `phase-04-local-tls-${randomUUID()}.json`;
  writeFileSync(new URL(`../../docs/test-results/${name}`, import.meta.url), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Resultado: ${report.status}; ${name}. No prueba confianza en Android ni conexión API/BD.`);
}
