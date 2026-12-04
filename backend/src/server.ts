import { loadConfig } from './config.js';
import { startRuntime } from './runtime.js';
import { createOperationalLog } from './shared/operational-log.js';

const log = createOperationalLog();
try {
  const config = loadConfig(process.env);
  const runtime = await startRuntime(config, log);
  const stop = (failed = false) => {
    if (failed) { process.exitCode = 1; log.emit('process_failed'); }
    const deadline = setTimeout(() => { log.emit('shutdown_failed'); process.exit(1); }, 10000);
    deadline.unref();
    void runtime.close().catch(() => {
      process.exitCode = 1; log.emit('shutdown_failed');
    }).finally(() => { clearTimeout(deadline); });
  };
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => { stop(); });
  process.once('uncaughtException', () => { stop(true); });
  process.once('unhandledRejection', () => { stop(true); });
} catch {
  log.emit('api_start_failed');
  process.exitCode = 1;
}
