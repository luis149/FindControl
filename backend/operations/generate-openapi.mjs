// Registra rutas/esquemas sin servidor, BD, SMTP, hash Argon2 ni credenciales.
import { writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from '../dist/app.js';

export async function buildOpenApi() {
  // El stub es solo una dependencia de registro. Ningún endpoint se ejecuta.
  const forbidden = () => { throw Error('OPENAPI_MUST_NOT_EXECUTE_AUTH'); };
  const auth = new Proxy({ close: async () => {} }, {
    get(target, property) { return property === 'close' ? target.close : forbidden; },
  });
  const ledger = new Proxy({}, { get: () => forbidden });
  const planning = new Proxy({}, { get: () => forbidden });
  const reports = new Proxy({}, { get: () => forbidden });
  const app = await createApp({ origins: [], auth, ledger, planning, reports,
    database: { ready: forbidden, close: async () => {} } });
  try { await app.ready(); return app.getOpenApi(); }
  finally { await app.close(); }
}
export const openApiFile = fileURLToPath(new URL('../../docs/architecture/openapi.json', import.meta.url));
export const serializeOpenApi = document => JSON.stringify(document, null, 2) + '\n';
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== '--check')) throw Error('INVALID_OPENAPI_ARGUMENTS');
  const text = serializeOpenApi(await buildOpenApi());
  if (args[0] === '--check') {
    if (readFileSync(openApiFile, 'utf8') !== text) throw Error('OPENAPI_DOCUMENT_OUTDATED');
    console.log('OpenAPI actualizado y reproducible; sin BD/SMTP/servidor.');
  } else {
    writeFileSync(openApiFile, text);
    console.log('Generado docs/architecture/openapi.json desde rutas/esquemas reales, sin BD/SMTP/servidor.');
  }
}
