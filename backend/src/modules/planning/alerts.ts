import type pg from 'pg';
import { planBudgetAlerts, type BudgetEvent } from './values.js';

/** SQL devuelve sumas exactas sin el límite de un campo NUMERIC(14,2). */
export function aggregateCents(value: string): bigint {
  if (!/^-?[0-9]+\.[0-9]{2}$/.test(value)) throw Error('INVALID_SQL_DECIMAL');
  return BigInt(value.replace('.', ''));
}
export const budgetSpent = `coalesce((SELECT sum(t.amount) FROM fincontrol.transactions t
  WHERE t.user_id=b.user_id AND t.type='expense' AND (b.category_id IS NULL OR t.category_id=b.category_id)
  AND t.occurred_at >= (b.month::timestamp AT TIME ZONE $2)
  AND t.occurred_at < ((b.month + interval '1 month')::timestamp AT TIME ZONE $2)),0.00::numeric)::text`;

/** El llamador ya tiene lock usuario/sesión y transacción; nunca abre otra. */
export async function reconcileBudgetAlerts(client: pg.PoolClient, owner: string, zone: string): Promise<void> {
  const budgets = await client.query<{ id: string; amount: string; period: string; spent: string }>(
    `SELECT b.id,b.amount::text,to_char(b.month,'YYYY-MM-DD') AS period,${budgetSpent} AS spent
     FROM fincontrol.budgets b WHERE b.user_id=$1 ORDER BY b.id FOR UPDATE OF b`, [owner, zone]);
  for (const budget of budgets.rows) {
    const history = await client.query<{ event_type: BudgetEvent; resolved: boolean }>(
      `SELECT event_type,resolved_at IS NOT NULL AS resolved FROM fincontrol.notifications
       WHERE user_id=$1 AND budget_id=$2 AND period=$3::date FOR UPDATE`, [owner, budget.id, budget.period]);
    const plan = planBudgetAlerts(budget.amount, aggregateCents(budget.spent), history.rows);
    for (const event of plan.create) {
      await client.query(`INSERT INTO fincontrol.notifications(user_id,budget_id,period,event_type)
        VALUES($1,$2,$3::date,$4) ON CONFLICT (budget_id,period,event_type) DO NOTHING`, [owner, budget.id, budget.period, event]);
    }
    if (plan.resolve.length) await client.query(`UPDATE fincontrol.notifications SET resolved_at=clock_timestamp()
      WHERE user_id=$1 AND budget_id=$2 AND period=$3::date AND event_type=ANY($4::text[]) AND resolved_at IS NULL`,
    [owner, budget.id, budget.period, plan.resolve]);
    if (plan.reopen.length) await client.query(`UPDATE fincontrol.notifications SET resolved_at=NULL
      WHERE user_id=$1 AND budget_id=$2 AND period=$3::date AND event_type=ANY($4::text[]) AND resolved_at IS NOT NULL`,
    [owner, budget.id, budget.period, plan.reopen]);
    // Historial durable no es entrega: no push/SMTP/acciones de SO aquí.
    // Reabrir no cambia read_at/created_at ni genera otra identidad.
  }
}
