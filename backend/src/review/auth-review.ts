import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { LocalMailCapture } from '../auth/local-mail.js';
import type { AuthService } from '../auth/service.js';
import type { Credentials } from '../auth/repository.js';
import { ApiError } from '../shared/errors.js';

const caseIds = ['register', 'wrong-password', 'login', 'anonymous', 'profile', 'isolation',
  'logout', 'request-reset', 'replace-reset', 'confirm-reset', 'reuse-reset'] as const;
type CaseId = typeof caseIds[number];
interface Outcome { id: CaseId; matches: boolean; observed: string; http: number[] }
export interface ReviewAssets { html: Buffer; css: Buffer; script: Buffer; cases: Buffer }
export interface ReviewOptions {
  app: FastifyInstance;
  auth: AuthService;
  capture: LocalMailCapture;
  assets: ReviewAssets;
  origin: string;
  runId: string;
}
// Herramienta de QA separada. Ningún servidor normal importa/registra estas rutas.
// Los secretos quedan en el proceso operador, no DOM/impresión/localStorage.
export function registerAuthReview(options: ReviewOptions) {
  const { app, auth, capture, assets, origin, runId } = options;
  const key = randomBytes(32).toString('base64url');
  const emailA = `a-${runId}@example.test`, emailB = `b-${runId}@example.test`;
  const initialPassword = randomBytes(32).toString('base64url');
  const nextPassword = randomBytes(32).toString('base64url');
  const outcomes: Outcome[] = [];
  let a: Credentials | undefined, b: Credentials | undefined, reset: string | undefined;
  let busy = false, blocked = false;
  function check(value: unknown): asserts value { if (!value) throw Error('REVIEW_OBSERVATION_MISMATCH'); }
  async function call(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, payload?: object, token?: string) {
    return app.inject({ method, url: `/v1${path}`, remoteAddress: '127.0.0.1',
      ...(payload ? { payload } : {}), ...(token ? { headers: { authorization: `Bearer ${token}` } } : {}) });
  }
  const getProfile = (pair?: Credentials) => call('GET', '/me', undefined, pair?.access_token);
  async function login(email: string, password: string): Promise<Credentials> {
    const response = await call('POST', '/auth/login', { email, password });
    check(response.statusCode === 200);
    return response.json<{ data: Credentials }>().data;
  }
  async function receiveReset(): Promise<string> {
    await auth.recoveryIdle();
    const mails = capture.takeMessages();
    try {
      check(mails.length === 1 && mails[0]!.recipient === emailA);
      const raw = mails[0]!.raw.toString();
      const encoded = raw.split(/\r?\n\r?\n/).slice(1).join('\n').replace(/\s/g, '');
      const token = Buffer.from(encoded, 'base64').toString()
        .match(/\/reset-password#token=([A-Za-z0-9_-]{43})/)?.[1];
      check(token);
      return token;
    } finally { for (const mail of mails) mail.raw.fill(0); }
  }
  async function execute(id: CaseId): Promise<Outcome> {
    switch (id) {
      case 'register': {
        for (const [email, name] of [[emailA, 'Persona A'], [emailB, 'Persona B']]) {
          const response = await call('POST', '/auth/register', { email, name, password: initialPassword });
          check(response.statusCode === 202);
        }
        return { id, matches: true, observed: 'Dos solicitudes de registro aceptadas. Todavía no hay sesión iniciada. El siguiente paso comprobará que las cuentas pueden entrar.', http: [202, 202] };
      }
      case 'wrong-password': {
        const response = await call('POST', '/auth/login', { email: emailA, password: 'Contraseña equivocada de prueba' });
        check(response.statusCode === 401);
        return { id, matches: true, observed: 'El servidor rechazó la contraseña equivocada. No devolvió una sesión.', http: [401] };
      }
      case 'login': {
        a = await login(emailA, initialPassword); b = await login(emailB, initialPassword);
        const profileA = await getProfile(a), profileB = await getProfile(b);
        check(profileA.statusCode === 200 && profileB.statusCode === 200);
        check(profileA.json<{ data: { name: string } }>().data.name === 'Persona A');
        check(profileB.json<{ data: { name: string } }>().data.name === 'Persona B');
        return { id, matches: true, observed: 'Sesiones válidas para A y B. Perfil A: Persona A. Perfil B: Persona B. Las contraseñas y los tokens no se muestran.', http: [200, 200] };
      }
      case 'anonymous': {
        const response = await getProfile();
        check(response.statusCode === 401);
        return { id, matches: true, observed: 'La consulta sin sesión fue rechazada. No se mostró ningún perfil privado.', http: [401] };
      }
      case 'profile': {
        check(a && b);
        const edit = await call('PATCH', '/me', { name: 'Persona A revisada' }, a.access_token);
        check(edit.statusCode === 200);
        const currentA = await getProfile(a), currentB = await getProfile(b);
        check(currentA.statusCode === 200 && currentB.statusCode === 200);
        check(currentA.json<{ data: { name: string } }>().data.name === 'Persona A revisada');
        check(currentB.json<{ data: { name: string } }>().data.name === 'Persona B');
        return { id, matches: true, observed: 'Nombre de A después de guardar: Persona A revisada. Nombre de B: Persona B (sin cambios).', http: [200, 200, 200] };
      }
      case 'isolation': {
        check(a && b);
        const list = await call('GET', '/auth/sessions', undefined, b.access_token);
        check(list.statusCode === 200);
        const session = list.json<{ data: { id: string; is_current: boolean }[] }>().data.find(item => item.is_current);
        check(session);
        const denied = await call('DELETE', `/auth/sessions/${session.id}`, undefined, a.access_token);
        check(denied.statusCode === 404);
        const stillB = await getProfile(b);
        check(stillB.statusCode === 200);
        return { id, matches: true, observed: 'A no pudo cerrar la sesión de B. B conserva el acceso a su perfil. El rechazo es el resultado correcto.', http: [404, 200] };
      }
      case 'logout': {
        check(a);
        const previous = a, response = await call('POST', '/auth/logout', undefined, previous.access_token);
        check(response.statusCode === 204);
        const denied = await getProfile(previous);
        check(denied.statusCode === 401);
        a = undefined;
        return { id, matches: true, observed: 'Sesión de A cerrada. Incluso reutilizando su acceso anterior, el servidor rechaza ver el perfil.', http: [204, 401] };
      }
      case 'request-reset': {
        a = await login(emailA, initialPassword);
        const response = await call('POST', '/auth/password-reset/request', { email: emailA });
        check(response.statusCode === 202);
        reset = await receiveReset();
        return { id, matches: true, observed: 'Solicitud aceptada y mensaje recibido realmente en el buzón SMTP local de prueba. Se conserva un enlace válido de un solo uso, sin mostrar su secreto. No se envió correo a internet.', http: [202] };
      }
      case 'replace-reset': {
        check(reset);
        const previous = reset;
        const request = await call('POST', '/auth/password-reset/request', { email: emailA });
        check(request.statusCode === 202);
        reset = await receiveReset();
        const invalid = await call('POST', '/auth/password-reset/confirm', { token: previous, new_password: nextPassword });
        check(invalid.statusCode === 422);
        return { id, matches: true, observed: 'Segundo mensaje recibido localmente. El enlace anterior fue rechazado y no cambió la contraseña. Solo queda vigente el enlace más reciente.', http: [202, 422] };
      }
      case 'confirm-reset': {
        check(reset && a && b);
        const response = await call('POST', '/auth/password-reset/confirm', { token: reset, new_password: nextPassword });
        check(response.statusCode === 204);
        const oldSession = await getProfile(a), otherUser = await getProfile(b);
        check(oldSession.statusCode === 401 && otherUser.statusCode === 200);
        a = undefined;
        return { id, matches: true, observed: 'Contraseña de A cambiada. Su sesión anterior ya no permite acceder. B sigue conectado y no fue afectado.', http: [204, 401, 200] };
      }
      case 'reuse-reset': {
        check(reset);
        const reused = await call('POST', '/auth/password-reset/confirm', { token: reset, new_password: nextPassword });
        check(reused.statusCode === 422);
        const old = await call('POST', '/auth/login', { email: emailA, password: initialPassword });
        check(old.statusCode === 401);
        a = await login(emailA, nextPassword);
        return { id, matches: true, observed: 'Enlace usado: rechazado. Contraseña antigua: rechazada. Contraseña nueva: permite entrar. La revisión humana todavía está pendiente; marca tu resultado.', http: [422, 401, 200] };
      }
    }
  }
  function authorized(request: FastifyRequest): void {
    if (!['127.0.0.1', '::ffff:127.0.0.1'].includes(request.ip) || request.headers.host !== new URL(origin).host) {
      throw new ApiError(404, 'NOT_FOUND', 'Recurso no disponible.');
    }
    const candidate = request.headers['x-review-key'];
    if (typeof candidate !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(candidate)
      || !timingSafeEqual(Buffer.from(candidate), Buffer.from(key))) {
      throw new ApiError(403, 'REVIEW_DENIED', 'Acceso a revisión no autorizado.');
    }
    if (request.method === 'POST' && request.headers.origin !== origin) {
      throw new ApiError(403, 'REVIEW_DENIED', 'Origen de revisión no autorizado.');
    }
  }
  for (const [url, bytes, type] of [
    ['/review/', assets.html, 'text/html; charset=utf-8'], ['/review/style.css', assets.css, 'text/css; charset=utf-8'],
    ['/review/panel.js', assets.script, 'text/javascript; charset=utf-8'],
    ['/review/cases.js', assets.cases, 'text/javascript; charset=utf-8'],
  ] as const) {
    app.get(url, (_request, reply) => {
      reply.header('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
      reply.header('Referrer-Policy', 'no-referrer');
      return reply.type(type).send(bytes);
    });
  }
  app.get('/review/state', { preHandler: (request, _reply, done) => {
    try { authorized(request); done(); } catch (error) { done(error as Error); }
  } }, () => ({ data: { runId, next: caseIds[outcomes.length] ?? null, blocked, outcomes } }));
  app.post<{ Body: { id: CaseId } }>('/review/run', {
    preHandler: (request, _reply, done) => {
      try { authorized(request); done(); } catch (error) { done(error as Error); }
    },
    schema: { body: { type: 'object', additionalProperties: false, required: ['id'],
      properties: { id: { type: 'string', enum: caseIds } } } },
  }, async (request) => {
    if (busy || blocked || request.body.id !== caseIds[outcomes.length]) {
      throw new ApiError(409, 'REVIEW_ORDER', 'Sigue el orden indicado. Si hubo un fallo, detén la revisión.');
    }
    busy = true;
    try {
      const outcome = await execute(request.body.id).catch(() => {
        blocked = true;
        return { id: request.body.id, matches: false, observed: 'No se obtuvo el resultado esperado. Se detuvo la demostración; no repitas acciones ni introduzcas datos reales. Anota el paso y avisa al operador.', http: [] };
      });
      outcomes.push(outcome);
      return { data: { outcome, next: blocked ? null : caseIds[outcomes.length] ?? null } };
    } finally { busy = false; }
  });
  return { key, emails: [emailA, emailB], outcomes, isBlocked: () => blocked };
}
