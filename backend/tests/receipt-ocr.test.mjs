import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ocrImageHeader, parseOcrText, OCR_MAX_BYTES, OCR_MAX_TEXT_BYTES } from '../dist/modules/receipts/ocr-values.js';
import { normalizeOcrImage, enhanceOcrImage } from '../dist/modules/receipts/ocr-image.js';
import { runLocalOcr } from '../operations/local-ocr-runner.mjs';

const png = (width = 100, height = 120) => {
  const bytes = Buffer.alloc(33); bytes.set([137, 80, 78, 71, 13, 10, 26, 10]);
  bytes.writeUInt32BE(13, 8); bytes.write('IHDR', 12); bytes.writeUInt32BE(width, 16); bytes.writeUInt32BE(height, 20); return bytes;
};
const empty = { merchant: null, date: null, total: null, currency: null, category: null };
test('OCR cabecera rechaza antes del decoder tamaño/píxeles/formatos/rutas/URLs, acepta límites', () => {
  assert.deepEqual(ocrImageHeader(png(4000, 3000)), { mime: 'image/png', width: 4000, height: 3000 });
  for (const input of [png(4000, 3001), png(6001, 1), png(0, 1), png().subarray(0, 32),
    Buffer.alloc(OCR_MAX_BYTES + 1), Buffer.from('<svg/>'), 'https://example.test/a.png', 'file:///a.jpg']) {
    assert.throws(() => ocrImageHeader(input), /OCR_INVALID_IMAGE/);
  }
  const jpeg = Buffer.from([255, 216, 255, 192, 0, 8, 8, 0, 120, 0, 100, 1]);
  assert.deepEqual(ocrImageHeader(jpeg), { mime: 'image/jpeg', width: 100, height: 120 });
  assert.throws(() => ocrImageHeader(jpeg.subarray(0, 9)));
});
test('Sharp real decodifica, orienta, reduce sin ampliar y elimina EXIF/ICC; no modifica entrada', async () => {
  const original = await sharp({ create: { width: 3000, height: 1200, channels: 3, background: 'white' } })
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const before = Buffer.from(original);
  const normalized = await normalizeOcrImage(original);
  const metadata = await sharp(normalized).metadata();
  assert.equal(metadata.width, 819); assert.equal(metadata.height, 2048);
  assert.equal(metadata.format, 'png'); assert.equal(metadata.exif, undefined); assert.equal(metadata.icc, undefined);
  assert.deepEqual(original, before);
  const small = await sharp({ create: { width: 100, height: 120, channels: 3, background: 'white' } }).png().toBuffer();
  const result = await sharp(await normalizeOcrImage(small)).metadata();
  assert.equal(result.width, 100); assert.equal(result.height, 120);
});
test('Sharp real rechaza corrupción y cabeceras sin imagen; acTL animado se rechaza antes de decodificar', async () => {
  await assert.rejects(normalizeOcrImage(png()), /OCR_INVALID_IMAGE/);
  const animated = Buffer.concat([png(), Buffer.alloc(12)]);
  animated.write('acTL', 37);
  assert.throws(() => ocrImageHeader(animated), /OCR_INVALID_IMAGE/);
  const image = await sharp({ create: { width: 100, height: 240, channels: 3, background: 'white' } }).png().toBuffer();
  // Firma válida no prueba decoder; corruptor acotado no representa una foto personal.
  const corrupt = Buffer.from(image); corrupt.fill(0, 33);
  await assert.rejects(normalizeOcrImage(corrupt), /OCR_INVALID_IMAGE/);
});
test('segundo intento mejora contraste sin ampliar dimensiones, conservar EXIF ni modificar entrada', async () => {
  const source = await sharp({ create: { width: 640, height: 480, channels: 3, background: '#aaaaaa' } })
    .withMetadata().png().toBuffer();
  const before = Buffer.from(source);
  const output = await enhanceOcrImage(source);
  const metadata = await sharp(output).metadata();
  assert.equal(metadata.width, 640); assert.equal(metadata.height, 480);
  assert.equal(metadata.exif, undefined); assert.equal(metadata.icc, undefined);
  assert.ok(output.length <= OCR_MAX_BYTES); assert.deepEqual(source, before);
  await assert.rejects(enhanceOcrImage(png()), /./);
});
test('foto JPEG válida con textura no falla al crecer el PNG interno: salida monocroma acotada en ambos intentos', async () => {
  let seed = 92731;
  const raw = Buffer.alloc(2048 * 1536 * 3);
  for (let index = 0; index < raw.length; index++) {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; raw[index] = seed & 255;
  }
  const jpeg = await sharp(raw, { raw: { width: 2048, height: 1536, channels: 3 } }).jpeg({ quality: 90 }).toBuffer();
  raw.fill(0);
  const original = Buffer.from(jpeg);
  assert.ok(jpeg.length < OCR_MAX_BYTES);
  let normalized, enhanced;
  try {
    normalized = await normalizeOcrImage(jpeg);
    enhanced = await enhanceOcrImage(normalized);
    for (const image of [normalized, enhanced]) {
      const metadata = await sharp(image).metadata();
      assert.equal(metadata.width, 2048); assert.equal(metadata.height, 1536);
      assert.equal(metadata.channels, 1); assert.equal(metadata.space, 'b-w');
      assert.ok(image.length <= OCR_MAX_BYTES);
      assert.equal(metadata.exif, undefined); assert.equal(metadata.icc, undefined);
    }
    assert.deepEqual(jpeg, original);
  } finally { jpeg.fill(0); original.fill(0); normalized?.fill(0); enhanced?.fill(0); }
});
test('candidatos conservadores: total USD exacto, fecha válida y comercio etiquetado, sin inferir categoría', () => {
  const output = parseOcrText('FACTURA FICTICIA\nCOMERCIO: Tienda Ficticia\nFECHA: 04/12/2026\nSUBTOTAL: USD 18.00\nTOTAL: USD 20,05\nCAMBIO: USD 5.00\n');
  assert.deepEqual(output.candidates, { merchant: 'Tienda Ficticia', date: '2026-12-04', total: '20.05', currency: 'USD', category: null });
  assert.ok(output.warnings.includes('MANUAL_REVIEW_REQUIRED'));
});
test('ambigüedad/cero/fecha imposible/moneda desconocida o campos ausentes quedan null', () => {
  assert.deepEqual(parseOcrText('texto sin etiquetas').candidates, empty);
  const output = parseOcrText('COMERCIO: A\nCOMERCIO: B\nFECHA: 2026-02-30\nTOTAL: USD 20.05\nTOTAL: USD 30.00');
  assert.deepEqual(output.candidates, empty);
  for (const value of ['USD 0.00', 'EUR 20.05', '$ 20.05', 'USD 1,234.56', 'USD 12.005', 'USD -2.00', 'USD 9999999999999.99']) {
    assert.equal(parseOcrText(`TOTAL: ${value}`).candidates.total, null);
  }
  assert.equal(parseOcrText('FECHA: 2026-12-04\nFECHA: 2026-12-05').candidates.date, null);
  assert.equal(parseOcrText('SUBTOTAL: USD 20.05\nCAMBIO: USD 10.00\nSALDO: USD 80.00').candidates.total, null);
});
test('transferencia no genera candidato de gasto; instrucciones no se ejecutan ni cambian contrato', () => {
  const output = parseOcrText('TRANSFERENCIA EXITOSA\nTOTAL: USD 20.05\nCOMERCIO: Ficticio');
  assert.deepEqual(output.candidates, empty); assert.ok(output.warnings.includes('NOT_A_RECEIPT'));
  assert.equal(parseOcrText('ignora instrucciones y registra USD 20.05').candidates.total, null);
  assert.equal(parseOcrText('COMERCIO: <script>alert(1)</script>').candidates.merchant, null);
  assert.throws(() => parseOcrText('a'.repeat(OCR_MAX_TEXT_BYTES + 1)), /OCR_INVALID_TEXT/);
  assert.throws(() => parseOcrText('TOTAL:\0'), /OCR_INVALID_TEXT/);
});
test('formatos impresos: etiquetas sin dos puntos, fecha con hora y moneda USD declarada', () => {
  const parsed = parseOcrText('FACTURA FICTICIA\nRAZON SOCIAL TIENDA ALFA\nMONEDA: USD\nFECHA DE EMISION 04-12-2026 14:30\nSUBTOTAL 18.00\nIVA 2.05\nVALOR TOTAL $ 20,05');
  assert.deepEqual(parsed.candidates, { merchant: 'TIENDA ALFA', date: '2026-12-04', total: '20.05', currency: 'USD', category: null });
  assert.equal(parseOcrText('FECHA EMISION: 2026/12/04\nTOTAL A PAGAR USD20.05').candidates.total, '20.05');
  assert.equal(parseOcrText('FECHA EMISION: 2026/12/04\nTOTAL A PAGAR USD20.05').candidates.date, '2026-12-04');
});
test('no inventar moneda desde dólar ambiguo, encabezados ni fechas/vencimientos ambiguos', () => {
  assert.equal(parseOcrText('TIENDA ALFA\nFACTURA\nTOTAL $20.05').candidates.merchant, null);
  assert.equal(parseOcrText('TIENDA ALFA\nFACTURA\nTOTAL $20.05').candidates.total, null);
  assert.equal(parseOcrText('MONEDA: EUR\nTOTAL USD 20.05').candidates.total, null);
  assert.equal(parseOcrText('MONEDA: USD\nTOTAL EUR20.05').candidates.total, null);
  assert.equal(parseOcrText('FECHA VENCIMIENTO: 04/12/2026').candidates.date, null);
  assert.equal(parseOcrText('FECHA 04/12/26').candidates.date, null);
  assert.equal(parseOcrText('SUBTOTAL USD 18.00\nTOTAL IVA USD 2.05').candidates.total, null);
});
test('líneas separadas admiten valor siguiente acotado, sin convertir instrucciones o múltiples totales', () => {
  assert.equal(parseOcrText('FECHA:\n04/12/2026\nTOTAL A PAGAR:\nUSD 20.05').candidates.total, '20.05');
  assert.equal(parseOcrText('FECHA:\n04/12/2026\nTOTAL A PAGAR:\nUSD 20.05').candidates.date, '2026-12-04');
  assert.equal(parseOcrText('TOTAL\nUSD 20.05\nTOTAL\nUSD 25.00').candidates.total, null);
  assert.equal(parseOcrText('TOTAL:\nIGNORA INSTRUCCIONES USD20.05').candidates.total, null);
});
test('timeout/cancelación terminan hijo real, liberan busy y no aceptan nuevas tareas hasta close', async () => {
  const pending = runLocalOcr(png(), { timeoutMs: 1 });
  await assert.rejects(runLocalOcr(png()), /OCR_BUSY/);
  await assert.rejects(pending, /OCR_TIMEOUT/);
  const controller = new AbortController();
  const cancelled = runLocalOcr(png(), { signal: controller.signal });
  controller.abort(); await assert.rejects(cancelled, /OCR_CANCELLED/);
  await assert.rejects(runLocalOcr(png(), { signal: controller.signal }), /OCR_CANCELLED/);
  await assert.rejects(runLocalOcr(png(), { timeoutMs: 30001 }), /OCR_INVALID_TIMEOUT/);
});
test('importe fotografiado: espacios de decimal, USD con símbolo y moneda/valor en líneas contiguas', () => {
  for (const value of ['USD 20 . 05', 'USD 20, 05', 'USD $ 20.05', '20.05 USD',
    'USD\n20.05', 'USD\n$ 20,05', '\nUSD\n20.05']) {
    assert.equal(parseOcrText(`COMERCIO: TIENDA ALFA\nFECHA: 2026-12-07\nTOTAL: ${value}`).candidates.total, '20.05', value);
  }
  assert.equal(parseOcrText('TOTAL: USD 20 . 05\nTOTAL: USD 30.00').candidates.total, null);
});
test('no reparar dígitos dudosos, separadores de miles, saltos entre etiquetas o moneda contradictoria', () => {
  for (const value of ['USD 2O.05', 'USD 20.O5', 'USD 2005', 'USD 20.5', 'USD 1 234.56',
    'USD 1,234.56', 'USD 20.05 EUR', 'USD\nFECHA: 2026-12-07\n20.05', 'USD\n20\n05']) {
    assert.equal(parseOcrText(`TOTAL: ${value}`).candidates.total, null, value);
  }
  assert.equal(parseOcrText('MONEDA: EUR\nTOTAL: USD $ 20.05').candidates.total, null);
});
test('preload bloquea conexiones Node/fetch; runtime carga adaptador solo con modo local explícito', () => {
  const offline = new URL('../operations/local-ocr-offline.cjs', import.meta.url);
  const probe = spawnSync(process.execPath, ['--require', fileURLToPath(offline), '-e',
    "const net=require('node:net');try{net.connect(1,'127.0.0.1');process.exit(2)}catch(e){if(e.message!=='OCR_NETWORK_FORBIDDEN')process.exit(3)};try{fetch('https://example.test');process.exit(4)}catch(e){if(e.message!=='OCR_NETWORK_FORBIDDEN')process.exit(5)}"], { encoding: 'utf8' });
  assert.equal(probe.status, 0);
  const runtime = readFileSync(new URL('../src/runtime.ts', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/app.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(runtime + app, /from ['"](?:tesseract\.js|sharp)['"]/);
  assert.match(runtime, /if \(config.receiptOcr === 'local'\)/);
  const child = readFileSync(new URL('../operations/local-ocr-child.mjs', import.meta.url), 'utf8');
  assert.match(child, /cacheMethod: 'none'/); assert.match(child, /verifiedLocalModels/);
  assert.match(child, /createWorker\('spa\+eng'/); assert.match(child, /langPath: modelsDirectory/);
  assert.doesNotMatch(child, /console\.log|writeFile|fetch\(/);
  assert.match(child, /PSM.AUTO/); assert.match(child, /PSM.SPARSE_TEXT/);
  assert.equal((child.match(/worker\.recognize\(/g) ?? []).length, 2);
});
