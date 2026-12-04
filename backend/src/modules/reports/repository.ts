import type pg from 'pg';
import type { AuthIdentity } from '../../auth/repository.js';
import { ApiError } from '../../shared/errors.js';
import { withOwnedTransaction } from '../financial-transaction.js';
import type { Dashboard, ReportsRepository, ReportSummary } from './contracts.js';
import { csvFilter, dashboardPeriod, summaryFilter, type CsvFilter, type ReportFilter } from './filters.js';
import { movementCsvLine, transactionsCsvHeader, type CsvMovement } from './csv.js';
import { expenseDistribution, financialTotals, type ExpenseSlice } from './values.js';

export const MAX_CSV_ROWS = 5000;
export const MAX_CSV_BYTES = 5 * 1024 * 1024;
function tooLarge(): never {
  throw new ApiError(422, 'EXPORT_TOO_LARGE', 'Reduce el periodo o los filtros para exportar tus movimientos.');
}
/** Los agregados SQL pueden superar NUMERIC(14,2) de una fila, nunca pasan por Number. */
function cents(amount: string): bigint {
  if (!/^[0-9]+\.[0-9]{2}$/.test(amount)) throw Error('INVALID_REPORT_AGGREGATE');
  return BigInt(amount.replace('.', ''));
}
interface Group { category_id: string; name: string; amount: string }
interface SummaryRow { income: string; expense: string; groups: Group[] }
interface DashboardRow extends SummaryRow {
  historical_income: string; historical_expense: string;
  trend: { month: string; income: string; expense: string }[];
  recent: CsvMovement[];
}
function distribution(groups: Group[]): ExpenseSlice[] {
  return expenseDistribution(groups.map(group => ({ category_id: group.category_id, name: group.name, cents: cents(group.amount) })));
}
const totalsSql = `coalesce(sum(amount) FILTER (WHERE type='income'),0.00::numeric)::text AS income,
  coalesce(sum(amount) FILTER (WHERE type='expense'),0.00::numeric)::text AS expense`;
const groupsSql = `SELECT coalesce(jsonb_agg(jsonb_build_object('category_id',category_id,'name',category_name,'amount',amount::text)
  ORDER BY category_id),'[]'::jsonb) FROM (
  SELECT category_id,category_name,sum(amount) AS amount FROM filtered
  WHERE type='expense' GROUP BY category_id,category_name) expense_groups`;
const ownedRows = `SELECT t.id,t.type,t.amount,t.category_id,c.name AS category_name,t.description,t.occurred_at
  FROM fincontrol.transactions t JOIN fincontrol.categories c ON c.id=t.category_id
  WHERE t.user_id=$1 AND (c.user_id IS NULL OR c.user_id=t.user_id)`;
const filteredRows = `${ownedRows}
  AND ($2::date IS NULL OR t.occurred_at>=($2::date::timestamp AT TIME ZONE $4))
  AND ($3::date IS NULL OR t.occurred_at<($3::date::timestamp AT TIME ZONE $4))
  AND ($5::text IS NULL OR t.type=$5) AND ($6::uuid IS NULL OR t.category_id=$6)
  AND ($7::text IS NULL OR strpos(lower(t.description),lower($7))>0)`;
function parameters(owner: string, zone: string, filter: CsvFilter): unknown[] {
  return [owner, filter.from ?? null, filter.to ?? null, zone, filter.type ?? null, filter.category_id ?? null, filter.q ?? null];
}
export class PostgresReportsRepository implements ReportsRepository {
  constructor(private readonly pool: pg.Pool) {}
  async summary(identity: AuthIdentity, input: ReportFilter): Promise<ReportSummary> {
    const filter = summaryFilter(input);
    return withOwnedTransaction(this.pool, identity, false, async (client, zone) => {
      // Un único statement de datos: totales y grupos comparten snapshot.
      const result = await client.query<SummaryRow>(`WITH filtered AS MATERIALIZED (${filteredRows})
        SELECT ${totalsSql},(${groupsSql}) AS groups FROM filtered`, parameters(identity.userId, zone, filter));
      const row = result.rows[0]!;
      return { period: { from: filter.from, to: filter.to, timezone: zone },
        filters: { type: filter.type ?? null, category_id: filter.category_id ?? null },
        totals: financialTotals(cents(row.income), cents(row.expense)), expense_distribution: distribution(row.groups) };
    });
  }
  async dashboard(identity: AuthIdentity, month: string): Promise<Dashboard> {
    const period = dashboardPeriod({ month });
    return withOwnedTransaction(this.pool, identity, false, async (client, zone) => {
      // Histórico, mes, distribución, tendencia y últimas filas en el MISMO snapshot.
      // La serie tiene seis meses terminando en el elegido (menos al inicio del año0001).
      const result = await client.query<DashboardRow>(`WITH owned AS MATERIALIZED (${ownedRows}),
        filtered AS MATERIALIZED (SELECT * FROM owned
          WHERE occurred_at>=($2::date::timestamp AT TIME ZONE $4)
            AND occurred_at<($3::date::timestamp AT TIME ZONE $4)),
        months AS (SELECT generate_series(greatest(date '0001-01-01',$2::date-interval '5 months'),
          $2::date,interval '1 month')::date AS start),
        monthly AS (SELECT m.start,
          coalesce(sum(t.amount) FILTER (WHERE t.type='income'),0.00::numeric)::text AS income,
          coalesce(sum(t.amount) FILTER (WHERE t.type='expense'),0.00::numeric)::text AS expense
          FROM months m LEFT JOIN owned t ON t.occurred_at>=(m.start::timestamp AT TIME ZONE $4)
            AND t.occurred_at<((m.start+interval '1 month') AT TIME ZONE $4) GROUP BY m.start)
        SELECT ${totalsSql},
          (SELECT coalesce(sum(amount) FILTER (WHERE type='income'),0.00::numeric)::text FROM owned) AS historical_income,
          (SELECT coalesce(sum(amount) FILTER (WHERE type='expense'),0.00::numeric)::text FROM owned) AS historical_expense,
          (${groupsSql}) AS groups,
          (SELECT coalesce(jsonb_agg(jsonb_build_object('month',to_char(start,'YYYY-MM'),
            'income',income,'expense',expense) ORDER BY start),'[]'::jsonb) FROM monthly) AS trend,
          (SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'type',type,'amount',amount::text,
            'category_name',category_name,'description',description,
            'occurred_at',to_char(occurred_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))
            ORDER BY occurred_at DESC,id DESC),'[]'::jsonb)
            FROM (SELECT * FROM filtered ORDER BY occurred_at DESC,id DESC LIMIT 5) latest) AS recent
        FROM filtered`, [identity.userId, period.from, period.to, zone]);
      const row = result.rows[0]!;
      return { period: { ...period, timezone: zone },
        balance: { amount: financialTotals(cents(row.historical_income), cents(row.historical_expense)).net, currency: 'USD', scope: 'all_time' },
        totals: financialTotals(cents(row.income), cents(row.expense)), expense_distribution: distribution(row.groups),
        trend: row.trend.map(item => ({ month: item.month, ...financialTotals(cents(item.income), cents(item.expense)) })),
        recent_transactions: row.recent.map(item => ({ id: item.id, type: item.type, amount: item.amount,
          category_name: item.category_name, description: item.description, occurred_at: item.occurred_at })) };
    });
  }
  async csv(identity: AuthIdentity, input: CsvFilter): Promise<string> {
    const filter = csvFilter(input);
    return withOwnedTransaction(this.pool, identity, false, async (client, zone) => {
      const result = await client.query<CsvMovement>(`WITH filtered AS (${filteredRows})
        SELECT id,type,amount::text AS amount,category_name,description,
          to_char(occurred_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS occurred_at
        FROM filtered ORDER BY occurred_at DESC,id DESC LIMIT $8`,
      [...parameters(identity.userId, zone, filter), MAX_CSV_ROWS + 1]);
      if (result.rows.length > MAX_CSV_ROWS) tooLarge(); // Nunca entregar un CSV truncado como completo.
      let bytes = Buffer.byteLength(transactionsCsvHeader);
      const lines = [transactionsCsvHeader];
      for (const row of result.rows) {
        const line = movementCsvLine(row);
        bytes += Buffer.byteLength(line);
        if (bytes > MAX_CSV_BYTES) tooLarge();
        lines.push(line);
      }
      return lines.join(''); // Acotado; sin fichero persistido ni URL pública.
    });
  }
}
