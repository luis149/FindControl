import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { AppConfig } from './config.js';
import { createApp } from './app.js';
import { PostgresDatabase, type Database } from './shared/database.js';
import { PrivateFileStore } from './shared/private-files.js';
import type { OperationalLog } from './shared/operational-log.js';
import { AuthService } from './auth/service.js';
import { PostgresAuthRepository } from './auth/repository.js';
import { LocalMailCapture } from './auth/local-mail.js';
import { PostgresLedgerRepository } from './modules/ledger/repository.js';
import { PostgresPlanningRepository } from './modules/planning/repository.js';
import { PostgresReportsRepository } from './modules/reports/repository.js';
import { disabledReceiptOcr } from './modules/receipts/contracts.js';
import { disabledAssistant } from './modules/assistant/contracts.js';
import type { AssistantEngine } from './modules/assistant/contracts.js';
import type { ReceiptOcrEngine } from './modules/receipts/contracts.js';

export async function startRuntime(config: AppConfig, log: OperationalLog,
  options: { privateRoot?: string; database?: Database; assistantOverride?: AssistantEngine;
    assistantAllowedUserId?: string; assistantDailyLimit?: number;
    receiptOverride?: ReceiptOcrEngine; receiptAllowedUserId?: string } = {}) {
  const tls = { cert: readFileSync(config.certFile), key: readFileSync(config.keyFile) };
  // El OCR procesa en memoria con sesión/consentimiento; no almacena originales.
  await PrivateFileStore.initialize(options.privateRoot ?? resolve('storage/private-files'));
  const database = options.database ?? new PostgresDatabase(config.database, { log });
  let capture: LocalMailCapture | undefined;
  let receiptOcr = disabledReceiptOcr;
  let assistant = disabledAssistant;
  const app = await (async () => {
    if (options.receiptOverride) receiptOcr = options.receiptOverride;
    else if (config.receiptOcr === 'local') receiptOcr = await (await import('./modules/receipts/local-engine.js')).createLocalReceiptOcr();
    else if (config.receiptOcr === 'gemini') {
      if (!config.receiptGemini) throw Error('INVALID_OCR_GEMINI_CONFIGURATION');
      const { openAiBudget } = await import('./modules/assistant/budget.js');
      const { createGeminiReceiptOcr, prepareGeminiReceiptImage } = await import('./modules/receipts/gemini-engine.js');
      const budget = await openAiBudget(resolve('storage/receipt-gemini-budget'), config.receiptGemini.dailyLimit);
      try { receiptOcr = createGeminiReceiptOcr(config.receiptGemini, budget, { prepare: prepareGeminiReceiptImage }); }
      catch (error) { await budget.close(); throw error; }
    }
    if (options.assistantOverride) assistant = options.assistantOverride;
    else if (config.assistant) {
      const { openAiBudget } = await import('./modules/assistant/budget.js');
      const { createGeminiAssistant } = await import('./modules/assistant/gemini.js');
      const budget = await openAiBudget(resolve('storage/assistant-budget'), config.assistant.dailyLimit);
      try { assistant = createGeminiAssistant(config.assistant, budget); }
      catch (error) { await budget.close(); throw error; }
    }
    if (config.recovery) {
      if (!(database instanceof PostgresDatabase)) throw Error('LOCAL_RECOVERY_REQUIRES_POSTGRES');
      capture = await LocalMailCapture.start({ ...tls, ca: readFileSync(config.recovery.caFile) }, config.recovery.origin);
    }
    const auth = database instanceof PostgresDatabase
      ? await AuthService.create(new PostgresAuthRepository(database.pool),
        capture ? { mailer: capture, failed: () => { log.emit('recovery_delivery_failed'); } } : undefined) : undefined;
    return createApp({ database, origins: config.origins, log, receiptOcr, assistant,
      ...(options.receiptAllowedUserId ? { receiptAllowedUserId: options.receiptAllowedUserId } : {}),
      assistantDailyLimit: options.assistantDailyLimit ?? config.assistant?.dailyLimit ?? 5,
      ...(options.assistantAllowedUserId ? { assistantAllowedUserId: options.assistantAllowedUserId } : {}),
      ...(auth ? { auth } : {}),
      ...(database instanceof PostgresDatabase ? { ledger: new PostgresLedgerRepository(database.pool),
        planning: new PostgresPlanningRepository(database.pool), reports: new PostgresReportsRepository(database.pool) } : {}) }, tls);
  })().catch(async (error: unknown) => {
    await receiptOcr.close();
    await assistant.close();
    await capture?.close();
    await database.close(); throw error;
  });
  try { await app.listen({ host: '127.0.0.1', port: config.port }); }
  catch (error) { await app.close(); await capture?.close(); throw error; }
  log.emit('api_started');
  let closing: Promise<void> | undefined;
  return {
    app,
    close(): Promise<void> {
      closing ??= (async () => {
        log.emit('shutdown_started');
        await app.close();
        await capture?.close();
        log.emit('api_stopped');
      })();
      return closing;
    },
  };
}
