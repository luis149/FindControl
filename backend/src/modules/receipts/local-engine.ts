import { ocrResult, type ReceiptOcrEngine } from './contracts.js';

/** Reutiliza el proceso aislado probado; no carga Sharp/Tesseract en la API. */
export async function createLocalReceiptOcr(): Promise<ReceiptOcrEngine> {
  const runner: unknown = await import(new URL('../../../operations/local-ocr-runner.mjs', import.meta.url).href);
  const models: unknown = await import(new URL('../../../operations/local-ocr-models.mjs', import.meta.url).href);
  if (!runner || typeof runner !== 'object' || !('runLocalOcr' in runner) || typeof runner.runLocalOcr !== 'function'
    || !models || typeof models !== 'object' || !('verifiedLocalModels' in models) || typeof models.verifiedLocalModels !== 'function') throw Error('OCR_UNAVAILABLE');
  (models.verifiedLocalModels as () => unknown)(); // Fallar antes de escuchar si faltan hashes/recursos.
  const run = runner.runLocalOcr as (image: Uint8Array, options: { signal: AbortSignal }) => Promise<unknown>;
  const jobs = new Map<AbortController, Promise<unknown>>();
  let closed = false;
  return {
    get available() { return !closed; },
    async extract(image, signal) {
      if (closed) throw Error('OCR_UNAVAILABLE');
      const controller = new AbortController();
      const task = run(image, { signal: AbortSignal.any([signal, controller.signal]) });
      jobs.set(controller, task);
      try { return ocrResult(await task); }
      finally { jobs.delete(controller); }
    },
    async close() {
      closed = true;
      for (const controller of jobs.keys()) controller.abort();
      await Promise.allSettled(jobs.values());
    },
  };
}
