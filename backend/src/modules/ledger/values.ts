import { ApiError } from '../../shared/errors.js';

function invalid(): never {
  throw new ApiError(422, 'VALIDATION_ERROR', 'Revisa los campos indicados.');
}
export type MovementType = 'income' | 'expense';
export function movementType(value: unknown): MovementType {
  if (value !== 'income' && value !== 'expense') invalid();
  return value;
}
export function resourceId(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value)
    || value === '00000000-0000-0000-0000-000000000000') invalid();
  return value.toLowerCase();
}
const maximumCents = 99999999999999n;
export function positiveCents(value: unknown): bigint {
  // Dinero entra como texto con dos decimales; nunca Number/parseFloat.
  if (typeof value !== 'string' || !/^[0-9]{1,12}\.[0-9]{2}$/.test(value)) invalid();
  const cents = BigInt(value.replace('.', ''));
  if (cents <= 0n || cents > maximumCents) invalid();
  return cents;
}
export function decimalFromCents(cents: bigint): string {
  const absolute = cents < 0n ? -cents : cents;
  return `${cents < 0n ? '-' : ''}${absolute / 100n}.${(absolute % 100n).toString().padStart(2, '0')}`;
}
export function signedMovementCents(type: MovementType, value: unknown): bigint {
  // Validar también en ejecución; un tipo desconocido nunca se vuelve gasto implícito.
  return movementType(type) === 'income' ? positiveCents(value) : -positiveCents(value);
}
function validText(value: unknown, maximum: number, multiline: boolean): value is string {
  return typeof value === 'string' && [...value].length <= maximum
    && !(multiline ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\uD800-\uDFFF]/u
      : /[\u0000-\u001f\u007f\uD800-\uDFFF]/u).test(value);
}
export function categoryName(value: unknown): string {
  if (typeof value !== 'string') invalid();
  const text = value.trim();
  if (!text || !validText(text, 80, false)) invalid();
  return text;
}
export function description(value: unknown): string {
  if (!validText(value, 1000, true)) invalid();
  return value; // Conservar contenido, sin normalizar ni interpretar instrucciones.
}
export function civilDate(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value) || value.startsWith('0000')) invalid();
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) invalid();
  return value;
}
export function occurredAt(value: unknown): string {
  if (typeof value !== 'string') invalid();
  const parts = /^([0-9]{4}-[0-9]{2}-[0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(?:\.[0-9]{1,6})?(Z|[+-][0-9]{2}:[0-9]{2})$/.exec(value);
  if (!parts) invalid();
  civilDate(parts[1]);
  if (Number(parts[2]) > 23 || Number(parts[3]) > 59 || Number(parts[4]) > 59) invalid();
  const offset = parts[5]!;
  if (offset !== 'Z' && (Number(offset.slice(1, 3)) > 15 || Number(offset.slice(4)) > 59)) invalid();
  if (!Number.isFinite(Date.parse(value))) invalid();
  // PostgreSQL timestamptz: conservar hasta microsegundos, no truncarlos con Date.
  return value;
}
export function civilRange(from?: unknown, to?: unknown): { from?: string; to?: string } {
  const start = from === undefined ? undefined : civilDate(from);
  const end = to === undefined ? undefined : civilDate(to);
  if (start !== undefined && end !== undefined && start >= end) invalid();
  // Conversión según zona del perfil corresponde al repositorio SQL, no al reloj local.
  return { ...(start === undefined ? {} : { from: start }), ...(end === undefined ? {} : { to: end }) };
}
export interface NewMovement {
  type: MovementType;
  amount: string;
  category_id: string;
  occurred_at: string;
  description: string;
}
export function newMovement(value: unknown): NewMovement {
  if (typeof value !== 'object' || value === null || Array.isArray(value)
    || ![Object.prototype, null].includes(Object.getPrototypeOf(value) as object | null)) invalid();
  const body = value as Record<string, unknown>;
  const allowed = ['type', 'amount', 'category_id', 'occurred_at', 'description'];
  if (Object.keys(body).some(key => !allowed.includes(key))) invalid();
  return { type: movementType(body['type']), amount: decimalFromCents(positiveCents(body['amount'])),
    category_id: resourceId(body['category_id']), occurred_at: occurredAt(body['occurred_at']),
    description: body['description'] === undefined ? '' : description(body['description']) };
}
