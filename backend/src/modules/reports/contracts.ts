import type { AuthIdentity } from '../../auth/repository.js';
import type { CsvMovement } from './csv.js';
import type { CsvFilter, ReportFilter } from './filters.js';
import type { ExpenseSlice, FinancialTotals } from './values.js';

export interface ReportPeriod { from: string; to: string; timezone: string }
export interface ReportSummary {
  period: ReportPeriod;
  filters: { type: 'income' | 'expense' | null; category_id: string | null };
  totals: FinancialTotals;
  expense_distribution: ExpenseSlice[];
}
export interface Dashboard {
  period: ReportPeriod & { month: string };
  balance: { amount: string; currency: 'USD'; scope: 'all_time' };
  totals: FinancialTotals;
  expense_distribution: ExpenseSlice[];
  trend: (FinancialTotals & { month: string })[];
  recent_transactions: CsvMovement[];
}
export interface ReportsRepository {
  dashboard(identity: AuthIdentity, month: string): Promise<Dashboard>;
  summary(identity: AuthIdentity, filter: ReportFilter): Promise<ReportSummary>;
  csv(identity: AuthIdentity, filter: CsvFilter): Promise<string>;
}
