import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { AuthIdentity } from '../../auth/repository.js';
import type { AuthService } from '../../auth/service.js';
import { ApiError } from '../../shared/errors.js';
import { envelope, objectSchema, responses, type RouteDocumentation } from '../../shared/api-schema.js';
import type { ReportsRepository } from '../reports/contracts.js';
import type { PlanningRepository } from '../planning/contracts.js';
import { dashboardPeriod } from '../reports/filters.js';
import { educationalNotice, type AssistantEngine } from './contracts.js';
import { assistantAnswer, assistantQuestion, financialContext } from './values.js';

const errors = [400, 401, 403, 413, 415, 422, 429, 500, 503];
const documentation = (status: boolean): RouteDocumentation => ({
  operationId: status ? 'assistant_status' : 'assistant_analyze', tag: 'Asistente',
  summary: status ? 'Consultar disponibilidad del asistente Gemini' : 'Solicitar orientación educativa del mes',
  description: 'Sesión obligatoria. Desactivado por defecto y sin respuestas simuladas. Consentimiento guardado y literal por consulta. Solo pregunta y agregados mensuales autorizados; sin IDs, perfil, movimientos o facturas. No ejecuta acciones financieras. Una solicitud global activa, cuota diaria UTC persistente, timeout, sin reintento ni historial remoto.',
  access: 'bearer',
});
export function registerAssistantRoutes(app: FastifyInstance, auth: AuthService, engine: AssistantEngine,
  reports?: ReportsRepository, planning?: PlanningRepository, dailyLimit = 5,
  allowedUserId?: string): void {
  const identities = new WeakMap<FastifyRequest, AuthIdentity>();
  const authenticate = async (request: FastifyRequest) => { identities.set(request, await auth.authenticate(request.headers.authorization)); };
  const allowed = (request: FastifyRequest) => allowedUserId === undefined || identities.get(request)?.userId === allowedUserId;
  const available = (request: FastifyRequest) => engine.available && reports !== undefined && planning !== undefined && allowed(request);
  app.get('/v1/assistant/status', { onRequest: authenticate,
    schema: { querystring: objectSchema({}), response: responses(200, envelope(objectSchema({
      available: { type: 'boolean' }, provider: { type: 'string', const: 'gemini' },
      reason: { type: 'string', enum: ['ready', 'not_configured'] },
      daily_request_limit: { type: 'integer', minimum: 1, maximum: 10 },
      max_question_length: { type: 'integer', const: 400 },
    })), errors) }, config: { documentation: documentation(true), rateLimit: { max: 30, timeWindow: 60000 } },
  }, request => {
    if (request.body !== undefined || Number(request.headers['content-length'] ?? 0) > 0 || request.headers['transfer-encoding']) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'La consulta no admite cuerpo.');
    }
    return { data: { available: available(request), provider: 'gemini', reason: available(request) ? 'ready' : 'not_configured',
      daily_request_limit: dailyLimit, max_question_length: 400 } };
  });
  const users = new Map<string, { count: number; until: number }>();
  let busy = false;
  app.post<{ Body: { month: string; question: string; consent: true } }>('/v1/assistant/analyze', {
    bodyLimit: 4096,
    onRequest: async request => {
      await authenticate(request);
      if (!available(request)) throw new ApiError(503, 'AI_NOT_CONFIGURED', 'Asistente pendiente de configuración.');
    },
    schema: { querystring: objectSchema({}), body: objectSchema({
      month: { type: 'string', pattern: '^[0-9]{4}-[0-9]{2}$' },
      question: { type: 'string', minLength: 1, maxLength: 400 }, consent: { type: 'boolean', const: true },
    }), response: responses(200, envelope(objectSchema({
      summary: { type: 'string', maxLength: 1800 }, suggestions: { type: 'array', maxItems: 3, items: { type: 'string', maxLength: 500 } },
      month: { type: 'string' }, notice: { type: 'string', const: educationalNotice }, saved: { type: 'boolean', const: false },
    })), errors) },
    config: { documentation: documentation(false), rateLimit: { max: 10, timeWindow: 60000 } },
  }, async (request, reply) => {
    const identity = identities.get(request)!;
    const period = dashboardPeriod({ month: request.body.month });
    let question;
    try { question = assistantQuestion(request.body.question); }
    catch { throw new ApiError(422, 'VALIDATION_ERROR', 'Escribe una pregunta breve sin claves, datos personales o enlaces.'); }
    if (busy) throw new ApiError(429, 'AI_BUSY', 'Otra consulta está en proceso.');
    const now = Date.now();
    for (const [key, value] of users) if (value.until <= now) users.delete(key);
    if (!users.has(identity.userId) && users.size >= 1000) throw new ApiError(503, 'AI_UNAVAILABLE', 'Asistente no disponible.');
    const quota = users.get(identity.userId) ?? { count: 0, until: now + 60000 };
    if (quota.count >= 3) throw new ApiError(429, 'RATE_LIMITED', 'Espera antes de volver a consultar.');
    quota.count++; users.set(identity.userId, quota);
    busy = true;
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 12000);
    const cancel = () => controller.abort();
    const disconnected = () => { if (!reply.raw.writableFinished) cancel(); };
    request.raw.once('aborted', cancel); reply.raw.once('close', disconnected);
    if (request.raw.aborted || reply.raw.destroyed) cancel();
    const permitted = async () => {
      const checked = await auth.authenticate(request.headers.authorization);
      if (checked.userId !== identity.userId || checked.sessionId !== identity.sessionId) throw new ApiError(401, 'UNAUTHENTICATED', 'Se requiere una sesión válida.');
      if (!(await planning!.preferences(checked)).ai_consent) throw new ApiError(403, 'AI_CONSENT_REQUIRED', 'Autoriza el uso de IA en tus preferencias.');
      if (controller.signal.aborted) throw new ApiError(503, 'AI_CANCELLED', 'Consulta cancelada.');
    };
    try {
      await permitted();
      const summary = await reports!.summary(identity, { from: period.from, to: period.to });
      const context = financialContext(period.month, summary);
      await permitted(); // Revalidar justo antes de enviar agregados al proveedor.
      let answer;
      try { answer = assistantAnswer(await engine.analyze(context, question, controller.signal)); }
      catch (error) {
        if (error instanceof Error && ['AI_LIMIT_REACHED', 'AI_BUSY'].includes(error.message)) throw new ApiError(429, 'AI_LIMIT_REACHED', 'Límite de consultas alcanzado. No se reintentó.');
        throw new ApiError(503, 'AI_ANALYSIS_FAILED', 'No se pudo completar el análisis. No se reintentó ni modificó ningún movimiento.');
      }
      await permitted();
      return { data: { ...answer, month: period.month, notice: educationalNotice, saved: false } };
    } finally {
      clearTimeout(timer); controller.abort(); request.body.question = '';
      request.raw.off('aborted', cancel); reply.raw.off('close', disconnected); busy = false;
    }
  });
}
