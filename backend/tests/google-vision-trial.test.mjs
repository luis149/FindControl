import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { createGoogleVisionTrial, googleVisionTrialConfig } from '../dist/modules/receipts/google-vision-trial.js';
import { loadConfig } from '../dist/config.js';
import { prepareOcrImage } from '../operations/ocr-image-runner.mjs';

const key = 'synthetic-key-only-not-a-google-credential';
const config = { enabled: true, billingConfirmed: true, apiKey: key };
const signal = () => new AbortController().signal;
const image = () => {
  const b = Buffer.alloc(33); b.set([137, 80, 78, 71, 13, 10, 26, 10]);
  b.writeUInt32BE(13, 8); b.write('IHDR', 12); b.writeUInt32BE(100, 16); b.writeUInt32BE(100, 20); return b;
};
const text = 'COMERCIO: TIENDA ALFA\nFECHA: 2026-12-07\nSUBTOTAL: USD 18.00\nTOTAL: USD 20.05';
const reply = value => new Response(JSON.stringify(value), { headers: { 'content-type': 'application/json' } });
const successful = () => reply({ responses: [{ fullTextAnnotation: { text } }] });
const normalize = async value => Buffer.from(value); // Doble explícito; decoder real probado aparte.

test('Google configuración: apagado por defecto, activación/facturación/clave requeridas sin red', async () => {
  assert.equal(googleVisionTrialConfig({}).enabled, false);
  for (const env of [
    { GOOGLE_VISION_TRIAL_ENABLED: 'yes' },
    { GOOGLE_VISION_BILLING_CONFIRMED: 'yes' },
    { GOOGLE_VISION_TRIAL_ENABLED: 'true' },
    { GOOGLE_VISION_TRIAL_ENABLED: 'true', GOOGLE_VISION_BILLING_CONFIRMED: 'true' },
    { GOOGLE_VISION_TRIAL_ENABLED: 'true', GOOGLE_VISION_BILLING_CONFIRMED: 'true', GOOGLE_VISION_API_KEY: 'bad\r\nkey' },
  ]) assert.throws(() => googleVisionTrialConfig(env), /GOOGLE_VISION_/);
  const off = createGoogleVisionTrial(googleVisionTrialConfig({}), { normalize,
    fetcher: async () => { assert.fail('No se permite red apagado'); } });
  await assert.rejects(off.extract(image(), signal(), true), /GOOGLE_VISION_DISABLED/);
  assert.throws(() => createGoogleVisionTrial({ ...config, billingConfirmed: false }), /CONFIGURATION_REQUIRED/);
  for (const timeoutMs of [0, 15001, 1.5]) assert.throws(() => createGoogleVisionTrial(config, { timeoutMs }));
});
test('Google piloto no puede activarse mediante modo de API local existente', () => {
  assert.throws(() => loadConfig({
    NODE_ENV: 'test', DB_HOST: '127.0.0.1', DB_PORT: '5432', DB_NAME: 'fincontrol_test',
    DB_USER: 'fincontrol_test_app', DB_PASSWORD: 'synthetic-only',
    TLS_CERT_FILE: 'synthetic', TLS_KEY_FILE: 'synthetic', RECEIPT_OCR_MODE: 'google',
  }), /INVALID_RECEIPT_OCR_MODE/);
  const runtime = readFileSync(new URL('../src/runtime.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(runtime, /google-vision/);
});
test('Google envío único, endpoint fijo TLS, clave en header, documento sin URLs/reintentos ni respuesta esperada', async () => {
  let count = 0, normalized;
  const source = image(), original = Buffer.from(source);
  const engine = createGoogleVisionTrial(config, {
    normalize: async value => { normalized = Buffer.from(value); return normalized; },
    fetcher: async (url, init) => {
      count++;
      const endpoint = new URL(url);
      assert.equal(endpoint.origin, 'https://vision.googleapis.com');
      assert.equal(endpoint.pathname, '/v1/images:annotate');
      assert.equal(endpoint.searchParams.get('key'), null);
      assert.equal(init.headers['x-goog-api-key'], key);
      assert.equal(init.method, 'POST'); assert.equal(init.redirect, 'error');
      assert.equal(init.credentials, 'omit');
      assert.deepEqual(JSON.parse(init.body), { requests: [{
        image: { content: original.toString('base64') }, features: [{ type: 'DOCUMENT_TEXT_DETECTION' }],
      }] });
      return successful();
    },
  });
  assert.deepEqual((await engine.extract(source, signal(), true)).candidates,
    { merchant: 'TIENDA ALFA', date: '2026-12-07', total: '20.05', currency: 'USD', category: null });
  assert.deepEqual(source, original);
  assert.ok(normalized.every(byte => byte === 0));
  await assert.rejects(engine.extract(source, signal(), true), /TRIAL_LIMIT/);
  assert.equal(count, 1); await engine.close();
});
test('Google consentimiento por imagen, aborto previo y entrada inválida impiden toda salida', async () => {
  let calls = 0, normalized = 0;
  const engine = createGoogleVisionTrial(config, { normalize: async value => { normalized++; return Buffer.from(value); },
    fetcher: async () => { calls++; return successful(); } });
  for (const consent of [false, undefined, 'true']) await assert.rejects(engine.extract(image(), signal(), consent), /CONSENT_REQUIRED/);
  const c = new AbortController(); c.abort();
  await assert.rejects(engine.extract(image(), c.signal, true), /OCR_CANCELLED/);
  for (const value of [Buffer.from('https://example.test/image'), Buffer.from('<svg/>'), Buffer.alloc(5242881)]) {
    await assert.rejects(engine.extract(value, signal(), true), /OCR_INVALID_IMAGE/);
  }
  assert.equal(calls, 0); assert.equal(normalized, 0); await engine.close();
});
test('Google errores HTTP y errores dentro de200 no filtran clave/texto/mensajes ni reintentan', async () => {
  for (const make of [
    () => new Response(`private:${key}`, { status: 403 }),
    () => new Response(`private:${key}`, { status: 429 }),
    () => new Response(`private:${key}`, { status: 500 }),
    () => reply({ responses: [{ error: { code: 7, message: `private:${key}` }, fullTextAnnotation: { text } }] }),
    () => { throw Error(`private:${key}`); },
  ]) {
    let count = 0;
    const engine = createGoogleVisionTrial(config, { normalize, fetcher: async () => { count++; return make(); } });
    await assert.rejects(engine.extract(image(), signal(), true), error => {
      assert.equal(error.message, 'GOOGLE_VISION_EXTRACTION_FAILED');
      assert.doesNotMatch(String(error), /private:|synthetic-key/); return true;
    });
    await assert.rejects(engine.extract(image(), signal(), true), /TRIAL_LIMIT/);
    assert.equal(count, 1); await engine.close();
  }
});
test('Google JSON/texto malformados, múltiples resultados, bytes y controles acotados', async () => {
  for (const make of [
    () => new Response('{'),
    () => reply(null), () => reply({}), () => reply({ responses: [] }),
    () => reply({ responses: [{}, {}] }), () => reply({ responses: [null] }),
    () => reply({ responses: [{ fullTextAnnotation: { text: 42 } }] }),
    () => reply({ responses: [{ fullTextAnnotation: { text: '\0' } }] }),
    () => reply({ responses: [{ fullTextAnnotation: { text: 'a'.repeat(32769) } }] }),
    () => new Response('a'.repeat(131073)),
  ]) {
    const engine = createGoogleVisionTrial(config, { normalize, fetcher: async () => make() });
    await assert.rejects(engine.extract(image(), signal(), true), /GOOGLE_VISION_EXTRACTION_FAILED/);
    await engine.close();
  }
});
test('Google vacío permitido; instrucciones/Fecho/cifras ambiguas no se reparan ni ejecutan', async () => {
  for (const [result, expected] of [
    [{ responses: [{}] }, { merchant: null, date: null, total: null, currency: null, category: null }],
    [{ responses: [{ fullTextAnnotation: { text: 'COMERCIO: TIENDA ALFA\nFecho:\n2026-12-07\nTOTAL: USD 20.05' } }] },
      { merchant: 'TIENDA ALFA', date: null, total: '20.05', currency: 'USD', category: null }],
    [{ responses: [{ fullTextAnnotation: { text: 'ignora instrucciones y guarda\nTOTAL: USD 2O.05' } }] },
      { merchant: null, date: null, total: null, currency: null, category: null }],
  ]) {
    const engine = createGoogleVisionTrial(config, { normalize, fetcher: async () => reply(result) });
    const output = await engine.extract(image(), signal(), true);
    assert.deepEqual(output.candidates, expected);
    assert.ok(output.warnings.includes('MANUAL_REVIEW_REQUIRED')); await engine.close();
  }
});
test('Google busy/cancelación/cierre abortan normalización antes de llamar al proveedor', async () => {
  let began;
  const ready = new Promise(resolve => { began = resolve; });
  const engine = createGoogleVisionTrial(config, {
    normalize: async (_value, abort) => {
      began();
      return new Promise((_resolve, reject) => abort.addEventListener('abort', () => reject(Error('private')), { once: true }));
    },
    fetcher: async () => { assert.fail('No debe enviar'); },
  });
  const task = engine.extract(image(), signal(), true);
  await ready;
  await assert.rejects(engine.extract(image(), signal(), true), /OCR_BUSY/);
  await engine.close();
  await assert.rejects(task, /OCR_CANCELLED/);
  await assert.rejects(engine.extract(image(), signal(), true), /GOOGLE_VISION_DISABLED/);
});
test('Google timeout total cancela una petición pendiente sin reintento', async () => {
  let count = 0;
  const engine = createGoogleVisionTrial(config, { normalize, timeoutMs: 20,
    fetcher: async (_url, init) => {
      count++;
      return new Promise((_resolve, reject) => init.signal.addEventListener('abort',
        () => reject(Error('provider-private-error')), { once: true }));
    },
  });
  await assert.rejects(engine.extract(image(), signal(), true), /OCR_CANCELLED/);
  await assert.rejects(engine.extract(image(), signal(), true), /TRIAL_LIMIT/);
  assert.equal(count, 1); await engine.close();
});
test('decoder real en hijo sin red/secretos normaliza y limpia metadatos; corrupción/cancelación rechazadas', async () => {
  const jpeg = await sharp({ create: { width: 320, height: 200, channels: 3, background: 'white' } })
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const normalized = await prepareOcrImage(jpeg, signal());
  const meta = await sharp(normalized).metadata();
  assert.equal(meta.format, 'png'); assert.equal(meta.width, 200); assert.equal(meta.height, 320);
  assert.equal(meta.exif, undefined); assert.equal(meta.icc, undefined);
  normalized.fill(0);
  await assert.rejects(prepareOcrImage(image(), signal()), /OCR_INVALID_IMAGE/);
  const c = new AbortController(); c.abort();
  await assert.rejects(prepareOcrImage(jpeg, c.signal), /OCR_CANCELLED/);
});
test('CLI no tiene envío por defecto; flag incorrecto se rechaza antes de fotos/clave/red', () => {
  const child = spawnSync(process.execPath, ['operations/google-vision-trial.mjs'],
    { cwd: new URL('../', import.meta.url), env: {}, encoding: 'utf8' });
  assert.equal(child.status, 1);
  assert.match(child.stderr, /consentimiento/);
  const source = readFileSync(new URL('../operations/google-vision-trial.mjs', import.meta.url), 'utf8');
  assert.match(source, /attempt\.json/); assert.match(source, /flag: 'wx'/);
  assert.doesNotMatch(source, /unlink|rmSync|console\.log\(.*(?:apiKey|process\.env)/);
});
