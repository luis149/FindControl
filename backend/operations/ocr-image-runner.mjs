import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { OCR_MAX_BYTES, ocrImageHeader } from '../dist/modules/receipts/ocr-values.js';

export async function prepareOcrImage(image, signal) {
  ocrImageHeader(image);
  if (signal.aborted) throw Error('OCR_CANCELLED');
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--require',
      fileURLToPath(new URL('./local-ocr-offline.cjs', import.meta.url)),
      fileURLToPath(new URL('./ocr-image-child.mjs', import.meta.url)), '--prepare-ocr-image'], {
      shell: false, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'],
      env: { SystemRoot: process.env.SystemRoot, WINDIR: process.env.WINDIR,
        TEMP: process.env.TEMP, TMP: process.env.TMP },
    });
    const chunks = []; let bytes = 0, failure;
    const stop = code => { failure ??= code; child.kill('SIGKILL'); };
    const cancel = () => stop('OCR_CANCELLED');
    const timer = setTimeout(() => stop('OCR_TIMEOUT'), 15000);
    signal.addEventListener('abort', cancel, { once: true });
    if (signal.aborted) cancel();
    child.stdout.on('data', chunk => {
      bytes += chunk.length;
      if (bytes > OCR_MAX_BYTES) { chunk.fill(0); stop('OCR_OUTPUT_LIMIT'); }
      else chunks.push(chunk);
    });
    child.stderr.resume();
    child.stdin.on('error', () => {});
    child.once('error', () => { failure ??= 'OCR_PROCESS_FAILED'; });
    child.once('close', code => {
      clearTimeout(timer); signal.removeEventListener('abort', cancel);
      const output = Buffer.concat(chunks);
      for (const chunk of chunks) chunk.fill(0);
      if (failure || code !== 0) { output.fill(0); reject(Error(failure ?? 'OCR_INVALID_IMAGE')); return; }
      try { ocrImageHeader(output); resolve(output); }
      catch { output.fill(0); reject(Error('OCR_INVALID_IMAGE')); }
    });
    child.stdin.end(image);
  });
}
