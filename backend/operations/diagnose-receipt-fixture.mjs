// Diagnóstico de UNA fixture pública sintética fija, nunca imágenes del usuario.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createWorker, OEM, PSM } from 'tesseract.js';
import { normalizeOcrImage } from '../dist/modules/receipts/ocr-image.js';
import { parseOcrText } from '../dist/modules/receipts/ocr-values.js';
import { verifiedLocalModels, modelsDirectory } from './local-ocr-models.mjs';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-fixed-synthetic-fixture'
  || process.execArgv[0] !== '--require'
  || process.execArgv[1] !== fileURLToPath(new URL('./local-ocr-offline.cjs', import.meta.url))) throw Error('FIXED_DIAGNOSTIC_ONLY');
const id = randomUUID(), rows = [];
let worker, image, normalized;
const report = { id, syntheticOnly: true, fixedFixture: 'receipt-camera-synthetic.png',
  rawTextSaved: false, api: false, sql: false, rows, status: 'running' };
const timeout = setTimeout(() => process.exit(1), 30000);
try {
  verifiedLocalModels();
  image = readFileSync(new URL('../../frontend/tests/fixtures/receipt-camera-synthetic.png', import.meta.url));
  normalized = await normalizeOcrImage(image);
  worker = await createWorker('spa+eng', OEM.LSTM_ONLY, { langPath: modelsDirectory,
    cacheMethod: 'none', gzip: false, logger: () => {}, errorHandler: () => {} });
  for (const mode of [PSM.SINGLE_BLOCK, PSM.AUTO, PSM.SPARSE_TEXT]) {
    await worker.setParameters({ tessedit_pageseg_mode: mode, user_defined_dpi: '300' });
    const output = await worker.recognize(normalized, {}, { text: true, blocks: false, hocr: false, tsv: false, pdf: false, debug: false });
    const parsed = parseOcrText(output.data.text);
    rows.push({ mode, recognizedCharacters: [...output.data.text.trim()].length,
      confidence: output.data.confidence, candidates: parsed.candidates,
      knownSyntheticTokens: {
        dateLabel: /\bFECHA\b/iu.test(output.data.text), totalLabel: /\bTOTAL\b/iu.test(output.data.text),
        usd: /\bUSD\b/iu.test(output.data.text), exactDate: output.data.text.includes('2026-12-04'),
        exactAmount: output.data.text.includes('20.05'),
      } });
  }
  report.status = 'completed';
} catch { report.status = 'failed'; process.exitCode = 1; }
finally {
  await worker?.terminate(); image?.fill(0); normalized?.fill(0); clearTimeout(timeout);
  writeFileSync(new URL(`../../docs/test-results/phase-10-ocr-fixed-diagnostic-${id}.json`, import.meta.url),
    JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ id, status: report.status, rows }));
}
