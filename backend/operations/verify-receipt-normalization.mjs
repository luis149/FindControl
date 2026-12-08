// Reproduce expansión JPEG→PNG con textura sintética. Sin API, SQL o fotos.
import sharp from 'sharp';
import { createHash, randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { normalizeOcrImage, enhanceOcrImage } from '../dist/modules/receipts/ocr-image.js';
import { OCR_MAX_BYTES } from '../dist/modules/receipts/ocr-values.js';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-synthetic-receipt-normalization') throw Error('SYNTHETIC_NORMALIZATION_REQUIRED');
const id = randomUUID();
const report = { id, decision: 'DEC-103', status: 'running', syntheticOnly: true,
  realSharp: true, realOcr: false, realCamera: false, api: false, sql: false };
const buffers = [];
try {
  let seed = 92731;
  const raw = Buffer.alloc(2048 * 1536 * 3); buffers.push(raw);
  for (let index = 0; index < raw.length; index++) {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; raw[index] = seed & 255;
  }
  const jpeg = await sharp(raw, { raw: { width: 2048, height: 1536, channels: 3 } }).jpeg({ quality: 90 }).toBuffer();
  buffers.push(jpeg); raw.fill(0);
  const hash = () => createHash('sha256').update(jpeg).digest('hex');
  report.inputSha256 = hash(); report.jpegBytes = jpeg.length;
  assert.ok(jpeg.length <= OCR_MAX_BYTES);
  const legacy = await sharp(jpeg, { limitInputPixels: 12_000_000, failOn: 'warning', animated: false })
    .autoOrient().resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#ffffff' }).png().toBuffer();
  buffers.push(legacy); report.legacyRgbPngBytes = legacy.length;
  assert.ok(legacy.length > OCR_MAX_BYTES);
  const normalized = await normalizeOcrImage(jpeg); buffers.push(normalized);
  const enhanced = await enhanceOcrImage(normalized); buffers.push(enhanced);
  report.outputs = [];
  for (const [name, image] of [['normalized', normalized], ['enhanced', enhanced]]) {
    const metadata = await sharp(image).metadata();
    assert.equal(metadata.width, 2048); assert.equal(metadata.height, 1536);
    assert.equal(metadata.channels, 1); assert.equal(metadata.space, 'b-w');
    assert.equal(metadata.exif, undefined); assert.equal(metadata.icc, undefined);
    assert.ok(image.length <= OCR_MAX_BYTES);
    report.outputs.push({ name, bytes: image.length, width: metadata.width, height: metadata.height,
      channels: metadata.channels, space: metadata.space });
  }
  assert.equal(hash(), report.inputSha256);
  report.status = 'completed';
} catch {
  report.status = 'failed'; report.failure = 'SYNTHETIC_NORMALIZATION_FAILED'; process.exitCode = 1;
} finally {
  for (const buffer of buffers) buffer.fill(0);
  writeFileSync(new URL(`../../docs/test-results/phase-10-receipt-normalization-${id}.json`, import.meta.url),
    JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report));
}
