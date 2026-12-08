// DEC-098: solo imagen ficticia interna; no archivos del usuario/API/SQL.
import { mkdirSync, writeFileSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { runLocalOcr } from './local-ocr-runner.mjs';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-synthetic-validated-receipt') throw Error('EXPLICIT_SYNTHETIC_FIXTURE_REQUIRED');
const id = randomUUID();
const name = `FinControl-OCR-VALIDADA-${id.slice(0, 8)}.jpg`;
const expected = { merchant: 'TIENDA ALFA', date: '2026-12-04', total: '20.05', currency: 'USD', category: null };
const report = { id, decision: 'DEC-098', status: 'running', syntheticOnly: true,
  name, expected, realOcr: true, realAndroid: false, rawTextSaved: false, sql: false, api: false };
let image, recompressed;
try {
  const lines = ['FACTURA FICTICIA - SOLO PRUEBAS', 'COMERCIO: TIENDA ALFA',
    'FECHA: 2026-12-04', 'SUBTOTAL: USD 18.00', 'TOTAL: USD 20.05', 'NO REGISTRAR GASTOS'];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1050"><rect width="100%" height="100%" fill="white"/><g font-family="Arial" font-size="44" fill="black">${lines.map((line, i) => `<text x="70" y="${100 + i * 140}">${line}</text>`).join('')}</g></svg>`;
  image = await sharp(Buffer.from(svg)).jpeg({ quality: 95 }).toBuffer();
  const first = await runLocalOcr(image);
  report.originalCandidates = first.candidates;
  assert.deepEqual(first.candidates, expected);
  // Aproxima reencodeJPEG90 del preview; no sustituye encoder/canvasWebView real.
  recompressed = await sharp(image).resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 90 }).toBuffer();
  const second = await runLocalOcr(recompressed);
  report.recompressedCandidates = second.candidates;
  assert.deepEqual(second.candidates, expected);
  const folder = new URL('../storage/receipt-fixtures/', import.meta.url);
  mkdirSync(folder, { recursive: true });
  writeFileSync(new URL(name, folder), image, { flag: 'wx' });
  report.sha256 = createHash('sha256').update(image).digest('hex');
  report.bytes = image.length; report.width = 1500; report.height = 1050;
  report.localPath = `backend/storage/receipt-fixtures/${name}`;
  report.status = 'completed';
} catch {
  report.status = 'failed'; report.failure = 'SYNTHETIC_FIXTURE_VALIDATION_FAILED'; process.exitCode = 1;
} finally {
  image?.fill(0); recompressed?.fill(0);
  writeFileSync(new URL(`../../docs/test-results/phase-10-validated-receipt-${id}.json`, import.meta.url),
    JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ id, status: report.status, name, path: report.localPath, sha256: report.sha256 }));
}
