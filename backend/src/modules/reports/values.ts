import { ApiError } from '../../shared/errors.js';
import { categoryName, decimalFromCents, resourceId } from '../ledger/values.js';

function invalid(): never {
  throw new ApiError(422, 'VALIDATION_ERROR', 'Revisa los campos indicados.');
}
function nonNegative(value: bigint): void {
  if (typeof value !== 'bigint' || value < 0n) invalid();
}
export interface FinancialTotals { income: string; expense: string; net: string; currency: 'USD' }
/** Totales de UN ámbito ya autorizado/filtrado. No mezcla saldo histórico con neto del periodo. */
export function financialTotals(income: bigint, expense: bigint): FinancialTotals {
  nonNegative(income); nonNegative(expense);
  return { income: decimalFromCents(income), expense: decimalFromCents(expense),
    net: decimalFromCents(income - expense), currency: 'USD' };
}
export interface ExpenseGroup { category_id: string; name: string; cents: bigint }
export interface ExpenseSlice { category_id: string; name: string; amount: string; percentage: string }
/** Agregados por categoría, no filas de una página. Los porcentajes son solo presentación. */
export function expenseDistribution(groups: readonly ExpenseGroup[]): ExpenseSlice[] {
  if (!Array.isArray(groups)) invalid();
  const seen = new Set<string>();
  const normalized = groups.map((group: ExpenseGroup) => {
    if (!group || typeof group !== 'object') invalid();
    const id = resourceId(group.category_id);
    if (seen.has(id)) invalid();
    seen.add(id); nonNegative(group.cents);
    return { category_id: id, name: categoryName(group.name), cents: group.cents };
  });
  const total = normalized.reduce((sum, group) => sum + group.cents, 0n);
  if (total === 0n) return []; // Sin división por cero ni categorías ficticias.
  return normalized.filter(group => group.cents > 0n)
    .sort((a, b) => a.cents === b.cents ? (a.category_id < b.category_id ? -1 : 1) : a.cents > b.cents ? -1 : 1)
    .map(group => ({ category_id: group.category_id, name: group.name, amount: decimalFromCents(group.cents),
      percentage: decimalFromCents((group.cents * 10000n + total / 2n) / total) }));
}
