// Preparación explícita; no llamada por servidor/build/test ordinarios.
import { existsSync, mkdirSync, writeFileSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { modelFiles, modelRevision, modelsUrl, verifiedLocalModels } from './local-ocr-models.mjs';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-local-ocr-model-download') throw Error('EXPLICIT_OCR_DOWNLOAD_REQUIRED');
if (existsSync(modelsUrl)) {
  verifiedLocalModels(); console.log('Modelos locales existentes verificados; sin descarga/sobrescritura.');
} else {
  const files = [];
  for (const item of modelFiles) {
    const response = await fetch(`https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/${modelRevision}/${item.name}`,
      { redirect: 'error', signal: AbortSignal.timeout(30000) });
    if (!response.ok || !response.body) throw Error('OCR_MODEL_DOWNLOAD_FAILED');
    let size = 0; const chunks = [];
    for await (const chunk of response.body) {
      size += chunk.length; if (size > item.bytes) throw Error('OCR_MODEL_SIZE_MISMATCH');
      chunks.push(chunk);
    }
    const data = Buffer.concat(chunks);
    if (size !== item.bytes || createHash('sha256').update(data).digest('hex') !== item.sha256) throw Error('OCR_MODEL_HASH_MISMATCH');
    files.push({ ...item, data });
  }
  mkdirSync(modelsUrl, { recursive: true });
  if (lstatSync(modelsUrl).isSymbolicLink()) throw Error('OCR_UNSAFE_DIRECTORY');
  writeFileSync(new URL('.fincontrol-ocr-model-owner', modelsUrl), 'FinControl local OCR models v1\n', { flag: 'wx' });
  for (const file of files) writeFileSync(new URL(file.name, modelsUrl), file.data, { flag: 'wx' });
  verifiedLocalModels(); console.log('Modelos preparados/verificados localmente, sin activar OCR.');
}
