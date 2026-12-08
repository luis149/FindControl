import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ReceiptPreview, receiptImageSize, receiptPixelSize, RECEIPT_PICKER_MS, RECEIPT_SELECTION_MS, RECEIPT_PREVIEW_MS } from '../dist/tests/receipt-preview.js';
import { receiptPreviewBrowser } from '../dist/tests/receipt-preview-browser.js';

function png(width = 100, height = 120) {
  const bytes = new Uint8Array(33);
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10]); const view = new DataView(bytes.buffer);
  view.setUint32(8, 13); view.setUint32(12, 0x49484452); view.setUint32(16, width); view.setUint32(20, height);
  return bytes; // Solo cabecera sintética; no afirma imagen decodificable.
}
const file = () => new Blob([png()], { type: 'image/png' });
const image = () => ({ url: 'blob:synthetic-preview', width: 100, height: 120, bytes: 20 });
function fixture(decode = async () => image()) {
  const releases = [], calls = [];
  const model = new ReceiptPreview({
    decode(blob, signal) { calls.push({ blob, signal }); return decode(blob, signal); },
    release(value) { releases.push(value); },
  });
  return { model, releases, calls };
}
function select(model) {
  model.setConsent(true); assert.equal(model.choose(), true); model.selected(file()); model.setConsent(true);
}
test('cabecera antes de decodificar: PNG/JPEG con dimensiones acotadas y sin confiar en MIME/extensión', () => {
  assert.deepEqual(receiptImageSize(png(), 'image/png'), { width: 100, height: 120 });
  const jpeg = new Uint8Array([255, 216, 255, 224, 0, 2, 255, 192, 0, 8, 8, 0, 120, 0, 100, 1]);
  assert.deepEqual(receiptImageSize(jpeg, 'image/jpeg'), { width: 100, height: 120 });
  for (const bytes of [png(0, 10), png(6001, 1), png(4000, 4000), png().slice(0, 25), new Uint8Array(34)]) {
    assert.throws(() => receiptImageSize(bytes, 'image/png'));
  }
  assert.throws(() => receiptImageSize(png(), 'image/jpeg'));
  assert.throws(() => receiptImageSize(jpeg.slice(0, -1), 'image/jpeg'));
  assert.throws(() => receiptImageSize(png(), 'image/svg+xml'));
  assert.throws(() => receiptImageSize(new Uint8Array(5 * 1024 * 1024 + 1), 'image/png'));
  assert.deepEqual(receiptPixelSize(4000, 3000), { width: 4000, height: 3000 });
  assert.throws(() => receiptPixelSize(1.5, 20));
});
test('selector explícito no lee datos ni decodifica; nueva confirmación/botón tras retorno', async () => {
  const f = fixture();
  assert.equal(f.model.choose(), false); assert.equal(f.calls.length, 0);
  f.model.setConsent('true'); assert.equal(f.model.choose(), false);
  f.model.setConsent(true); assert.equal(f.model.choose(), true); assert.equal(f.model.choose(), false);
  f.model.background(); f.model.selected(file()); await f.model.preview();
  assert.equal(f.calls.length, 0); assert.equal(f.model.consent, false);
  f.model.setConsent(true); await f.model.preview(); assert.equal(f.calls.length, 0); // Aún oculta/revalidando.
  f.model.foreground(); await f.model.preview(); assert.equal(f.calls.length, 0);
  assert.equal(f.model.consent, false); // No trasladar un consentimiento marcado mientras estaba oculta.
  f.model.setConsent(true); await f.model.preview(); assert.equal(f.calls.length, 1);
  assert.equal(f.model.stage, 'rendering'); assert.equal(f.model.consent, false);
  f.model.rendered('blob:old'); assert.equal(f.model.stage, 'rendering');
  f.model.rendered(f.model.image.url); assert.equal(f.model.stage, 'ready');
  assert.equal(Object.isFrozen(f.model.image), true);
  f.model.dispose(); assert.equal(f.releases.length, 1);
});
test('foto recibida durante revalidación sobrevive eventos de fondo repetidos hasta foreground, sin leerla', async () => {
  const f = fixture();
  f.model.setConsent(true); f.model.choose();
  f.model.background(); f.model.selected(file(), 'camera');
  f.model.background(); f.model.background();
  f.model.foreground();
  assert.equal(f.model.stage, 'selected');
  assert.equal(f.model.consent, false); assert.equal(f.calls.length, 0);
  assert.match(f.model.notice, /Foto recibida/);
  await f.model.preview(); assert.equal(f.calls.length, 0);
  f.model.setConsent(true); await f.model.preview();
  assert.equal(f.model.stage, 'rendering'); assert.equal(f.calls.length, 1);
  f.model.dispose();
});
test('recibir foto al final del plazo cancela timeout de apertura y concede revisión acotada nueva', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const f = fixture(); f.model.setConsent(true); f.model.choose();
    mock.timers.tick(RECEIPT_PICKER_MS - 1);
    f.model.selected(file(), 'camera'); mock.timers.tick(2);
    assert.equal(f.model.stage, 'selected'); assert.equal(f.calls.length, 0);
    mock.timers.tick(RECEIPT_SELECTION_MS);
    assert.equal(f.model.stage, 'idle'); assert.match(f.model.notice, /expiró/);
    f.model.setConsent(true); await f.model.preview(); assert.equal(f.calls.length, 0);
    f.model.dispose();
  } finally { mock.timers.reset(); }
});
test('selección pendiente expira/cancela/destruye sin restaurarse al validar sesión; nuevo fondo real sí la retira', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    for (const action of ['clear', 'dispose', 'expire']) {
      const f = fixture(); f.model.setConsent(true); f.model.choose(); f.model.background();
      f.model.selected(file(), 'camera');
      assert.equal(f.model.stage, 'choosing'); assert.equal(f.calls.length, 0);
      if (action === 'expire') mock.timers.tick(RECEIPT_SELECTION_MS);
      else f.model[action]();
      f.model.foreground(); f.model.setConsent(true); await f.model.preview();
      assert.equal(f.model.stage, 'idle'); assert.equal(f.calls.length, 0); f.model.dispose();
    }
    const f = fixture(); f.model.setConsent(true); f.model.choose(); f.model.background();
    f.model.selected(file(), 'camera'); f.model.foreground();
    assert.equal(f.model.stage, 'selected');
    f.model.background(); f.model.foreground(); f.model.setConsent(true); await f.model.preview();
    assert.equal(f.model.stage, 'idle'); assert.equal(f.calls.length, 0); f.model.dispose();
  } finally { mock.timers.reset(); }
});
test('retorno después de foreground y callback duplicado no sustituyen primera imagen ni autoaceptan consentimiento', async () => {
  let decoded;
  const f = fixture(async blob => { decoded = blob; return image(); });
  const first = file(), second = file();
  f.model.setConsent(true); f.model.choose(); f.model.background();
  f.model.selected(first, 'camera'); f.model.selected(second);
  f.model.foreground(); f.model.foreground(); assert.equal(f.model.consent, false);
  f.model.setConsent(true); await f.model.preview(); assert.equal(decoded, first); f.model.dispose();
  const later = fixture(); later.model.setConsent(true); later.model.choose();
  later.model.background(); later.model.foreground(); later.model.selected(file(), 'camera');
  assert.equal(later.model.stage, 'selected'); assert.equal(later.model.consent, false); later.model.dispose();
});
test('imagen decodificada no es éxito visual: load confirma, error/timeout revocan y callbacks tardíos no restauran', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const failed = fixture(); select(failed.model); await failed.model.preview();
    assert.equal(failed.model.stage, 'rendering'); assert.doesNotMatch(failed.model.notice, /Vista local cargada/);
    failed.model.renderFailed('blob:old'); assert.equal(failed.model.stage, 'rendering');
    const url = failed.model.image.url;
    failed.model.renderFailed(url); assert.equal(failed.model.stage, 'error');
    assert.equal(failed.model.image, undefined); assert.equal(failed.releases.length, 1);
    assert.match(failed.model.error, /no se pudo mostrar/);
    failed.model.rendered(url); assert.equal(failed.model.stage, 'error'); failed.model.dispose();
    const timeout = fixture(); select(timeout.model); await timeout.model.preview();
    timeout.model.setConsent(true); assert.equal(timeout.model.choose(), false);
    mock.timers.tick(RECEIPT_PREVIEW_MS);
    assert.equal(timeout.model.stage, 'error'); assert.equal(timeout.releases.length, 1); timeout.model.dispose();
    const ready = fixture(); select(ready.model); await ready.model.preview();
    ready.model.rendered(ready.model.image.url); mock.timers.tick(RECEIPT_PREVIEW_MS * 2);
    assert.equal(ready.model.stage, 'ready'); assert.equal(ready.releases.length, 0);
    ready.model.background(); ready.model.rendered(url);
    assert.equal(ready.model.stage, 'idle'); assert.equal(ready.model.image, undefined); ready.model.dispose();
  } finally { mock.timers.reset(); }
});
test('CSP permite blob solo en imágenes, conservando script/default/connect/objetos y origenAPI acotados', () => {
  const html = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  const csp = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1];
  assert.ok(csp);
  const directives = new Map(csp.split(';').map(part => part.trim().split(/\s+/)).filter(parts => parts[0]).map(([key, ...values]) => [key, values]));
  assert.deepEqual(directives.get('img-src'), ["'self'", 'data:', 'blob:']);
  assert.deepEqual(directives.get('default-src'), ["'self'"]);
  assert.deepEqual(directives.get('script-src'), ["'self'"]);
  assert.deepEqual(directives.get('connect-src'), ["'self'", '__API_ORIGIN__']);
  assert.deepEqual(directives.get('object-src'), ["'none'"]);
  assert.deepEqual(directives.get('base-uri'), ["'self'"]);
  assert.deepEqual(directives.get('form-action'), ["'none'"]);
  assert.doesNotMatch(csp, /unsafe-eval|\*/);
  for (const [name, values] of directives) if (name !== 'img-src') assert.equal(values.includes('blob:'), false);
});
test('formatos/tamaño rechazados antes de leer; cancelación, timeout selector y ausencia de carga automática', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    for (const blob of [new Blob([], { type: 'image/png' }), new Blob(['svg'], { type: 'image/svg+xml' }),
      new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'image/jpeg' })]) {
      const f = fixture(); f.model.setConsent(true); f.model.choose(); f.model.selected(blob);
      assert.equal(f.model.stage, 'error'); assert.equal(f.calls.length, 0); f.model.dispose();
    }
    const f = fixture(); f.model.setConsent(true); f.model.choose(); f.model.selected();
    assert.equal(f.model.stage, 'idle'); assert.equal(f.calls.length, 0);
    select(f.model); mock.timers.tick(RECEIPT_PICKER_MS);
    assert.equal(f.model.stage, 'idle'); await f.model.preview(); assert.equal(f.calls.length, 0);
    f.model.setConsent(true); f.model.choose(); mock.timers.tick(RECEIPT_PICKER_MS);
    f.model.selected(file()); assert.equal(f.model.stage, 'idle'); f.model.dispose();
  } finally { mock.timers.reset(); }
});
test('cancelar/fondo/destruir revocan URL y descartan operación tardía aunque decoder ignore abort', async () => {
  for (const action of ['clear', 'background', 'dispose']) {
    let release;
    const f = fixture(() => new Promise(resolve => { release = resolve; }));
    select(f.model); const pending = f.model.preview();
    await f.model.preview(); assert.equal(f.calls.length, 1);
    f.model[action](); await pending;
    release(image()); await Promise.resolve(); await Promise.resolve();
    assert.equal(f.model.image, undefined); assert.equal(f.releases.length, 1);
    assert.equal(f.calls[0].signal.aborted, true); f.model.dispose();
  }
  const f = fixture(); select(f.model); await f.model.preview(); f.model.background();
  assert.equal(f.releases.length, 1); assert.equal(f.model.image, undefined);
  f.model.foreground(); assert.equal(f.model.stage, 'idle'); assert.equal(f.calls.length, 1); f.model.dispose();
});
test('timeout decodificación y fallo no filtran mensajes privados ni reintentan; revocar consentimiento limpia', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const f = fixture(() => new Promise(() => {})); select(f.model);
    const pending = f.model.preview(); mock.timers.tick(RECEIPT_PREVIEW_MS); await pending;
    assert.equal(f.model.stage, 'error'); assert.equal(f.calls[0].signal.aborted, true);
    const failed = fixture(async () => { throw Error('PRIVATE_LOCATION'); }); select(failed.model); await failed.model.preview();
    assert.equal(failed.model.stage, 'error'); assert.doesNotMatch(failed.model.error, /PRIVATE/);
    await failed.model.preview(); assert.equal(failed.calls.length, 1); failed.model.dispose(); f.model.dispose();
    const ready = fixture(); select(ready.model); await ready.model.preview(); ready.model.setConsent(false);
    assert.equal(ready.model.image, undefined); assert.equal(ready.releases.length, 1); ready.model.dispose();
  } finally { mock.timers.reset(); }
});

test('adaptador browser real con APIs DOBLES: límites antes de decoder, canvas JPEG sin metadata y cierre de bitmap/URL', async () => {
  const names = ['FileReader', 'createImageBitmap', 'document'];
  const old = names.map(name => Object.getOwnPropertyDescriptor(globalThis, name));
  const originalCreate = URL.createObjectURL, originalRevoke = URL.revokeObjectURL;
  let decoded = 0, closed = 0, canvas, pixels, revoked, buffer;
  class Reader {
    readAsArrayBuffer(blob) { void blob.arrayBuffer().then(value => { buffer = value; this.result = value; this.onload(); }); }
    abort() { this.onabort(); }
  }
  try {
    globalThis.FileReader = Reader;
    globalThis.createImageBitmap = async () => { decoded++; return { width: 3000, height: 2000, close() { closed++; } }; };
    globalThis.document = { createElement: () => (canvas = {
      width: 0, height: 0, getContext: () => ({ fillRect() {}, drawImage() {} }),
      toBlob(callback, mime) { pixels = { width: this.width, height: this.height, mime }; callback(new Blob(['pixels-only'], { type: mime })); },
    }) };
    URL.createObjectURL = blob => { assert.equal(blob.type, 'image/jpeg'); return 'blob:normalized'; };
    URL.revokeObjectURL = url => { revoked = url; };
    const controller = new AbortController();
    await assert.rejects(receiptPreviewBrowser.decode(new Blob([png(6001, 2)], { type: 'image/png' }), controller.signal));
    assert.equal(decoded, 0);
    const result = await receiptPreviewBrowser.decode(file(), controller.signal);
    assert.deepEqual(pixels, { width: 2048, height: 1365, mime: 'image/jpeg' });
    assert.equal(result.url, 'blob:normalized'); assert.equal(closed, 1);
    assert.equal(canvas.width, 0); assert.equal(canvas.height, 0);
    assert.ok(new Uint8Array(buffer).every(value => value === 0));
    receiptPreviewBrowser.release(result); assert.equal(revoked, 'blob:normalized');
    let complete;
    globalThis.createImageBitmap = () => new Promise(resolve => { complete = resolve; });
    const signal = new AbortController();
    const pending = receiptPreviewBrowser.decode(file(), signal.signal);
    // Esperar microtareas de lectura, sin temporizadores reales.
    for (let i = 0; i < 10 && !complete; i++) await Promise.resolve();
    assert.ok(complete); signal.abort();
    complete({ width: 10, height: 10, close() { closed++; } });
    await assert.rejects(pending); assert.equal(closed, 2);
  } finally {
    names.forEach((name, i) => { if (old[i]) Object.defineProperty(globalThis, name, old[i]); else delete globalThis[name]; });
    URL.createObjectURL = originalCreate; URL.revokeObjectURL = originalRevoke;
  }
});
test('integración UI separa imagen/campos ficticios, lifecycle y no añade upload, cámara o permisos', () => {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
  const component = read('../src/app/features/receipt-preview.component.ts');
  const browser = read('../src/app/core/receipt-preview-browser.ts');
  const parent = read('../src/app/features/receipt-review.component.ts');
  const html = read('../src/app/features/receipt-review.component.html');
  const manifest = read('../android/app/src/main/AndroidManifest.xml');
  assert.match(component, /accept="image\/jpeg,image\/png"/); assert.doesNotMatch(component, /capture=|multiple/);
  assert.match(component, /window:fincontrol:foreground/); assert.match(component, /window:fincontrol:background/);
  assert.match(component, /this.model.dispose\(\)/); assert.match(component, /input.value = ''/);
  assert.match(component, /for="receipt-photo-consent"/); assert.match(component, /alt="Vista previa/);
  assert.match(component, /\(load\)="vm.rendered\(image.url\)"/);
  assert.match(component, /\(error\)="vm.renderFailed\(image.url\)"/);
  assert.match(component, /@if \(vm.stage === 'ready'\)/);
  assert.match(component, /No se enviará a la API/); assert.match(html, /no proceden de la imagen/);
  assert.match(parent, /this.photo\(\)\?\.vm.clear\(\)/);
  assert.match(browser, /bitmap\?\.close\(\)/); assert.match(browser, /URL.revokeObjectURL/);
  assert.doesNotMatch(browser + component, /localStorage|sessionStorage|indexedDB|fetch\(|registerPlugin|LedgerService|innerHTML|bypassSecurityTrust/);
  assert.doesNotMatch(manifest, /android.permission.(CAMERA|READ_MEDIA_IMAGES|READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE)/);
});
