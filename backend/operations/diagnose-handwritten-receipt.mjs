// Diagnóstico exclusivo de la foto FICTICIA autorizada por el propietario.
// No acepta rutas arbitrarias, no registra texto OCR crudo ni cambia producción.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createWorker, OEM, PSM } from 'tesseract.js';
import { normalizeOcrImage, enhanceOcrImage } from '../dist/modules/receipts/ocr-image.js';
import { parseOcrText } from '../dist/modules/receipts/ocr-values.js';
import { verifiedLocalModels, modelsDirectory } from './local-ocr-models.mjs';
import { runLocalOcr } from './local-ocr-runner.mjs';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-fixed-fictitious-handwritten-photo'
  || process.execArgv[0] !== '--require'
  || process.execArgv[1] !== fileURLToPath(new URL('./local-ocr-offline.cjs', import.meta.url))) throw Error('FIXED_HANDWRITTEN_DIAGNOSTIC_ONLY');
const expectedHash = '93b525e2064408fa242998229c3b73807566891ab9b5d9af2b3ba6f3dbcbc7c3';
const id = randomUUID(), rows = [];
const report = { id, decision: 'DEC-105', status: 'running', ownerAuthorizedFictitiousPhoto: true,
  rawTextSaved: false, api: false, sql: false, inputSha256: expectedHash, rows };
let image, normalized, enhanced, worker;
// Solo diagnóstico secuencial de tres segmentaciones; NO cambia timeout de producción15s.
const deadline = setTimeout(() => process.exit(1), 45000);
try {
  image = readFileSync(new URL('../storage/receipt-fixtures/WhatsApp Image 2026-12-07 at 19.06.22.jpeg', import.meta.url));
  if (createHash('sha256').update(image).digest('hex') !== expectedHash) throw Error('FIXTURE_HASH_CHANGED');
  verifiedLocalModels();
  report.inputBytes = image.length;
  const actual = await runLocalOcr(image);
  report.productionPipeline = { candidates: actual.candidates, warnings: actual.warnings,
    elapsedMs: actual.elapsedMs, normalizedBytes: actual.normalizedBytes };
  normalized = await normalizeOcrImage(image); enhanced = await enhanceOcrImage(normalized);
  worker = await createWorker('spa+eng', OEM.LSTM_ONLY, { langPath: modelsDirectory,
    cacheMethod: 'none', gzip: false, logger: () => {}, errorHandler: () => {} });
  for (const [name, mode, input] of [
    ['production-first', PSM.AUTO, normalized],
    ['production-retry', PSM.SPARSE_TEXT, enhanced],
    ['diagnostic-block', PSM.SINGLE_BLOCK, normalized],
  ]) {
    await worker.setParameters({ tessedit_pageseg_mode: mode, user_defined_dpi: '300' });
    const result = await worker.recognize(input, {}, { text: true, blocks: false, hocr: false, tsv: false, pdf: false, debug: false });
    const text = result.data.text;
    const parsed = parseOcrText(text);
    rows.push({ name, recognizedCharacters: [...text.trim()].length, confidence: result.data.confidence,
      candidates: parsed.candidates, signals: {
        commerceLabel: /\bCOMERCIO\b/iu.test(text), dateLabel: /\bFECHA\b/iu.test(text),
        totalLabel: /\bTOTAL\b/iu.test(text), usd: /\bUSD\b/iu.test(text),
        merchantExact: /\bTIENDA\s+ALFA\b/iu.test(text), dateExact: text.includes('2026-12-07'),
        amountExact: /20[.,]05/u.test(text),
      } });
  }
  report.humanReferenceParserOnlyNotOcr = parseOcrText('COMERCIO: TIENDA ALFA\nFECHA: 2026-12-07\nTOTAL: USD 20.05').candidates;
  if (createHash('sha256').update(readFileSync(new URL('../storage/receipt-fixtures/WhatsApp Image 2026-12-07 at 19.06.22.jpeg', import.meta.url))).digest('hex') !== expectedHash) throw Error('FIXTURE_CHANGED');
  report.originalUnchanged = true; report.status = 'completed';
} catch (error) {
  report.status = 'failed';
  report.failure = error instanceof Error && /^OCR_[A-Z_]+(?::[A-Z_]+)?$/.test(error.message)
    ? error.message : 'FIXED_HANDWRITTEN_DIAGNOSTIC_FAILED';
  process.exitCode = 1;
} finally {
  await worker?.terminate(); image?.fill(0); normalized?.fill(0); enhanced?.fill(0); clearTimeout(deadline);
  writeFileSync(new URL(`../../docs/test-results/phase-10-handwritten-diagnostic-${id}.json`, import.meta.url),
    JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report));
}
