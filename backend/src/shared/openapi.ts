import type { FastifyInstance, RouteOptions } from 'fastify';
import { errorSchema } from './api-schema.js';

interface Operation {
  operationId: string; summary: string; description: string; tags: string[];
  security: { bearerAuth: never[] }[]; responses: Record<string, object>;
  parameters?: object[];
  requestBody?: object;
  'x-local-only'?: boolean;
}
export interface OpenApiDocument {
  openapi: string;
  info: { title: string; version: string; description: string };
  servers: { url: string; description: string }[];
  components: object;
  paths: Record<string, Record<string, Operation>>;
}
const responseDescriptions: Record<string, string> = {
  200: 'Operación completada.', 201: 'Recurso creado.', 202: 'Solicitud aceptada; no confirma inicio de sesión ni entrega de correo.',
  204: 'Operación completada, sin cuerpo.', 400: 'Petición o esquema inválido.', 401: 'Sin sesión/credencial válida.',
  403: 'Recurso de solo lectura.', 404: 'Recurso no disponible o acceso operativo no local.',
  409: 'Conflicto de recurso o idempotencia.', 413: 'Cuerpo mayor del límite de la ruta (64KiB general; extracción OCR acotada para base64 de5MiB).', 415: 'Tipo de contenido no admitido.',
  422: 'Validación semántica o enlace inválido.', 429: 'Cuota por IP excedida.', 500: 'Error interno genérico.', 503: 'Dependencia/autenticación saturada o recuperación deshabilitada.',
};
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
// Se capturan esquemas reales al registrar rutas. No lee código fuente por regex,
// no registra Swagger UI ni importa herramientas de demostración.
export function collectOpenApi(app: FastifyInstance): () => OpenApiDocument {
  const paths: OpenApiDocument['paths'] = {};
  const operationIds = new Set<string>();
  app.addHook('onRoute', route => {
    if (!route.url.startsWith('/v1/') || route.url.includes('*')) return;
    for (const method of Array.isArray(route.method) ? route.method : [route.method]) {
      if (['HEAD', 'OPTIONS'].includes(method)) continue;
      addOperation(route, method.toLowerCase());
    }
  });
  function addOperation(route: RouteOptions, method: string): void {
    const metadata = route.config?.documentation;
    if (!metadata || !route.schema?.response || operationIds.has(metadata.operationId)) {
      throw Error('MISSING_OR_DUPLICATE_API_DOCUMENTATION');
    }
    operationIds.add(metadata.operationId);
    const path = route.url.replace(/:([A-Za-z][A-Za-z0-9_]*)/g, '{$1}');
    const responseSchemas: unknown = route.schema.response;
    if (!record(responseSchemas)) throw Error('UNSUPPORTED_RESPONSE_SCHEMAS');
    const responses = Object.fromEntries(Object.entries(responseSchemas).map(([status, schema]) => {
      if (!record(schema)) throw Error('UNSUPPORTED_RESPONSE_SCHEMA');
      const headers: Record<string, object> = {
        'Cache-Control': { description: 'No almacenar respuestas.', schema: { type: 'string', const: 'no-store' } },
      };
      if (status === '429') headers['Retry-After'] = { description: 'Segundos hasta nuevo intento según cuota IP.', schema: { type: 'integer' } };
      const contentType = status === '200' ? metadata.responseContentType ?? 'application/json' : 'application/json';
      if (contentType === 'text/csv') {
        headers['Content-Disposition'] = { schema: { type: 'string', const: 'attachment; filename="fincontrol-movimientos.csv"' } };
        headers['X-Content-Type-Options'] = { schema: { type: 'string', const: 'nosniff' } };
      }
      return [status, {
        description: responseDescriptions[status] ?? 'Respuesta documentada.',
        headers,
        ...(status === '204' ? {} : { content: { [contentType]: {
          schema: JSON.stringify(schema) === JSON.stringify(errorSchema) ? { $ref: '#/components/schemas/ApiError' } : schema,
        } } }),
      }];
    }));
    const operation: Operation = {
      operationId: metadata.operationId, summary: metadata.summary, description: metadata.description,
      tags: [metadata.tag], security: metadata.access === 'bearer' ? [{ bearerAuth: [] }] : [], responses,
    };
    if (metadata.access === 'local') operation['x-local-only'] = true;
    if (route.schema.body) operation.requestBody = {
      required: true, content: { 'application/json': { schema: route.schema.body } },
    };
    const params = route.schema.params;
    if (record(params) && record(params['properties'])) {
      operation.parameters = Object.entries(params['properties']).map(([name, schema]) => ({ name, in: 'path', required: true, schema }));
    }
    for (const [part, location] of [[route.schema.querystring, 'query'], [route.schema.headers, 'header']] as const) {
      if (!record(part) || !record(part['properties'])) continue;
      const required = Array.isArray(part['required']) ? part['required'] : [];
      operation.parameters ??= [];
      operation.parameters.push(...Object.entries(part['properties']).map(([name, schema]) => ({
        name, in: location, required: required.includes(name), schema,
      })));
    }
    paths[path] ??= {};
    paths[path][method] = operation;
  }
  return () => ({
    openapi: '3.1.0',
    info: { title: 'FinControl — API en desarrollo', version: '0.2.0',
      description: 'Generado desde rutas/esquemas Fastify registrados. Salud, autenticación, perfil/preferencias y, cuando se proveen repositorios, categorías/movimientos, presupuestos/metas/entradas/alertas y dashboard/reportes/CSV. Los resultados de integración PostgreSQL/Android y aperturaCSV se documentan por separado, no se deducen de este inventario. HTTPS obligatorio, JSON64KiB, no-store. Recuperación local deshabilitada por defecto. CSV limitado5000filas/5MiB sin truncar. No acredita servicio activo, despliegue, rendimiento ni certificación integral.' },
    servers: [{ url: 'https://127.0.0.1:3443', description: 'Origen local de referencia; no confirma que haya servidor activo.' }],
    components: { schemas: { ApiError: errorSchema }, securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer',
      bearerFormat: 'Token opaco CSPRNG32bytes/base64url', description: 'Access token. Identidad verificada en API; nunca user_id del cliente.' } } },
    paths: Object.fromEntries(Object.entries(paths).sort(([a], [b]) => a.localeCompare(b)).map(([path, operations]) =>
      [path, Object.fromEntries(Object.entries(operations).sort(([a], [b]) => a.localeCompare(b)))])),
  });
}
