import { civilDate, positiveCents } from '../ledger/values.js';
import type { OcrCandidates } from './ocr-values.js';

export interface ReceiptOcrEngine {
  readonly provider?: 'local' | 'google-gemini';
  readonly available: boolean;
  extract(image: Uint8Array, signal: AbortSignal): Promise<unknown>;
  close(): Promise<void>;
}
export const disabledReceiptOcr: ReceiptOcrEngine = {
  available: false,
  extract: () => Promise.reject(Error('OCR_UNAVAILABLE')),
  close: () => Promise.resolve(),
};
export const ocrWarnings = ['MANUAL_REVIEW_REQUIRED', 'CATEGORY_REQUIRED', 'NOT_A_RECEIPT'] as const;
export function ocrResult(value: unknown): { candidates: OcrCandidates; warnings: string[] } {
  if (!value || typeof value !== 'object') throw Error('OCR_INVALID_OUTPUT');
  const data = value as Record<string, unknown>, c = data['candidates'];
  if (!c || typeof c !== 'object') throw Error('OCR_INVALID_OUTPUT');
  const row = c as Record<string, unknown>;
  if (Object.keys(row).sort().join(',') !== 'category,currency,date,merchant,total'
    || row['category'] !== null || ![null, 'USD'].includes(row['currency'] as string | null)
    || row['merchant'] !== null && (typeof row['merchant'] !== 'string' || !row['merchant'].trim()
      || [...row['merchant']].length > 120 || /[\u0000-\u001f\u007f-\u009f]/u.test(row['merchant']))) throw Error('OCR_INVALID_OUTPUT');
  if (row['date'] !== null) civilDate(row['date']);
  if (row['total'] !== null) positiveCents(row['total']);
  if ((row['total'] !== null) !== (row['currency'] === 'USD')) throw Error('OCR_INVALID_OUTPUT');
  const warnings = data['warnings'];
  if (!Array.isArray(warnings) || warnings.length > 3 || new Set(warnings as unknown[]).size !== warnings.length
    || !warnings.every((w: unknown) => typeof w === 'string' && (ocrWarnings as readonly string[]).includes(w))
    || !warnings.includes('MANUAL_REVIEW_REQUIRED') || !warnings.includes('CATEGORY_REQUIRED')) throw Error('OCR_INVALID_OUTPUT');
  return { candidates: { merchant: row['merchant'], date: row['date'] as string | null,
    total: row['total'] as string | null, currency: row['currency'] as 'USD' | null, category: null },
  warnings: warnings.map((warning: unknown) => String(warning)) };
}
