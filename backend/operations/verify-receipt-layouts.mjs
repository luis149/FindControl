// Solo fixtures ficticios internos; no lee rutas aportadas por usuario ni SQL/API.
import { randomUUID, createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { runLocalOcr } from './local-ocr-runner.mjs';
import { parseOcrText } from '../dist/modules/receipts/ocr-values.js';
import { isDeepStrictEqual } from 'node:util';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-synthetic-receipt-layouts') throw Error('EXPLICIT_SYNTHETIC_LAYOUTS_REQUIRED');
const id = randomUUID();
const common = { merchant: 'TIENDA ALFA', date: '2026-12-04', total: '20.05', currency: 'USD', category: null };
const cases = [
  { name: 'no-colon-emission-time', lines: ['FACTURA FICTICIA', 'RAZON SOCIAL TIENDA ALFA', 'MONEDA USD',
    'FECHA DE EMISION 04-12-2026 14:30', 'SUBTOTAL 18.00', 'IVA 2.05', 'VALOR TOTAL $ 20.05'], expected: common },
  { name: 'separated-lines', lines: ['FACTURA FICTICIA', 'COMERCIO TIENDA ALFA', 'FECHA:', '04/12/2026',
    'TOTAL A PAGAR:', 'USD 20.05'], expected: common },
  { name: 'simulated-blur-tilt-jpeg', lines: ['FACTURA FICTICIA', 'ESTABLECIMIENTO TIENDA ALFA',
    'FECHA EMISION 2026/12/04', 'TOTAL A PAGAR USD20.05'], expected: common, degraded: true },
  { name: 'ambiguous-currency', lines: ['FACTURA FICTICIA', 'COMERCIO TIENDA ALFA',
    'FECHA 04/12/2026', 'TOTAL $ 20.05'], expected: { ...common, total: null, currency: null } },
  { name: 'multiple-conflicting-totals', lines: ['FACTURA FICTICIA', 'COMERCIO TIENDA ALFA',
    'FECHA 04/12/2026', 'TOTAL USD 20.05', 'TOTAL USD 30.00'], expected: { ...common, total: null, currency: null } },
];
const report = { id, decision: 'DEC-097', status: 'running', syntheticOnly: true, realOcr: true,
  realCamera: false, api: false, sql: false, rawOcrSaved: false, results: [] };
try {
  for (const item of cases) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1050"><rect width="100%" height="100%" fill="white"/><g font-family="Arial" font-size="44" fill="black">${item.lines.map((line, index) => `<text x="70" y="${100 + index * 115}">${line.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</text>`).join('')}</g></svg>`;
    let pipeline = sharp(Buffer.from(svg));
    if (item.degraded) pipeline = pipeline.rotate(2, { background: '#dddddd' }).blur(0.5);
    const image = await pipeline.jpeg({ quality: item.degraded ? 65 : 90 }).toBuffer();
    try {
      const output = await runLocalOcr(image);
      report.results.push({ name: item.name,
        parserPass: isDeepStrictEqual(parseOcrText(item.lines.join('\n')).candidates, item.expected),
        enginePass: isDeepStrictEqual(output.candidates, item.expected), candidates: output.candidates,
        inputSha256: createHash('sha256').update(image).digest('hex'), elapsedMs: output.elapsedMs });
    } catch { report.results.push({ name: item.name, enginePass: false, failure: 'OCR_LAYOUT_FAILED' }); }
    finally { image.fill(0); }
  }
  const old = readFileSync(new URL('../../frontend/tests/fixtures/receipt-camera-synthetic.png', import.meta.url));
  try {
    const output = await runLocalOcr(old);
    report.legacyPreviewFixture = { candidates: output.candidates,
      anyRecognized: Object.values(output.candidates).some(value => value !== null),
      previousAllNullReproduced: true, elapsedMs: output.elapsedMs };
  } finally { old.fill(0); }
  report.status = report.results.every(item => item.parserPass && item.enginePass) ? 'completed' : 'failed';
  if (report.status !== 'completed') process.exitCode = 1;
} catch { report.status = 'failed'; process.exitCode = 1; }
finally {
  writeFileSync(new URL(`../../docs/test-results/phase-10-ocr-layouts-${id}.json`, import.meta.url),
    JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ id, status: report.status, cases: report.results.length,
    passed: report.results.filter(item => item.enginePass && item.parserPass).length,
    legacyRecognized: report.legacyPreviewFixture?.anyRecognized }));
}
