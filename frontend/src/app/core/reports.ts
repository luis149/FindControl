import { ApiFailure, record } from './api-client.js';
import type { MemorySession } from './session.js';
import { categoryName, money, resourceId, type MovementType } from './ledger.js';
import { civilDate, monthValue } from './planning.js';
import { csvDocument, type CsvDocument } from './csv-export.js';

export interface ReportTotals { income: string; expense: string; net: string; currency: 'USD' }
export interface ExpenseSlice { category_id: string; name: string; amount: string; percentage: string }
export function leadingSlice(rows: readonly ExpenseSlice[]): ExpenseSlice | undefined {
  return rows.reduce<ExpenseSlice | undefined>((largest, row) =>
    !largest || reportCents(row.amount) > reportCents(largest.amount) ? row : largest, undefined);
}
export function greetingDate(instant: string, zone: string): string {
  return `Hoy, ${new Intl.DateTimeFormat('es-EC', { day: 'numeric', month: 'long', timeZone: zone }).format(new Date(instant))}`;
}
export function percentageLabel(value: string): string {
  return value.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
}
export interface RecentMovement { id: string; occurred_at: string; type: MovementType; amount: string; category_name: string; description: string }
export interface ReportSummary {
  period: { from: string; to: string; timezone: string };
  filters: { type: MovementType | null; category_id: string | null };
  totals: ReportTotals; expense_distribution: ExpenseSlice[];
}
export interface Dashboard {
  period: { month: string; from: string; to: string; timezone: string };
  balance: { amount: string; currency: 'USD'; scope: 'all_time' };
  totals: ReportTotals; expense_distribution: ExpenseSlice[];
  trend: (ReportTotals & { month: string })[]; recent_transactions: RecentMovement[];
}
export interface ReportFilter { from: string; to: string; type?: MovementType; category_id?: string }
function reportQuery(input: ReportFilter) {
  const from = civilDate(input.from), to = civilDate(input.to);
  if (from >= to || input.type !== undefined && !['income', 'expense'].includes(input.type)) throw new ApiFailure(422);
  return { from, to, ...(input.type ? { type: input.type } : {}),
    ...(input.category_id ? { category_id: resourceId(input.category_id) } : {}) };
}
function invalid(): never { throw new ApiFailure(502); }
function text(value: unknown): string { return typeof value === 'string' ? value : invalid(); }
export function reportCents(value: unknown, signed = false): bigint {
  const input = text(value);
  if (!(signed ? /^-?(?:0|[1-9]\d{0,39})\.\d{2}$/ : /^(?:0|[1-9]\d{0,39})\.\d{2}$/).test(input) || input === '-0.00') invalid();
  return BigInt(input.replace('.', ''));
}
function decimal(value: bigint): string {
  const absolute = value < 0n ? -value : value;
  return `${value < 0n ? '-' : ''}${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`;
}
function totals(value: unknown): ReportTotals {
  if (!record(value) || value['currency'] !== 'USD') invalid();
  const income = reportCents(value['income']), expense = reportCents(value['expense']), net = reportCents(value['net'], true);
  if (income - expense !== net) invalid();
  return { income: decimal(income), expense: decimal(expense), net: decimal(net), currency: 'USD' };
}
function period(value: unknown): ReportSummary['period'] {
  if (!record(value)) invalid();
  const from = civilDate(text(value['from'])), to = civilDate(text(value['to'])), timezone = text(value['timezone']);
  if (from >= to) invalid();
  new Intl.DateTimeFormat('es', { timeZone: timezone }); // Zona válida, sin usar la del host.
  return { from, to, timezone };
}
function distribution(value: unknown, expense: string): ExpenseSlice[] {
  if (!Array.isArray(value) || value.length > 5000) invalid();
  const seen = new Set<string>(), total = reportCents(expense);
  const rows = value.map((item: unknown) => {
    if (!record(item)) invalid();
    const id = resourceId(item['category_id']), amount = reportCents(item['amount']);
    if (seen.has(id) || amount <= 0n || total === 0n) invalid();
    seen.add(id);
    const percentage = decimal((amount * 10000n + total / 2n) / total);
    if (item['percentage'] !== percentage) invalid();
    return { category_id: id, name: categoryName(text(item['name'])), amount: decimal(amount), percentage };
  });
  if (rows.reduce((sum, item) => sum + reportCents(item.amount), 0n) !== total) invalid();
  return rows;
}
export function monthRange(value: string): { month: string; from: string; to: string } {
  const month = monthValue(value), year = Number(month.slice(0, 4)), number = Number(month.slice(5));
  const nextYear = number === 12 ? year + 1 : year, nextMonth = number === 12 ? 1 : number + 1;
  return { month, from: `${month}-01`, to: civilDate(`${String(nextYear).padStart(4, '0')}-${String(nextMonth).padStart(2, '0')}-01`) };
}
function trendMonths(month: string): string[] {
  const index = (Number(month.slice(0, 4)) - 1) * 12 + Number(month.slice(5)) - 1;
  return Array.from({ length: Math.min(6, index + 1) }, (_, offset) => index - Math.min(5, index) + offset)
    .map(value => `${String(Math.floor(value / 12) + 1).padStart(4, '0')}-${String(value % 12 + 1).padStart(2, '0')}`);
}
function recent(value: unknown): RecentMovement[] {
  if (!Array.isArray(value) || value.length > 5) invalid();
  const ids = new Set<string>();
  return value.map((item: unknown) => {
    if (!record(item) || !['income', 'expense'].includes(text(item['type']))) invalid();
    const id = resourceId(item['id']), occurred_at = text(item['occurred_at']), amount = text(item['amount']);
    const description = text(item['description']);
    if (ids.has(id) || money(amount) !== amount || [...description].length > 1000
      || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\uD800-\uDFFF]/u.test(description)
      || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{1,6}Z$/.test(occurred_at) || !Number.isFinite(Date.parse(occurred_at))) invalid();
    ids.add(id);
    return { id, occurred_at, type: item['type'] as MovementType, amount, category_name: categoryName(text(item['category_name'])), description };
  });
}
export class ReportsClient {
  constructor(private readonly session: MemorySession) {}
  async dashboard(month: string): Promise<Dashboard> {
    const expected = monthRange(month), value = await this.session.request('/dashboard', 'GET', undefined, { query: { month: expected.month } });
    try {
      if (!record(value) || !record(value['data'])) invalid();
      const data = value['data'], range = period(data['period']), total = totals(data['totals']);
      if (!record(data['period']) || data['period']['month'] !== month || range.from !== expected.from || range.to !== expected.to
        || !record(data['balance']) || data['balance']['currency'] !== 'USD' || data['balance']['scope'] !== 'all_time') invalid();
      const balance = decimal(reportCents(data['balance']['amount'], true));
      if (!Array.isArray(data['trend'])) invalid();
      const trend = data['trend'].map((item: unknown) => {
        if (!record(item)) invalid();
        return { month: monthValue(text(item['month'])), ...totals(item) };
      });
      if (JSON.stringify(trend.map(item => item.month)) !== JSON.stringify(trendMonths(month))
        || JSON.stringify(trend.at(-1)) !== JSON.stringify({ month, ...total })) invalid();
      return { period: { ...range, month }, balance: { amount: balance, currency: 'USD', scope: 'all_time' },
        totals: total, expense_distribution: distribution(data['expense_distribution'], total.expense),
        trend, recent_transactions: recent(data['recent_transactions']) };
    } catch { throw new ApiFailure(502); }
  }
  async summary(input: ReportFilter): Promise<ReportSummary> {
    const query = reportQuery(input), { from, to } = query;
    const value = await this.session.request('/reports/summary', 'GET', undefined, { query });
    try {
      if (!record(value) || !record(value['data'])) invalid();
      const data = value['data'], range = period(data['period']), total = totals(data['totals']);
      if (range.from !== from || range.to !== to || !record(data['filters'])
        || data['filters']['type'] !== (query.type ?? null) || data['filters']['category_id'] !== (query.category_id ?? null)) invalid();
      return { period: range, filters: { type: query.type ?? null, category_id: query.category_id ?? null },
        totals: total, expense_distribution: distribution(data['expense_distribution'], total.expense) };
    } catch { throw new ApiFailure(502); }
  }
  async csv(input: ReportFilter): Promise<CsvDocument> {
    return csvDocument(await this.session.request('/reports/transactions.csv', 'GET', undefined, { query: reportQuery(input) }));
  }
}
/** Solo geometría visual; nunca dinero ni reglas financieras con Number. */
export function chartWidth(amount: string, maximum: string): number {
  const value = reportCents(amount), limit = reportCents(maximum);
  return limit === 0n ? 0 : Number(value * 10000n / limit > 10000n ? 10000n : value * 10000n / limit) / 100;
}
export const sliceColors = ['#9b59ff', '#35d7ce', '#fb8baa', '#8cb5ff', '#fcd38a', '#e4a5ef'] as const;
export function donutBackground(rows: ExpenseSlice[]): string {
  const total = rows.reduce((sum, item) => sum + reportCents(item.amount), 0n);
  if (total === 0n) return 'var(--fc-border)';
  let cumulative = 0n;
  const stops = rows.map((item, index) => {
    const start = Number(cumulative * 10000n / total) / 100;
    cumulative += reportCents(item.amount);
    return `${sliceColors[index % sliceColors.length]} ${start}% ${Number(cumulative * 10000n / total) / 100}%`;
  });
  return `conic-gradient(${stops.join(',')})`;
}
