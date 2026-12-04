import type pg from 'pg';
import type { AuthIdentity } from '../../auth/repository.js';
import { ApiError } from '../../shared/errors.js';
import { withOwnedTransaction, replayResult, saveResult, type FinancialResult } from '../financial-transaction.js';
import type { Page } from '../ledger/contracts.js';
import { pageCursor, readCursor } from '../ledger/pagination.js';
import { budgetSpent, aggregateCents, reconcileBudgetAlerts } from './alerts.js';
import { budgetSummary, goalSummary, nextGoalTotal } from './values.js';
import type { Budget, Goal, GoalEntry, ListFilter, Notification, PlanningData, PlanningOperation, PlanningRepository, Preferences, PreferenceStatus } from './contracts.js';

function missing(): never { throw new ApiError(404, 'NOT_FOUND', 'Recurso no disponible.'); }
function conflict(code: string): never { throw new ApiError(409, code, 'No se pudo completar la operación por el estado del recurso.'); }
const utc = (column: string) => `to_char(${column} AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
const budgetColumns = `b.id,to_char(b.month,'YYYY-MM') AS month,b.amount::text,b.category_id,${budgetSpent} AS spent`;
const goalColumns = `g.id,g.name,g.target_amount::text,to_char(g.target_date,'YYYY-MM-DD') AS target_date,g.status,
  ${utc('g.created_at')} AS created_at,
  coalesce((SELECT sum(CASE WHEN e.type='contribution' THEN e.amount ELSE -e.amount END)
    FROM fincontrol.goal_entries e WHERE e.goal_id=g.id AND e.user_id=g.user_id),0.00::numeric)::text AS accumulated`;
const entryColumns = `id,goal_id,type,amount::text,${utc('occurred_at')} AS occurred_at,${utc('created_at')} AS created_at`;
const notificationColumns = `id,budget_id,event_type,to_char(period,'YYYY-MM') AS period,
  ${utc('read_at')} AS read_at,${utc('resolved_at')} AS resolved_at,${utc('created_at')} AS created_at`;
function page<T extends { id: string }>(rows: T[], filter: ListFilter, scope: string,
  position: (row: T) => { id: string; occurred_at?: string }): Page<T> {
  const data = rows.slice(0, filter.limit), last = data.at(-1);
  return { data, page: { next_cursor: rows.length > filter.limit && last ? pageCursor(scope, filter, position(last)) : null } };
}
function summarizeBudget(row: Omit<Budget, 'percentage' | 'status'>): Budget {
  return { ...row, ...budgetSummary(row.amount, aggregateCents(row.spent)) };
}
function summarizeGoal(row: Omit<Goal, 'percentage'>): Goal {
  return { ...row, ...goalSummary(row.target_amount, aggregateCents(row.accumulated)) };
}
export class PostgresPlanningRepository implements PlanningRepository {
  constructor(private readonly pool: pg.Pool) {}
  async preferences(identity: AuthIdentity, patch?: Partial<Preferences>): Promise<PreferenceStatus> {
    return this.owned(identity, patch !== undefined, async client => {
      const result = patch === undefined
        ? await client.query<Preferences>(`SELECT notification_enabled,ai_consent,receipt_consent
          FROM fincontrol.preferences WHERE user_id=$1`, [identity.userId])
        : await client.query<Preferences>(`UPDATE fincontrol.preferences SET
          notification_enabled=coalesce($2,notification_enabled),ai_consent=coalesce($3,ai_consent),
          receipt_consent=coalesce($4,receipt_consent),updated_at=clock_timestamp()
          WHERE user_id=$1 RETURNING notification_enabled,ai_consent,receipt_consent`,
        [identity.userId, patch.notification_enabled ?? null, patch.ai_consent ?? null, patch.receipt_consent ?? null]);
      const row = result.rows[0] ?? missing();
      // Consentimiento no activa proveedores ni autoriza llamadas externas.
      return { ...row, ai_available: false, receipt_available: false };
    });
  }
  private async owned<T>(identity: AuthIdentity, write: boolean, action: (client: pg.PoolClient, zone: string) => Promise<T>): Promise<T> {
    try { return await withOwnedTransaction(this.pool, identity, write, action); }
    catch (error) {
      if (error instanceof ApiError) throw error;
      const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
      if (code === '23505') conflict('DUPLICATE_RESOURCE');
      if (code === '23503') conflict('RESOURCE_IN_USE');
      throw error;
    }
  }
  private async getBudget(client: pg.PoolClient, owner: string, zone: string, id: string, lock = false): Promise<Budget> {
    const result = await client.query<Omit<Budget, 'percentage' | 'status'>>(`SELECT ${budgetColumns}
      FROM fincontrol.budgets b WHERE b.user_id=$1 AND b.id=$3 ${lock ? 'FOR UPDATE OF b' : ''}`, [owner, zone, id]);
    return summarizeBudget(result.rows[0] ?? missing());
  }
  async budgets(identity: AuthIdentity, filter: ListFilter & { month: string }): Promise<Page<Budget>> {
    return this.owned(identity, false, async (client, zone) => {
      const scope = `budgets:${identity.userId}:${zone}`, cursor = readCursor(filter.cursor, scope, filter);
      const result = await client.query<Omit<Budget, 'percentage' | 'status'>>(`SELECT ${budgetColumns} FROM fincontrol.budgets b
        WHERE b.user_id=$1 AND b.month=$3::date AND ($4::uuid IS NULL OR b.id>$4)
        ORDER BY b.id ASC LIMIT $5`, [identity.userId, zone, `${filter.month}-01`, cursor?.id ?? null, filter.limit + 1]);
      return page(result.rows.map(summarizeBudget), filter, scope, row => ({ id: row.id }));
    });
  }
  async budget(identity: AuthIdentity, id: string): Promise<Budget> {
    return this.owned(identity, false, (client, zone) => this.getBudget(client, identity.userId, zone, id));
  }
  private async getGoal(client: pg.PoolClient, owner: string, id: string, lock = false): Promise<Goal> {
    const result = await client.query<Omit<Goal, 'percentage'>>(`SELECT ${goalColumns} FROM fincontrol.goals g
      WHERE g.user_id=$1 AND g.id=$2 ${lock ? 'FOR UPDATE OF g' : ''}`, [owner, id]);
    return summarizeGoal(result.rows[0] ?? missing());
  }
  async goals(identity: AuthIdentity, filter: ListFilter): Promise<Page<Goal>> {
    return this.owned(identity, false, async client => {
      const scope = `goals:${identity.userId}`, cursor = readCursor(filter.cursor, scope, filter, true);
      const result = await client.query<Omit<Goal, 'percentage'>>(`SELECT ${goalColumns} FROM fincontrol.goals g
        WHERE g.user_id=$1 AND ($2::timestamptz IS NULL OR (g.created_at,g.id)<($2::timestamptz,$3::uuid))
        ORDER BY g.created_at DESC,g.id DESC LIMIT $4`, [identity.userId, cursor?.occurred_at ?? null, cursor?.id ?? null, filter.limit + 1]);
      return page(result.rows.map(summarizeGoal), filter, scope, row => ({ id: row.id, occurred_at: row.created_at }));
    });
  }
  async goal(identity: AuthIdentity, id: string): Promise<Goal> {
    return this.owned(identity, false, client => this.getGoal(client, identity.userId, id));
  }
  async entries(identity: AuthIdentity, goalId: string, filter: ListFilter): Promise<Page<GoalEntry>> {
    return this.owned(identity, false, async client => {
      await this.getGoal(client, identity.userId, goalId);
      const scope = `goal_entries:${identity.userId}:${goalId}`, cursor = readCursor(filter.cursor, scope, filter, true);
      const result = await client.query<GoalEntry>(`SELECT ${entryColumns} FROM fincontrol.goal_entries
        WHERE user_id=$1 AND goal_id=$2 AND ($3::timestamptz IS NULL OR (occurred_at,id)<($3::timestamptz,$4::uuid))
        ORDER BY occurred_at DESC,id DESC LIMIT $5`,
      [identity.userId, goalId, cursor?.occurred_at ?? null, cursor?.id ?? null, filter.limit + 1]);
      return page(result.rows, filter, scope, row => ({ id: row.id, occurred_at: row.occurred_at }));
    });
  }
  private async budgetScope(client: pg.PoolClient, owner: string, id: string | null): Promise<string | null> {
    if (id === null) return null;
    const category = await client.query<{ owner_scope: string; type: string; active: boolean }>(
      `SELECT owner_scope,type,active FROM fincontrol.categories WHERE id=$1 AND (user_id=$2 OR user_id IS NULL) FOR SHARE`, [id, owner]);
    const row = category.rows[0] ?? missing();
    if (row.type !== 'expense' || !row.active) throw new ApiError(422, 'VALIDATION_ERROR', 'Selecciona una categoría de gasto activa.');
    return row.owner_scope;
  }
  private async mutate(client: pg.PoolClient, owner: string, zone: string, operation: PlanningOperation): Promise<FinancialResult<PlanningData>> {
    if (operation.kind === 'budget') {
      if (operation.method === 'POST') {
        const input = operation.input, scope = await this.budgetScope(client, owner, input.category_id);
        const row = await client.query<{ id: string }>(`INSERT INTO fincontrol.budgets
          (user_id,month,amount,category_id,category_owner_scope,category_type)
          VALUES($1,$2::date,$3::numeric,$4,$5,$6) RETURNING id`,
        [owner, `${input.month}-01`, input.amount, input.category_id, scope, input.category_id === null ? null : 'expense']);
        return { status: 201, body: { data: await this.getBudget(client, owner, zone, row.rows[0]!.id) } };
      }
      await this.getBudget(client, owner, zone, operation.id, true);
      if (operation.method === 'DELETE') {
        await client.query('DELETE FROM fincontrol.notifications WHERE user_id=$1 AND budget_id=$2', [owner, operation.id]);
        await client.query('DELETE FROM fincontrol.budgets WHERE user_id=$1 AND id=$2', [owner, operation.id]);
        return { status: 204, body: null };
      }
      await client.query('UPDATE fincontrol.budgets SET amount=$3::numeric,updated_at=clock_timestamp() WHERE user_id=$1 AND id=$2',
        [owner, operation.id, operation.amount]);
      return { status: 200, body: { data: await this.getBudget(client, owner, zone, operation.id) } };
    }
    if (operation.kind === 'goal') {
      if (operation.method === 'POST') {
        const row = await client.query<{ id: string }>(`INSERT INTO fincontrol.goals(user_id,name,target_amount,target_date)
          VALUES($1,$2,$3::numeric,$4::date) RETURNING id`,
        [owner, operation.input.name, operation.input.target_amount, operation.input.target_date]);
        return { status: 201, body: { data: await this.getGoal(client, owner, row.rows[0]!.id) } };
      }
      await this.getGoal(client, owner, operation.id, true);
      if (operation.method === 'DELETE') {
        await client.query('DELETE FROM fincontrol.goals WHERE user_id=$1 AND id=$2', [owner, operation.id]);
        return { status: 204, body: null };
      }
      const patch = operation.patch;
      await client.query(`UPDATE fincontrol.goals SET name=coalesce($3,name),target_amount=coalesce($4::numeric,target_amount),
        target_date=coalesce($5::date,target_date),status=coalesce($6,status),updated_at=clock_timestamp() WHERE user_id=$1 AND id=$2`,
      [owner, operation.id, patch.name ?? null, patch.target_amount ?? null, patch.target_date ?? null, patch.status ?? null]);
      return { status: 200, body: { data: await this.getGoal(client, owner, operation.id) } };
    }
    const goal = await this.getGoal(client, owner, operation.goalId, true);
    if (goal.status !== 'active') conflict('GOAL_ARCHIVED');
    const accumulated = nextGoalTotal(aggregateCents(goal.accumulated), operation.input.type, operation.input.amount);
    const row = await client.query<GoalEntry>(`INSERT INTO fincontrol.goal_entries(user_id,goal_id,type,amount,occurred_at)
      VALUES($1,$2,$3,$4::numeric,$5::timestamptz) RETURNING ${entryColumns}`,
    [owner, operation.goalId, operation.input.type, operation.input.amount, operation.input.occurred_at]);
    const summary = goalSummary(goal.target_amount, accumulated);
    return { status: 201, body: { data: { ...row.rows[0]!, accumulated: summary.accumulated, percentage: summary.percentage } } };
  }
  async write(identity: AuthIdentity, key: string, hash: string, operation: PlanningOperation): Promise<FinancialResult<PlanningData>> {
    return this.owned(identity, true, async (client, zone) => {
      const saved = await replayResult<PlanningData>(client, identity.userId, key, hash);
      if (saved) return saved; // Antes de buscar meta/presupuesto eliminado o archivado.
      const result = await this.mutate(client, identity.userId, zone, operation);
      if (operation.kind === 'budget') await reconcileBudgetAlerts(client, identity.userId, zone);
      await saveResult(client, identity.userId, key, hash, result);
      return result;
    });
  }
  async notifications(identity: AuthIdentity, filter: ListFilter & { unread?: boolean }): Promise<Page<Notification>> {
    return this.owned(identity, false, async client => {
      const scope = `notifications:${identity.userId}`, cursor = readCursor(filter.cursor, scope, filter, true);
      const result = await client.query<Notification>(`SELECT ${notificationColumns} FROM fincontrol.notifications
        WHERE user_id=$1 AND ($2::boolean IS NULL OR (read_at IS NULL)=$2)
        AND ($3::timestamptz IS NULL OR (created_at,id)<($3::timestamptz,$4::uuid))
        ORDER BY created_at DESC,id DESC LIMIT $5`,
      [identity.userId, filter.unread ?? null, cursor?.occurred_at ?? null, cursor?.id ?? null, filter.limit + 1]);
      return page(result.rows, filter, scope, row => ({ id: row.id, occurred_at: row.created_at }));
    });
  }
  async markRead(identity: AuthIdentity, id: string): Promise<Notification> {
    return this.owned(identity, true, async client => {
      const result = await client.query<Notification>(`UPDATE fincontrol.notifications SET read_at=coalesce(read_at,clock_timestamp())
        WHERE user_id=$1 AND id=$2 RETURNING ${notificationColumns}`, [identity.userId, id]);
      return result.rows[0] ?? missing();
    });
  }
}
