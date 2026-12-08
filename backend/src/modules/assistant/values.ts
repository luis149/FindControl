import type { ReportSummary } from '../reports/contracts.js';
import { decimalFromCents } from '../ledger/values.js';
import type { AssistantAnswer, FinancialContext } from './contracts.js';

function amount(value: unknown, signed = false): bigint {
  if (typeof value !== 'string' || !(signed ? /^-?[0-9]{1,20}\.[0-9]{2}$/ : /^[0-9]{1,20}\.[0-9]{2}$/).test(value)) throw Error('AI_INVALID_CONTEXT');
  return BigInt(value.replace('.', ''));
}
const labels = new Map([
  ['alimentacion', 'Alimentación'], ['transporte', 'Transporte'], ['educacion', 'Educación'],
  ['entretenimiento', 'Entretenimiento'], ['salud', 'Salud'], ['vivienda', 'Vivienda'],
  ['compras', 'Compras'], ['trabajo', 'Trabajo'], ['otros', 'Otros'],
]);
/** Lista blanca: ni IDs, descripciones, nombres de comercios, perfil o etiquetas
 * personalizadas llegan al modelo. El contexto se deriva del usuario de sesión.
 */
export function financialContext(month: string, summary: ReportSummary): FinancialContext {
  const income = amount(summary.totals.income), expense = amount(summary.totals.expense);
  if (summary.totals.currency !== 'USD' || amount(summary.totals.net, true) !== income - expense) throw Error('AI_INVALID_CONTEXT');
  const groups = new Map<string, bigint>();
  let total = 0n;
  for (const row of summary.expense_distribution) {
    const cents = amount(row.amount); total += cents;
    const key = row.name.normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLowerCase();
    const name = labels.get(key) ?? 'Personalizadas';
    groups.set(name, (groups.get(name) ?? 0n) + cents);
  }
  if (total !== expense) throw Error('AI_INVALID_CONTEXT');
  return { month, currency: 'USD', income: decimalFromCents(income), expense: decimalFromCents(expense),
    net: decimalFromCents(income - expense),
    categories: [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([name, cents]) => ({ name, amount: decimalFromCents(cents) })) };
}
export function assistantQuestion(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 400
    || /[\u0000-\u001f\u007f-\u009f\uD800-\uDFFF<>]/u.test(value)
    || /https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\bsk-[\w-]+|\bAIza[A-Za-z0-9_-]{20,}|\d{7,}/iu.test(value)) throw Error('AI_INVALID_QUESTION');
  return value.trim(); // Barrera básica, no detector exhaustivo de datos personales.
}
function safeText(value: unknown, max: number): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max
    || /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\uD800-\uDFFF<>]/u.test(value)
    || /https?:\/\/|www\./iu.test(value)) throw Error('AI_INVALID_RESPONSE');
  return value.trim();
}
export function assistantAnswer(value: unknown): AssistantAnswer {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || Object.keys(value).sort().join(',') !== 'suggestions,summary') throw Error('AI_INVALID_RESPONSE');
  const row = value as Record<string, unknown>;
  if (!Array.isArray(row['suggestions']) || row['suggestions'].length > 3) throw Error('AI_INVALID_RESPONSE');
  return { summary: safeText(row['summary'], 1800), suggestions: row['suggestions'].map(item => safeText(item, 500)) };
}
