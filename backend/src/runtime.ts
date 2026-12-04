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

export async function startRuntime(config: AppConfig, log: OperationalLog,
  options: { privateRoot?: string; database?: Database } = {}) {
  const tls = { cert: readFileSync(config.certFile), key: readFileSync(config.keyFile) };
  // Sin rutas de descarga/subida hasta autenticación y consentimiento aprobados.
  await PrivateFileStore.initialize(options.privateRoot ?? resolve('storage/private-files'));
  const database = options.database ?? new PostgresDatabase(config.database, { log });
  let capture: LocalMailCapture | undefined;
  const app = await (async () => {
    if (config.recovery) {
      if (!(database instanceof PostgresDatabase)) throw Error('LOCAL_RECOVERY_REQUIRES_POSTGRES');
      capture = await LocalMailCapture.start({ ...tls, ca: readFileSync(config.recovery.caFile) }, config.recovery.origin);
    }
    const auth = database instanceof PostgresDatabase
      ? await AuthService.create(new PostgresAuthRepository(database.pool),
        capture ? { mailer: capture, failed: () => { log.emit('recovery_delivery_failed'); } } : undefined) : undefined;
    return createApp({ database, origins: config.origins, log, ...(auth ? { auth } : {}),
      ...(database instanceof PostgresDatabase ? { ledger: new PostgresLedgerRepository(database.pool),
        planning: new PostgresPlanningRepository(database.pool), reports: new PostgresReportsRepository(database.pool) } : {}) }, tls);
  })().catch(async (error: unknown) => {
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
