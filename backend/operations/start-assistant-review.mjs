// DEC114: solo API local temporal; IA/OCR/SMTP forzados apagados en memoria.
import { loadEnvFile } from 'node:process';
import { readFileSync, mkdirSync, mkdtempSync, openSync, closeSync, writeFileSync, watchFile, unwatchFile } from 'node:fs';
import { resolve } from 'node:path';
import { loadConfig } from '../dist/config.js';
import { startRuntime } from '../dist/runtime.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';

const legacy = process.argv[2] === '--confirm-dec114-local-review-ai-disabled';
const resumed = process.argv[2] === '--confirm-dec123-local-review-ai-disabled';
if (process.argv.length !== 3 || !legacy && !resumed) throw Error('EXPLICIT_PERMISSION_REQUIRED');
// Nueva autorización: carpeta propia, nunca borrar/rearmar los marcadores DEC114/115.
mkdirSync(resolve('storage'), { recursive: true });
const directory = resumed ? mkdtempSync(resolve('storage/assistant-review-dec123-')) : resolve('storage/assistant-review-dec114');
mkdirSync(directory, { recursive: true });
const state = resolve(directory, 'active.json'), stopFile = resolve(directory, 'stop');
closeSync(openSync(state, 'wx')); // No rearmar sesiones previas automáticamente.
try {
  loadEnvFile('.env');
  const config = loadConfig({ ...process.env, AI_ENABLED: 'false', RECEIPT_OCR_MODE: 'disabled', RECOVERY_MODE: 'disabled' });
  if (config.assistant || config.receiptOcr || config.recovery || config.port !== 3443
    || config.database.database !== 'fincontrol_dev' || config.database.user !== 'fincontrol_dev_app') throw Error('UNEXPECTED_REVIEW_SCOPE');
  // No utilizar claves de proveedores ni heredarlas a hijos.
  delete process.env.GEMINI_API_KEY; delete process.env.OPENAI_API_KEY;
  config.origins = ['https://localhost'];
  const { X509Certificate } = await import('node:crypto');
  const cert = new X509Certificate(readFileSync(config.certFile));
  if (!cert.checkIP('127.0.0.1') || Date.parse(cert.validTo) <= Date.now()) throw Error('INVALID_TLS');
  const runtime = await startRuntime(config, createOperationalLog());
  let closing;
  const stop = () => closing ??= (async () => {
    clearTimeout(timer); unwatchFile(stopFile); await runtime.close();
    writeFileSync(state, JSON.stringify({ status: 'stopped', ai_enabled: false, accounts_deleted: false, stopped_at: new Date().toISOString() }));
  })();
  const timer = setTimeout(() => { void stop(); }, 2 * 60 * 60 * 1000);
  watchFile(stopFile, { interval: 1000 }, current => { if (current.nlink) void stop(); });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void stop(); });
  writeFileSync(state, JSON.stringify({ status: 'running', pid: process.pid, port: 3443,
    ai_enabled: false, ocr_enabled: false, max_hours: 2, started_at: new Date().toISOString() }));
  console.log(JSON.stringify({ status: 'ready', ai_enabled: false, max_hours: 2,
    control_directory: directory, accounts_deleted: false }));
} catch {
  writeFileSync(state, JSON.stringify({ status: 'failed', ai_enabled: false, accounts_deleted: false }));
  console.error('LOCAL_REVIEW_START_FAILED_NO_PRIVATE_DETAILS'); process.exitCode = 1;
}
