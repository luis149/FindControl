import { createHash } from 'node:crypto';
import { ApiError } from '../../shared/errors.js';

export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
function invalid(): never { throw new ApiError(422, 'VALIDATION_ERROR', 'Revisa los campos indicados.'); }
function canonical(value: JsonValue, seen: Set<object>, depth: number): string {
  if (depth > 20) invalid();
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number') { if (!Number.isFinite(value)) invalid(); return JSON.stringify(value); }
  if (typeof value !== 'object' || seen.has(value)) invalid();
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      if (Object.keys(value).length !== value.length) invalid();
      return `[${value.map(item => canonical(item, seen, depth + 1)).join(',')}]`;
    }
    if (![Object.prototype, null].includes(Object.getPrototypeOf(value) as object | null)) invalid();
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key]!, seen, depth + 1)}`).join(',')}}`;
  } finally { seen.delete(value); }
}
/** Huella de datos de negocio ya validados; nunca headers de sesión o credenciales. */
export function operationFingerprint(method: 'POST' | 'PATCH' | 'DELETE', path: string, body: JsonValue): string {
  const id = '[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
  const valid = method === 'POST' ? ['/v1/transactions', '/v1/budgets', '/v1/goals'].includes(path)
    || new RegExp(`^/v1/categories/${id}/reassign$`).test(path) || new RegExp(`^/v1/goals/${id}/entries$`).test(path)
    : (method === 'PATCH' || method === 'DELETE') && new RegExp(`^/v1/(?:transactions|budgets|goals)/${id}$`).test(path);
  if (!valid) invalid();
  const serialized = canonical(body, new Set(), 0);
  if (Buffer.byteLength(serialized, 'utf8') > 64 * 1024) invalid();
  return createHash('sha256').update(`${method}\n${path}\n${serialized}`, 'utf8').digest('hex');
}
