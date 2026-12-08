// Ensayo solo sintético, no lee imágenes/rutas del usuario, API, .env o SQL.
import { randomUUID, createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { runLocalOcr } from './local-ocr-runner.mjs';
import { verifiedLocalModels, modelRevision } from './local-ocr-models.mjs';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-synthetic-local-ocr') throw Error('EXPLICIT_SYNTHETIC_OCR_REQUIRED');
const models = verifiedLocalModels().map(({ name, bytes, sha256 }) => ({ name, bytes, sha256 }));
const id = randomUUID(), results = [];
const cases = [
  { name: 'spanish-decimal-dot', lines: ['FACTURA FICTICIA', 'COMERCIO: TIENDA FICTICIA', 'FECHA: 2026-12-04', 'SUBTOTAL: USD 18.00', 'TOTAL: USD 20.05'],
    expected: { merchant: 'TIENDA FICTICIA', date: '2026-12-04', total: '20.05', currency: 'USD', category: null } },
  { name: 'comma-and-local-date', lines: ['FACTURA DE PRUEBA', 'COMERCIO: LIBRERIA FICTICIA', 'FECHA: 04/12/2026', 'TOTAL A PAGAR: USD 42,70'],
    expected: { merchant: 'LIBRERIA FICTICIA', date: '2026-12-04', total: '42.70', currency: 'USD', category: null } },
  { name: 'ambiguous-total', lines: ['FACTURA FICTICIA', 'COMERCIO: TIENDA FICTICIA', 'FECHA: 2026-12-04', 'TOTAL: USD 20.05', 'TOTAL: USD 30.00'],
    expected: { merchant: 'TIENDA FICTICIA', date: '2026-12-04', total: null, currency: null, category: null } },
  { name: 'synthetic-transfer-not-expense', lines: ['TRANSFERENCIA EXITOSA', 'COMERCIO: FICTICIO', 'FECHA: 2026-12-04', 'TOTAL: USD 20.05'],
    expected: { merchant: null, date: null, total: null, currency: null, category: null } },
];
let report = { id, status: 'running', engine: 'tesseract.js@7.0.0', sharp: '0.35.6', modelRevision, models,
  transport: 'stdin bytes to isolated Node process', network: 'Node hooks deny network in child and inherited workers; not OS sandbox',
  realEngine: true, syntheticOnly: true, apiEnabled: false, writesFinancialData: false, results };
try {
  for (const item of cases) {
    // SVG solo se genera internamente para construir fixture PNG; no se acepta como entrada OCR.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="750"><rect width="100%" height="100%" fill="white"/><g font-family="Arial" font-size="44" fill="black">${item.lines.map((line, i) => `<text x="65" y="${90 + i * 95}">${line}</text>`).join('')}</g></svg>`;
    const image = await sharp(Buffer.from(svg)).png().toBuffer();
    const inputSha256 = createHash('sha256').update(image).digest('hex');
    const output = await runLocalOcr(image);
    image.fill(0);
    const observed = { name: item.name, pass: false, inputSha256, ...output };
    results.push(observed);
    assert.deepEqual(output.candidates, item.expected);
    if (item.name.includes('transfer')) assert.ok(output.warnings.includes('NOT_A_RECEIPT'));
    observed.pass = true;
  }
  report.status = 'completed';
} catch (error) {
  report.status = 'failed'; report.failure = 'OCR_SYNTHETIC_ASSERTION_OR_ENGINE_FAILED';
  const allowed = /^(?:OCR_[A-Z_]+(?::[A-Z_]+)?|ERR_ASSERTION)$/;
  report.failureCode = error.code === 'ERR_ASSERTION' ? 'CANDIDATE_MISMATCH'
    : allowed.test(error.message) ? error.message : 'UNCLASSIFIED_SYNTHETIC_FAILURE';
  // Mensaje fijo en informe; no serializar texto de motor o archivos personales.
  process.exitCode = 1;
} finally {
  const target = new URL(`../../docs/test-results/phase-10-local-ocr-${id}.json`, import.meta.url);
  mkdirSync(new URL('../../docs/test-results/', import.meta.url), { recursive: true });
  writeFileSync(target, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ id, status: report.status, casesPassed: results.filter(item => item.pass).length,
    ...(report.failureCode ? { failureCode: report.failureCode } : {}), report: `docs/test-results/phase-10-local-ocr-${id}.json` }));
}
