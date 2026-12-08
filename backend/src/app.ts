import { randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { Database } from './shared/database.js';
import { ApiError, errorBody } from './shared/errors.js';
import type { OperationalLog } from './shared/operational-log.js';
import type { AuthService } from './auth/service.js';
import { registerAuthRoutes } from './auth/routes.js';
import { healthSchemas, healthDocumentation } from './shared/api-schema.js';
import { collectOpenApi } from './shared/openapi.js';
import type { LedgerRepository } from './modules/ledger/contracts.js';
import { registerLedgerRoutes } from './modules/ledger/routes.js';
import type { PlanningRepository } from './modules/planning/contracts.js';
import { registerPlanningRoutes } from './modules/planning/routes.js';
import type { ReportsRepository } from './modules/reports/contracts.js';
import { registerReportsRoutes } from './modules/reports/routes.js';
import { registerReceiptRoutes } from './modules/receipts/routes.js';
import { disabledReceiptOcr, type ReceiptOcrEngine } from './modules/receipts/contracts.js';
import { disabledAssistant, type AssistantEngine } from './modules/assistant/contracts.js';
import { registerAssistantRoutes } from './modules/assistant/routes.js';

export interface AppDependencies {
  database: Database;
  origins: string[];
  log?: OperationalLog;
  auth?: AuthService;
  ledger?: LedgerRepository;
  planning?: PlanningRepository;
  reports?: ReportsRepository;
  receiptOcr?: ReceiptOcrEngine;
  receiptAllowedUserId?: string;
  assistant?: AssistantEngine;
  assistantDailyLimit?: number;
  assistantAllowedUserId?: string;
}
export async function createApp(dependencies: AppDependencies, tls: { cert?: Buffer; key?: Buffer } = {}) {
  const app = Fastify({
    https: { ...tls, minVersion: 'TLSv1.2' },
    logger: false,
    trustProxy: false, requestIdHeader: false, genReqId: () => randomUUID(),
    bodyLimit: 64 * 1024, requestTimeout: 15000, connectionTimeout: 10000,
    ajv: { customOptions: { removeAdditional: false, coerceTypes: false, useDefaults: false } },
  });
  const getOpenApi = collectOpenApi(app);
  app.addHook('onRequest', async (_request, reply) => { reply.header('Cache-Control', 'no-store'); });
  app.addHook('onResponse', (request, reply, done) => {
    dependencies.log?.emit('request_completed', { requestId: request.id, statusCode: reply.statusCode });
    done();
  });
  await app.register(helmet);
  await app.register(cors, {
    origin: dependencies.origins.length ? dependencies.origins : false,
    credentials: false, allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'], strictPreflight: true,
  });
  await app.register(rateLimit, {
    global: false, max: 60, timeWindow: 60000,
    // Protección operativa de salud; cuotas auth por identidad/IP en fase 5.
  });
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ApiError) {
      void reply.code(error.statusCode).send(errorBody(error.publicCode, error.publicMessage, request.id));
      return;
    }
    const code = typeof error === 'object' && error !== null && 'statusCode' in error ? error.statusCode : 500;
    const status = typeof code === 'number' && [400, 413, 415, 429].includes(code) ? code : 500;
    const publicCodes: Record<number, string> = { 400: 'INVALID_REQUEST', 413: 'PAYLOAD_TOO_LARGE', 415: 'UNSUPPORTED_MEDIA_TYPE', 429: 'RATE_LIMITED' };
    void reply.code(status).send(errorBody(publicCodes[status] ?? 'INTERNAL_ERROR',
      status === 500 ? 'No se pudo completar la solicitud.' : 'No se pudo aceptar la solicitud.', request.id));
  });
  app.setNotFoundHandler((request, reply) => {
    void reply.code(404).send(errorBody('NOT_FOUND', 'Recurso no disponible.', request.id));
  });
  app.get('/v1/health/live', { config: { rateLimit: {}, documentation: healthDocumentation.live }, schema: healthSchemas.live },
    (_request, reply) => reply.send({ data: { status: 'ok' } }));
  app.get('/v1/health/ready', { config: { rateLimit: {}, documentation: healthDocumentation.ready }, schema: healthSchemas.ready }, async (request) => {
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.ip)) {
      throw new ApiError(404, 'NOT_FOUND', 'Recurso no disponible.');
    }
    if (!await dependencies.database.ready()) throw new ApiError(503, 'DEPENDENCY_UNAVAILABLE', 'Servicio no disponible.');
    return { data: { status: 'ready' } };
  });
  if (dependencies.auth) {
    registerAuthRoutes(app, dependencies.auth);
    if (dependencies.ledger) registerLedgerRoutes(app, dependencies.auth, dependencies.ledger);
    if (dependencies.planning) registerPlanningRoutes(app, dependencies.auth, dependencies.planning,
      () => dependencies.receiptOcr?.available === true, identity => dependencies.assistant?.available === true
        && (dependencies.assistantAllowedUserId === undefined || identity.userId === dependencies.assistantAllowedUserId));
    if (dependencies.reports) registerReportsRoutes(app, dependencies.auth, dependencies.reports);
    registerReceiptRoutes(app, dependencies.auth, dependencies.receiptOcr ?? disabledReceiptOcr, dependencies.receiptAllowedUserId);
    registerAssistantRoutes(app, dependencies.auth, dependencies.assistant ?? disabledAssistant,
      dependencies.reports, dependencies.planning, dependencies.assistantDailyLimit, dependencies.assistantAllowedUserId);
  }
  // Rutas aún no implementadas siguen cerradas, nunca conceder acceso por user_id.
  app.route({
    method: ['GET', 'POST', 'PATCH', 'DELETE', 'PUT', 'HEAD'],
    url: '/v1/*',
    onRequest: (_request, _reply, done) => { done(new ApiError(401, 'UNAUTHENTICATED', 'Se requiere una sesión válida.')); },
    handler: () => { throw new ApiError(401, 'UNAUTHENTICATED', 'Se requiere una sesión válida.'); },
  });
  app.addHook('onClose', async () => {
    // Detener cola y esperar su operación activa ANTES de cerrar el pool.
    await dependencies.receiptOcr?.close();
    await dependencies.assistant?.close();
    await dependencies.auth?.close();
    await dependencies.database.close();
  });
  return Object.assign(app, { getOpenApi });
}
