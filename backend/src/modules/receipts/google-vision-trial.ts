import { ocrResult } from './contracts.js';
import { ocrImageHeader, parseOcrText } from './ocr-values.js';

export interface GoogleVisionTrialConfig {
  enabled: boolean;
  billingConfirmed: boolean;
  apiKey: string;
}
export function googleVisionTrialConfig(env: NodeJS.ProcessEnv): GoogleVisionTrialConfig {
  for (const name of ['GOOGLE_VISION_TRIAL_ENABLED', 'GOOGLE_VISION_BILLING_CONFIRMED']) {
    if (env[name] !== undefined && !['true', 'false'].includes(env[name])) throw Error('GOOGLE_VISION_INVALID_CONFIGURATION');
  }
  const config = {
    enabled: env['GOOGLE_VISION_TRIAL_ENABLED'] === 'true',
    billingConfirmed: env['GOOGLE_VISION_BILLING_CONFIRMED'] === 'true',
    apiKey: env['GOOGLE_VISION_API_KEY'] ?? '',
  };
  if (config.enabled && (!config.billingConfirmed || !/^[A-Za-z0-9_-]{20,200}$/.test(config.apiKey))) {
    throw Error('GOOGLE_VISION_CONFIGURATION_REQUIRED');
  }
  return config;
}
const endpoint = 'https://vision.googleapis.com/v1/images:annotate?fields=responses(fullTextAnnotation%2Ftext%2Cerror%2Fcode)';
const responseLimit = 128 * 1024; // Solo texto/código, sin cajas ni anotaciones extra.
type Normalize = (image: Uint8Array, signal: AbortSignal) => Promise<Buffer>;
async function isolatedNormalize(image: Uint8Array, signal: AbortSignal): Promise<Buffer> {
  const module: unknown = await import(new URL('../../../operations/ocr-image-runner.mjs', import.meta.url).href);
  if (!module || typeof module !== 'object' || !('prepareOcrImage' in module)
    || typeof module.prepareOcrImage !== 'function') throw Error('OCR_UNAVAILABLE');
  return (module.prepareOcrImage as Normalize)(image, signal);
}
async function responseText(response: Response): Promise<string> {
  if (!response.ok) { await response.body?.cancel(); throw Error('GOOGLE_VISION_REQUEST_FAILED'); }
  if (!response.body) throw Error('GOOGLE_VISION_INVALID_RESPONSE');
  const reader = response.body.getReader(), chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > responseLimit) throw Error('GOOGLE_VISION_RESPONSE_LIMIT');
      chunks.push(part.value);
    }
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || typeof value !== 'object' || !('responses' in value)
      || !Array.isArray(value.responses) || value.responses.length !== 1) throw Error('GOOGLE_VISION_INVALID_RESPONSE');
    const row: unknown = value.responses[0];
    if (!row || typeof row !== 'object') throw Error('GOOGLE_VISION_INVALID_RESPONSE');
    if ('error' in row) throw Error('GOOGLE_VISION_REQUEST_FAILED');
    if (!('fullTextAnnotation' in row)) return ''; // Ausencia de texto es resultado vacío.
    const annotation: unknown = row.fullTextAnnotation;
    if (!annotation || typeof annotation !== 'object' || !('text' in annotation)
      || typeof annotation.text !== 'string') throw Error('GOOGLE_VISION_INVALID_RESPONSE');
    return annotation.text;
  } finally {
    await reader.cancel().catch(() => {});
    for (const chunk of chunks) chunk.fill(0);
  }
}

/** Piloto de UNA solicitud por instancia, NO conectado a las rutas de la app.
 * Requiere activación, facturación confirmada y consentimiento por imagen.
 * Sin reintentos, URLs de imágenes, endpoints configurables ni logs privados.
 */
export function createGoogleVisionTrial(config: GoogleVisionTrialConfig,
  options: { fetcher?: typeof fetch; normalize?: Normalize; timeoutMs?: number } = {}) {
  const timeoutMs = options.timeoutMs ?? 15000;
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 15000) throw Error('GOOGLE_VISION_INVALID_CONFIGURATION');
  if (config.enabled && (!config.billingConfirmed || !/^[A-Za-z0-9_-]{20,200}$/.test(config.apiKey))) {
    throw Error('GOOGLE_VISION_CONFIGURATION_REQUIRED');
  }
  const fetcher = options.fetcher ?? fetch, normalize = options.normalize ?? isolatedNormalize;
  let closed = false, busy = false, sent = false, apiKey = config.apiKey;
  let active: AbortController | undefined, pending: Promise<unknown> | undefined;
  return {
    async extract(image: Uint8Array, signal: AbortSignal, consent: boolean) {
      if (!config.enabled || closed) throw Error('GOOGLE_VISION_DISABLED');
      if (consent !== true) throw Error('GOOGLE_VISION_CONSENT_REQUIRED');
      if (busy) throw Error('OCR_BUSY');
      if (sent) throw Error('GOOGLE_VISION_TRIAL_LIMIT');
      if (signal.aborted) throw Error('OCR_CANCELLED');
      ocrImageHeader(image);
      busy = true;
      const controller = new AbortController();
      active = controller;
      const combined = AbortSignal.any([signal, controller.signal]);
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      pending = (async () => {
        let normalized: Buffer | undefined;
        try {
          normalized = await normalize(image, combined);
          if (combined.aborted) throw Error('OCR_CANCELLED');
          ocrImageHeader(normalized);
          sent = true; // También consume el intento si falla proveedor/transporte.
          const response = await fetcher(endpoint, {
            method: 'POST', redirect: 'error', credentials: 'omit', signal: combined,
            headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
            body: JSON.stringify({ requests: [{
              image: { content: normalized.toString('base64') },
              features: [{ type: 'DOCUMENT_TEXT_DETECTION' }],
            }] }),
          });
          const text = await responseText(response);
          if (combined.aborted) throw Error('OCR_CANCELLED');
          return ocrResult(parseOcrText(text));
        } catch {
          // Nunca reflejar mensajes del proveedor, clave, texto o contenido.
          throw Error(combined.aborted ? 'OCR_CANCELLED' : 'GOOGLE_VISION_EXTRACTION_FAILED');
        } finally {
          normalized?.fill(0);
          clearTimeout(timer); busy = false; active = undefined;
        }
      })();
      return pending;
    },
    async close() {
      closed = true; apiKey = '';
      active?.abort();
      await pending?.catch(() => {});
    },
  };
}
