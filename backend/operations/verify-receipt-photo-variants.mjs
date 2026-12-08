// Imágenes generadas internamente: nunca lee fotos/galería, cuenta, .env o SQL.
import { randomUUID, createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import sharp from 'sharp';
import { runLocalOcr } from './local-ocr-runner.mjs';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-synthetic-photo-variants') throw Error('EXPLICIT_SYNTHETIC_PHOTOS_REQUIRED');
const id = randomUUID();
const expected = { merchant: 'TIENDA ALFA', date: '2026-12-07', total: '20.05', currency: 'USD', category: null };
const cases = [
  { name: 'word-three-lines', total: 'TOTAL: USD 20.05' },
  { name: 'spaced-decimal', total: 'TOTAL: USD 20 . 05' },
  { name: 'currency-symbol', total: 'TOTAL: USD $ 20.05' },
  { name: 'currency-next-line', total: 'TOTAL: USD', continuation: '20.05' },
  { name: 'reduced-contrast-blur-tilt', total: 'TOTAL: USD 20.05', degraded: true },
  { name: 'conflicting-total', total: 'TOTAL: USD 20.05', continuation: 'TOTAL: USD 30.00',
    expected: { ...expected, total: null, currency: null } },
  { name: 'no-decimal-not-guessed', total: 'TOTAL: USD 2005',
    expected: { ...expected, total: null, currency: null } },
];
const report = { id, decision: 'DEC-100', status: 'running', syntheticOnly: true,
  realOcr: true, realCamera: false, api: false, sql: false, rawOcrSaved: false, results: [] };
try {
  for (const item of cases) {
    const lines = ['COMERCIO: TIENDA ALFA', 'FECHA: 2026-12-07', item.total,
      ...(item.continuation ? [item.continuation] : [])];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1050"><rect width="100%" height="100%" fill="${item.degraded ? '#c8c8c8' : 'white'}"/><g font-family="Arial" font-size="44" fill="${item.degraded ? '#555555' : 'black'}">${lines.map((line, i) => `<text x="70" y="${100 + i * 115}">${line}</text>`).join('')}</g></svg>`;
    let pipeline = sharp(Buffer.from(svg));
    if (item.degraded) pipeline = pipeline.rotate(2, { background: '#c8c8c8' }).blur(0.6);
    const image = await pipeline.jpeg({ quality: item.degraded ? 55 : 90 }).toBuffer();
    try {
      const result = await runLocalOcr(image);
      report.results.push({ name: item.name, pass: isDeepStrictEqual(result.candidates, item.expected ?? expected),
        candidates: result.candidates, inputSha256: createHash('sha256').update(image).digest('hex'), elapsedMs: result.elapsedMs });
    } catch { report.results.push({ name: item.name, pass: false, failure: 'OCR_PHOTO_VARIANT_FAILED' }); }
    finally { image.fill(0); }
  }
  report.status = report.results.every(item => item.pass) ? 'completed' : 'failed';
  if (report.status !== 'completed') process.exitCode = 1;
} finally {
  writeFileSync(new URL(`../../docs/test-results/phase-10-ocr-photo-variants-${id}.json`, import.meta.url),
    JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ id, status: report.status, cases: report.results.length,
    passed: report.results.filter(item => item.pass).length }));
}
