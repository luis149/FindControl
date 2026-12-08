import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ReceiptCamera, receiptCameraBlob } from '../dist/tests/receipt-camera.js';
import { ReceiptPreview } from '../dist/tests/receipt-preview.js';

const jpeg = () => new Uint8Array([255, 216, 255, 192, 0, 8, 8, 0, 120, 0, 100, 1]);
const result = () => ({ status: 'captured', mime: 'image/jpeg', data: Buffer.from(jpeg()).toString('base64'), temporary_cleanup: true });
function fixture(overrides = {}) {
  const calls = [];
  const port = {
    available: () => true, capture: async () => { calls.push('capture'); return result(); },
    cancel: async () => { calls.push('cancel'); }, clear: async () => { calls.push('clear'); },
    ...overrides,
  };
  return { flow: new ReceiptCamera(port), calls };
}
test('payload nativo exige esquema exacto, límites/MIME/JPEG y limpieza literal antes de aceptar Blob', async () => {
  const blob = receiptCameraBlob(result());
  assert.equal(blob.type, 'image/jpeg'); assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), jpeg());
  assert.equal(receiptCameraBlob({ status: 'cancelled', temporary_cleanup: true }), undefined);
  for (const value of [null, [], { ...result(), temporary_cleanup: false }, { ...result(), path: '/private/a.jpg' },
    { ...result(), mime: 'image/png' }, { ...result(), data: 'data:image/jpeg;base64,YQ==' },
    { ...result(), data: 'file:///a' }, { ...result(), data: 'YQ==' },
    { ...result(), data: 'a'.repeat(Math.ceil(5 * 1024 * 1024 / 3) * 4 + 4) },
    { status: 'cancelled', temporary_cleanup: false }, { status: 'cancelled', temporary_cleanup: true, uri: 'content://a' }]) {
    assert.throws(() => receiptCameraBlob(value));
  }
  const getter = { ...result() }; Object.defineProperty(getter, 'data', { get() { throw Error('ACCESSOR_EXECUTED'); } });
  assert.throws(() => receiptCameraBlob(getter), { code: 'RECEIPT_CAMERA_INVALID_RESULT' });
});
test('base64 de imagen grande permanece acotado sin regex recursiva ni aceptar datos sobre 5MiB', () => {
  const bytes = new Uint8Array(1024 * 1024); bytes.set(jpeg());
  assert.equal(receiptCameraBlob({ ...result(), data: Buffer.from(bytes).toString('base64') }).size, bytes.length);
  const large = new Uint8Array(5 * 1024 * 1024 + 1); large.set(jpeg());
  assert.throws(() => receiptCameraBlob({ ...result(), data: Buffer.from(large).toString('base64') }));
});
test('cámara requiere consentimiento literal/disponibilidad, no se abre sola ni duplica llamadas', async () => {
  let complete;
  const f = fixture({ capture: () => new Promise(resolve => { complete = resolve; }) });
  assert.equal(await f.flow.take(false), undefined);
  assert.equal(await f.flow.take('true'), undefined);
  const pending = f.flow.take(true); assert.equal(f.flow.busy, true);
  assert.equal(await f.flow.take(true), undefined);
  complete(result()); assert.equal((await pending).type, 'image/jpeg'); assert.equal(f.flow.busy, false);
  const off = fixture({ available: () => false }); assert.equal(await off.flow.take(true), undefined);
  assert.equal(off.calls.length, 0); assert.match(off.flow.error, /APK Android/);
  f.flow.dispose(); off.flow.dispose();
});
test('cancelar/destruir descartan foto tardía sin leer payload; no reaparece ni se entrega a OCR', async () => {
  for (const action of ['cancel', 'dispose']) {
    let complete;
    const f = fixture({ capture: () => new Promise(resolve => { complete = resolve; }) });
    const pending = f.flow.take(true); await f.flow[action]();
    const late = {}; Object.defineProperty(late, 'status', { get() { throw Error('READ_LATE'); } });
    complete(late); assert.equal(await pending, undefined); assert.equal(f.flow.busy, false);
    assert.ok(f.calls.includes(action === 'cancel' ? 'cancel' : 'clear'));
  }
});
test('fallo no filtra mensajes nativos y bloquea nuevas fotos si limpieza no fue confirmada', async () => {
  let cleanFails = true;
  const f = fixture({
    capture: async () => { throw Error('PRIVATE_NATIVE_PATH'); },
    clear: async () => { if (cleanFails) throw Error('PRIVATE_CLEANUP_ERROR'); },
  });
  assert.equal(await f.flow.take(true), undefined);
  assert.doesNotMatch(f.flow.error, /PRIVATE/); assert.equal(f.flow.cleanupRequired, true);
  assert.equal(await f.flow.take(true), undefined); cleanFails = false;
  await f.flow.clear(); assert.equal(f.flow.cleanupRequired, false); assert.equal(f.flow.error, '');
  f.flow.dispose();
});
test('cancelación espera confirmación de limpieza y bloquea nueva captura durante esa espera', async () => {
  let cleaned;
  const f = fixture({ cancel: () => new Promise(resolve => { cleaned = resolve; }) });
  const pending = f.flow.cancel(); assert.equal(f.flow.busy, true);
  assert.equal(await f.flow.take(true), undefined); cleaned(); await pending;
  assert.equal(f.flow.busy, false); f.flow.dispose();
});
test('puente y preview reales con cámara DOBLE: retorno antes/después de foreground conserva foto hasta revisión explícita', async () => {
  for (const early of [true, false]) {
    let complete, decoded = 0;
    const f = fixture({ capture: () => new Promise(resolve => { complete = resolve; }) });
    const preview = new ReceiptPreview({
      decode: async () => { decoded++; return { url: 'blob:synthetic-camera', width: 100, height: 120, bytes: 12 }; },
      release() {},
    }, () => { if (f.flow.busy && preview.stage !== 'choosing') void f.flow.cancel(); });
    preview.setConsent(true); assert.equal(preview.choose(), true);
    const taking = f.flow.take(true).then(blob => preview.selected(blob, 'camera'));
    preview.background(); preview.background();
    if (!early) preview.foreground();
    complete(result()); await taking;
    if (early) { preview.background(); preview.foreground(); }
    assert.equal(preview.stage, 'selected'); assert.equal(preview.consent, false);
    assert.equal(f.calls.includes('cancel'), false); assert.equal(decoded, 0);
    await preview.preview(); assert.equal(decoded, 0);
    preview.setConsent(true); await preview.preview(); assert.equal(decoded, 1);
    preview.rendered(preview.image.url); assert.equal(preview.stage, 'ready');
    preview.clear(); assert.equal(preview.image, undefined);
    preview.dispose(); f.flow.dispose();
  }
});
test('errores nativos se distinguen sin asumir tamaño ni exponer rutas, nombres o mensajes internos', async () => {
  const cases = [
    ['RECEIPT_CAMERA_EMPTY', /no entregó una foto/],
    ['RECEIPT_CAMERA_TOO_LARGE', /48 MiB/],
    ['RECEIPT_CAMERA_DIMENSIONS', /200 megapíxeles/],
    ['RECEIPT_CAMERA_FORMAT', /no devolvió un JPEG/],
    ['RECEIPT_CAMERA_INVALID_IMAGE', /incompleta/],
    ['RECEIPT_CAMERA_READ_FAILED', /leer el archivo temporal/],
    ['RECEIPT_CAMERA_CLEANUP_FAILED', /retirada temporal/],
    ['RECEIPT_CAMERA_PROCESSING_FAILED', /preparar su respuesta/],
    ['RECEIPT_CAMERA_BUSY', /anterior sigue abierta/],
    ['RECEIPT_CAMERA_UNAVAILABLE', /abrir la cámara/],
    ['RECEIPT_CAMERA_CONFIRMATION_REQUIRED', /Confirma/],
  ];
  for (const [code, expected] of cases) {
    const f = fixture({ capture: async () => { throw Object.assign(Error('PRIVATE_NATIVE_PATH'), { code }); } });
    assert.equal(await f.flow.take(true), undefined);
    assert.equal(f.flow.lastFailure, code); assert.match(f.flow.error, expected);
    assert.ok(f.flow.error.includes(code)); assert.doesNotMatch(f.flow.error, /PRIVATE_NATIVE_PATH/);
    assert.ok(f.calls.includes('clear')); await f.flow.clear(); assert.equal(f.flow.lastFailure, undefined); f.flow.dispose();
  }
});
test('error desconocido/getter no se transforma en advertencia de dimensiones y payload malo se distingue de captura', async () => {
  let accessed = false;
  const unknown = { message: 'PRIVATE_PHOTO_PATH' };
  Object.defineProperty(unknown, 'code', { get() { accessed = true; throw Error('GETTER'); } });
  const f = fixture({ capture: async () => { throw unknown; } });
  await f.flow.take(true); assert.equal(accessed, false); assert.equal(f.flow.lastFailure, 'RECEIPT_CAMERA_UNKNOWN');
  assert.doesNotMatch(f.flow.error, /5 MiB|12 megapíxeles|PRIVATE/);
  const invalid = fixture({ capture: async () => ({ ...result(), unexpected: true }) });
  await invalid.flow.take(true); assert.equal(invalid.flow.lastFailure, 'RECEIPT_CAMERA_INVALID_RESULT');
  const cleanup = fixture({ capture: async () => { throw { code: 'RECEIPT_CAMERA_TOO_LARGE' }; },
    clear: async () => { throw Error('PRIVATE_CLEANUP'); } });
  await cleanup.flow.take(true); assert.equal(cleanup.flow.lastFailure, 'RECEIPT_CAMERA_CLEANUP_FAILED');
  assert.equal(cleanup.flow.cleanupRequired, true); assert.doesNotMatch(cleanup.flow.error, /PRIVATE/);
  f.flow.dispose(); invalid.flow.dispose(); cleanup.flow.dispose();
});
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
test('cámara nativa: URI propio/grants exactos, TTL/cancelación/limpieza, sin permisos amplios ni salida de rutas', () => {
  const plugin = read('../android/app/src/main/java/ec/fincontrol/app/ReceiptCameraPlugin.java');
  const files = read('../android/app/src/main/java/ec/fincontrol/app/ReceiptCameraFiles.java');
  const manifest = read('../android/app/src/main/AndroidManifest.xml');
  const paths = read('../android/app/src/main/res/xml/receipt_camera_paths.xml');
  const native = read('../src/app/core/native-receipt-camera.ts');
  const component = read('../src/app/features/receipt-preview.component.ts');
  const normalizer = read('../android/app/src/main/java/ec/fincontrol/app/ReceiptCameraNormalizer.java');
  assert.match(plugin, /MediaStore.ACTION_IMAGE_CAPTURE/); assert.match(plugin, /MediaStore.EXTRA_OUTPUT/);
  assert.match(plugin, /getCacheDir\(\)/); assert.match(plugin, /getData\(\).length\(\) == 1/);
  assert.match(plugin, /revokeUriPermission/); assert.match(plugin, /ReceiptCameraFiles.TTL_MS/);
  assert.match(plugin, /if \(pendingCall == call\) cancelPending\(\)/);
  assert.match(plugin, /pendingCall != null \|\| awaitingActivity/);
  assert.match(plugin, /if \(pendingCall == null && !awaitingActivity\)/);
  assert.match(plugin, /remove\(pendingFile\); pendingFile = null/);
  assert.match(plugin, /Arrays.fill\(bytes/); assert.doesNotMatch(plugin, /getData\(\).getData|result.getData|Logger|Log\.|FLAG_GRANT_PERSISTABLE|FLAG_GRANT_PREFIX|setKeepAlive|getExternalFilesDir/);
  assert.match(files, /MAX_BYTES \+ 1/); assert.match(files, /12_000_000L/);
  assert.match(plugin, /files.openSource\(pendingFile\)/);
  assert.match(plugin, /ReceiptCameraNormalizer.normalize\(source\)/);
  assert.doesNotMatch(plugin, /files.read\(pendingFile\)/);
  assert.ok(plugin.indexOf('revoke(pendingFile)') < plugin.indexOf('ReceiptCameraNormalizer.normalize(source)'));
  assert.match(normalizer, /inJustDecodeBounds = true/);
  assert.match(normalizer, /import androidx.exifinterface.media.ExifInterface;/);
  assert.doesNotMatch(normalizer, /android.media.ExifInterface|SuppressLint/);
  assert.match(read('../android/app/build.gradle'), /androidx\.exifinterface:exifinterface:1\.4\.2/);
  assert.match(normalizer, /options.inSampleSize = ReceiptCameraSizing.sample/);
  assert.match(normalizer, /Bitmap.createScaledBitmap/);
  assert.match(normalizer, /ReceiptCameraJpeg.withoutMetadata\(output.toByteArray\(\)\)/);
  assert.match(normalizer, /output.wipe\(\)/);
  assert.match(normalizer, /bitmap.recycle\(\)/);
  assert.doesNotMatch(normalizer, /Log\.|Logger|setAttribute|saveAttributes|FileOutputStream/);
  assert.match(component, /reduce las fotos de cámara automáticamente/);
  for (const code of ['EMPTY', 'TOO_LARGE', 'FORMAT', 'DIMENSIONS', 'READ_FAILED', 'CLEANUP_FAILED', 'PROCESSING_FAILED'])
    assert.ok(plugin.includes(`RECEIPT_CAMERA_${code}`));
  assert.match(plugin, /instanceof ReceiptCameraFiles.Failure/);
  assert.doesNotMatch(plugin, /error.getMessage\(\)|getStackTrace\(\)/);
  assert.match(paths, /<cache-path name="receipt_camera" path="receipt-camera\/"/);
  assert.doesNotMatch(paths, /external|root-path|path="\."/);
  assert.match(manifest, /android:authorities="\$\{applicationId\}.receiptcamera"/);
  assert.doesNotMatch(manifest, /android.permission.(CAMERA|READ_MEDIA_IMAGES|READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE)/);
  assert.match(native, /confirmed: true/); assert.match(component, /Tomar foto de ejemplo/);
  assert.equal(JSON.parse(read('../capacitor.config.json')).loggingBehavior, 'none');
  assert.match(component, /this.camera.dispose\(\)/); assert.match(component, /Retirar temporales/);
  for (const variant of ['receiptReview', 'reportsReview', 'notificationReview'])
    assert.match(read(`../android/app/src/${variant}/AndroidManifest.xml`), /ReceiptCameraProvider" tools:node="remove"/);
});
