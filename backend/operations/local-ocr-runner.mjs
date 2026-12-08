import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ocrImageHeader } from '../dist/modules/receipts/ocr-values.js';
import { civilDate, positiveCents } from '../dist/modules/ledger/values.js';

let busy = false;
const childPath = fileURLToPath(new URL('./local-ocr-child.mjs', import.meta.url));
const offlinePath = fileURLToPath(new URL('./local-ocr-offline.cjs', import.meta.url));
function validOutput(value) {
  if (!value || typeof value !== 'object'
    || Object.keys(value).sort().join(',') !== 'candidates,normalizedBytes,recognizeMs,sampledRssBytes,sharpVersion,warnings') return false;
  const c = value.candidates;
  if (!c || Object.keys(c).sort().join(',') !== 'category,currency,date,merchant,total'
    || c.category !== null || ![null, 'USD'].includes(c.currency)
    || (c.merchant !== null && (typeof c.merchant !== 'string' || !c.merchant.trim() || [...c.merchant].length > 120
      || /[\u0000-\u001f\u007f-\u009f]/u.test(c.merchant)))) return false;
  if (c.date !== null) civilDate(c.date);
  if (c.total !== null) positiveCents(c.total);
  if ((c.total !== null) !== (c.currency === 'USD')) return false;
  if (!Array.isArray(value.warnings) || value.warnings.length > 3
    || !value.warnings.every(w => ['MANUAL_REVIEW_REQUIRED', 'CATEGORY_REQUIRED', 'NOT_A_RECEIPT'].includes(w))
    || !value.warnings.includes('MANUAL_REVIEW_REQUIRED') || !value.warnings.includes('CATEGORY_REQUIRED')) return false;
  return ['sampledRssBytes', 'recognizeMs', 'normalizedBytes'].every(key => Number.isSafeInteger(value[key]) && value[key] >= 0)
    && value.normalizedBytes <= 5 * 1024 * 1024 && value.sharpVersion === '0.35.6';
}
export async function runLocalOcr(image, { signal, timeoutMs = 15000 } = {}) {
  if (busy) throw Error('OCR_BUSY');
  ocrImageHeader(image);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30000) throw Error('OCR_INVALID_TIMEOUT');
  if (signal?.aborted) throw Error('OCR_CANCELLED');
  busy = true;
  const started = performance.now();
  try {
    return await new Promise((resolve, reject) => {
      // Sin shell, NODE_OPTIONS, .env, SQL, credenciales o argumentos del usuario.
      const env = { SystemRoot: process.env.SystemRoot, WINDIR: process.env.WINDIR,
        TEMP: process.env.TEMP, TMP: process.env.TMP };
      const child = spawn(process.execPath, ['--require', offlinePath, childPath, '--local-ocr-child'],
        { shell: false, windowsHide: true, env, stdio: ['pipe', 'pipe', 'pipe'] });
      const stdout = []; let bytes = 0, stopped;
      const stop = code => { stopped ??= code; child.kill('SIGKILL'); };
      const timer = setTimeout(() => stop('OCR_TIMEOUT'), timeoutMs);
      const cancel = () => stop('OCR_CANCELLED');
      signal?.addEventListener('abort', cancel, { once: true });
      if (signal?.aborted) cancel();
      child.stdout.on('data', chunk => {
        bytes += chunk.length;
        if (bytes > 8192) stop('OCR_OUTPUT_LIMIT'); else stdout.push(chunk);
      });
      child.stderr.resume(); // No registrar mensajes privados de decoder/motor.
      child.stdin.on('error', () => {}); // EPIPE de un hijo terminado.
      child.once('error', () => { stopped ??= 'OCR_PROCESS_FAILED'; });
      child.once('close', code => {
        clearTimeout(timer); signal?.removeEventListener('abort', cancel);
        if (stopped || code !== 0) {
          let stage = '';
          try {
            const output = JSON.parse(Buffer.concat(stdout).toString('utf8'));
            if (['READ_INPUT', 'NORMALIZE', 'VERIFY_MODELS', 'WORKER_INIT', 'RECOGNIZE', 'PARSE', 'TERMINATE'].includes(output.stage)) stage = `:${output.stage}`;
          } catch { /* Salida ausente/malformada no se interpola. */ }
          reject(Error(stopped ?? `OCR_PROCESSING_FAILED${stage}`)); return;
        }
        try {
          const value = JSON.parse(Buffer.concat(stdout).toString('utf8'));
          if (!validOutput(value)) throw Error('INVALID');
          resolve({ ...value, elapsedMs: Math.round(performance.now() - started) });
        } catch { reject(Error('OCR_INVALID_OUTPUT')); }
      });
      child.stdin.end(Buffer.from(image));
    });
  } finally { busy = false; }
}
