import { mkdir, open, lstat } from 'node:fs/promises';
import { join } from 'node:path';
import type { AiBudget } from './budget.js';

/** Sesión no rearmable, hasta cinco intentos incluso al cambiar día UTC.
 * Reservas exclusivas sin preguntas/respuestas/identidad, antes de red.
 */
export async function limitedSession(root: string, shared: AiBudget, limit = 5) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 5) throw Error('AI_INVALID_BUDGET');
  await mkdir(root, { recursive: true });
  if ((await lstat(root)).isSymbolicLink()) throw Error('AI_INVALID_BUDGET');
  const marker = await open(join(root, 'attempt.json'), 'wx');
  try { await marker.writeFile(JSON.stringify({ owner: 'FinControl DEC115', limit, started_at: new Date().toISOString() })); await marker.sync(); }
  finally { await marker.close(); }
  let used = 0, closed = false, pending: Promise<void> = Promise.resolve();
  return {
    get remaining() { return closed ? 0 : limit - used; },
    async reserve() {
      const task = pending.then(async () => {
        if (closed || used >= limit) throw Error('AI_LIMIT_REACHED');
        const file = await open(join(root, `reserved-${used + 1}.json`), 'wx');
        try { await file.writeFile(JSON.stringify({ owner: 'FinControl DEC115', attempt: used + 1 })); await file.sync(); }
        finally { await file.close(); }
        used++; // Un fallo local no devuelve el intento.
        await shared.reserve();
      });
      pending = task.catch(() => {});
      return task;
    },
    async close() { closed = true; await pending; await shared.close(); },
  };
}
