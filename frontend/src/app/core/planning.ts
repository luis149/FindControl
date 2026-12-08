import { ApiFailure, record, type ApiPath } from './api-client.js';
import type { MemorySession } from './session.js';
import { money, resourceId, type Page } from './ledger.js';

export interface Budget { id: string; month: string; amount: string; category_id: string | null; spent: string;
  percentage: string | null; status: 'within_limit' | 'reached' | 'exceeded' }
export interface Goal { id: string; name: string; target_amount: string; target_date: string; accumulated: string;
  percentage: string; status: 'active' | 'archived'; created_at: string }
export interface GoalEntry { id: string; goal_id: string; type: 'contribution' | 'withdrawal'; amount: string; occurred_at: string; created_at: string }
export interface BudgetAlert { id: string; budget_id: string; period: string; event_type: 'threshold_80' | 'threshold_100' | 'zero_exceeded';
  read_at: string | null; resolved_at: string | null; created_at: string }
export interface Preferences { notification_enabled: boolean; ai_consent: boolean; receipt_consent: boolean; ai_available: boolean; receipt_available: boolean }
function invalid(): never { throw new ApiFailure(502); }
function text(value: unknown): string { return typeof value === 'string' ? value : invalid(); }
export function budgetMoney(value: string): string {
  if (/^0{1,12}(?:[.,]0{1,2})?$/.test(value)) return '0.00';
  return money(value);
}
export function monthValue(value: string): string {
  if (!/^[0-9]{4}-(?:0[1-9]|1[0-2])$/.test(value) || value.startsWith('0000')) throw new ApiFailure(422);
  return value;
}
export function goalName(value: string): string {
  const name = value.trim();
  if (!name || [...name].length > 120 || /[\u0000-\u001f\u007f\uD800-\uDFFF]/u.test(name)) throw new ApiFailure(422);
  return name;
}
export function civilDate(value: string): string {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value) || value.startsWith('0000')
    || !Number.isFinite(Date.parse(`${value}T00:00:00Z`)) || new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value) throw new ApiFailure(422);
  return value;
}
function decimal(value: unknown, field = false): string {
  const result = text(value);
  if (!(field ? /^(?:0|[1-9]\d{0,11})\.\d{2}$/ : /^(?:0|[1-9]\d{0,39})\.\d{2}$/).test(result)) invalid();
  return result;
}
function instant(value: unknown): string {
  const result = text(value);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{1,6}Z$/.test(result) || !Number.isFinite(Date.parse(result))) invalid();
  return result;
}
function budget(value: unknown): Budget {
  if (!record(value) || !['within_limit', 'reached', 'exceeded'].includes(text(value['status']))) invalid();
  const amount = decimal(value['amount'], true), spent = decimal(value['spent']);
  const percentage = value['percentage'] === null ? null : decimal(value['percentage']);
  if ((amount === '0.00') !== (percentage === null)) invalid();
  const expected = cents(spent) > cents(amount) ? 'exceeded' : amount !== '0.00' && spent === amount ? 'reached' : 'within_limit';
  if (value['status'] !== expected) invalid();
  return { id: resourceId(value['id']), month: monthValue(text(value['month'])), amount, spent, percentage,
    category_id: value['category_id'] === null ? null : resourceId(value['category_id']), status: value['status'] as Budget['status'] };
}
function goal(value: unknown): Goal {
  if (!record(value) || !['active', 'archived'].includes(text(value['status']))) invalid();
  const target = decimal(value['target_amount'], true);
  if (target === '0.00') invalid();
  return { id: resourceId(value['id']), name: goalName(text(value['name'])), target_amount: target,
    target_date: civilDate(text(value['target_date'])), accumulated: decimal(value['accumulated']),
    percentage: decimal(value['percentage']), status: value['status'] as Goal['status'], created_at: instant(value['created_at']) };
}
function goalEntry(value: unknown): GoalEntry {
  if (!record(value) || !['contribution', 'withdrawal'].includes(text(value['type']))) invalid();
  const amount = decimal(value['amount'], true);
  if (amount === '0.00') invalid();
  return { id: resourceId(value['id']), goal_id: resourceId(value['goal_id']), amount, type: value['type'] as GoalEntry['type'],
    occurred_at: instant(value['occurred_at']), created_at: instant(value['created_at']) };
}
function alert(value: unknown): BudgetAlert {
  if (!record(value) || !['threshold_80', 'threshold_100', 'zero_exceeded'].includes(text(value['event_type']))) invalid();
  return { id: resourceId(value['id']), budget_id: resourceId(value['budget_id']), period: monthValue(text(value['period'])),
    event_type: value['event_type'] as BudgetAlert['event_type'], read_at: value['read_at'] === null ? null : instant(value['read_at']),
    resolved_at: value['resolved_at'] === null ? null : instant(value['resolved_at']), created_at: instant(value['created_at']) };
}
export function preferences(value: unknown): Preferences {
  if (!record(value) || !record(value['data'])) invalid();
  const data = value['data'];
  if (typeof data['notification_enabled'] !== 'boolean' || typeof data['ai_consent'] !== 'boolean'
    || typeof data['receipt_consent'] !== 'boolean' || typeof data['ai_available'] !== 'boolean' || typeof data['receipt_available'] !== 'boolean') invalid();
  return { notification_enabled: data['notification_enabled'], ai_consent: data['ai_consent'], receipt_consent: data['receipt_consent'],
    ai_available: data['ai_available'], receipt_available: data['receipt_available'] };
}
function page<T>(value: unknown, parse: (row: unknown) => T): Page<T> {
  if (!record(value) || !Array.isArray(value['data']) || value['data'].length > 100 || !record(value['page'])) invalid();
  const next = value['page']['next_cursor'];
  if (next !== null && (typeof next !== 'string' || !next || next.length > 2048)) invalid();
  const data = value['data'].map(parse);
  return { data, next };
}
export function cents(value: string): bigint { return BigInt(decimal(value).replace('.', '')); }
export function total(values: string[]): string {
  const sum = values.reduce((result, value) => result + cents(value), 0n);
  return `${sum / 100n}.${(sum % 100n).toString().padStart(2, '0')}`;
}
export function progress(current: string, target: string): number {
  const limit = cents(target);
  return limit === 0n ? 0 : Number((cents(current) * 100n / limit) > 100n ? 100n : cents(current) * 100n / limit);
}
export function alertLabel(event: BudgetAlert['event_type']): string {
  return event === 'zero_exceeded' ? 'Presupuesto de $0 excedido' : event === 'threshold_80' ? 'Presupuesto al 80%' : 'Presupuesto al 100%';
}
export function deliverableAlerts(rows: BudgetAlert[], enabled: boolean): BudgetAlert[] {
  return enabled ? rows.filter(row => row.read_at === null && row.resolved_at === null) : [];
}
export class PlanningClient {
  constructor(private readonly session: MemorySession) {}
  async budgets(month: string, cursor?: string): Promise<Page<Budget>> {
    return page(await this.session.request('/budgets', 'GET', undefined,
      { query: { month: monthValue(month), limit: '30', ...(cursor ? { cursor } : {}) } }), budget);
  }
  async goals(cursor?: string): Promise<Page<Goal>> {
    return this.list('/goals', goal, cursor);
  }
  async goal(id: string): Promise<Goal> {
    const result = await this.session.request(`/goals/${resourceId(id)}`, 'GET');
    if (!record(result)) invalid();
    return goal(result['data']);
  }
  async entries(id: string, cursor?: string): Promise<Page<GoalEntry>> {
    return this.list(`/goals/${resourceId(id)}/entries`, goalEntry, cursor);
  }
  async alerts(cursor?: string): Promise<Page<BudgetAlert>> { return this.list('/notifications', alert, cursor); }
  private async list<T>(path: ApiPath, parse: (row: unknown) => T, cursor?: string): Promise<Page<T>> {
    return page(await this.session.request(path, 'GET', undefined, { query: { limit: '30', ...(cursor ? { cursor } : {}) } }), parse);
  }
  async preferences(): Promise<Preferences> { return preferences(await this.session.request('/me/preferences', 'GET')); }
  async setNotifications(enabled: boolean): Promise<Preferences> {
    return preferences(await this.session.request('/me/preferences', 'PATCH', { notification_enabled: enabled }));
  }
  async markRead(id: string): Promise<void> { await this.session.request(`/notifications/${resourceId(id)}`, 'PATCH', { read: true }); }
}
