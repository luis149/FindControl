// DEC129: una lectura por decisión humana, una cuenta sintética y 30 minutos.
import { loadEnvFile } from 'node:process';
import { readFileSync, mkdirSync, openSync, closeSync, writeFileSync, watchFile, unwatchFile, lstatSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { X509Certificate } from 'node:crypto';
import { loadConfig } from '../dist/config.js';
import { PostgresDatabase } from '../dist/shared/database.js';
import { startRuntime } from '../dist/runtime.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';
import { createGeminiReceiptOcr, prepareGeminiReceiptImage } from '../dist/modules/receipts/gemini-engine.js';
import { openAiBudget } from '../dist/modules/assistant/budget.js';

export function requireMobileReceiptPermission(args) {
  const decisions = new Map([
    ['--confirm-dec129-one-synthetic-mobile-image', '129'],
    ['--confirm-dec131-one-synthetic-mobile-image', '131'],
    ['--confirm-dec135-one-synthetic-mobile-image', '135'],
  ]);
  const decision = args.length === 1 ? decisions.get(args[0]) : undefined;
  if (!decision) throw Error('EXPLICIT_PERMISSION_REQUIRED');
  return decision;
}
export function mobileReceiptBudgetLimit(decision) {
  if (decision === '129' || decision === '131') return 3;
  // DEC135 concede un solo intento adicional a los tres ya consumidos.
  // Solo en memoria: no cambia .env ni borra el contador persistente.
  if (decision === '135') return 4;
  throw Error('EXPLICIT_PERMISSION_REQUIRED');
}
export async function startMobileReceiptReview(args) {
  const decision = requireMobileReceiptPermission(args); // Antes de .env/SQL/cuota/puertos.
  const dailyLimit = mobileReceiptBudgetLimit(decision);
  const root = resolve(`storage/receipt-mobile-dec${decision}`), state = resolve(root, 'active.json'), stopFile = resolve(root, 'stop');
  mkdirSync(root, { recursive: true });
  if (lstatSync(root).isSymbolicLink()) throw Error('INVALID_CONTROL_DIRECTORY');
  closeSync(openSync(state, 'wx')); // No reutilizar autorización tras fallo/cierre.
  const started = Date.now(), expires = started + 30 * 60 * 1000;
  let database, shared, provider, runtime, timer, used = false, closing;
  const remaining = () => !used && Date.now() < expires ? 1 : 0;
  const update = status => writeFileSync(state, JSON.stringify({ status, pid: process.pid, port: 3443,
    decision: `DEC-${decision}`, daily_request_limit: dailyLimit,
    provider: 'google-gemini', chat_enabled: false, max_new_attempts: 1, remaining_attempts: status === 'running' ? remaining() : 0,
    synthetic_account_only: true, persistent_config_changed: false, accounts_deleted: false,
    started_at: new Date(started).toISOString(), expires_at: new Date(expires).toISOString() }));
  const stop = () => closing ??= (async () => {
    clearTimeout(timer); unwatchFile(stopFile);
    if (runtime) await runtime.close();
    else { await provider?.close(); if (!provider) await shared?.close(); await database?.close(); }
    update('stopped');
  })();
  try {
    if (lstatSync('.env').isSymbolicLink()) throw Error('INVALID_ENV_FILE');
    loadEnvFile('.env');
    if (process.env.AI_ENABLED !== 'false' || (process.env.RECEIPT_OCR_MODE ?? 'disabled') !== 'disabled'
      || process.env.GEMINI_OCR_MODEL && process.env.GEMINI_OCR_MODEL !== 'gemini-3.5-flash-lite') throw Error('PERSISTENT_CONFIG_DIFFERS');
    const config = loadConfig({ ...process.env, AI_ENABLED: 'false', RECEIPT_OCR_MODE: 'gemini',
      GEMINI_OCR_MODEL: 'gemini-3.5-flash-lite', OCR_GEMINI_DAILY_REQUEST_LIMIT: String(dailyLimit),
      OCR_GEMINI_MAX_OUTPUT_TOKENS: '600', RECOVERY_MODE: 'disabled' });
    if (!config.receiptGemini || config.assistant || config.database.database !== 'fincontrol_dev'
      || config.port !== 3443 || !readFileSync(config.certFile).length) throw Error('UNEXPECTED_SCOPE');
    const cert = new X509Certificate(readFileSync(config.certFile));
    if (!cert.checkIP('127.0.0.1') || Date.parse(cert.validFrom) > Date.now()
      || Date.parse(cert.validTo) <= Date.now()) throw Error('INVALID_TLS');
    const log = createOperationalLog();
    database = new PostgresDatabase(config.database, { log });
    if (!await database.ready()) throw Error('DATABASE_NOT_READY');
    const found = await database.pool.query(
      'SELECT id FROM fincontrol.users WHERE email_normalized=$1 AND status=$2', ['luis@findcontrol.test', 'active']);
    if (found.rows.length !== 1) throw Error('SYNTHETIC_ACCOUNT_NOT_FOUND');
    const allowedUserId = found.rows[0].id;
    shared = await openAiBudget(resolve('storage/receipt-gemini-budget'), dailyLimit);
    provider = createGeminiReceiptOcr(config.receiptGemini, {
      async reserve() {
        if (!remaining()) throw Error('AI_LIMIT_REACHED');
        closeSync(openSync(resolve(root, 'reserved-1.json'), 'wx'));
        used = true; update('running'); // Consumir antes del proveedor incluso tras fallo.
        await shared.reserve();
      },
      close: () => shared.close(),
    }, { prepare: prepareGeminiReceiptImage, diagnostic: value => {
      const file = openSync(resolve(root, 'diagnostic.json'), 'wx');
      try { writeFileSync(file, JSON.stringify({ ...value, recorded_at: new Date().toISOString() })); }
      finally { closeSync(file); }
    } });
    const engine = {
      provider: 'google-gemini',
      get available() { return provider.available && remaining() > 0; },
      async extract(image, signal) {
        if (!remaining()) throw Error('OCR_LIMIT_REACHED');
        try {
          const value = await provider.extract(image, signal);
          const output = openSync(resolve(root, 'outcome.json'), 'wx');
          try { writeFileSync(output, JSON.stringify({ status: 'PASS_OUTPUT_VALIDATED', saved: false,
            provider: 'google-gemini', finished_at: new Date().toISOString() })); } finally { closeSync(output); }
          return value;
        } catch (error) {
          if (used) {
            const output = openSync(resolve(root, 'outcome.json'), 'wx');
            try { writeFileSync(output, JSON.stringify({ status: 'FAILED_NO_RETRY', saved: false,
              finished_at: new Date().toISOString() })); } finally { closeSync(output); }
          }
          throw error;
        }
      },
      close: () => provider.close(),
    };
    delete config.receiptGemini; delete config.receiptOcr;
    delete process.env.GEMINI_API_KEY;
    config.origins = ['https://localhost'];
    runtime = await startRuntime(config, log, { database, receiptOverride: engine, receiptAllowedUserId: allowedUserId });
    timer = setTimeout(() => { void stop(); }, Math.max(0, expires - Date.now()));
    watchFile(stopFile, { interval: 1000 }, file => { if (file.nlink) void stop(); });
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void stop(); });
    update('running');
    console.log('Gemini OCR temporal listo:1lectura ficticia/cuenta de pruebas/30min/chat apagado. Sin envío automático.');
  } catch {
    await stop().catch(() => {}); update('failed');
    console.error('MOBILE_RECEIPT_SESSION_FAILED_NO_PRIVATE_DETAILS'); process.exitCode = 1;
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await startMobileReceiptReview(process.argv.slice(2)).catch(() => {
    console.error('MOBILE_RECEIPT_SESSION_NOT_STARTED'); process.exitCode = 1;
  });
}
