import type { AiBudget } from '../assistant/budget.js';
import { validGeminiKey } from '../assistant/credentials.js';
import { ocrResult, type ReceiptOcrEngine } from './contracts.js';
import { ocrImageHeader } from './ocr-values.js';
import { receiptGeminiInstructions, receiptGeminiSchema } from './gemini-prompt.js';

export interface ReceiptGeminiConfig {
  apiKey: string; model: string; dailyLimit: number; maxOutputTokens: number;
}
type Prepare = (image: Uint8Array, signal: AbortSignal) => Promise<Uint8Array>;
export interface ReceiptGeminiDiagnostic {
  stage: 'preparing' | 'reserving' | 'request' | 'response';
  reason: 'cancelled' | 'deadline_exceeded' | 'limit_reached' | 'preparation_failed'
    | 'reservation_failed' | 'transport_failed' | 'http_error' | 'invalid_output';
  http_status?: number;
}

/** REST Interactions; límite de respuesta y JSON validado además del esquema remoto. */
async function readCandidates(response: Response): Promise<ReturnType<typeof ocrResult>> {
  if (!response.ok) { await response.body?.cancel(); throw Error('OCR_PROVIDER_FAILED'); }
  if (!response.body) throw Error('OCR_INVALID_OUTPUT');
  const reader = response.body.getReader(), chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      size += item.value.byteLength;
      if (size > 64 * 1024 || chunks.length >= 1024) {
        item.value.fill(0); throw Error('OCR_INVALID_OUTPUT');
      }
      chunks.push(item.value);
    }
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || typeof value !== 'object' || !('status' in value) || value.status !== 'completed'
      || !('steps' in value) || !Array.isArray(value.steps)) throw Error('OCR_INVALID_OUTPUT');
    const texts: string[] = [];
    for (const step of value.steps as unknown[]) {
      if (!step || typeof step !== 'object' || !('type' in step)) throw Error('OCR_INVALID_OUTPUT');
      if (step.type === 'thought') continue;
      if (step.type !== 'model_output' || !('content' in step) || !Array.isArray(step.content)) throw Error('OCR_INVALID_OUTPUT');
      for (const part of step.content as unknown[]) {
        if (!part || typeof part !== 'object' || !('type' in part) || part.type !== 'text'
          || !('text' in part) || typeof part.text !== 'string') throw Error('OCR_INVALID_OUTPUT');
        texts.push(part.text);
      }
    }
    if (texts.length !== 1 || Buffer.byteLength(texts[0]!) > 4096) throw Error('OCR_INVALID_OUTPUT');
    const candidates: unknown = JSON.parse(texts[0]!);
    const result = ocrResult({ candidates, warnings: ['MANUAL_REVIEW_REQUIRED', 'CATEGORY_REQUIRED'] });
    if (result.candidates.merchant && /[<>]/u.test(result.candidates.merchant)) throw Error('OCR_INVALID_OUTPUT');
    return result;
  } finally { await reader.cancel().catch(() => {}); for (const chunk of chunks) chunk.fill(0); }
}

/** Un intento por llamada, sin retries/fallback/Files API ni retención propia de imágenes. */
export function createGeminiReceiptOcr(config: ReceiptGeminiConfig, budget: AiBudget,
  options: { prepare: Prepare; fetcher?: typeof fetch; timeoutMs?: number;
    diagnostic?: (value: ReceiptGeminiDiagnostic) => void }): ReceiptOcrEngine {
  const timeoutMs = options.timeoutMs ?? 30000, fetcher = options.fetcher ?? fetch;
  if (!validGeminiKey(config.apiKey) || !/^gemini-[a-z0-9.-]{1,72}$/.test(config.model)
    || !Number.isInteger(config.dailyLimit) || config.dailyLimit < 1 || config.dailyLimit > 10
    || !Number.isInteger(config.maxOutputTokens) || config.maxOutputTokens < 300 || config.maxOutputTokens > 1200
    || !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30000) throw Error('OCR_INVALID_CONFIGURATION');
  let closed = false, active: AbortController | undefined, pending: Promise<unknown> | undefined;
  let closing: Promise<void> | undefined;
  return {
    provider: 'google-gemini',
    get available() { return !closed; },
    async extract(image, signal) {
      if (closed) throw Error('OCR_UNAVAILABLE');
      if (active) throw Error('OCR_BUSY');
      if (signal.aborted) throw Error('OCR_CANCELLED');
      ocrImageHeader(image);
      const controller = new AbortController(); active = controller;
      const combined = AbortSignal.any([signal, controller.signal]);
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      pending = (async () => {
        let normalized: Uint8Array | undefined;
        let stage: ReceiptGeminiDiagnostic['stage'] = 'preparing';
        let httpStatus: number | undefined;
        try {
          normalized = await options.prepare(image, combined);
          const header = ocrImageHeader(normalized);
          if (header.mime !== 'image/png' || combined.aborted) throw Error('OCR_INVALID_IMAGE');
          stage = 'reserving';
          await budget.reserve(); // Contador OCR separado; fallos externos también consumen.
          if (combined.aborted) throw Error('OCR_CANCELLED');
          stage = 'request';
          const response = await fetcher('https://generativelanguage.googleapis.com/v1beta/interactions', {
            method: 'POST', redirect: 'error', credentials: 'omit', signal: combined,
            headers: { 'x-goog-api-key': config.apiKey, 'Content-Type': 'application/json', 'Api-Revision': '2026-05-20' },
            body: JSON.stringify({
              model: config.model, store: false, stream: false, background: false,
              system_instruction: receiptGeminiInstructions,
              input: [{ type: 'text', text: 'Lee únicamente los campos de esta factura; aplica las reglas del sistema.' },
                { type: 'image', mime_type: 'image/png', data: Buffer.from(normalized).toString('base64') }],
              generation_config: { max_output_tokens: config.maxOutputTokens, thinking_summaries: 'none', tool_choice: 'none' },
              response_format: { type: 'text', mime_type: 'application/json', schema: receiptGeminiSchema },
            }),
          });
          stage = 'response'; httpStatus = response.status;
          const result = await readCandidates(response);
          if (combined.aborted) throw Error('OCR_CANCELLED');
          return result;
        } catch (error) {
          const limit = error instanceof Error && error.message === 'AI_LIMIT_REACHED';
          const reason: ReceiptGeminiDiagnostic['reason'] = signal.aborted ? 'cancelled'
            : controller.signal.aborted ? 'deadline_exceeded' : limit ? 'limit_reached'
              : stage === 'preparing' ? 'preparation_failed' : stage === 'reserving' ? 'reservation_failed'
                : stage === 'request' ? 'transport_failed' : httpStatus !== undefined && (httpStatus < 200 || httpStatus >= 300)
                  ? 'http_error' : 'invalid_output';
          // Solo enums/HTTP numérico, nunca error.message/cause/body ni imagen/clave.
          try { options.diagnostic?.({ stage, reason, ...(httpStatus !== undefined ? { http_status: httpStatus } : {}) }); }
          catch { /* Un fallo del diagnóstico no sustituye ni expone el error original. */ }
          if (error instanceof Error && error.message === 'AI_LIMIT_REACHED') throw Error('OCR_LIMIT_REACHED');
          throw Error(combined.aborted ? 'OCR_CANCELLED' : 'OCR_PROVIDER_FAILED');
        } finally { normalized?.fill(0); clearTimeout(timer); active = undefined; }
      })();
      return pending;
    },
    close() {
      closed = true; active?.abort();
      closing ??= (async () => { await pending?.catch(() => {}); await budget.close(); })();
      return closing;
    },
  };
}

/** Decoder aislado existente: elimina metadatos y limita píxeles antes de Google. */
export async function prepareGeminiReceiptImage(image: Uint8Array, signal: AbortSignal): Promise<Uint8Array> {
  const runner: unknown = await import(new URL('../../../operations/ocr-image-runner.mjs', import.meta.url).href);
  if (!runner || typeof runner !== 'object' || !('prepareOcrImage' in runner) || typeof runner.prepareOcrImage !== 'function') {
    throw Error('OCR_UNAVAILABLE');
  }
  return (runner.prepareOcrImage as Prepare)(image, signal);
}
