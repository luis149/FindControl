import type { FastifyInstance, FastifyRequest } from 'fastify';
import { ApiError } from '../shared/errors.js';
import type { AuthIdentity } from './repository.js';
import { AuthService, unauthenticated } from './service.js';
import { recoveryUnavailable } from './recovery.js';
import { authSchemas, authDocumentation } from './schemas.js';
function invalid(): never { throw new ApiError(422, 'VALIDATION_ERROR', 'Revisa los campos indicados.'); }
function normalizeEmail(value: string): string {
  const email = value.trim().toLowerCase();
  if (email.length > 254 || /[\u0000-\u001f\u007f\uD800-\uDFFF]/u.test(email)
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid();
  return email;
}
function name(value: string): string {
  const result = value.trim();
  if (![...result].length || [...result].length > 120 || /[\u0000-\u001f\u007f\uD800-\uDFFF]/u.test(result)) invalid();
  return result;
}
function timezone(value: string): string {
  if (value.length > 100) invalid();
  try { new Intl.DateTimeFormat('es', { timeZone: value }).format(); } catch { invalid(); }
  return value;
}
export function registerAuthRoutes(app: FastifyInstance, auth: AuthService): void {
  const identities = new WeakMap<FastifyRequest, AuthIdentity>();
  const authenticate = async (request: FastifyRequest) => {
    identities.set(request, await auth.authenticate(request.headers.authorization));
  };
  const identity = (request: FastifyRequest): AuthIdentity => {
    const current = identities.get(request);
    if (!current) throw unauthenticated();
    return current;
  };
  const noBody = (request: FastifyRequest) => { if (request.body !== undefined) invalid(); };
  const loginLimit = { rateLimit: { max: 30, timeWindow: 15 * 60000 } };
  app.post<{ Body: { email: string; password: string; name: string } }>('/v1/auth/register', {
    config: { rateLimit: { max: 5, timeWindow: 3600000 }, documentation: authDocumentation.register },
    schema: authSchemas.register,
  }, async (request, reply) => {
    await auth.register(normalizeEmail(request.body.email), request.body.password, name(request.body.name));
    return reply.code(202).send({ data: { status: 'accepted' } });
  });
  app.post<{ Body: { email: string; password: string } }>('/v1/auth/login', {
    config: { ...loginLimit, documentation: authDocumentation.login },
    schema: authSchemas.login,
  }, async request => ({ data: await auth.login(normalizeEmail(request.body.email), request.body.password) }));
  app.post<{ Body: { refresh_token: string } }>('/v1/auth/refresh', {
    config: { documentation: authDocumentation.refresh },
    schema: authSchemas.refresh,
  }, async request => ({ data: await auth.refresh(request.body.refresh_token) }));
  for (const [path, all] of [['logout', false], ['logout-all', true]] as const) {
    const contract = all ? 'logoutAll' : 'logout';
    app.post(`/v1/auth/${path}`, { onRequest: authenticate,
      config: { documentation: authDocumentation[contract] }, schema: authSchemas[contract] }, async (request, reply) => {
      noBody(request);
      if (all) await auth.logoutAll(identity(request)); else await auth.logout(identity(request));
      return reply.code(204).send();
    });
  }
  app.get('/v1/auth/sessions', { onRequest: authenticate,
    config: { documentation: authDocumentation.sessions }, schema: authSchemas.sessions }, async request => ({
    data: await auth.sessions(identity(request)), page: { next_cursor: null },
  }));
  app.delete<{ Params: { id: string } }>('/v1/auth/sessions/:id', {
    onRequest: authenticate, config: { documentation: authDocumentation.revokeSession }, schema: authSchemas.revokeSession,
  }, async (request, reply) => {
    noBody(request);
    await auth.revoke(identity(request), request.params.id);
    return reply.code(204).send();
  });
  app.post<{ Body: { password: string } }>('/v1/auth/reauthenticate', {
    onRequest: authenticate, config: { ...loginLimit, documentation: authDocumentation.reauthenticate },
    schema: authSchemas.reauthenticate,
  }, async (request, reply) => {
    await auth.reauthenticate(identity(request), request.body.password);
    return reply.code(204).send();
  });
  app.get('/v1/me', { onRequest: authenticate, config: { documentation: authDocumentation.getProfile },
    schema: authSchemas.getProfile }, async request => ({ data: await auth.profile(identity(request)) }));
  app.patch<{ Body: { name?: string; timezone?: string } }>('/v1/me', {
    onRequest: authenticate, config: { documentation: authDocumentation.updateProfile },
    schema: authSchemas.updateProfile,
  }, async request => {
    const patch = {
      ...(request.body.name !== undefined ? { name: name(request.body.name) } : {}),
      ...(request.body.timezone !== undefined ? { timezone: timezone(request.body.timezone) } : {}),
    };
    return { data: await auth.profile(identity(request), patch) };
  });
  app.post<{ Body: { email: string } }>('/v1/auth/password-reset/request', {
    onRequest: (_request, _reply, done) => { done(auth.recoveryEnabled ? undefined : recoveryUnavailable()); },
    config: { rateLimit: { max: 10, timeWindow: 3600000 }, documentation: authDocumentation.requestReset },
    schema: authSchemas.requestReset,
  }, (request, reply) => {
    auth.requestReset(normalizeEmail(request.body.email));
    return reply.code(202).send({ data: { status: 'accepted' } });
  });
  app.post<{ Body: { token: string; new_password: string } }>('/v1/auth/password-reset/confirm', {
    onRequest: (_request, _reply, done) => { done(auth.recoveryEnabled ? undefined : recoveryUnavailable()); },
    config: { documentation: authDocumentation.confirmReset },
    schema: authSchemas.confirmReset,
  }, async (request, reply) => {
    await auth.confirmReset(request.body.token, request.body.new_password);
    return reply.code(204).send();
  });
}
