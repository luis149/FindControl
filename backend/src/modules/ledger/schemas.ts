import type { FastifySchema } from 'fastify';
import { envelope, objectSchema, responses, type JsonSchema, type RouteDocumentation } from '../../shared/api-schema.js';

const uuid = { type: 'string', pattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' };
const kind = { type: 'string', enum: ['income', 'expense'] };
const money = { type: 'string', maxLength: 15, pattern: '^[0-9]{1,12}\\.[0-9]{2}$' };
const instant = { type: 'string', maxLength: 40, description: 'ISO8601 con offset obligatorio, hasta microsegundos; fecha civil/hora validadas antes de SQL.' };
const category = objectSchema({ id: uuid, name: { type: 'string' }, type: kind, active: { type: 'boolean' }, is_global: { type: 'boolean' } });
const movement = objectSchema({ id: uuid, type: kind, amount: money, category_id: uuid, occurred_at: instant,
  description: { type: 'string' }, created_at: instant, updated_at: instant });
const page = (item: JsonSchema) => objectSchema({
  data: { type: 'array', items: item }, page: objectSchema({ next_cursor: { type: ['string', 'null'] } }),
});
const pagination = { limit: { type: 'string', pattern: '^(?:[1-9]|[1-9][0-9]|100)$' }, cursor: { type: 'string', maxLength: 2048 } };
const params = objectSchema({ id: uuid });
const movementInput = { type: kind, amount: money, category_id: uuid, occurred_at: instant, description: { type: 'string', maxLength: 1000 } };
const errors = [400, 401, 403, 404, 409, 413, 415, 422, 429, 500, 503];
const idempotency = { type: 'object', required: ['idempotency-key'], properties: { 'idempotency-key': uuid } };
export const ledgerSchemas = {
  categories: { querystring: objectSchema({ ...pagination, type: kind, active: { type: 'string', enum: ['true', 'false'] } }, []),
    response: responses(200, page(category), errors) },
  createCategory: { body: objectSchema({ name: { type: 'string', maxLength: 1024 }, type: kind }),
    response: responses(201, envelope(category), errors) },
  updateCategory: { params, body: { ...objectSchema({ name: { type: 'string', maxLength: 1024 }, active: { type: 'boolean' } }, []), minProperties: 1 },
    response: responses(200, envelope(category), errors) },
  deleteCategory: { params, response: responses(204, null, errors) },
  reassignCategory: { params, headers: idempotency,
    body: objectSchema({ replacement_category_id: uuid, confirm: { type: 'boolean', const: true } }),
    response: responses(204, null, errors) },
  movements: { querystring: objectSchema({ ...pagination, from: { type: 'string', maxLength: 10 }, to: { type: 'string', maxLength: 10 },
    type: kind, category_id: uuid, q: { type: 'string', maxLength: 100 } }, []), response: responses(200, page(movement), errors) },
  movement: { params, response: responses(200, envelope(movement), errors) },
  createMovement: { headers: idempotency, body: objectSchema(movementInput, ['type', 'amount', 'category_id', 'occurred_at']),
    response: responses(201, envelope(movement), errors) },
  updateMovement: { params, headers: idempotency, body: { ...objectSchema(movementInput, []), minProperties: 1 },
    response: responses(200, envelope(movement), errors) },
  deleteMovement: { params, headers: idempotency, response: responses(204, null, errors) },
} satisfies Record<string, FastifySchema>;
const summaries: Record<keyof typeof ledgerSchemas, string> = {
  categories: 'Listar categorías globales y propias', createCategory: 'Crear categoría propia',
  updateCategory: 'Editar categoría propia', deleteCategory: 'Eliminar categoría propia sin uso',
  reassignCategory: 'Reasignar referencias y eliminar categoría propia atómicamente',
  movements: 'Listar movimientos propios', movement: 'Consultar movimiento propio',
  createMovement: 'Crear movimiento idempotente', updateMovement: 'Editar movimiento idempotente', deleteMovement: 'Eliminar movimiento idempotente',
};
export const ledgerDocumentation = Object.fromEntries(Object.entries(summaries).map(([operationId, summary]) => [operationId, {
  operationId: `ledger_${operationId}`, summary, access: 'bearer',
  tag: operationId.toLowerCase().includes('categor') ? 'Categorías' : 'Movimientos',
  description: operationId.toLowerCase().includes('categor')
    ? 'Globales de solo lectura; ajena/inexistente404. Tipo inmutable. Listado por idASC/cursor; categoría usada409. Reasignación exige Idempotency-Key y confirm:true: origen y destino propios, distintos, mismo tipo y destino activo; mueve movimientos/presupuestos y borra origen en una transacción, colisión de presupuestos del mismo mes409. Replay204 incluso tras borrado; clave con otro método/ruta/cuerpo409.'
    : 'Solo propietario autenticado. Dinero en cadena decimal positiva USD, instante con offset, orden occurred_atDESC/idDESC. Filtros civiles desde incluido/hasta excluido en zona del perfil, q literal. Escrituras exigen Idempotency-Key UUID por usuario; mismo método/ruta/cuerpo devuelve respuesta original, otro409. Sin cola offline ni reintento automático.',
}])) as Record<keyof typeof ledgerSchemas, RouteDocumentation>;
