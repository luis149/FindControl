import { ApiError } from '../../shared/errors.js';
import { civilDate, civilRange, description, movementType, resourceId, type MovementType } from '../ledger/values.js';

function invalid(): never {
  throw new ApiError(422, 'VALIDATION_ERROR', 'Revisa los campos indicados.');
}
function query(value: unknown, allowed: readonly string[]): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)
    || ![Object.prototype, null].includes(Object.getPrototypeOf(value) as object | null)) invalid();
  const input = value as Record<string, unknown>;
  if (Reflect.ownKeys(input).some(key => typeof key !== 'string' || !allowed.includes(key))) invalid();
  return input;
}
export interface ReportFilter { from: string; to: string; type?: MovementType; category_id?: string }
export interface CsvFilter {
  from?: string; to?: string; type?: MovementType; category_id?: string; q?: string;
}
/** Fechas civiles [from,to); no convertir usando la zona de la computadora. */
export function dashboardPeriod(value: unknown): { month: string; from: string; to: string } {
  const input = query(value, ['month']), month = input['month'];
  if (typeof month !== 'string' || !/^[0-9]{4}-[0-9]{2}$/.test(month)) invalid();
  const from = civilDate(`${month}-01`);
  const year = Number(month.slice(0, 4)), number = Number(month.slice(5));
  const nextYear = number === 12 ? year + 1 : year;
  const nextMonth = number === 12 ? 1 : number + 1;
  const to = civilDate(`${String(nextYear).padStart(4, '0')}-${String(nextMonth).padStart(2, '0')}-01`);
  return { month, from, to }; // La conversión a instantes queda en SQL con zona del perfil.
}
function dimensions(input: Record<string, unknown>): Pick<ReportFilter, 'type' | 'category_id'> {
  return { ...(input['type'] === undefined ? {} : { type: movementType(input['type']) }),
    ...(input['category_id'] === undefined ? {} : { category_id: resourceId(input['category_id']) }) };
}
export function summaryFilter(value: unknown): ReportFilter {
  const input = query(value, ['from', 'to', 'type', 'category_id']);
  const from = civilDate(input['from']), to = civilDate(input['to']);
  civilRange(from, to);
  return { from, to, ...dimensions(input) };
}
/** Mismos filtros de movimientos, pero sin limit/cursor: no exportar solo una página. */
export function csvFilter(value: unknown): CsvFilter {
  const input = query(value, ['from', 'to', 'type', 'category_id', 'q']);
  const text = input['q'];
  if (text !== undefined && [...description(text)].length > 100) invalid();
  return { ...civilRange(input['from'], input['to']), ...dimensions(input),
    ...(text === undefined ? {} : { q: description(text) }) };
}
