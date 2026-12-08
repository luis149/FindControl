import type { FastifySchema } from 'fastify';

export type JsonSchema = Record<string, unknown>;
export interface RouteDocumentation {
  operationId: string;
  summary: string;
  description: string;
  access: 'public' | 'bearer' | 'local';
  tag: 'Autenticación' | 'Perfil' | 'Salud' | 'Categorías' | 'Movimientos' | 'Presupuestos' | 'Metas' | 'Notificaciones' | 'Reportes' | 'Facturas' | 'Asistente';
  responseContentType?: 'text/csv';
}
declare module 'fastify' {
  interface FastifyContextConfig { documentation?: RouteDocumentation }
}
export function objectSchema(properties: Record<string, JsonSchema>, required = Object.keys(properties)): JsonSchema {
  return { type: 'object', additionalProperties: false, required, properties };
}
export const envelope = (data: JsonSchema): JsonSchema => objectSchema({ data });
export const errorSchema = objectSchema({
  error: objectSchema({ code: { type: 'string' }, message: { type: 'string' } }),
  request_id: { type: 'string', format: 'uuid' },
});
export function responses(success: number, schema: JsonSchema | null, errors: number[]): Record<string, JsonSchema> {
  const result: Record<string, JsonSchema> = {
    [String(success)]: schema ?? { type: 'null', description: 'Respuesta sin cuerpo.' },
  };
  for (const code of errors) result[String(code)] = errorSchema;
  return result;
}
export const healthSchemas: Record<'live' | 'ready', FastifySchema> = {
  live: { response: responses(200, envelope(objectSchema({ status: { type: 'string', enum: ['ok'] } })), [429, 500]) },
  ready: { response: responses(200, envelope(objectSchema({ status: { type: 'string', enum: ['ready'] } })), [404, 429, 500, 503]) },
};
export const healthDocumentation: Record<'live' | 'ready', RouteDocumentation> = {
  live: { operationId: 'getLiveness', summary: 'Comprobar proceso activo', description: 'No prueba PostgreSQL ni revela versión o configuración. Límite operativo60/IP/minuto.', access: 'public', tag: 'Salud' },
  ready: { operationId: 'getReadiness', summary: 'Comprobar dependencias locales', description: 'Solo loopback: el origen remoto obtiene404.503 si BD/esquema/permisos no están listos. No autentica al usuario ni acredita todos los índices.60/IP/minuto.', access: 'local', tag: 'Salud' },
};
