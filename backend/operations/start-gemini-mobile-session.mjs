// DEC115: hasta cinco consultas humanas, una cuenta sintética declarada, una hora.
import { loadEnvFile } from 'node:process';
import { mkdirSync, openSync, closeSync, writeFileSync, watchFile, unwatchFile, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { X509Certificate } from 'node:crypto';
import { loadConfig } from '../dist/config.js';
import { PostgresDatabase } from '../dist/shared/database.js';
import { startRuntime } from '../dist/runtime.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';
import { createGeminiAssistant } from '../dist/modules/assistant/gemini.js';
import { openAiBudget } from '../dist/modules/assistant/budget.js';
import { limitedSession } from '../dist/modules/assistant/limited-session.js';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-dec115-five-synthetic-mobile-attempts') throw Error('EXPLICIT_PERMISSION_REQUIRED');
const root = resolve('storage/assistant-mobile-dec115');
mkdirSync(root, { recursive: true });
const state = resolve(root, 'active.json'), stopFile = resolve(root, 'stop');
closeSync(openSync(state, 'wx'));
let database, engine, shared, session;
try {
  loadEnvFile('.env');
  if (process.env.AI_ENABLED !== 'false') throw Error('PERSISTENT_ACTIVATION_FORBIDDEN');
  if (process.env.GEMINI_MODEL && process.env.GEMINI_MODEL !== 'gemini-3.5-flash-lite') throw Error('MODEL_DIFFERS');
  // Siete globales: dos DEC112 ya usados + cinco NUEVOS autorizados DEC115.
  const config = loadConfig({ ...process.env, AI_ENABLED: 'true', GEMINI_MODEL: 'gemini-3.5-flash-lite',
    AI_DAILY_REQUEST_LIMIT: '7', AI_MAX_OUTPUT_TOKENS: '900', RECEIPT_OCR_MODE: 'disabled', RECOVERY_MODE: 'disabled' });
  if (!config.assistant || config.database.database !== 'fincontrol_dev'
    || config.database.user !== 'fincontrol_dev_app' || config.port !== 3443) throw Error('UNEXPECTED_SCOPE');
  const cert = new X509Certificate(readFileSync(config.certFile));
  if (!cert.checkIP('127.0.0.1') || Date.parse(cert.validTo) <= Date.now()) throw Error('INVALID_TLS');
  const log = createOperationalLog();
  database = new PostgresDatabase(config.database, { log });
  if (!await database.ready()) throw Error('DATABASE_NOT_READY');
  // Solo comprobar identidad autorizada. No enumerar cuentas, hashes o finanzas.
  const result = await database.pool.query(
    'SELECT id FROM fincontrol.users WHERE email_normalized=$1 AND status=$2', ['luis@findcontrol.test', 'active']);
  if (result.rows.length !== 1) throw Error('SYNTHETIC_ACCOUNT_NOT_FOUND');
  const allowedUserId = result.rows[0].id;
  shared = await openAiBudget(resolve('storage/assistant-budget'), 7);
  session = await limitedSession(root, shared, 5);
  const provider = createGeminiAssistant(config.assistant, session);
  engine = {
    get available() { return provider.available && session.remaining > 0; },
    analyze: (...args) => provider.analyze(...args),
    close: () => provider.close(),
  };
  delete config.assistant; // Runtime no crea un segundo proveedor o contador.
  delete process.env.GEMINI_API_KEY; delete process.env.OPENAI_API_KEY;
  config.origins = ['https://localhost'];
  const runtime = await startRuntime(config, log, { database, assistantOverride: engine,
    assistantAllowedUserId: allowedUserId, assistantDailyLimit: 5 });
  let closing;
  const stop = () => closing ??= (async () => {
    clearTimeout(timer); unwatchFile(stopFile); await runtime.close();
    writeFileSync(state, JSON.stringify({ status: 'stopped', ai_enabled: false,
      remaining_attempts: session.remaining, stopped_at: new Date().toISOString(), accounts_deleted: false }));
  })();
  const timer = setTimeout(() => { void stop(); }, 60 * 60 * 1000);
  watchFile(stopFile, { interval: 1000 }, file => { if (file.nlink) void stop(); });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void stop(); });
  writeFileSync(state, JSON.stringify({ status: 'running', pid: process.pid, port: 3443,
    max_hours: 1, max_new_attempts: 5, provider: 'gemini', synthetic_account_only: true,
    persistent_config_changed: false, started_at: new Date().toISOString() }));
  console.log('Gemini temporal listo SOLO para cuenta sintética autorizada:5intentos nuevos,1h,sin consulta automática.');
} catch {
  await engine?.close().catch(() => {});
  if (!engine) {
    if (session) await session.close().catch(() => {});
    else await shared?.close().catch(() => {});
  }
  await database?.close().catch(() => {});
  writeFileSync(state, JSON.stringify({ status: 'failed', ai_enabled: false, accounts_deleted: false }));
  console.error('SYNTHETIC_MOBILE_SESSION_FAILED_NO_PRIVATE_DETAILS'); process.exitCode = 1;
}
