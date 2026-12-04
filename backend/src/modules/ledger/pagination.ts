import { createHash } from 'node:crypto';
import { ApiError } from '../../shared/errors.js';
import { occurredAt, resourceId } from './values.js';

function invalid(): never { throw new ApiError(400, 'INVALID_REQUEST', 'No se pudo aceptar la solicitud.'); }
type Position = { id: string; occurred_at?: string };
function filterHash(filter: object): string {
  return createHash('sha256').update(JSON.stringify(Object.entries(filter).filter(([key]) => key !== 'cursor' && key !== 'limit')
    .sort(([a], [b]) => a.localeCompare(b)))).digest('hex');
}
export function pageCursor(scope: string, filter: object, position: Position): string {
  return Buffer.from(JSON.stringify({ v: 1, scope, filter: filterHash(filter), position }), 'utf8').toString('base64url');
}
export function readCursor(text: string | undefined, scope: string, filter: object, dated = false): Position | undefined {
  if (text === undefined) return undefined;
  if (text.length > 2048 || !/^[A-Za-z0-9_-]+$/.test(text)) invalid();
  try {
    const bytes = Buffer.from(text, 'base64url');
    if (bytes.toString('base64url') !== text) invalid();
    const value: unknown = JSON.parse(bytes.toString('utf8'));
    if (typeof value !== 'object' || value === null || Array.isArray(value)) invalid();
    const record = value as Record<string, unknown>;
    if (Object.keys(record).sort().join(',') !== 'filter,position,scope,v'
      || record['v'] !== 1 || record['scope'] !== scope || record['filter'] !== filterHash(filter)) invalid();
    const position = record['position'];
    if (typeof position !== 'object' || position === null || Array.isArray(position)) invalid();
    const item = position as Record<string, unknown>;
    if (Object.keys(item).sort().join(',') !== (dated ? 'id,occurred_at' : 'id')) invalid();
    return { id: resourceId(item['id']), ...(dated ? { occurred_at: occurredAt(item['occurred_at']) } : {}) };
  } catch { return invalid(); }
}
