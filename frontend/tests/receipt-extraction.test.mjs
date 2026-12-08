import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ReceiptExtraction } from '../dist/tests/receipt-extraction.js';
import { ApiClient } from '../dist/tests/api-client.js';
import { ReceiptPreview } from '../dist/tests/receipt-preview.js';

const category = { id: '11111111-1111-4111-8111-111111111111', name: 'Educación', type: 'expense', active: true, is_global: false };
const jpeg = () => new Blob([new Uint8Array([255, 216, 255, 192, 0, 8, 8, 0, 120, 0, 100, 1])], { type: 'image/jpeg' });
const extracted = () => ({ data: { candidates: { merchant: 'FICTICIO', date: '2026-12-04', total: '20.05', currency: 'USD', category: null },
  warnings: ['MANUAL_REVIEW_REQUIRED', 'CATEGORY_REQUIRED'], saved: false } });
function fixture(extract = async () => extracted()) {
  const calls = [], session = { active: true, version: 1,
    request: async (path, method, body, options) => { calls.push({ path, method, body, options }); return path === '/receipts/ocr' ? { data: { available: true, max_bytes: 5 * 1024 * 1024 } } : extract(); },
    profile: async () => ({ name: 'Ficticio', email: 'f@example.test', timezone: 'America/Guayaquil' }) };
  return { flow: new ReceiptExtraction(session, async () => [category]), session, calls };
}
function geminiTrial(extract = async () => extracted()) {
  const f = fixture(), state = { used: false, statusFails: false, readyAfterUse: false };
  f.session.request = async (path, method, body, options) => {
    f.calls.push({ path, method, body, options });
    if (path === '/receipts/ocr') {
      if (state.statusFails) throw Error('SYNTHETIC_STATUS_FAILURE');
      return { data: { available: !state.used || state.readyAfterUse, max_bytes: 5242880, provider: 'google-gemini' } };
    }
    state.used = true;
    return extract(state);
  };
  return { ...f, state };
}
test('autorización exige imagen y comprobación válida; un intento agotado explica el bloqueo sin rearmar', async () => {
  const f = geminiTrial();
  f.flow.setConsent(true); assert.equal(f.flow.consent, false);
  assert.equal(f.flow.canAuthorize, false); assert.match(f.flow.consentHint, /Comprobar lectura/);
  await f.flow.check(); assert.equal(f.flow.canAuthorize, false);
  f.flow.setImage(jpeg()); f.flow.setConsent(true); assert.equal(f.flow.consent, false);
  await f.flow.check(); assert.equal(f.flow.canAuthorize, true);
  f.flow.setConsent(true); await f.flow.extract();
  assert.equal(f.flow.stage, 'review'); assert.equal(f.flow.available, false);
  assert.equal(f.flow.canAuthorize, false); assert.equal(f.flow.consent, false);
  assert.match(f.flow.consentHint, /Intento de prueba utilizado o plazo terminado/);
  assert.equal(f.flow.fields.total, '20.05');
  f.flow.setConsent(true); await f.flow.extract();
  f.flow.cancel(); f.flow.setConsent(true); await f.flow.extract();
  assert.equal(f.flow.consent, false); assert.match(f.flow.consentHint, /nueva prueba autorizada/);
  assert.equal(f.calls.filter(call => call.method === 'POST').length, 1);
  assert.ok(f.calls.filter(call => call.path === '/receipts/ocr').every(call => call.method === 'GET' && call.body === undefined));
  f.flow.dispose();
});
test('lectura vacía conserva su aviso y campos vacíos junto al motivo de autorización bloqueada', async () => {
  const f = geminiTrial(async () => ({ data: { ...extracted().data,
    candidates: { merchant: null, date: null, total: null, currency: null, category: null } } }));
  f.flow.setImage(jpeg()); await f.flow.check(); f.flow.setConsent(true); await f.flow.extract();
  assert.equal(f.flow.stage, 'review'); assert.equal(f.flow.fields.total, '');
  assert.match(f.flow.notice, /sin campos reconocibles/); assert.match(f.flow.consentHint, /Intento de prueba utilizado/);
  assert.equal(f.calls.filter(call => call.method === 'POST').length, 1); f.flow.dispose();
});
test('fallo de extracción conserva el error y vuelve a consultar solo estado, sin otro POST', async () => {
  const f = geminiTrial(async () => { throw Error('PRIVATE_PROVIDER_FAILURE'); });
  f.flow.setImage(jpeg()); await f.flow.check(); f.flow.setConsent(true); await f.flow.extract();
  assert.equal(f.flow.stage, 'error'); assert.match(f.flow.error, /No se pudo completar/);
  assert.doesNotMatch(f.flow.error, /PRIVATE/); assert.match(f.flow.consentHint, /Intento de prueba utilizado/);
  assert.equal(f.calls.filter(call => call.method === 'GET').length, 2);
  assert.equal(f.calls.filter(call => call.method === 'POST').length, 1); f.flow.dispose();
});
test('comprobación fallida tras extracción bloquea consentimiento sin perder campos; reconsulta manual conserva revisión', async () => {
  const f = geminiTrial(async state => { state.statusFails = true; return extracted(); });
  f.flow.setImage(jpeg()); await f.flow.check(); f.flow.setConsent(true); await f.flow.extract();
  assert.equal(f.flow.stage, 'review'); assert.equal(f.flow.fields.total, '20.05');
  assert.equal(f.flow.canAuthorize, false); assert.match(f.flow.consentHint, /No se pudo comprobar/);
  f.flow.setConsent(true); assert.equal(f.flow.consent, false);
  f.state.statusFails = false; const notice = f.flow.notice;
  await f.flow.check();
  assert.equal(f.flow.stage, 'review'); assert.equal(f.flow.fields.total, '20.05');
  assert.equal(f.flow.notice, notice); assert.match(f.flow.consentHint, /Intento de prueba utilizado/);
  assert.equal(f.calls.filter(call => call.method === 'POST').length, 1); f.flow.dispose();
});
test('comprobar disponibilidad con borrador confirmado no borra campos ni confirma consentimiento', async () => {
  const f = geminiTrial();
  f.flow.setImage(jpeg()); await f.flow.check(); f.flow.setConsent(true); await f.flow.extract();
  f.flow.edit('time', '12:30'); f.flow.edit('category_id', category.id); f.flow.setReviewed(true); f.flow.prepare();
  const draft = f.flow.draft; assert.ok(draft);
  await f.flow.check();
  assert.equal(f.flow.stage, 'confirmed'); assert.equal(f.flow.draft, draft);
  assert.equal(f.flow.fields.total, '20.05'); assert.equal(f.flow.consent, false);
  assert.equal(f.calls.filter(call => call.method === 'POST').length, 1); f.flow.dispose();
});
test('cancelación/fondo/destrucción/cambio de sesión abortan la reconsulta de estado y descartan disponibilidad tardía', async () => {
  for (const action of ['cancel', 'clear', 'dispose', 'session']) {
    const f = geminiTrial(), request = f.session.request;
    let complete, entered, statusOptions;
    const started = new Promise(resolve => { entered = resolve; });
    f.session.request = async (path, ...args) => {
      if (path === '/receipts/ocr' && f.state.used) {
        statusOptions = args[2]; entered();
        return new Promise(resolve => { complete = resolve; });
      }
      return request(path, ...args);
    };
    f.flow.setImage(jpeg()); await f.flow.check(); f.flow.setConsent(true);
    const pending = f.flow.extract(); await started;
    assert.equal(f.flow.busy, true); assert.equal(f.flow.canAuthorize, false);
    assert.match(f.flow.consentHint, /No se está enviando otra imagen/);
    if (action === 'session') { f.session.version++; f.flow.validateSession(); } else f.flow[action]();
    assert.equal(statusOptions.signal.aborted, true);
    complete({ data: { available: true, max_bytes: 5242880, provider: 'google-gemini' } }); await pending;
    assert.equal(f.flow.stage, 'idle'); assert.equal(f.flow.available, false); assert.equal(f.flow.consent, false);
    assert.equal(f.flow.fields.total, ''); f.flow.dispose();
  }
});
test('reconsulta de disponibilidad vence a los cinco segundos sin reenviar imagen ni perder campos', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = geminiTrial(), request = f.session.request;
  let entered;
  const started = new Promise(resolve => { entered = resolve; });
  f.session.request = async (path, ...args) => {
    if (path === '/receipts/ocr' && f.state.used) {
      entered();
      return new Promise((_resolve, reject) => args[2].signal.addEventListener('abort',
        () => reject(Error('SYNTHETIC_STATUS_TIMEOUT')), { once: true }));
    }
    return request(path, ...args);
  };
  f.flow.setImage(jpeg()); await f.flow.check(); f.flow.setConsent(true);
  const pending = f.flow.extract(); await started; t.mock.timers.tick(5000); await pending;
  assert.equal(f.flow.stage, 'review'); assert.equal(f.flow.fields.total, '20.05');
  assert.equal(f.flow.busy, false); assert.equal(f.flow.canAuthorize, false);
  assert.match(f.flow.consentHint, /No se pudo comprobar/);
  assert.equal(f.calls.filter(call => call.method === 'POST').length, 1); f.flow.dispose();
});
test('servidor que mantiene lecturas disponibles permite autorización nueva, nunca consentimiento automático', async () => {
  const f = geminiTrial(); f.state.readyAfterUse = true;
  f.flow.setImage(jpeg()); await f.flow.check(); f.flow.setConsent(true); await f.flow.extract();
  assert.equal(f.flow.canAuthorize, true); assert.equal(f.flow.consent, false);
  await f.flow.extract(); assert.equal(f.calls.filter(call => call.method === 'POST').length, 1);
  f.flow.setConsent(true); await f.flow.extract();
  assert.equal(f.calls.filter(call => call.method === 'POST').length, 2);
  assert.equal(f.flow.consent, false); f.flow.dispose();
});
test('OCR real exige imagen normalizada, disponibilidad y consentimiento separado literal antes de subir', async () => {
  const f = fixture(); await f.flow.extract(); assert.equal(f.calls.length, 0);
  f.flow.setImage(jpeg()); await f.flow.check(); await f.flow.extract(); assert.equal(f.calls.length, 1);
  f.flow.setConsent('true'); await f.flow.extract(); assert.equal(f.calls.length, 1);
  f.flow.setConsent(true); await f.flow.extract();
  assert.equal(f.flow.stage, 'review'); assert.equal(f.calls[1].path, '/receipts/extract');
  assert.equal(f.calls[1].body.consent, true); assert.equal(f.calls[1].body.mime, 'image/jpeg');
  assert.ok(f.calls[1].options.signal instanceof AbortSignal); assert.equal(f.flow.consent, false);
  assert.equal(f.flow.fields.time, ''); assert.equal(f.flow.fields.category_id, ''); f.flow.dispose();
});
test('Gemini OCR informa proveedor y envía consentimiento Google solo tras autorización; comprobar otra vez lo revoca', async () => {
  const f = fixture();
  const request = f.session.request;
  f.session.request = async (path, ...args) => path === '/receipts/ocr'
    ? { data: { available: true, max_bytes: 5242880, provider: 'google-gemini' } } : request(path, ...args);
  f.flow.setImage(jpeg()); await f.flow.check();
  assert.equal(f.flow.provider, 'google-gemini'); assert.match(f.flow.notice, /Google Gemini/);
  await f.flow.extract(); assert.equal(f.calls.length, 0);
  f.flow.setConsent(true); await f.flow.check(); assert.equal(f.flow.consent, false);
  f.flow.setConsent(true); await f.flow.extract();
  assert.equal(f.calls[0].body.provider_consent, 'google-gemini'); assert.equal(f.flow.stage, 'review');
  f.flow.cancel(); assert.equal(f.flow.provider, 'google-gemini');
  assert.equal(f.flow.consent, false); f.flow.dispose();
});
test('proveedor desconocido o cambio de disponibilidad impide envío y borra consentimiento anterior', async () => {
  const f = fixture(); f.flow.setImage(jpeg()); await f.flow.check(); f.flow.setConsent(true);
  f.session.request = async () => ({ data: { available: true, max_bytes: 5242880, provider: 'unknown' } });
  await f.flow.check(); await f.flow.extract();
  assert.equal(f.flow.available, false); assert.equal(f.flow.consent, false); assert.equal(f.flow.stage, 'error');
  assert.equal(f.calls.length, 1); f.flow.dispose();
});
test('Gemini sin disponibilidad no se presenta como OCR local desactivado ni autoriza reintentos', async () => {
  const f = fixture();
  f.session.request = async () => ({ data: { available: false, max_bytes: 5242880, provider: 'google-gemini' } });
  f.flow.setImage(jpeg()); await f.flow.check(); f.flow.setConsent(true); await f.flow.extract();
  assert.equal(f.flow.available, false); assert.equal(f.flow.stage, 'idle');
  assert.match(f.flow.notice, /intento puede haberse consumido/);
  assert.doesNotMatch(f.flow.notice, /OCR desactivado/);
  assert.equal(f.calls.length, 0); f.flow.dispose();
});
test('campos editables/confirma revisión produce borrador inmutable NO GUARDADO, editar invalida y jamás escribe movimientos', async () => {
  const f = fixture(); f.flow.setImage(jpeg()); await f.flow.check(); f.flow.setConsent(true); await f.flow.extract();
  f.flow.prepare(); assert.equal(f.flow.draft, undefined);
  f.flow.setReviewed(true); f.flow.prepare(); assert.equal(f.flow.draft, undefined); assert.match(f.flow.error, /Completa/);
  f.flow.edit('time', '12:30'); f.flow.edit('category_id', category.id);
  f.flow.edit('total', '21,15'); f.flow.setReviewed(true); f.flow.prepare();
  assert.equal(f.flow.stage, 'confirmed'); assert.equal(f.flow.draft.amount, '21.15'); assert.equal(Object.isFrozen(f.flow.draft), true);
  assert.match(f.flow.notice, /NO GUARDADO/); assert.ok(f.calls.every(c => c.path.startsWith('/receipts/')));
  f.flow.edit('merchant', 'CORREGIDO'); assert.equal(f.flow.draft, undefined); assert.equal(f.flow.reviewed, false); f.flow.dispose();
});
test('cancelación/fondo/destrucción/cambio de sesión descartan respuesta tardía y abortan envío sin reintento', async () => {
  for (const action of ['clear', 'dispose', 'session']) {
    let complete, entered;
    const started = new Promise(resolve => { entered = resolve; });
    const f = fixture(() => new Promise(resolve => { complete = resolve; entered(); }));
    f.flow.setImage(jpeg()); await f.flow.check(); f.flow.setConsent(true);
    const pending = f.flow.extract(); await started;
    if (action === 'session') { f.session.version++; f.flow.validateSession(); } else f.flow[action]();
    assert.equal(f.calls[1].options.signal.aborted, true);
    complete(extracted()); await pending;
    assert.equal(f.flow.stage, 'idle'); assert.equal(f.flow.fields.merchant, ''); assert.equal(f.flow.draft, undefined);
    assert.equal(f.calls.length, 2); f.flow.dispose();
  }
});
test('salida malformada o savedtrue se rechaza; transferencia no permite preparar gasto', async () => {
  for (const value of [{ data: { ...extracted().data, saved: true } },
    { data: { ...extracted().data, warnings: ['UNTRUSTED_INSTRUCTION'] } },
    { data: { ...extracted().data, candidates: { ...extracted().data.candidates, extra: 'PRIVATE' } } }]) {
    const f = fixture(async () => value); f.flow.setImage(jpeg()); await f.flow.check(); f.flow.setConsent(true); await f.flow.extract();
    assert.equal(f.flow.stage, 'error'); assert.doesNotMatch(f.flow.error, /PRIVATE/); f.flow.dispose();
  }
  const f = fixture(async () => ({ data: { ...extracted().data, warnings: ['MANUAL_REVIEW_REQUIRED', 'CATEGORY_REQUIRED', 'NOT_A_RECEIPT'] } }));
  f.flow.setImage(jpeg()); await f.flow.check(); f.flow.setConsent(true); await f.flow.extract();
  f.flow.edit('time', '12:00'); f.flow.edit('category_id', category.id); f.flow.setReviewed(true); f.flow.prepare();
  assert.equal(f.flow.draft, undefined); assert.match(f.flow.notice, /transferencia/); f.flow.dispose();
});
test('preview solo entrega Blob normalizado después de load y lo retira al fondo/cancelar', async () => {
  const blob = jpeg();
  const preview = new ReceiptPreview({ decode: async () => ({ url: 'blob:synthetic', width: 100, height: 120, bytes: blob.size, blob }), release() {} });
  preview.setConsent(true); preview.choose(); preview.selected(blob); preview.setConsent(true); await preview.preview();
  assert.equal(preview.normalizedImage(), undefined); preview.rendered('blob:synthetic');
  assert.equal(preview.normalizedImage(), blob); preview.background(); assert.equal(preview.normalizedImage(), undefined); preview.dispose();
});
test('cliente OCR allowlist de rutas/métodos, cancelación y sin cookies/redirects; no queryidentidad', async () => {
  let complete;
  const calls = [], api = new ApiClient('https://127.0.0.1:3443', (url, options) => {
    calls.push({ url, options }); return new Promise(resolve => { complete = resolve; });
  });
  const abort = new AbortController();
  const pending = api.request('/receipts/extract', 'POST', { consent: true }, 'synthetic', { signal: abort.signal });
  abort.abort(); assert.equal(calls[0].options.signal.aborted, true); assert.equal(calls[0].options.credentials, 'omit');
  complete(new Response(JSON.stringify(extracted()), { status: 200 })); await pending;
  await assert.rejects(api.request('/receipts/extract', 'GET'), /INVALID_API_METHOD/);
  await assert.rejects(api.request('/receipts/ocr', 'POST', {}), /INVALID_API_METHOD/);
  await assert.rejects(api.request('/receipts/ocr', 'GET', undefined, undefined, { query: { user_id: 'other' } }), /INVALID_API_QUERY/);
  assert.equal(calls.length, 1);
});
test('UI integra sección real separada de demo, labels/consentimiento/limpieza y sin LedgerWrites ni persistencia', () => {
  const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
  const source = read('../src/app/features/receipt-extraction.component.ts');
  const parent = read('../src/app/features/receipt-review.component.html');
  assert.match(parent, /app-receipt-extraction/); assert.match(parent, /DEMOSTRACIÓN LOCAL/);
  assert.match(source, /receipt-api-consent/); assert.match(source, /window:fincontrol:background/);
  assert.match(source, /aria-describedby="receipt-api-consent-hint"/);
  assert.match(source, /id="receipt-api-consent-hint"[^>]*role="status"/);
  assert.match(source, /\[disabled\]="!vm.canAuthorize"/);
  assert.match(source, /vm.consentHint/);
  assert.match(source, /NO GUARDADO/); assert.match(source, /Confirmar revisión \(sin guardar\)/);
  assert.doesNotMatch(source, /LedgerWrites|localStorage|innerHTML|bypassSecurityTrust|sessionStorage/);
});
test('OCR distingue apagado, lectura vacía y fallo sin inventar campos ni reintentar', async () => {
  const off = fixture();
  off.session.request = async () => ({ data: { available: false, max_bytes: 5242880 } });
  off.flow.setImage(jpeg()); await off.flow.check(); off.flow.setConsent(true); await off.flow.extract();
  assert.equal(off.flow.stage, 'idle'); assert.match(off.flow.notice, /desactivado/); off.flow.dispose();
  const empty = fixture(async () => ({ data: { ...extracted().data,
    candidates: { merchant: null, date: null, total: null, currency: null, category: null } } }));
  empty.flow.setImage(jpeg()); await empty.flow.check(); empty.flow.setConsent(true); await empty.flow.extract();
  assert.equal(empty.flow.stage, 'review'); assert.match(empty.flow.notice, /sin campos reconocibles/);
  assert.equal(empty.flow.fields.total, ''); empty.flow.dispose();
  const failed = fixture(async () => { throw Error('PRIVATE_FAILURE'); });
  failed.flow.setImage(jpeg()); await failed.flow.check(); failed.flow.setConsent(true); await failed.flow.extract();
  assert.equal(failed.flow.stage, 'error'); assert.equal(failed.calls.length, 2);
  assert.doesNotMatch(failed.flow.error, /PRIVATE_FAILURE/); failed.flow.dispose();
});
