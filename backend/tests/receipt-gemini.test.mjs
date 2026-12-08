import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createGeminiReceiptOcr, prepareGeminiReceiptImage } from '../dist/modules/receipts/gemini-engine.js';
import { loadConfig } from '../dist/config.js';
import { createApp } from '../dist/app.js';
import { ApiError } from '../dist/shared/errors.js';
import { requireGeminiOcrTrial } from '../operations/gemini-ocr-trial.mjs';
import { openAiBudget } from '../dist/modules/assistant/budget.js';
import { mkdtemp, mkdir, unlink, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { requireMobileReceiptPermission, mobileReceiptBudgetLimit } from '../operations/start-gemini-receipt-mobile.mjs';

globalThis.fetch = async () => { throw Error('EXTERNAL_NETWORK_FORBIDDEN_IN_TEST'); };
const config = { apiKey: 'synthetic-unit-key-never-real', model: 'gemini-unit-test', dailyLimit: 3, maxOutputTokens: 600 };
const env = { NODE_ENV: 'test', DB_HOST: '127.0.0.1', DB_PORT: '5432', DB_NAME: 'fincontrol_test',
  DB_USER: 'fincontrol_test_app', DB_PASSWORD: 'synthetic', TLS_CERT_FILE: 'x', TLS_KEY_FILE: 'y' };
const image = await sharp({ create: { width: 100, height: 120, channels: 3, background: '#ffffff' } }).png().toBuffer();
const candidates = { merchant: 'COMERCIO FICTICIO', date: '2026-12-08', total: '20.05', currency: 'USD', category: null };
const response = (value = candidates) => new Response(JSON.stringify({ status: 'completed',
  steps: [{ type: 'thought', content: 'NOT_EXPOSED' }, { type: 'model_output', content: [{ type: 'text', text: JSON.stringify(value) }] }] }));
function fixture(t, overrides = {}) {
  const calls = [], normalized = [], counts = { reserved: 0, closed: 0 };
  const budget = { reserve: async () => { counts.reserved++; }, close: async () => { counts.closed++; } };
  const engine = createGeminiReceiptOcr(config, overrides.budget ?? budget, {
    prepare: async () => { const bytes = Buffer.from(image); normalized.push(bytes); return bytes; },
    fetcher: async (url, options) => { calls.push({ url, options }); return response(); },
    ...overrides,
  });
  t.after(() => engine.close());
  return { engine, calls, counts, normalized };
}
test('Gemini OCR apagado por defecto, requiere modelo/clave y no depende de activación del chat', () => {
  const keys = { GEMINI_API_KEY: config.apiKey, GEMINI_OCR_MODEL: config.model };
  assert.equal(loadConfig({ ...env, ...keys }).receiptGemini, undefined);
  const result = loadConfig({ ...env, ...keys, RECEIPT_OCR_MODE: 'gemini', AI_ENABLED: 'false' });
  assert.equal(result.receiptOcr, 'gemini'); assert.equal(result.assistant, undefined);
  assert.equal(result.receiptGemini.dailyLimit, 3);
  for (const bad of [{ GEMINI_API_KEY: '' }, { GEMINI_OCR_MODEL: '' }, { GEMINI_OCR_MODEL: 'https://x.test' },
    { OCR_GEMINI_DAILY_REQUEST_LIMIT: '0' }, { OCR_GEMINI_DAILY_REQUEST_LIMIT: '11' },
    { OCR_GEMINI_MAX_OUTPUT_TOKENS: '1201' }, { OCR_GEMINI_MAX_OUTPUT_TOKENS: 'NaN' }]) {
    assert.throws(() => loadConfig({ ...env, ...keys, RECEIPT_OCR_MODE: 'gemini', ...bad }), /INVALID_OCR_GEMINI_CONFIGURATION/);
  }
});
test('Gemini OCR REST fijo: imagen inline normalizada, sin herramientas/retención/reintentos/clave en URL', async t => {
  const f = fixture(t);
  const value = await f.engine.extract(image, new AbortController().signal);
  assert.deepEqual(value.candidates, candidates); assert.equal(f.counts.reserved, 1); assert.equal(f.calls.length, 1);
  const { url, options } = f.calls[0], body = JSON.parse(options.body);
  assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/interactions');
  assert.equal(options.headers['x-goog-api-key'], config.apiKey);
  assert.equal(options.redirect, 'error'); assert.equal(options.credentials, 'omit');
  assert.equal(body.store, false); assert.equal(body.stream, false); assert.equal(body.background, false);
  assert.equal(body.generation_config.tool_choice, 'none'); assert.equal(body.tools, undefined);
  assert.equal(body.input[1].mime_type, 'image/png'); assert.equal(body.input[1].data, image.toString('base64'));
  assert.match(body.system_instruction, /no confiable/); assert.match(body.system_instruction, /No calcules ni inventes/);
  assert.equal(f.normalized[0].every(n => n === 0), true);
  assert.doesNotMatch(JSON.stringify(value), /NOT_EXPOSED|synthetic-unit-key|reasoning/);
});
test('Gemini OCR rechaza decimales/fechas/categorías/HTML y campos extra en respuesta no confiable', async t => {
  for (const bad of [{ ...candidates, total: 20.05 }, { ...candidates, total: '-1.00' },
    { ...candidates, date: '2026-02-30' }, { ...candidates, category: 'guess' },
    { ...candidates, merchant: '<script>' }, { ...candidates, action: 'pay' },
    { ...candidates, currency: 'EUR' }, { ...candidates, total: null }, { ...candidates, merchant: 'x'.repeat(121) }]) {
    const f = fixture(t, { fetcher: async () => response(bad) });
    await assert.rejects(f.engine.extract(image, new AbortController().signal), /OCR_PROVIDER_FAILED/);
    assert.equal(f.counts.reserved, 1);
  }
});
test('Gemini OCR cancela, bloquea concurrencia y cierra cuota sin reintentar', async t => {
  let entered;
  const started = new Promise(resolve => { entered = resolve; });
  const f = fixture(t, { fetcher: (_url, options) => new Promise((_resolve, reject) => {
    entered(); options.signal.addEventListener('abort', () => reject(Error('PRIVATE_ERROR')), { once: true });
  }) });
  const controller = new AbortController(), pending = f.engine.extract(image, controller.signal);
  await started;
  await assert.rejects(f.engine.extract(image, new AbortController().signal), /OCR_BUSY/);
  controller.abort(); await assert.rejects(pending, /OCR_CANCELLED/);
  assert.equal(f.counts.reserved, 1);
  await f.engine.close(); assert.equal(f.engine.available, false);
  await assert.rejects(f.engine.extract(image, new AbortController().signal), /OCR_UNAVAILABLE/);
});
test('Gemini OCR limita tiempo, tamaño de respuesta, cuota y fallos externos sin exponer detalles', async t => {
  const timeout = fixture(t, { timeoutMs: 5, fetcher: (_url, options) => new Promise((_r, reject) => {
    options.signal.addEventListener('abort', () => reject(Error('secret')), { once: true });
  }) });
  await assert.rejects(timeout.engine.extract(image, new AbortController().signal), /OCR_CANCELLED/);
  for (const fetcher of [async () => new Response('private-provider-error', { status: 429 }),
    async () => new Response('x'.repeat(65537)), async () => new Response('{broken'),
    async () => new Response(JSON.stringify({ status: 'incomplete', steps: [] }))]) {
    const f = fixture(t, { fetcher });
    await assert.rejects(f.engine.extract(image, new AbortController().signal), /^Error: OCR_PROVIDER_FAILED$/);
    assert.equal(f.counts.reserved, 1);
  }
  const limited = fixture(t, { budget: { reserve: async () => { throw Error('AI_LIMIT_REACHED'); }, close: async () => {} } });
  await assert.rejects(limited.engine.extract(image, new AbortController().signal), /OCR_LIMIT_REACHED/);
  assert.equal(limited.calls.length, 0);
});
test('diagnóstico distingue HTTP/salida/red/cancelación/plazo sin mensajes o contenido privado', async t => {
  const cases = [
    { fetcher: async () => new Response('PRIVATE_REMOTE_BODY', { status: 429 }), reason: 'http_error', http: 429 },
    { fetcher: async () => new Response('PRIVATE_BROKEN_JSON'), reason: 'invalid_output', http: 200 },
    { fetcher: async () => { throw Error('PRIVATE_HOST_KEY'); }, reason: 'transport_failed' },
    { timeoutMs: 5, fetcher: (_url, options) => new Promise((_r, reject) => {
      options.signal.addEventListener('abort', () => reject(Error('PRIVATE_TIMEOUT')), { once: true });
    }), reason: 'deadline_exceeded' },
  ];
  for (const row of cases) {
    const entries = [], f = fixture(t, { ...row, diagnostic: value => entries.push(value) });
    await assert.rejects(f.engine.extract(image, new AbortController().signal));
    assert.equal(entries.length, 1); assert.equal(entries[0].reason, row.reason);
    assert.equal(entries[0].http_status, row.http);
    assert.doesNotMatch(JSON.stringify(entries), /PRIVATE|apiKey|candidates|merchant|base64/);
  }
  const entries = [], f = fixture(t, { prepare: async (_image, signal) => {
    controller.abort(); assert.equal(signal.aborted, true); throw Error('PRIVATE_CANCEL');
  }, diagnostic: value => entries.push(value) });
  const controller = new AbortController();
  await assert.rejects(f.engine.extract(image, controller.signal), /OCR_CANCELLED/);
  assert.equal(entries[0].reason, 'cancelled'); assert.equal(f.counts.reserved, 0);
});
test('Gemini OCR imagen inválida/cancelada/decoder fallido nunca toca proveedor o cuota', async t => {
  const f = fixture(t);
  await assert.rejects(f.engine.extract(Buffer.from('not-an-image'), new AbortController().signal), /OCR_INVALID_IMAGE/);
  const controller = new AbortController(); controller.abort();
  await assert.rejects(f.engine.extract(image, controller.signal), /OCR_CANCELLED/);
  const decoder = fixture(t, { prepare: async () => { throw Error('PRIVATE_PATH'); } });
  await assert.rejects(decoder.engine.extract(image, new AbortController().signal), /OCR_PROVIDER_FAILED/);
  assert.equal(f.counts.reserved + decoder.counts.reserved, 0); assert.equal(f.calls.length + decoder.calls.length, 0);
});
test('ensayo real exige flag literal y no acepta argumentos de archivos privados', () => {
  for (const args of [[], ['yes'], ['--confirm-one-synthetic-image-to-google-with-quota', 'personal.jpg']]) {
    assert.throws(() => requireGeminiOcrTrial(args), /EXPLICIT_GOOGLE_IMAGE_AND_QUOTA_PERMISSION_REQUIRED/);
  }
  assert.doesNotThrow(() => requireGeminiOcrTrial(['--confirm-one-synthetic-image-to-google-with-quota']));
});
test('sesión móvil exige permisoDEC129 independiente, sin iniciar al importar', () => {
  for (const args of [[], ['--confirm-one-synthetic-image-to-google-with-quota'],
    ['--confirm-dec129-one-synthetic-mobile-image', 'extra']]) {
    assert.throws(() => requireMobileReceiptPermission(args), /EXPLICIT_PERMISSION_REQUIRED/);
  }
  assert.doesNotThrow(() => requireMobileReceiptPermission(['--confirm-dec129-one-synthetic-mobile-image']));
  assert.equal(requireMobileReceiptPermission(['--confirm-dec131-one-synthetic-mobile-image']), '131');
});
test('DEC135 habilita solo el cuarto intento global con permiso propio, sin ampliar permisos anteriores', () => {
  assert.equal(requireMobileReceiptPermission(['--confirm-dec135-one-synthetic-mobile-image']), '135');
  assert.equal(mobileReceiptBudgetLimit('135'), 4);
  assert.equal(mobileReceiptBudgetLimit('129'), 3);
  assert.equal(mobileReceiptBudgetLimit('131'), 3);
  assert.throws(() => mobileReceiptBudgetLimit('unapproved'), /EXPLICIT_PERMISSION_REQUIRED/);
  assert.throws(() => requireMobileReceiptPermission(['--confirm-dec135-one-synthetic-mobile-image', '--extra']), /EXPLICIT_PERMISSION_REQUIRED/);
});
test('API restringida rechaza B y anónimo antes de disponibilidad o proveedor, permite A', async t => {
  const allowed = '11111111-1111-4111-8111-111111111111', other = '22222222-2222-4222-8222-222222222222';
  const f = fixture(t);
  const app = await createApp({ origins: [], receiptOcr: f.engine, receiptAllowedUserId: allowed,
    database: { ready: async () => true, close: async () => {} },
    auth: { close: async () => {}, authenticate: async header => {
      if (!['Bearer A', 'Bearer B'].includes(header)) throw new ApiError(401, 'UNAUTHENTICATED', 'Sesión requerida');
      return { userId: header === 'Bearer A' ? allowed : other, sessionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' };
    } } });
  t.after(() => app.close());
  for (const [token, expected] of [['B', 403], ['', 401]]) {
    const headers = token ? { authorization: `Bearer ${token}` } : {};
    assert.equal((await app.inject({ url: '/v1/receipts/ocr', headers })).statusCode, expected);
    assert.equal((await app.inject({ method: 'POST', url: '/v1/receipts/extract', headers,
      payload: { consent: true, provider_consent: 'google-gemini', mime: 'image/png', data: image.toString('base64') } })).statusCode, expected);
  }
  assert.equal((await app.inject({ url: '/v1/receipts/ocr', headers: { authorization: 'Bearer A' } })).statusCode, 200);
  assert.equal(f.calls.length, 0); assert.equal(f.counts.reserved, 0);
});
test('cuota OCR persistente e independiente del chat; reiniciar motor no repone intentos', async () => {
  await mkdir('storage', { recursive: true });
  const root = await mkdtemp('storage/unit-gemini-ocr-'), ocrPath = join(root, 'ocr'), chatPath = join(root, 'chat');
  let ocr, chat;
  try {
    ocr = await openAiBudget(ocrPath, 1); chat = await openAiBudget(chatPath, 1);
    await ocr.reserve(); await assert.rejects(ocr.reserve(), /AI_LIMIT_REACHED/);
    await chat.reserve();
    await ocr.close(); ocr = await openAiBudget(ocrPath, 1);
    await assert.rejects(ocr.reserve(), /AI_LIMIT_REACHED/);
  } finally {
    await ocr?.close(); await chat?.close();
    for (const path of [ocrPath, chatPath]) { await unlink(join(path, 'daily.json')); await rmdir(path); }
    await rmdir(root); // Solo fixtures de esta prueba, nunca carpetas de cuotas operativas.
  }
});
test('decoder aislado real elimina EXIF y limita dimensiones antes de Gemini, sin red', async () => {
  const input = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: '#ffffff' } })
    .withMetadata({ exif: { IFD0: { Artist: 'SYNTHETIC_PRIVATE_METADATA' } } }).jpeg().toBuffer();
  const output = await prepareGeminiReceiptImage(input, new AbortController().signal);
  try {
    const metadata = await sharp(output).metadata();
    assert.equal(metadata.format, 'png'); assert.equal(metadata.width, 2048);
    assert.equal(metadata.exif, undefined); assert.equal(metadata.icc, undefined);
  } finally { input.fill(0); output.fill(0); }
});
test('API Gemini exige consentimiento específico incluso si cliente viejo tiene consent=true; cuotas y auth intactas', async t => {
  const f = fixture(t);
  const app = await createApp({ origins: [], receiptOcr: f.engine,
    database: { ready: async () => true, close: async () => {} },
    auth: { close: async () => {}, authenticate: async header => {
      if (header !== 'Bearer synthetic-A') throw new ApiError(401, 'UNAUTHENTICATED', 'Sesión requerida');
      return { userId: '11111111-1111-4111-8111-111111111111', sessionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' };
    } } });
  t.after(() => app.close());
  const headers = { authorization: 'Bearer synthetic-A' }, payload = { consent: true, mime: 'image/png', data: image.toString('base64') };
  const status = await app.inject({ url: '/v1/receipts/ocr', headers });
  assert.equal(status.json().data.provider, 'google-gemini');
  assert.equal((await app.inject({ method: 'POST', url: '/v1/receipts/extract', payload })).statusCode, 401);
  const denied = await app.inject({ method: 'POST', url: '/v1/receipts/extract', headers, payload });
  assert.equal(denied.statusCode, 422); assert.equal(f.counts.reserved, 0);
  const success = await app.inject({ method: 'POST', url: '/v1/receipts/extract', headers, payload: { ...payload, provider_consent: 'google-gemini' } });
  assert.equal(success.statusCode, 200); assert.equal(success.json().data.saved, false);
  assert.deepEqual(success.json().data.candidates, candidates); assert.equal(f.counts.reserved, 1);
});
