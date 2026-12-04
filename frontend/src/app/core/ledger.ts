import { ApiFailure, record, type ApiPath, type ApiMethod } from './api-client.js';
import type { MemorySession } from './session.js';

export type MovementType = 'income' | 'expense';
export interface Category { id: string; name: string; type: MovementType; active: boolean; is_global: boolean }
export interface Movement { id: string; type: MovementType; amount: string; category_id: string; occurred_at: string;
  description: string; created_at: string; updated_at: string }
export interface MovementInput { type: MovementType; amount: string; category_id: string; occurred_at: string; description: string }
export interface MovementFilters { from?: string; to?: string; type?: MovementType; category_id?: string; q?: string }
export interface Page<T> { data: T[]; next: string | null }
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export function resourceId(value: unknown): string {
  if (typeof value !== 'string' || !uuid.test(value) || /^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(value)) throw new ApiFailure(422);
  return value;
}
export function money(value: string): string {
  if (!/^\d{1,12}(?:[.,]\d{1,2})?$/.test(value)) throw new ApiFailure(422);
  const [whole = '', fraction = ''] = value.replace(',', '.').split('.');
  const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (cents <= 0n || cents > 99999999999999n) throw new ApiFailure(422);
  return `${cents / 100n}.${(cents % 100n).toString().padStart(2, '0')}`;
}
export function categoryName(value: string): string {
  const text = value.trim();
  if (!text || [...text].length > 80 || /[\u0000-\u001f\u007f\uD800-\uDFFF]/u.test(text)) throw new ApiFailure(422);
  return text;
}
function validType(value: unknown): value is MovementType { return value === 'income' || value === 'expense'; }
function category(value: unknown): Category {
  if (!record(value) || typeof value['name'] !== 'string' || !validType(value['type'])
    || typeof value['active'] !== 'boolean' || typeof value['is_global'] !== 'boolean') throw new ApiFailure(502);
  return { id: resourceId(value['id']), name: value['name'], type: value['type'], active: value['active'], is_global: value['is_global'] };
}
function movement(value: unknown): Movement {
  if (!record(value) || !validType(value['type']) || typeof value['amount'] !== 'string'
    || !/^\d{1,12}\.\d{2}$/.test(value['amount']) || money(value['amount']) !== value['amount']
    || typeof value['description'] !== 'string') throw new ApiFailure(502);
  const instant = (key: string) => {
    const text = value[key];
    if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{1,6}Z$/.test(text)
      || !Number.isFinite(Date.parse(text))) throw new ApiFailure(502);
    return text;
  };
  return { id: resourceId(value['id']), type: value['type'], amount: value['amount'], category_id: resourceId(value['category_id']),
    description: value['description'], occurred_at: instant('occurred_at'), created_at: instant('created_at'), updated_at: instant('updated_at') };
}
function page<T>(value: unknown, parse: (row: unknown) => T): Page<T> {
  if (!record(value) || !Array.isArray(value['data']) || value['data'].length > 100 || !record(value['page'])) throw new ApiFailure(502);
  const next = value['page']['next_cursor'];
  if (next !== null && (typeof next !== 'string' || next.length > 2048 || !next)) throw new ApiFailure(502);
  return { data: value['data'].map(parse), next };
}
// Fechas civiles del perfil, nunca zona implícita del teléfono.
export function wallTime(instant: string, zone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(instant));
  const get = (key: string) => parts.find(part => part.type === key)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}
export function zonedInstant(local: string, zone: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) throw new ApiFailure(422);
  const base = Date.parse(`${local}:00Z`);
  if (!Number.isFinite(base) || new Date(base).toISOString().slice(0, 16) !== local) throw new ApiFailure(422);
  const offsets = new Set<number>();
  for (const hours of [-36, -12, 0, 12, 36]) {
    const probe = base + hours * 3600000;
    offsets.add(Date.parse(`${wallTime(new Date(probe).toISOString(), zone)}:00Z`) - probe);
  }
  const candidates = [...offsets].map(offset => base - offset)
    .filter(candidate => wallTime(new Date(candidate).toISOString(), zone) === local);
  // No adivinar horas inexistentes o ambiguas durante cambios de horario.
  if (candidates.length !== 1) throw new ApiFailure(422);
  return new Date(candidates[0]!).toISOString();
}
export class LedgerClient {
  constructor(readonly session: MemorySession) {}
  async categories(): Promise<Category[]> {
    const rows: Category[] = [], cursors = new Set<string>();
    let cursor: string | null = null;
    do {
      const result: Page<Category> = page(await this.session.request('/categories', 'GET', undefined,
        { query: { limit: '100', ...(cursor ? { cursor } : {}) } }), category);
      rows.push(...result.data); cursor = result.next;
      if (cursor) {
        if (cursors.has(cursor) || cursors.size >= 50) throw new ApiFailure(502);
        cursors.add(cursor);
      }
    } while (cursor);
    return rows;
  }
  async movements(filters: MovementFilters, cursor?: string): Promise<Page<Movement>> {
    const query: Record<string, string> = { limit: '30' };
    for (const key of ['from', 'to', 'type', 'category_id', 'q'] as const) {
      const value = filters[key];
      if (value) query[key] = value;
    }
    if (cursor) query['cursor'] = cursor;
    return page(await this.session.request('/transactions', 'GET', undefined, { query }), movement);
  }
}
export interface LedgerWrite { path: ApiPath; method: Exclude<ApiMethod, 'GET'>; body?: object; idempotent: boolean }
// Solo una operación incierta por sesión. Sin cola offline ni persistencia web.
export class LedgerWrites {
  private scope = -1;
  private pending?: { key?: string; operation?: LedgerWrite };
  busy = false;
  constructor(private readonly session: MemorySession) {}
  private sync(): void {
    if (this.scope !== this.session.version) { this.scope = this.session.version; this.pending = undefined; }
  }
  get uncertain(): boolean { this.sync(); return !!this.pending; }
  get retryable(): boolean { this.sync(); return !!this.pending?.key && !!this.pending.operation; }
  // Al fondo se borra el cuerpo; queda solo la advertencia/clave, sin datos financieros.
  redact(): void { if (this.pending) this.pending.operation = undefined; }
  acknowledge(): void { if (!this.busy) this.pending = undefined; }
  async send(operation?: LedgerWrite): Promise<void> {
    this.sync();
    if (this.busy || operation && this.pending || !operation && !this.retryable) throw new ApiFailure(409);
    if (operation) this.pending = { ...(operation.idempotent ? { key: crypto.randomUUID() } : {}),
      operation: structuredClone(operation) };
    const pending = this.pending, task = pending?.operation, scope = this.scope;
    if (!pending || !task) throw new ApiFailure(409);
    this.busy = true;
    try {
      await this.session.request(task.path, task.method, task.body, pending.key ? { key: pending.key } : {});
      if (this.pending === pending) this.pending = undefined;
    } catch (error) {
      // Solo errores definitivos de cliente liberan la operación; red/5xx/respuesta
      // inválida pueden ocultar un COMMIT. No generar nueva clave ni reintentar solo.
      if (this.pending === pending && error instanceof ApiFailure && error.status >= 400 && error.status < 500) this.pending = undefined;
      throw error;
    } finally {
      this.busy = false;
      if (scope !== this.session.version) this.pending = undefined;
    }
  }
}
