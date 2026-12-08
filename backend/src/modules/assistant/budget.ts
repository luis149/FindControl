import { mkdir, open, readFile, rename, unlink, lstat } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';

export interface AiBudget { reserve(): Promise<void>; close(): Promise<void> }
/** Cuota GLOBAL de intentos por día UTC, persistente; no cifras ni identidad.
 * Lock exclusivo por proceso. Un lock tras caída exige revisión, no auto-borrado.
 */
export async function openAiBudget(root: string, limit: number, clock = () => new Date()): Promise<AiBudget> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 10) throw Error('AI_INVALID_BUDGET');
  await mkdir(root, { recursive: true });
  if ((await lstat(root)).isSymbolicLink()) throw Error('AI_INVALID_BUDGET');
  const file = join(root, 'daily.json'), lock = join(root, '.runtime-lock');
  const handle = await open(lock, 'wx');
  let closed = false;
  let pending: Promise<void> = Promise.resolve();
  try {
    try {
      if ((await lstat(file)).isSymbolicLink()) throw Error('AI_INVALID_BUDGET');
    } catch (error) { if (!error || typeof error !== 'object' || !('code' in error) || error.code !== 'ENOENT') throw error; }
    return {
      async reserve() {
        const task = pending.then(async () => {
        if (closed) throw Error('AI_BUDGET_CLOSED');
        const day = clock().toISOString().slice(0, 10);
        let count = 0;
        try {
          if ((await lstat(file)).size > 1024) throw Error('AI_INVALID_BUDGET');
          const data = await readFile(file, 'utf8');
          if (data.length > 1024) throw Error('AI_INVALID_BUDGET');
          const previous: unknown = JSON.parse(data);
          if (!previous || typeof previous !== 'object' || !('owner' in previous)
            || previous.owner !== 'FinControl AI budget v1' || !('day' in previous)
            || typeof previous.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(previous.day)
            || previous.day > day || !('count' in previous) || !Number.isSafeInteger(previous.count)
            || typeof previous.count !== 'number' || previous.count < 0) throw Error('AI_INVALID_BUDGET');
          if (previous.day === day) count = previous.count;
        } catch (error) { if (!error || typeof error !== 'object' || !('code' in error) || error.code !== 'ENOENT') throw error; }
        if (count >= limit) throw Error('AI_LIMIT_REACHED');
        const temporary = join(root, `.reservation-${randomUUID()}.json`);
        const output = await open(temporary, 'wx');
        try { await output.writeFile(JSON.stringify({ owner: 'FinControl AI budget v1', day, count: count + 1 })); await output.sync(); }
        finally { await output.close(); }
        await rename(temporary, file); // Consumir ANTES de llamar al proveedor.
        });
        pending = task.catch(() => {});
        return task;
      },
      async close() {
        if (closed) return;
        closed = true; await pending; await handle.close(); await unlink(lock);
      },
    };
  } catch (error) { await handle.close(); await unlink(lock); throw error; }
}
