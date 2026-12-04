import { ApiError } from '../../shared/errors.js';
import { civilDate, occurredAt, positiveCents, decimalFromCents, resourceId } from '../ledger/values.js';

function invalid(): never {
  throw new ApiError(422, 'VALIDATION_ERROR', 'Revisa los campos indicados.');
}
function body(value: unknown, allowed: readonly string[]): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)
      || ![Object.prototype, null].includes(Object.getPrototypeOf(value) as object | null)) invalid();
  const record = value as Record<string, unknown>;
  if (Object.keys(record).some(key => !allowed.includes(key))) invalid();
  return record;
}
export function budgetCents(value: unknown): bigint {
  if (typeof value === 'string' && /^[0-9]{1,12}\.[0-9]{2}$/.test(value)
      && BigInt(value.replace('.', '')) === 0n) return 0n;
  return positiveCents(value);
}
export function budgetMonth(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}$/.test(value)) invalid();
  civilDate(`${value}-01`);
  return value; // Mes civil; conversión a instantes según perfil corresponde a SQL.
}
export function goalName(value: unknown): string {
  if (typeof value !== 'string') invalid();
  const name = value.trim();
  if (!name || [...name].length > 120 || /[\u0000-\u001f\u007f\uD800-\uDFFF]/u.test(name)) invalid();
  return name;
}
export interface NewBudget { month: string; amount: string; category_id: string | null }
export function newBudget(value: unknown): NewBudget {
  const record = body(value, ['month', 'amount', 'category_id']);
  return { month: budgetMonth(record['month']), amount: decimalFromCents(budgetCents(record['amount'])),
    category_id: record['category_id'] === null ? null : resourceId(record['category_id']) };
}
export interface NewGoal { name: string; target_amount: string; target_date: string }
export function newGoal(value: unknown): NewGoal {
  const record = body(value, ['name', 'target_amount', 'target_date']);
  return { name: goalName(record['name']), target_amount: decimalFromCents(positiveCents(record['target_amount'])),
    target_date: civilDate(record['target_date']) };
}
export function goalPatch(value: unknown): Partial<NewGoal> & { status?: 'active' | 'archived' } {
  const record = body(value, ['name', 'target_amount', 'target_date', 'status']);
  if (!Object.keys(record).length) invalid();
  const status = record['status'];
  if (status !== undefined && status !== 'active' && status !== 'archived') invalid();
  return { ...(record['name'] === undefined ? {} : { name: goalName(record['name']) }),
    ...(record['target_amount'] === undefined ? {} : { target_amount: decimalFromCents(positiveCents(record['target_amount'])) }),
    ...(record['target_date'] === undefined ? {} : { target_date: civilDate(record['target_date']) }),
    ...(status === undefined ? {} : { status }) };
}
export type GoalEntryType = 'contribution' | 'withdrawal';
export function goalEntryType(value: unknown): GoalEntryType {
  if (value !== 'contribution' && value !== 'withdrawal') invalid();
  return value;
}
export interface NewGoalEntry { type: GoalEntryType; amount: string; occurred_at: string }
export function newGoalEntry(value: unknown): NewGoalEntry {
  const record = body(value, ['type', 'amount', 'occurred_at']);
  return { type: goalEntryType(record['type']), amount: decimalFromCents(positiveCents(record['amount'])),
    occurred_at: occurredAt(record['occurred_at']) };
}
function nonNegativeTotal(value: bigint): void {
  if (typeof value !== 'bigint' || value < 0n) invalid();
}
// Solo presentación: redondeo half-up a dos decimales con enteros.
// Umbrales/estado siempre comparan centavos exactos, nunca esta cadena.
function percentage(numerator: bigint, denominator: bigint): string {
  return decimalFromCents((numerator * 10000n + denominator / 2n) / denominator);
}
export type BudgetEvent = 'threshold_80' | 'threshold_100' | 'zero_exceeded';
export function budgetEvents(limit: bigint, spent: bigint): BudgetEvent[] {
  nonNegativeTotal(limit); nonNegativeTotal(spent);
  if (limit === 0n) return spent > 0n ? ['zero_exceeded'] : [];
  const events: BudgetEvent[] = [];
  if (spent * 100n >= limit * 80n) events.push('threshold_80');
  if (spent >= limit) events.push('threshold_100');
  return events;
}
export interface BudgetSummary {
  amount: string; spent: string; percentage: string | null;
  status: 'within_limit' | 'reached' | 'exceeded';
}
export function budgetSummary(amount: unknown, spent: bigint): BudgetSummary {
  const limit = budgetCents(amount); nonNegativeTotal(spent);
  return { amount: decimalFromCents(limit), spent: decimalFromCents(spent),
    percentage: limit === 0n ? null : percentage(spent, limit),
    status: spent > limit ? 'exceeded' : limit > 0n && spent === limit ? 'reached' : 'within_limit' };
}
export interface ExistingBudgetAlert { event_type: BudgetEvent; resolved: boolean }
export interface BudgetAlertPlan { create: BudgetEvent[]; resolve: BudgetEvent[]; reopen: BudgetEvent[] }
export function planBudgetAlerts(amount: unknown, spent: bigint, history: readonly ExistingBudgetAlert[]): BudgetAlertPlan {
  const active = budgetEvents(budgetCents(amount), spent);
  const seen = new Set<BudgetEvent>(), plan: BudgetAlertPlan = { create: [], resolve: [], reopen: [] };
  for (const item of history) {
    if (!item || !['threshold_80', 'threshold_100', 'zero_exceeded'].includes(item.event_type)
        || typeof item.resolved !== 'boolean' || seen.has(item.event_type)) invalid();
    seen.add(item.event_type);
    if (active.includes(item.event_type)) {
      if (item.resolved) plan.reopen.push(item.event_type);
    } else if (!item.resolved) plan.resolve.push(item.event_type);
  }
  plan.create = active.filter(event => !seen.has(event));
  // Reabrir el MISMO historial no crea otro evento ni autoriza otra notificaciónSO.
  // Persistencia UNIQUE/locks/idempotencia y preferencias de entrega aún pendientes.
  return plan;
}
export function nextGoalTotal(current: bigint, type: GoalEntryType, amount: unknown): bigint {
  nonNegativeTotal(current);
  const delta = positiveCents(amount);
  if (goalEntryType(type) === 'contribution') return current + delta;
  if (delta > current) throw new ApiError(409, 'GOAL_WITHDRAWAL_EXCEEDED', 'El retiro supera el ahorro acumulado de la meta.');
  return current - delta; // Solo ahorro virtual; no se crea gasto ni se toca saldo.
}
export function goalSummary(targetAmount: unknown, accumulated: bigint): {
  target_amount: string; accumulated: string; percentage: string;
} {
  const target = positiveCents(targetAmount); nonNegativeTotal(accumulated);
  return { target_amount: decimalFromCents(target), accumulated: decimalFromCents(accumulated),
    percentage: percentage(accumulated, target) };
}
