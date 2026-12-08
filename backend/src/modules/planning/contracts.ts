import type { AuthIdentity } from '../../auth/repository.js';
import type { FinancialResult } from '../financial-transaction.js';
import type { Page } from '../ledger/contracts.js';
import type { BudgetSummary, NewBudget, NewGoal, NewGoalEntry, BudgetEvent } from './values.js';

export interface ListFilter { limit: number; cursor?: string }
export interface Budget extends BudgetSummary { id: string; month: string; category_id: string | null }
export interface Goal extends NewGoal { id: string; status: 'active' | 'archived'; accumulated: string; percentage: string; created_at: string }
export interface GoalEntry extends NewGoalEntry { id: string; goal_id: string; created_at: string; accumulated?: string; percentage?: string }
export interface Notification { id: string; budget_id: string; event_type: BudgetEvent; period: string; read_at: string | null; resolved_at: string | null; created_at: string }
export interface Preferences { notification_enabled: boolean; ai_consent: boolean; receipt_consent: boolean }
export interface PreferenceStatus extends Preferences { ai_available: boolean; receipt_available: false }
export type GoalPatch = Partial<NewGoal> & { status?: Goal['status'] };
export type PlanningOperation =
  | { kind: 'budget'; method: 'POST'; input: NewBudget }
  | { kind: 'budget'; method: 'PATCH'; id: string; amount: string }
  | { kind: 'budget'; method: 'DELETE'; id: string }
  | { kind: 'goal'; method: 'POST'; input: NewGoal }
  | { kind: 'goal'; method: 'PATCH'; id: string; patch: GoalPatch }
  | { kind: 'goal'; method: 'DELETE'; id: string }
  | { kind: 'entry'; method: 'POST'; goalId: string; input: NewGoalEntry };
export type PlanningData = Budget | Goal | GoalEntry;
export interface PlanningRepository {
  preferences(identity: AuthIdentity, patch?: Partial<Preferences>): Promise<PreferenceStatus>;
  budgets(identity: AuthIdentity, filter: ListFilter & { month: string }): Promise<Page<Budget>>;
  budget(identity: AuthIdentity, id: string): Promise<Budget>;
  goals(identity: AuthIdentity, filter: ListFilter): Promise<Page<Goal>>;
  goal(identity: AuthIdentity, id: string): Promise<Goal>;
  entries(identity: AuthIdentity, goalId: string, filter: ListFilter): Promise<Page<GoalEntry>>;
  write(identity: AuthIdentity, key: string, hash: string, operation: PlanningOperation): Promise<FinancialResult<PlanningData>>;
  notifications(identity: AuthIdentity, filter: ListFilter & { unread?: boolean }): Promise<Page<Notification>>;
  markRead(identity: AuthIdentity, id: string): Promise<Notification>;
}
