import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { AuthService } from '../../auth/service.js';
import type { AuthIdentity } from '../../auth/repository.js';
import { ApiError } from '../../shared/errors.js';
import { envelope, objectSchema, responses, type RouteDocumentation } from '../../shared/api-schema.js';
import { OCR_MAX_BYTES, ocrImageHeader } from './ocr-values.js';
import { ocrResult, ocrWarnings, type ReceiptOcrEngine } from './contracts.js';

const maxBase64 = Math.ceil(OCR_MAX_BYTES / 3) * 4;
const errors = [400, 401, 403, 413, 415, 422, 429, 500, 503];
const candidates = objectSchema({
  merchant: { type: ['string', 'null'], maxLength: 120 },
  date: { type: ['string', 'null'], pattern: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' },
  total: { type: ['string', 'null'], pattern: '^[0-9]{1,12}\\.[0-9]{2}$' },
  currency: { type: ['string', 'null'], enum: ['USD', null] }, category: { type: 'null' },
});
const documentation = (extract: boolean): RouteDocumentation => ({
  operationId: extract ? 'receipts_extract' : 'receipts_ocr_status',
  summary: extract ? 'Extraer candidatos de una imagen sin crear gasto' : 'Consultar disponibilidad y proveedor de lectura',
  description: 'Sesión obligatoria. OCR apagado por defecto. JPEG/PNG hasta5MiB/12MP/6000px. Consentimiento literal por petición para PC; Gemini requiere además provider_consent=google-gemini antes de enviar píxeles normalizados a Google. Sin rutas/URLs, persistencia propia ni mutaciones financieras. Un trabajo global, cuotas IP/usuario, cuota diaria persistente separada para Gemini, timeout y reautenticación. Confirmar revisión no guarda un gasto.',
  access: 'bearer', tag: 'Facturas',
});
export function registerReceiptRoutes(app: FastifyInstance, auth: AuthService, engine: ReceiptOcrEngine,
  allowedUserId?: string): void {
  const identities = new WeakMap<FastifyRequest, AuthIdentity>();
  const reserved = new WeakSet<FastifyRequest>();
  const running = new WeakSet<FastifyRequest>();
  const quotas = new Map<string, { until: number; count: number }>();
  let busy = false;
  const authenticate = async (request: FastifyRequest) => {
    const identity = await auth.authenticate(request.headers.authorization);
    if (allowedUserId !== undefined && identity.userId !== allowedUserId) {
      throw new ApiError(403, 'OCR_REVIEW_RESTRICTED', 'Esta prueba de lectura está limitada a la cuenta de pruebas autorizada.');
    }
    identities.set(request, identity);
  };
  const release = (request: FastifyRequest) => { if (reserved.delete(request)) busy = false; };
  app.get('/v1/receipts/ocr', { onRequest: authenticate,
    schema: { querystring: objectSchema({}), response: responses(200, envelope(objectSchema({
      available: { type: 'boolean' }, max_bytes: { type: 'integer', const: OCR_MAX_BYTES },
      provider: { type: 'string', enum: ['local', 'google-gemini'] },
    }, ['available', 'max_bytes'])), errors) }, config: { rateLimit: { max: 30, timeWindow: 60000 }, documentation: documentation(false) },
  }, request => {
    if (request.body !== undefined || Number(request.headers['content-length'] ?? 0) > 0 || request.headers['transfer-encoding']) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'La consulta no admite cuerpo.');
    }
    return { data: { available: engine.available, max_bytes: OCR_MAX_BYTES,
      ...(engine.provider ? { provider: engine.provider } : {}) } };
  });
  app.post<{ Body: { consent: true; mime: string; data: string; provider_consent?: 'google-gemini' } }>('/v1/receipts/extract', {
    bodyLimit: maxBase64 + 512,
    config: { rateLimit: { max: 10, timeWindow: 60000 }, documentation: documentation(true) },
    onRequest: async request => {
      await authenticate(request);
      if (!engine.available) throw new ApiError(503, 'OCR_UNAVAILABLE', 'Lectura de facturas no disponible.');
      if (busy) throw new ApiError(429, 'OCR_BUSY', 'Otra imagen se está procesando.');
      const now = Date.now(), user = identities.get(request)!.userId;
      for (const [key, value] of quotas) if (value.until <= now) quotas.delete(key);
      if (!quotas.has(user) && quotas.size >= 1000) throw new ApiError(503, 'OCR_UNAVAILABLE', 'Lectura de facturas no disponible.');
      const quota = quotas.get(user) ?? { until: now + 60000, count: 0 };
      if (quota.count >= 5) throw new ApiError(429, 'RATE_LIMITED', 'Espera antes de volver a intentar.');
      quota.count++; quotas.set(user, quota);
      busy = true; reserved.add(request); // Reservar ANTES de leer JSON grande.
    },
    onError: (request, _reply, _error, done) => { release(request); done(); },
    onResponse: (request, _reply, done) => { release(request); done(); },
    onRequestAbort: (request, done) => { if (!running.has(request)) release(request); done(); },
    onTimeout: (request, _reply, done) => { if (!running.has(request)) release(request); done(); },
    schema: { querystring: objectSchema({}), body: objectSchema({
      consent: { type: 'boolean', const: true }, mime: { type: 'string', enum: ['image/jpeg', 'image/png'] },
      data: { type: 'string', minLength: 4, maxLength: maxBase64 },
      provider_consent: { type: 'string', const: 'google-gemini' },
    }, ['consent', 'mime', 'data']), response: responses(200, envelope(objectSchema({
      candidates, warnings: { type: 'array', maxItems: 3, items: { type: 'string', enum: ocrWarnings } },
      saved: { type: 'boolean', const: false },
    })), errors) },
  }, async (request, reply) => {
    if ((engine.provider === 'google-gemini') !== (request.body.provider_consent === 'google-gemini')) {
      request.body.data = '';
      throw new ApiError(422, 'OCR_CONSENT_REQUIRED', 'Comprueba el proveedor y autoriza el envío de esta imagen antes de leerla.');
    }
    const { data, mime } = request.body;
    // Recorrido lineal: evitar regex cuantificada sobre hasta7MiB de base64.
    let padding = 0, valid = data.length % 4 === 0;
    for (let index = 0; valid && index < data.length; index++) {
      const code = data.charCodeAt(index);
      if (code === 61) { padding++; valid = padding <= 2 && index >= data.length - 2; }
      else valid = padding === 0 && (code >= 65 && code <= 90 || code >= 97 && code <= 122
        || code >= 48 && code <= 57 || code === 43 || code === 47);
    }
    if (!valid) throw new ApiError(422, 'INVALID_IMAGE', 'Imagen no válida.');
    const bytes = Buffer.from(data, 'base64');
    let previousSocketTimeout: number | undefined;
    const controller = new AbortController();
    const cancel = () => controller.abort();
    const disconnected = () => { if (!reply.raw.writableFinished) cancel(); };
    request.raw.once('aborted', cancel); reply.raw.once('close', disconnected);
    running.add(request);
    if (request.raw.aborted || reply.raw.destroyed) cancel();
    try {
      let header;
      try {
        header = ocrImageHeader(bytes);
        if (header.mime !== mime || bytes.toString('base64') !== data) throw Error('INVALID');
      } catch { throw new ApiError(422, 'INVALID_IMAGE', 'Revisa formato, tamaño y dimensiones.'); }
      // El cuerpo ya está validado/acotado. La espera del proveedor puede superar
      // el idle global de10s; conservar deadline del motor/cliente y restaurar al salir.
      if (typeof request.raw.socket.setTimeout === 'function') {
        previousSocketTimeout = request.raw.socket.timeout ?? app.initialConfig.connectionTimeout;
        request.raw.socket.setTimeout(35000);
      }
      let value;
      try { value = ocrResult(await engine.extract(bytes, controller.signal)); }
      catch (error) {
        if (error instanceof Error && error.message === 'OCR_BUSY') throw new ApiError(429, 'OCR_BUSY', 'Otra imagen se está procesando.');
        if (error instanceof Error && error.message === 'OCR_LIMIT_REACHED') throw new ApiError(429, 'OCR_LIMIT_REACHED', 'Se alcanzó el límite de lecturas. No se reintentó el envío.');
        throw new ApiError(503, 'OCR_EXTRACTION_FAILED', 'No se pudo leer la imagen. Puedes volver a intentarlo manualmente.');
      }
      const checked = await auth.authenticate(request.headers.authorization);
      const original = identities.get(request)!;
      if (checked.userId !== original.userId || checked.sessionId !== original.sessionId) throw new ApiError(401, 'UNAUTHENTICATED', 'Se requiere una sesión válida.');
      if (controller.signal.aborted) throw new ApiError(503, 'OCR_CANCELLED', 'Lectura cancelada.');
      return { data: { ...value, saved: false } };
    } finally {
      if (previousSocketTimeout !== undefined && !request.raw.socket.destroyed) {
        request.raw.socket.setTimeout(previousSocketTimeout);
      }
      bytes.fill(0); request.body.data = ''; // Reducir retención; no prometer borrado seguro de strings.
      request.raw.off('aborted', cancel); reply.raw.off('close', disconnected);
      running.delete(request); release(request);
    }
  });
}
