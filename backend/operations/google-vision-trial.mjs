// No se ejecuta con npm start. Prueba futura, solo una foto ficticia fija.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { googleVisionTrialConfig, createGoogleVisionTrial } from '../dist/modules/receipts/google-vision-trial.js';

const flag = '--confirm-one-fictitious-photo-to-google';
if (process.argv.slice(2).join(' ') !== flag) {
  console.error('Se requiere consentimiento explícito para UNA foto ficticia a Google.');
  process.exit(1);
}
let engine, image, attempted = false;
const id = randomUUID(), started = performance.now();
let result;
try {
  const config = googleVisionTrialConfig(process.env);
  if (!config.enabled || !config.billingConfirmed) throw Error('GOOGLE_VISION_CONFIGURATION_REQUIRED');
  image = readFileSync(new URL('../storage/receipt-fixtures/WhatsApp Image 2026-12-07 at 19.06.22.jpeg', import.meta.url));
  if (createHash('sha256').update(image).digest('hex') !== '93b525e2064408fa242998229c3b73807566891ab9b5d9af2b3ba6f3dbcbc7c3') throw Error('TRIAL_FIXTURE_CHANGED');
  engine = createGoogleVisionTrial(config);
  mkdirSync(new URL('../storage/google-vision-trial/', import.meta.url), { recursive: true });
  // Persistir antes del envío. Una ejecución posterior se bloquea incluso si
  // falló/se interrumpió esta. No borrar/rearmar automáticamente.
  writeFileSync(new URL('../storage/google-vision-trial/attempt.json', import.meta.url),
    JSON.stringify({ id, maxRequests: 1, status: 'reserved' }) + '\n', { flag: 'wx' });
  attempted = true;
  const output = await engine.extract(image, AbortSignal.timeout(15000), true);
  result = { id, status: 'completed', candidates: output.candidates, warnings: output.warnings,
    saved: false, api: false, sql: false, provider: 'google-vision', rawTextSaved: false };
} catch (error) {
  const allowed = ['GOOGLE_VISION_CONFIGURATION_REQUIRED', 'GOOGLE_VISION_INVALID_CONFIGURATION',
    'GOOGLE_VISION_EXTRACTION_FAILED', 'OCR_CANCELLED', 'TRIAL_FIXTURE_CHANGED'];
  const code = error instanceof Error && allowed.includes(error.message) ? error.message : 'TRIAL_BLOCKED_OR_FAILED';
  result = { id, status: 'blocked-or-failed', code, attempted, saved: false };
} finally { await engine?.close(); image?.fill(0); }
console.log(JSON.stringify({ ...result, elapsedMs: Math.round(performance.now() - started) }));
if (result.status !== 'completed') process.exitCode = 1;
