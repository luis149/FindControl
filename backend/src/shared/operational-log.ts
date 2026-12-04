import { randomUUID } from 'node:crypto';

const events = new Set([
  'api_started', 'api_start_failed', 'shutdown_started', 'api_stopped',
  'shutdown_failed', 'request_completed', 'database_unavailable', 'process_failed', 'recovery_delivery_failed',
]);
export type OperationalEvent = 'api_started' | 'api_start_failed' | 'shutdown_started'
  | 'api_stopped' | 'shutdown_failed' | 'request_completed' | 'database_unavailable' | 'process_failed' | 'recovery_delivery_failed';
export interface OperationalLog {
  emit(event: OperationalEvent, fields?: { requestId?: string; statusCode?: number }): void;
}
// Allowlist: nunca serializar Error, URL, headers, cuerpo, SQL, identidad o configuración.
export function createOperationalLog(write: (line: string) => void = line => { process.stdout.write(line); }): OperationalLog {
  const runId = randomUUID();
  return {
    emit(event, fields = {}) {
      if (!events.has(event)) return;
      const record: Record<string, string | number> = { time: new Date().toISOString(), event, run_id: runId };
      if (fields.requestId && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(fields.requestId)) {
        record['request_id'] = fields.requestId;
      }
      if (Number.isInteger(fields.statusCode) && fields.statusCode! >= 100 && fields.statusCode! <= 599) {
        record['status_code'] = fields.statusCode!;
      }
      try { write(JSON.stringify(record) + '\n'); } catch { /* Sin fallback que revele datos. */ }
    },
  };
}
