// Decoder aislado sin red/credenciales; solo stdin→PNG por stdout.
import { fileURLToPath } from 'node:url';
import { normalizeOcrImage } from '../dist/modules/receipts/ocr-image.js';
if (process.argv.slice(2).join(' ') !== '--prepare-ocr-image'
  || process.execArgv[0] !== '--require'
  || process.execArgv[1] !== fileURLToPath(new URL('./local-ocr-offline.cjs', import.meta.url))) process.exit(1);
const chunks = []; let bytes = 0, image, normalized;
try {
  for await (const chunk of process.stdin) {
    bytes += chunk.length;
    if (bytes > 5 * 1024 * 1024) throw Error('OCR_INVALID_IMAGE');
    chunks.push(chunk);
  }
  image = Buffer.concat(chunks);
  normalized = await normalizeOcrImage(image);
  await new Promise((resolve, reject) => process.stdout.write(normalized, error => error ? reject(error) : resolve()));
} catch { process.exitCode = 1; }
finally { for (const chunk of chunks) chunk.fill(0); image?.fill(0); normalized?.fill(0); }
