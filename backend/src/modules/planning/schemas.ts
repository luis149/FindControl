import type { FastifySchema } from 'fastify';
import { envelope, objectSchema, responses, type JsonSchema, type RouteDocumentation } from '../../shared/api-schema.js';

const uuid = { type: 'string', pattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' };
const amount = { type: 'string', maxLength: 15, pattern: '^[0-9]{1,12}\\.[0-9]{2}$' };
const aggregate = { type: 'string', pattern: '^[0-9]+\\.[0-9]{2}$' };
const date = { type: 'string', maxLength: 10 }, instant = { type: 'string', maxLength: 40 };
const month = { type: 'string', pattern: '^[0-9]{4}-[0-9]{2}$' };
const nullableInstant = { type: ['string', 'null'] };
const goalFields = { name: { type: 'string', maxLength: 1024 }, target_amount: amount, target_date: date };
const goalStatus = { type: 'string', enum: ['active', 'archived'] };
const budget = objectSchema({ id: uuid, month, amount, category_id: { type: ['string', 'null'] },
  spent: aggregate, percentage: { type: ['string', 'null'] }, status: { type: 'string', enum: ['within_limit', 'reached', 'exceeded'] } });
const goal = objectSchema({ id: uuid, ...goalFields, status: goalStatus, accumulated: aggregate, percentage: aggregate, created_at: instant });
const entryFields = { type: { type: 'string', enum: ['contribution', 'withdrawal'] }, amount, occurred_at: instant };
const entry = objectSchema({ id: uuid, goal_id: uuid, ...entryFields, created_at: instant });
const createdEntry = objectSchema({ id: uuid, goal_id: uuid, ...entryFields, created_at: instant, accumulated: aggregate, percentage: aggregate });
const notification = objectSchema({ id: uuid, budget_id: uuid, event_type: { type: 'string', enum: ['threshold_80', 'threshold_100', 'zero_exceeded'] },
  period: month, read_at: nullableInstant, resolved_at: nullableInstant, created_at: instant });
const pagination = { limit: { type: 'string', pattern: '^(?:[1-9]|[1-9][0-9]|100)$' }, cursor: { type: 'string', maxLength: 2048 } };
const preferenceFields = { notification_enabled: { type: 'boolean' }, ai_consent: { type: 'boolean' }, receipt_consent: { type: 'boolean' } };
const preferences = envelope(objectSchema({ ...preferenceFields, ai_available: { type: 'boolean', const: false },
  receipt_available: { type: 'boolean', const: false } }));
const params = objectSchema({ id: uuid });
const headers = { type: 'object', required: ['idempotency-key'], properties: { 'idempotency-key': uuid } };
const errors = [400, 401, 403, 404, 409, 413, 415, 422, 429, 500, 503];
const page = (item: JsonSchema) => objectSchema({ data: { type: 'array', items: item },
  page: objectSchema({ next_cursor: { type: ['string', 'null'] } }) });
export const planningSchemas = {
  preferences: { querystring: objectSchema({}), response: responses(200, preferences, errors) },
  updatePreferences: { querystring: objectSchema({}), body: { ...objectSchema(preferenceFields, []), minProperties: 1 },
    response: responses(200, preferences, errors) },
  budgets: { querystring: objectSchema({ ...pagination, month }, ['month']), response: responses(200, page(budget), errors) },
  budget: { params, response: responses(200, envelope(budget), errors) },
  createBudget: { headers, body: objectSchema({ month, amount, category_id: { type: ['string', 'null'] } }), response: responses(201, envelope(budget), errors) },
  updateBudget: { params, headers, body: objectSchema({ amount }), response: responses(200, envelope(budget), errors) },
  deleteBudget: { params, headers, response: responses(204, null, errors) },
  goals: { querystring: objectSchema(pagination, []), response: responses(200, page(goal), errors) },
  goal: { params, response: responses(200, envelope(goal), errors) },
  createGoal: { headers, body: objectSchema(goalFields), response: responses(201, envelope(goal), errors) },
  updateGoal: { params, headers, body: { ...objectSchema({ ...goalFields, status: goalStatus }, []), minProperties: 1 }, response: responses(200, envelope(goal), errors) },
  deleteGoal: { params, headers, response: responses(204, null, errors) },
  entries: { params, querystring: objectSchema(pagination, []), response: responses(200, page(entry), errors) },
  createEntry: { params, headers, body: objectSchema(entryFields), response: responses(201, envelope(createdEntry), errors) },
  notifications: { querystring: objectSchema({ ...pagination, unread: { type: 'string', enum: ['true', 'false'] } }, []), response: responses(200, page(notification), errors) },
  markRead: { params, body: objectSchema({ read: { type: 'boolean', const: true } }), response: responses(200, envelope(notification), errors) },
} satisfies Record<string, FastifySchema>;
const summaries: Record<keyof typeof planningSchemas, string> = {
  preferences: 'Consultar preferencias propias', updatePreferences: 'Cambiar preferencias propias sin activar proveedores',
  budgets: 'Listar presupuestos del mes', budget: 'Consultar presupuesto propio', createBudget: 'Crear presupuesto idempotente',
  updateBudget: 'Cambiar límite de presupuesto', deleteBudget: 'Eliminar presupuesto y sus alertas',
  goals: 'Listar metas propias', goal: 'Consultar meta propia', createGoal: 'Crear meta idempotente',
  updateGoal: 'Editar o archivar meta propia', deleteGoal: 'Eliminar meta y entradas virtuales',
  entries: 'Consultar historial virtual de meta', createEntry: 'Registrar aporte o retiro virtual',
  notifications: 'Listar alertas propias', markRead: 'Marcar alerta propia como leída',
};
export const planningDocumentation = Object.fromEntries(Object.entries(summaries).map(([key, summary]) => [key, {
  operationId: `planning_${key}`, summary, access: 'bearer',
  tag: key.toLowerCase().includes('preferences') ? 'Perfil'
    : key.toLowerCase().includes('budget') ? 'Presupuestos' : ['notifications', 'markRead'].includes(key) ? 'Notificaciones' : 'Metas',
  description: key.toLowerCase().includes('preferences')
    ? 'Solo usuario autenticado, sin user_id externo ni campos desconocidos. GET sin cuerpo/query. PATCH parcial no vacío, booleanos estrictos, sin clave idempotente obligatoria. Cambiar consentimiento no activa proveedores: ai_available y receipt_available permanecen false. La preferencia notification_enabled no concede permiso Android ni elimina historial.'
    : 'Solo propietario autenticado; ajeno/inexistente404. Dinero USD exacto, porcentajes solo presentación. Escrituras financieras con Idempotency-Key compartida por usuario y respuesta original durable, sin cola offline. Presupuesto admite0/porcentaje null y consumo por zona del perfil; alertas únicas80/100/cero en la misma transacción. Aportes virtuales no cambian saldo; sobreaporte permitido, retiro excesivo409; meta archivada no admite aportes/retiros hasta reactivarla. Historial de alertas no equivale a notificaciones del SO ni push externo.',
}])) as Record<keyof typeof planningSchemas, RouteDocumentation>;
