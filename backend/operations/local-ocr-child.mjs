import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { createWorker, OEM, PSM } from 'tesseract.js';
import { normalizeOcrImage, enhanceOcrImage } from '../dist/modules/receipts/ocr-image.js';
import { OCR_MAX_BYTES, OCR_MAX_TEXT_BYTES, parseOcrText } from '../dist/modules/receipts/ocr-values.js';
import { verifiedLocalModels, modelsDirectory } from './local-ocr-models.mjs';

if (process.argv.length !== 3 || process.argv[2] !== '--local-ocr-child' || process.connected
  || process.execArgv[0] !== '--require'
  || process.execArgv[1] !== fileURLToPath(new URL('./local-ocr-offline.cjs', import.meta.url))) throw Error('OCR_CHILD_ONLY');
// El proceso padre arranca este módulo con preload que bloquea red, heredado por workers.
let worker, normalized, enhanced, image;
let stage = 'READ_INPUT';
const chunks = []; let received = 0;
try {
  for await (const chunk of process.stdin) {
    received += chunk.length; if (received > OCR_MAX_BYTES) throw Error('OCR_INVALID_IMAGE');
    chunks.push(chunk);
  }
  image = Buffer.concat(chunks);
  for (const chunk of chunks) chunk.fill(0);
  stage = 'NORMALIZE'; normalized = await normalizeOcrImage(image);
  stage = 'VERIFY_MODELS';
  verifiedLocalModels();
  stage = 'WORKER_INIT';
  // v7 declara Lang{code,data}, pero initialize usa l.data como nombre del
  // idioma. Evitar esa ruta: nombres fijos + archivos locales ya verificados.
  worker = await createWorker('spa+eng', OEM.LSTM_ONLY, {
    langPath: modelsDirectory, cacheMethod: 'none', gzip: false, logger: () => {},
    errorHandler: () => {},
  });
  stage = 'RECOGNIZE';
  await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO, user_defined_dpi: '300' });
  const started = performance.now();
  const result = await worker.recognize(normalized, {}, { text: true, blocks: false, hocr: false, tsv: false, pdf: false, debug: false });
  if (Buffer.byteLength(result.data.text) > OCR_MAX_TEXT_BYTES) throw Error('OCR_INVALID_TEXT');
  stage = 'PARSE';
  let text = result.data.text;
  let parsed = parseOcrText(text);
  if (!parsed.warnings.includes('NOT_A_RECEIPT')
    && [parsed.candidates.merchant, parsed.candidates.date, parsed.candidates.total].includes(null)) {
    // Como máximo una segunda segmentación; mismo hijo/worker/timeout15s global.
    // Parsear ambas lecturas juntas mantiene null ante resultados contradictorios.
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    enhanced = await enhanceOcrImage(normalized);
    stage = 'RECOGNIZE';
    const retry = await worker.recognize(enhanced, {}, { text: true, blocks: false, hocr: false, tsv: false, pdf: false, debug: false });
    text += `\n${retry.data.text}`;
    if (Buffer.byteLength(text) > OCR_MAX_TEXT_BYTES) throw Error('OCR_INVALID_TEXT');
    stage = 'PARSE'; parsed = parseOcrText(text);
  }
  // Solo campos acotados de revisión. Nunca texto OCR crudo, EXIF ni datos privados.
  const output = { ...parsed, recognizeMs: Math.round(performance.now() - started),
    sampledRssBytes: process.memoryUsage().rss, normalizedBytes: normalized.length, sharpVersion: sharp.versions.sharp };
  stage = 'TERMINATE';
  await worker.terminate(); worker = undefined;
  process.stdout.write(JSON.stringify(output));
} catch {
  process.stdout.write(JSON.stringify({ error: 'OCR_PROCESSING_FAILED', stage })); process.exitCode = 1;
} finally {
  image?.fill(0); normalized?.fill(0); enhanced?.fill(0); for (const chunk of chunks) chunk.fill(0);
  if (worker) await worker.terminate();
}
