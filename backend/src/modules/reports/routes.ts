import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { AuthIdentity } from '../../auth/repository.js';
import { unauthenticated, type AuthService } from '../../auth/service.js';
import { ApiError } from '../../shared/errors.js';
import type { ReportsRepository } from './contracts.js';
import { csvFilter, dashboardPeriod, summaryFilter } from './filters.js';
import { reportDocumentation, reportSchemas } from './schemas.js';

export function registerReportsRoutes(app: FastifyInstance, auth: AuthService, repository: ReportsRepository): void {
  const identities = new WeakMap<FastifyRequest, AuthIdentity>();
  const authenticate = async (request: FastifyRequest) => { identities.set(request, await auth.authenticate(request.headers.authorization)); };
  const identity = (request: FastifyRequest) => identities.get(request) ?? (() => { throw unauthenticated(); })();
  const options = (key: keyof typeof reportSchemas) => ({ exposeHeadRoute: false, onRequest: authenticate, schema: reportSchemas[key],
    config: { rateLimit: { max: key === 'csv' ? 10 : 120, timeWindow: 60000 }, documentation: reportDocumentation[key] } });
  const noBody = (request: FastifyRequest) => {
    if (request.body !== undefined || Number(request.headers['content-length'] ?? 0) > 0
      || request.headers['transfer-encoding'] !== undefined) throw new ApiError(422, 'VALIDATION_ERROR', 'La solicitud no admite cuerpo.');
  };
  // fast-querystring usa un prototipo propio: copiar SOLO claves propias tras
  // validación del esquema HTTP. Los helpers siguen rechazando prototipos arbitrarios.
  app.get<{ Querystring: Record<string, unknown> }>('/v1/dashboard', options('dashboard'), async request => {
    noBody(request);
    return { data: await repository.dashboard(identity(request), dashboardPeriod({ ...request.query }).month) };
  });
  app.get<{ Querystring: Record<string, unknown> }>('/v1/reports/summary', options('summary'), async request => {
    noBody(request);
    return { data: await repository.summary(identity(request), summaryFilter({ ...request.query })) };
  });
  app.get<{ Querystring: Record<string, unknown> }>('/v1/reports/transactions.csv', options('csv'), async (request, reply) => {
    noBody(request);
    const content = await repository.csv(identity(request), csvFilter({ ...request.query }));
    return reply.type('text/csv; charset=utf-8').header('Content-Disposition', 'attachment; filename="fincontrol-movimientos.csv"')
      .header('X-Content-Type-Options', 'nosniff').send(content);
  });
}
