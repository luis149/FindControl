import type { FastifySchema } from 'fastify';
import { envelope, objectSchema, responses, type RouteDocumentation } from '../../shared/api-schema.js';

const uuid = { type: 'string', pattern: '^[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$' };
const month = { type: 'string', pattern: '^[0-9]{4}-[0-9]{2}$' };
const date = { type: 'string', pattern: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' };
const type = { type: 'string', enum: ['income', 'expense'] };
const money = { type: 'string', pattern: '^[0-9]+\\.[0-9]{2}$' };
const signed = { type: 'string', pattern: '^-?[0-9]+\\.[0-9]{2}$' };
const currency = { type: 'string', const: 'USD' };
const totals = { income: money, expense: money, net: signed, currency };
const period = { from: date, to: date, timezone: { type: 'string' } };
const distribution = { type: 'array', items: objectSchema({
  category_id: uuid, name: { type: 'string' }, amount: money, percentage: money,
}) };
const errors = [400, 401, 413, 415, 422, 429, 500, 503];
export const reportSchemas = {
  dashboard: { querystring: objectSchema({ month }), response: responses(200, envelope(objectSchema({
    period: objectSchema({ ...period, month }),
    balance: objectSchema({ amount: signed, currency, scope: { type: 'string', const: 'all_time' } }),
    totals: objectSchema(totals), expense_distribution: distribution,
    trend: { type: 'array', maxItems: 6, items: objectSchema({ month, ...totals }) },
    recent_transactions: { type: 'array', maxItems: 5, items: objectSchema({
      id: uuid, occurred_at: { type: 'string' }, type, amount: money,
      category_name: { type: 'string' }, description: { type: 'string' },
    }) },
  })), errors) },
  summary: { querystring: objectSchema({ ...periodQuery(), type, category_id: uuid }, ['from', 'to']),
    response: responses(200, envelope(objectSchema({
      period: objectSchema(period), filters: objectSchema({
        type: { type: ['string', 'null'], enum: ['income', 'expense', null] }, category_id: { type: ['string', 'null'] },
      }), totals: objectSchema(totals), expense_distribution: distribution,
    })), errors) },
  csv: { querystring: objectSchema({ ...periodQuery(), type, category_id: uuid, q: { type: 'string', maxLength: 400 } }, []),
    response: responses(200, { type: 'string' }, errors) },
} satisfies Record<string, FastifySchema>;
function periodQuery() { return { from: date, to: date }; }
export const reportDocumentation: Record<keyof typeof reportSchemas, RouteDocumentation> = {
  dashboard: { operationId: 'reports_dashboard', summary: 'Consultar dashboard propio del mes', access: 'bearer', tag: 'Reportes',
    description: 'Saldo histórico all_time separado del neto del mes. Mes civil según perfil; totales completos, distribución de gastos, tendencia de seis meses (incluye ceros) y cinco movimientos recientes DEL MES, orden fecha/UUID descendente. Snapshot de un statement SQL; aportes virtuales no alteran saldo.' },
  summary: { operationId: 'reports_summary', summary: 'Resumir movimientos propios del periodo', access: 'bearer', tag: 'Reportes',
    description: 'Rango civil [from,to) según zona del perfil; filtros type/category_id, sin identidad externa ni paginación. Totales y distribución de gastos de todo el filtro en un único statement. Una categoría ajena no aporta registros; no revela su existencia.' },
  csv: { operationId: 'reports_csv', summary: 'Exportar movimientos propios a CSV', access: 'bearer', tag: 'Reportes',
    responseContentType: 'text/csv',
    description: 'Mismos filtros de movimientos sin cursor/limit. Máximo5000filas y5MiB UTF8; exceso422 EXPORT_TOO_LARGE sin truncar ni emitir archivo parcial. Todas las celdas entrecomilladas y prefijos de fórmula neutralizados. Fecha UTC/monedaUSD; attachment/no-store/nosniff, sin persistir archivo.10solicitudes/IP/minuto. No acredita seguridad universal en hojas de cálculo.' },
};
