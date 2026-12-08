import type { GeminiConfig } from './modules/assistant/gemini.js';
import { validGeminiKey } from './modules/assistant/credentials.js';
import type { ReceiptGeminiConfig } from './modules/receipts/gemini-engine.js';

export interface DatabaseConfig {
  host: '127.0.0.1';
  port: 5432;
  database: 'fincontrol_dev' | 'fincontrol_test';
  user: 'fincontrol_dev_app' | 'fincontrol_test_app';
  password: string;
}
export interface AppConfig {
  port: number;
  certFile: string;
  keyFile: string;
  origins: string[];
  database: DatabaseConfig;
  recovery?: { caFile: string; origin: string };
  receiptOcr?: 'local' | 'gemini';
  receiptGemini?: ReceiptGeminiConfig;
  assistant?: GeminiConfig;
}
export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const test = env['NODE_ENV'] === 'test';
  if (!['development', 'test'].includes(env['NODE_ENV'] ?? '')) throw new Error('INVALID_ENVIRONMENT');
  const database = test ? 'fincontrol_test' : 'fincontrol_dev';
  const user = test ? 'fincontrol_test_app' : 'fincontrol_dev_app';
  if (env['DB_HOST'] !== '127.0.0.1' || env['DB_PORT'] !== '5432'
      || env['DB_NAME'] !== database || env['DB_USER'] !== user || !env['DB_PASSWORD']) {
    throw new Error('INVALID_DATABASE_CONFIGURATION');
  }
  const portText = env['API_PORT'] ?? '3443';
  const port = Number(portText);
  if (!/^\d+$/.test(portText) || !Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('INVALID_API_PORT');
  const certFile = env['TLS_CERT_FILE'];
  const keyFile = env['TLS_KEY_FILE'];
  if (!certFile || !keyFile) throw new Error('HTTPS_CONFIGURATION_REQUIRED');
  const origins = (env['CORS_ORIGINS'] ?? '').split(',').map(value => value.trim()).filter(Boolean);
  for (const origin of origins) {
    try {
      const parsed = new URL(origin);
      if (parsed.protocol !== 'https:' || parsed.origin !== origin || parsed.username || parsed.password) throw new Error();
    } catch { throw new Error('INVALID_CORS_ORIGIN'); }
  }
  const mode = env['RECOVERY_MODE'] ?? 'disabled';
  if (!['disabled', 'local-test'].includes(mode)) throw Error('INVALID_RECOVERY_MODE');
  let recovery: AppConfig['recovery'];
  const receiptMode = env['RECEIPT_OCR_MODE'] ?? 'disabled';
  if (!['disabled', 'local', 'gemini'].includes(receiptMode)) throw Error('INVALID_RECEIPT_OCR_MODE');
  let receiptGemini: ReceiptGeminiConfig | undefined;
  if (receiptMode === 'gemini') {
    const apiKey = env['GEMINI_API_KEY'], model = env['GEMINI_OCR_MODEL'];
    const daily = env['OCR_GEMINI_DAILY_REQUEST_LIMIT'] ?? '3', output = env['OCR_GEMINI_MAX_OUTPUT_TOKENS'] ?? '600';
    if (!apiKey || !validGeminiKey(apiKey) || !model || !/^gemini-[a-z0-9.-]{1,72}$/.test(model)
      || !/^[0-9]+$/.test(daily) || Number(daily) < 1 || Number(daily) > 10
      || !/^[0-9]+$/.test(output) || Number(output) < 300 || Number(output) > 1200) throw Error('INVALID_OCR_GEMINI_CONFIGURATION');
    receiptGemini = { apiKey, model, dailyLimit: Number(daily), maxOutputTokens: Number(output) };
  }
  const aiEnabled = env['AI_ENABLED'] ?? 'false';
  if (!['true', 'false'].includes(aiEnabled)) throw Error('INVALID_AI_CONFIGURATION');
  let assistant: AppConfig['assistant'];
  // Clave ausente o modelo pendiente nunca activa llamadas ni impide usar la app.
  if (aiEnabled === 'true' && env['GEMINI_API_KEY'] && env['GEMINI_MODEL']) {
    const apiKey = env['GEMINI_API_KEY'], model = env['GEMINI_MODEL'];
    const daily = env['AI_DAILY_REQUEST_LIMIT'] ?? '5', output = env['AI_MAX_OUTPUT_TOKENS'] ?? '900';
    const dailyLimit = Number(daily), maxOutputTokens = Number(output);
    if (!validGeminiKey(apiKey) || !/^gemini-[a-z0-9.-]{1,72}$/.test(model)
      || !/^[0-9]+$/.test(daily) || !/^[0-9]+$/.test(output)
      || !Number.isInteger(dailyLimit) || dailyLimit < 1 || dailyLimit > 10
      || !Number.isInteger(maxOutputTokens) || maxOutputTokens < 300 || maxOutputTokens > 1200) throw Error('INVALID_AI_CONFIGURATION');
    assistant = { apiKey, model, dailyLimit, maxOutputTokens };
  }
  if (mode === 'local-test') {
    const caFile = env['RECOVERY_CA_FILE'], origin = env['RECOVERY_ORIGIN'];
    if (!caFile || !origin) throw Error('LOCAL_RECOVERY_CONFIGURATION_REQUIRED');
    try {
      const parsed = new URL(origin);
      if (parsed.protocol !== 'https:' || !['127.0.0.1', 'localhost'].includes(parsed.hostname)
        || parsed.origin !== origin || parsed.username || parsed.password) throw Error();
    } catch { throw Error('INVALID_RECOVERY_ORIGIN'); }
    recovery = { caFile, origin };
  }
  return { port, certFile, keyFile, origins, database: { host: '127.0.0.1', port: 5432, database, user, password: env['DB_PASSWORD'] },
    ...(recovery ? { recovery } : {}), ...(receiptMode === 'local' ? { receiptOcr: 'local' as const } : {}),
    ...(receiptGemini ? { receiptOcr: 'gemini' as const, receiptGemini } : {}),
    ...(assistant ? { assistant } : {}) };
}
