import { createHash } from 'node:crypto';
import { readFileSync, lstatSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const modelRevision = '87416418657359cb625c412a48b6e1d6d41c29bd';
export const modelFiles = Object.freeze([
  { name: 'eng.traineddata', bytes: 4113088, sha256: '7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2' },
  { name: 'spa.traineddata', bytes: 2294433, sha256: '6f2e04d02774a18f01bed44b1111f2cd7f3ba7ac9dc4373cd3f898a40ea6b464' },
  { name: 'LICENSE', bytes: 11358, sha256: 'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30' },
]);
export const modelsUrl = new URL('../storage/ocr-local/', import.meta.url);
export function verifiedLocalModels() {
  if (lstatSync(modelsUrl).isSymbolicLink()
    || readFileSync(new URL('.fincontrol-ocr-model-owner', modelsUrl), 'utf8') !== 'FinControl local OCR models v1\n') throw Error('OCR_MODELS_UNAVAILABLE');
  return modelFiles.map(item => {
    const file = new URL(item.name, modelsUrl), stat = lstatSync(file);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || stat.size !== item.bytes) throw Error('OCR_MODELS_UNAVAILABLE');
    const data = readFileSync(file);
    if (createHash('sha256').update(data).digest('hex') !== item.sha256) throw Error('OCR_MODELS_UNAVAILABLE');
    return { ...item, data };
  });
}
export const modelsDirectory = fileURLToPath(modelsUrl);
