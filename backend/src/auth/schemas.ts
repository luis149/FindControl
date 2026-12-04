import type { FastifySchema } from 'fastify';
import { envelope, objectSchema, responses, type RouteDocumentation } from '../shared/api-schema.js';

const text = { type: 'string', maxLength: 1024 };
const email = { ...text, description: 'Se recorta y convierte a minúsculas; validación semántica de formato y máximo254 caracteres después de normalizar.' };
const password = { type: 'string', maxLength: 256, writeOnly: true,
  description: 'Validación semántica:15–128 puntos Unicode y máximo512bytes UTF-8; sin recorte/normalización. En login/reauth inválida produce401, no reglas de complejidad arbitrarias.' };
const uuid = { type: 'string', pattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' };
const date = { type: 'string', format: 'date-time' };
const secretInput = { type: 'string', maxLength: 256, writeOnly: true,
  description: 'Se valida como base64url canónico43caracteres de32bytes. Nunca incluir en URL/query ni logs.' };
const secretOutput = { type: 'string', minLength: 43, maxLength: 43, pattern: '^[A-Za-z0-9_-]{43}$',
  description: 'Secreto efímero entregado exclusivamente en login/refresh por HTTPS; no guardarlo en localStorage ni logs.' };
const credentials = envelope(objectSchema({
  access_token: secretOutput, refresh_token: secretOutput,
  access_expires_at: date, refresh_expires_at: date, session_expires_at: date,
}));
const accepted = envelope(objectSchema({ status: { type: 'string', enum: ['accepted'] } }));
const profile = envelope(objectSchema({
  id: { type: 'string', format: 'uuid' }, email: { type: 'string' }, name: { type: 'string' },
  timezone: { type: 'string' }, currency: { type: 'string', enum: ['USD'] },
}));
const sessionList = objectSchema({
  data: { type: 'array', items: objectSchema({
    id: { type: 'string', format: 'uuid' }, created_at: date, absolute_expires_at: date, is_current: { type: 'boolean' },
  }) },
  page: objectSchema({ next_cursor: { type: 'null' } }),
});
export const authSchemas = {
  register: { body: objectSchema({ email, password, name: { ...text, description: 'Nombre recortado,1–120 puntos Unicode tras validación semántica.' } }),
    response: responses(202, accepted, [400, 413, 415, 422, 429, 500, 503]) },
  login: { body: objectSchema({ email, password }),
    response: responses(200, credentials, [400, 401, 413, 415, 422, 429, 500, 503]) },
  refresh: { body: objectSchema({ refresh_token: secretInput }),
    response: responses(200, credentials, [400, 401, 413, 415, 500, 503]) },
  logout: { response: responses(204, null, [400, 401, 413, 415, 422, 500, 503]) },
  logoutAll: { response: responses(204, null, [400, 401, 413, 415, 422, 500, 503]) },
  sessions: { response: responses(200, sessionList, [401, 500, 503]) },
  revokeSession: { params: objectSchema({ id: uuid }),
    response: responses(204, null, [400, 401, 404, 413, 415, 422, 500, 503]) },
  reauthenticate: { body: objectSchema({ password }),
    response: responses(204, null, [400, 401, 413, 415, 429, 500, 503]) },
  getProfile: { response: responses(200, profile, [401, 500, 503]) },
  updateProfile: { body: { ...objectSchema({
    name: { ...text, description: 'Nombre recortado,1–120 puntos Unicode; no se permiten controles/sustitutos aislados.' },
    timezone: { ...text, description: 'Zona IANA válida en Intl y PostgreSQL, máximo100caracteres; no cambia moneda.' },
  }, []), minProperties: 1 }, response: responses(200, profile, [400, 401, 413, 415, 422, 500, 503]) },
  requestReset: { body: objectSchema({ email }),
    response: responses(202, accepted, [400, 413, 415, 422, 429, 500, 503]) },
  confirmReset: { body: objectSchema({ token: secretInput, new_password: password }),
    response: responses(204, null, [400, 413, 415, 422, 500, 503]) },
} satisfies Record<string, FastifySchema>;
export const authDocumentation: Record<keyof typeof authSchemas, RouteDocumentation> = {
  register: { operationId: 'registerUser', summary: 'Solicitar registro', access: 'public', tag: 'Autenticación',
    description: '202 idéntico para nuevo/existente; alta atómica usuario/perfil/preferencias, sin login automático.5/IP/h. No confirma correo real.' },
  login: { operationId: 'loginUser', summary: 'Iniciar sesión', access: 'public', tag: 'Autenticación',
    description: '401 genérico para credenciales inválidas/cuenta desconocida/inactiva.30/IP/15min y5 reservas/identificador/15min; éxito libera reservas. Access15min/refresh7d limitados por30d absolutos; Argon2id64MiB/t3/p1 y cola acotada.' },
  refresh: { operationId: 'refreshSession', summary: 'Rotar credenciales', access: 'public', tag: 'Autenticación',
    description: 'Se autentica con refresh_token del cuerpo, no con Bearer. Reutilización de generación usada revoca familia con COMMIT y devuelve401. Cliente debe serializar renovaciones; no extender fecha absoluta30d. Respuesta perdida puede exigir nuevo login.' },
  logout: { operationId: 'logoutSession', summary: 'Cerrar sesión actual', access: 'bearer', tag: 'Autenticación',
    description: 'Sin cuerpo. Revoca sesión y todos sus accesos. El cliente debe limpiar material sensible incluso ante error de red.' },
  logoutAll: { operationId: 'logoutAllSessions', summary: 'Cerrar todas las sesiones propias', access: 'bearer', tag: 'Autenticación',
    description: 'Sin cuerpo. Revocación de todas las sesiones del usuario autenticado, sin aceptar user_id arbitrario.' },
  sessions: { operationId: 'listSessions', summary: 'Listar sesiones propias activas', access: 'bearer', tag: 'Autenticación',
    description: 'Solo activas/no vencidas, orden created_at DESC/id DESC. No incluye tokens/hashes. Actualmente lista completa, next_cursor:null; no acepta parámetros de paginación ni filtros.' },
  revokeSession: { operationId: 'revokeSession', summary: 'Revocar sesión propia por ID', access: 'bearer', tag: 'Autenticación',
    description: 'Sin cuerpo. Sesión ajena/inexistente produce el mismo404. Requiere identidad Bearer y propiedad.' },
  reauthenticate: { operationId: 'reauthenticateUser', summary: 'Revalidar contraseña de sesión', access: 'bearer', tag: 'Autenticación',
    description: 'Marca timestamp del servidor tras revalidar hash bajo lock; ventana5min para futuras operaciones sensibles.30/IP/15min y cuota de fallos local por identidad. No implementa DELETE /me aún.' },
  getProfile: { operationId: 'getProfile', summary: 'Consultar perfil propio', access: 'bearer', tag: 'Perfil',
    description: 'Identidad derivada de sesión, moneda USD, sin contraseña/hashes/tokens ni datos de terceros.' },
  updateProfile: { operationId: 'updateProfile', summary: 'Editar nombre o zona propios', access: 'bearer', tag: 'Perfil',
    description: 'Al menos un campo, rechaza desconocidos/user_id/currency. Zona validada en runtime y PostgreSQL; no crea cuentas ni modifica finanzas.' },
  requestReset: { operationId: 'requestPasswordReset', summary: 'Solicitar recuperación local de pruebas', access: 'public', tag: 'Autenticación',
    description: '503 por defecto (antes de validar cuerpo). Solo local-test con SMTP TLS y destinatarios ficticios.test.202 uniforme conocido/desconocido/cuota3identificador/h;10/IP/h429. Cola32+1 no durable:202 no garantiza entrega y reinicio puede descartarla. Nueva solicitud procesada invalida enlace previo. No proveedor externo.' },
  confirmReset: { operationId: 'confirmPasswordReset', summary: 'Consumir enlace de recuperación', access: 'public', tag: 'Autenticación',
    description: '503 si recuperación deshabilitada. Token15min/uso único, usado/vencido/inválido produce422 genérico. Consumo+hashnuevo+revocación total en una transacción. No login automático. Formato enlaceHTTPSloopback/reset-password#token; pantalla/AppLinks Android pendientes fase6.' },
};
