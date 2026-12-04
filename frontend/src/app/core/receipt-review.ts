import { money, resourceId, zonedInstant, type Category, type MovementInput } from './ledger.js';
import { civilDate } from './planning.js';

// Preparación local: no motor, API, cámara ni almacenamiento conectados.
export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
export const OCR_TIMEOUT_MS = 15000;
export type ReceiptFailureCode = 'DISABLED' | 'CONSENT_REQUIRED' | 'UNAVAILABLE' | 'INVALID_IMAGE'
  | 'INVALID_CANDIDATES' | 'INVALID_REVIEW' | 'BUSY' | 'CANCELLED' | 'SESSION_CHANGED' | 'TIMEOUT' | 'EXTRACTION_FAILED';
export class ReceiptReviewFailure extends Error {
  constructor(readonly code: ReceiptFailureCode) { super(code); }
}
export interface ReceiptImage { readonly mime: 'image/jpeg' | 'image/png'; readonly bytes: Uint8Array }
export interface ReceiptCandidates {
  merchant: string | null;
  date: string | null;
  total: string | null;
  currency: 'USD' | null;
  category: string | null;
}
export interface ReceiptOcrAdapter {
  readonly available: boolean;
  extract(image: ReceiptImage, signal: AbortSignal): Promise<unknown>;
}
const disabledAdapter: ReceiptOcrAdapter = {
  available: false,
  extract() { return Promise.reject(new ReceiptReviewFailure('UNAVAILABLE')); },
};
function fail(code: ReceiptFailureCode): never { throw new ReceiptReviewFailure(code); }
function object(value: unknown, keys: readonly string[], code: ReceiptFailureCode): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) fail(code);
  const prototype: unknown = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null
    || Reflect.ownKeys(value).length !== keys.length || !keys.every(key => {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      return descriptor !== undefined && Object.hasOwn(descriptor, 'value');
    })) fail(code);
  return value as Record<string, unknown>;
}
function text(value: unknown, max: number, code: ReceiptFailureCode): string {
  if (typeof value !== 'string' || value.length > max * 2 || !value.trim() || [...value.trim()].length > max
    || /[\u0000-\u001f\u007f-\u009f\uD800-\uDFFF]/u.test(value)) fail(code);
  return value.trim();
}
/** Firma inicial/tamaño/MIME: NO sustituye decodificar, limitar píxeles o retirar EXIF en servidor. */
export function receiptImage(value: unknown): ReceiptImage {
  const input = object(value, ['mime', 'bytes'], 'INVALID_IMAGE'), bytes = input['bytes'];
  if (!(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > MAX_RECEIPT_BYTES) fail('INVALID_IMAGE');
  const jpeg = input['mime'] === 'image/jpeg' && bytes.length >= 3
    && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = input['mime'] === 'image/png' && bytes.length >= 8
    && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte);
  if (!jpeg && !png) fail('INVALID_IMAGE');
  return { mime: jpeg ? 'image/jpeg' : 'image/png', bytes: bytes.slice() };
}
/** Contrato local estricto; los textos del extractor nunca son instrucciones. */
export function receiptCandidates(value: unknown): ReceiptCandidates {
  const input = object(value, ['merchant', 'date', 'total', 'currency', 'category'], 'INVALID_CANDIDATES');
  try {
    const merchant = input['merchant'] === null ? null : text(input['merchant'], 120, 'INVALID_CANDIDATES');
    const category = input['category'] === null ? null : text(input['category'], 80, 'INVALID_CANDIDATES');
    const date = input['date'] === null ? null : civilDate(text(input['date'], 10, 'INVALID_CANDIDATES'));
    const total = input['total'] === null ? null : money(text(input['total'], 15, 'INVALID_CANDIDATES'));
    if (input['currency'] !== null && input['currency'] !== 'USD') fail('INVALID_CANDIDATES');
    return { merchant, date, total, currency: input['currency'], category };
  } catch { return fail('INVALID_CANDIDATES'); }
}
/** Devuelve un borrador de gasto; NO crea ni confirma movimientos en una API. */
export function receiptMovementDraft(value: unknown, categories: readonly Category[], zone: string): Readonly<MovementInput> {
  const input = object(value, ['confirmed', 'merchant', 'occurred_local', 'total', 'currency', 'category_id'], 'INVALID_REVIEW');
  try {
    if (input['confirmed'] !== true || input['currency'] !== 'USD') fail('INVALID_REVIEW');
    const category = resourceId(input['category_id']);
    if (!categories.some(row => row.id === category && row.active && row.type === 'expense')) fail('INVALID_REVIEW');
    const merchant = text(input['merchant'], 120, 'INVALID_REVIEW');
    const occurred_at = zonedInstant(text(input['occurred_local'], 16, 'INVALID_REVIEW'), zone);
    return Object.freeze({ type: 'expense', category_id: category, occurred_at,
      amount: money(text(input['total'], 15, 'INVALID_REVIEW')), description: merchant });
  } catch { return fail('INVALID_REVIEW'); }
}
/** Solo RAM. El consumidor deberá clear() al fondo/logout/destrucción y revocar consentimiento. */
export class ReceiptReviewFlow {
  private generation = 0;
  private running = false;
  private controller?: AbortController;
  private consent = false;
  private sessionVersion?: number;
  private current?: ReceiptCandidates;
  private phase: 'idle' | 'extracting' | 'review' | 'prepared' | 'error' = 'idle';
  get state(): 'idle' | 'extracting' | 'review' | 'prepared' | 'error' { return this.phase; }
  get candidates(): Readonly<ReceiptCandidates> | undefined {
    if (this.current && (!this.session.active || this.session.version !== this.sessionVersion)) this.clear();
    return this.current && Object.freeze({ ...this.current });
  }
  constructor(private readonly session: { readonly active: boolean; readonly version: number },
    private readonly adapter: ReceiptOcrAdapter = disabledAdapter) {}
  clear(): void {
    this.generation++; this.controller?.abort(); this.controller = undefined;
    this.current = undefined; this.sessionVersion = undefined; this.consent = false; this.phase = 'idle';
  }
  async extract(value: unknown, gate: { enabled: boolean; consent: boolean }): Promise<void> {
    if (this.running) fail('BUSY');
    this.clear();
    if (gate.enabled !== true) fail('DISABLED');
    if (gate.consent !== true) fail('CONSENT_REQUIRED');
    if (!this.session.active) fail('SESSION_CHANGED');
    if (!this.adapter.available) fail('UNAVAILABLE');
    const image = receiptImage(value), controller = new AbortController(), version = this.session.version;
    const generation = this.generation;
    this.running = true; this.controller = controller; this.consent = true;
    this.sessionVersion = version; this.phase = 'extracting';
    let timer: ReturnType<typeof setTimeout> | undefined;
    let onAbort: (() => void) | undefined;
    try {
      const interrupted = new Promise<never>((_resolve, reject) => {
        onAbort = () => reject(new ReceiptReviewFailure('CANCELLED'));
        controller.signal.addEventListener('abort', onAbort, { once: true });
        timer = setTimeout(() => {
          reject(new ReceiptReviewFailure('TIMEOUT'));
          controller.abort();
        }, OCR_TIMEOUT_MS);
      });
      const result = await Promise.race([this.adapter.extract(image, controller.signal), interrupted]);
      if (generation !== this.generation || !this.consent) fail('CANCELLED');
      if (!this.session.active || version !== this.session.version) fail('SESSION_CHANGED');
      this.current = receiptCandidates(result); this.phase = 'review';
    } catch (error) {
      if (generation === this.generation) {
        this.current = undefined; this.phase = 'error';
      }
      throw error instanceof ReceiptReviewFailure ? error : new ReceiptReviewFailure('EXTRACTION_FAILED');
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      if (onAbort) controller.signal.removeEventListener('abort', onAbort);
      image.bytes.fill(0); this.running = false;
      if (this.controller === controller) this.controller = undefined;
    }
  }
  prepare(value: unknown, categories: readonly Category[], zone: string): Readonly<MovementInput> {
    if (!this.session.active || this.session.version !== this.sessionVersion) {
      this.clear(); fail('SESSION_CHANGED');
    }
    if (this.phase !== 'review' || !this.consent || !this.current) fail('INVALID_REVIEW');
    const draft = receiptMovementDraft(value, categories, zone);
    this.current = undefined; this.consent = false; this.phase = 'prepared';
    return draft;
  }
}
