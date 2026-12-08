import { ApiFailure, record } from './api-client.js';
import type { MemorySession } from './session.js';
import type { Category, MovementInput } from './ledger.js';
import { receiptCandidates, receiptMovementDraft, MAX_RECEIPT_BYTES } from './receipt-review.js';
import { receiptImageSize } from './receipt-preview.js';

export interface ExtractionFields { merchant: string; date: string; time: string; total: string; category_id: string }
type Session = Pick<MemorySession, 'active' | 'version' | 'request' | 'profile'>;
const fields = (): ExtractionFields => ({ merchant: '', date: '', time: '', total: '', category_id: '' });
function exact(value: unknown, keys: string[]): Record<string, unknown> {
  if (!record(value) || Object.keys(value).sort().join(',') !== [...keys].sort().join(',')) throw new ApiFailure(502);
  return value;
}
/** Flujo real de extracción; confirmar solo prepara borrador local, no guarda. */
export class ReceiptExtraction {
  stage: 'idle' | 'checking' | 'extracting' | 'review' | 'confirmed' | 'error' = 'idle';
  available = false;
  provider: 'local' | 'google-gemini' = 'local';
  consent = false;
  reviewed = false;
  error = '';
  notice = '';
  fields = fields();
  categories: Category[] = [];
  draft?: Readonly<MovementInput>;
  private image?: Blob;
  private generation = 0;
  private sessionVersion?: number;
  private controller?: AbortController;
  private zone = '';
  private notReceipt = false;
  private disposed = false;
  private availabilityVerified = false;
  private refreshingAvailability = false;
  private availabilityMessage = '';
  constructor(private readonly session: Session, private readonly loadCategories: () => Promise<Category[]>,
    private readonly notify: () => void = () => undefined) {}
  get busy(): boolean { return this.stage === 'checking' || this.stage === 'extracting' || this.refreshingAvailability; }
  get hasImage(): boolean { return this.image !== undefined; }
  get canAuthorize(): boolean { return this.availabilityVerified && this.available && this.hasImage && !this.busy; }
  get consentHint(): string {
    if (this.refreshingAvailability) return 'Comprobando si quedan lecturas disponibles. No se está enviando otra imagen.';
    if (this.busy) return 'Espera a que termine la operación antes de autorizar otra lectura.';
    if (!this.availabilityVerified) return this.availabilityMessage || 'Previsualiza una imagen y pulsa Comprobar lectura antes de autorizar el envío.';
    if (!this.available) return this.availabilityMessage;
    if (!this.hasImage) return 'Previsualiza una imagen antes de autorizar su envío.';
    return 'Autoriza solo esta imagen. La casilla se desmarca después de cada envío.';
  }
  get canPrepare(): boolean { return this.stage === 'review' && this.reviewed && !this.notReceipt; }
  setImage(image?: Blob): void {
    this.clear();
    if (!this.disposed && image?.type === 'image/jpeg' && image.size > 0 && image.size <= MAX_RECEIPT_BYTES) this.image = image;
    this.notify();
  }
  setConsent(value: unknown): void {
    if (value !== true) { this.cancel(); return; }
    if (!this.disposed && this.canAuthorize) { this.consent = true; this.notify(); }
  }
  validateSession(): void {
    if (this.sessionVersion !== undefined && (!this.session.active || this.session.version !== this.sessionVersion)) this.clear();
  }
  private current(generation: number): boolean {
    return !this.disposed && generation === this.generation && this.session.active && this.session.version === this.sessionVersion;
  }
  private async readAvailability(signal?: AbortSignal): Promise<{ available: boolean; provider: 'local' | 'google-gemini' }> {
    const value = exact(await this.session.request('/receipts/ocr', 'GET', undefined, signal ? { signal } : undefined), ['data']);
    if (!record(value['data'])) throw new ApiFailure(502);
    const data = exact(value['data'], 'provider' in value['data'] ? ['available', 'max_bytes', 'provider'] : ['available', 'max_bytes']);
    if (typeof data['available'] !== 'boolean' || data['max_bytes'] !== MAX_RECEIPT_BYTES) throw new ApiFailure(502);
    const provider = data['provider'] ?? 'local';
    if (provider !== 'local' && provider !== 'google-gemini') throw new ApiFailure(502);
    return { available: data['available'], provider };
  }
  private applyAvailability(value: { available: boolean; provider: 'local' | 'google-gemini' }): void {
    this.available = value.available; this.provider = value.provider; this.availabilityVerified = true;
    this.availabilityMessage = this.available ? '' : this.provider === 'google-gemini'
      ? 'Intento de prueba utilizado o plazo terminado. Hace falta una nueva prueba autorizada; volver a marcar la casilla no habilita otra lectura.'
      : 'La lectura está desactivada en el servidor. Marcar la casilla no la activa.';
  }
  /** Solo GET: actualizar la disponibilidad nunca reenvía la imagen ni consume otra lectura. */
  private async refreshAfterAttempt(generation: number, signal: AbortSignal): Promise<void> {
    this.refreshingAvailability = true; this.available = false; this.availabilityVerified = false;
    this.consent = false; this.notify();
    const controller = new AbortController(), cancel = () => controller.abort();
    signal.addEventListener('abort', cancel, { once: true });
    const timer = setTimeout(cancel, 5000);
    try {
      if (signal.aborted) controller.abort();
      const value = await this.readAvailability(controller.signal);
      if (this.current(generation) && !signal.aborted) this.applyAvailability(value);
    } catch {
      if (this.current(generation) && !signal.aborted) {
        this.available = false; this.availabilityVerified = false;
        this.availabilityMessage = 'No se pudo comprobar si quedan lecturas. Pulsa Comprobar lectura antes de autorizar otro envío.';
      }
    } finally {
      clearTimeout(timer); signal.removeEventListener('abort', cancel);
      if (generation === this.generation) this.refreshingAvailability = false;
    }
  }
  async check(): Promise<void> {
    if (this.disposed || this.busy) return;
    if (!this.session.active) { this.clear(); this.error = 'Inicia sesión para comprobar el OCR.'; this.notify(); return; }
    const retainedStage = this.stage === 'review' || this.stage === 'confirmed' ? this.stage : undefined;
    const generation = ++this.generation; this.sessionVersion = this.session.version;
    this.stage = 'checking'; this.available = false; this.availabilityVerified = false;
    this.availabilityMessage = ''; this.consent = false; this.error = ''; this.notify();
    try {
      const value = await this.readAvailability();
      if (!this.current(generation)) return;
      this.applyAvailability(value); this.stage = retainedStage ?? 'idle';
      if (!retainedStage) this.notice = this.available ? this.provider === 'google-gemini'
        ? 'Lectura con Google Gemini disponible. Requiere autorizar el envío de esta imagen a Google.'
        : 'OCR local disponible. Enviar requiere tu consentimiento separado.'
        : this.provider === 'google-gemini'
          ? 'La lectura con Google Gemini no está disponible en esta prueba. El intento puede haberse consumido o el tiempo de prueba puede haber terminado. No se envió otra imagen.'
          : 'El servidor tiene el OCR desactivado. La vista previa local sigue disponible.';
    } catch {
      if (this.current(generation)) {
        this.stage = retainedStage ?? 'error';
        this.availabilityMessage = 'No se pudo comprobar la disponibilidad. Revisa la conexión y pulsa Comprobar lectura.';
        this.error = 'No se pudo comprobar el OCR. Revisa conexión y sesión; no se envió ninguna imagen.';
      }
    } finally { if (!this.disposed) this.notify(); }
  }
  async extract(): Promise<void> {
    if (this.disposed || this.busy || !this.available || !this.image || this.consent !== true || !this.session.active) return;
    const generation = ++this.generation, controller = new AbortController(), image = this.image;
    this.sessionVersion = this.session.version; this.controller?.abort(); this.controller = controller;
    this.stage = 'extracting'; this.consent = false; this.reviewed = false; this.error = ''; this.notice = '';
    this.draft = undefined; this.fields = fields(); this.categories = []; this.notify();
    let bytes: Uint8Array | undefined, attempted = false;
    try {
      bytes = new Uint8Array(await image.arrayBuffer());
      receiptImageSize(bytes, 'image/jpeg');
      if (!this.current(generation) || controller.signal.aborted) return;
      let binary = '';
      for (let offset = 0; offset < bytes.length; offset += 16384) binary += String.fromCharCode(...bytes.subarray(offset, offset + 16384));
      attempted = true;
      const value = exact(await this.session.request('/receipts/extract', 'POST',
        { consent: true, mime: 'image/jpeg', data: btoa(binary),
          ...(this.provider === 'google-gemini' ? { provider_consent: 'google-gemini' } : {}) }, { signal: controller.signal }), ['data']);
      binary = '';
      if (!this.current(generation) || controller.signal.aborted) return;
      const data = exact(value['data'], ['candidates', 'warnings', 'saved']);
      if (data['saved'] !== false || !Array.isArray(data['warnings']) || data['warnings'].length > 3
        || !data['warnings'].every((warning: unknown) => typeof warning === 'string' && ['MANUAL_REVIEW_REQUIRED', 'CATEGORY_REQUIRED', 'NOT_A_RECEIPT'].includes(warning))
        || !data['warnings'].includes('MANUAL_REVIEW_REQUIRED') || !data['warnings'].includes('CATEGORY_REQUIRED')) throw new ApiFailure(502);
      const candidate = receiptCandidates(data['candidates']);
      const [categories, profile] = await Promise.all([this.loadCategories(), this.session.profile()]);
      if (!this.current(generation) || controller.signal.aborted) return;
      this.categories = categories.filter(item => item.active && item.type === 'expense');
      this.zone = profile.timezone; this.notReceipt = data['warnings'].includes('NOT_A_RECEIPT');
      this.fields = { merchant: candidate.merchant ?? '', date: candidate.date ?? '', time: '', total: candidate.total ?? '', category_id: '' };
      this.stage = 'review';
      const empty = candidate.merchant === null && candidate.date === null && candidate.total === null;
      this.notice = this.notReceipt ? 'El documento parece una transferencia, no una factura de gasto. Usa Movimientos para registrarla manualmente.'
        : empty ? 'OCR completado sin campos reconocibles. Puedes completarlos manualmente. No se guardó ningún gasto.'
        : 'Campos leídos de la imagen. Corrige lo necesario y completa hora y categoría. No se guardó ningún gasto.';
    } catch {
      if (this.current(generation) && !controller.signal.aborted) {
        this.stage = 'error'; this.error = 'No se pudo completar la lectura. Revisa conexión, disponibilidad y formato. No se guardó nada ni se reintentó automáticamente.';
      }
    } finally {
      bytes?.fill(0);
      if (attempted && this.provider === 'google-gemini' && this.current(generation) && !controller.signal.aborted) {
        await this.refreshAfterAttempt(generation, controller.signal);
      }
      if (!this.disposed) this.notify();
    }
  }
  edit(field: keyof ExtractionFields, value: unknown): void {
    if (this.disposed || !['review', 'confirmed'].includes(this.stage) || typeof value !== 'string' || value.length > 240) return;
    this.fields = { ...this.fields, [field]: value }; this.draft = undefined; this.reviewed = false; this.stage = 'review'; this.notify();
  }
  setReviewed(value: unknown): void { this.reviewed = value === true; this.notify(); }
  prepare(): void {
    this.validateSession();
    if (this.disposed || this.stage !== 'review' || !this.reviewed || this.notReceipt) return;
    try {
      this.draft = receiptMovementDraft({ confirmed: true, merchant: this.fields.merchant,
        occurred_local: `${this.fields.date}T${this.fields.time}`, total: this.fields.total,
        currency: 'USD', category_id: this.fields.category_id }, this.categories, this.zone);
      this.stage = 'confirmed'; this.error = ''; this.notice = 'Revisión confirmada: borrador local NO GUARDADO. No hay envío a Movimientos en esta entrega.';
    } catch { this.error = 'Completa establecimiento, importe positivo, fecha, hora y una categoría de gasto válida.'; }
    this.notify();
  }
  cancel(): void {
    const image = this.image, available = this.available, provider = this.provider;
    const verified = this.availabilityVerified, message = this.availabilityMessage;
    this.clear();
    if (!this.disposed) {
      this.image = image; this.available = available; this.provider = provider;
      this.availabilityVerified = verified; this.availabilityMessage = message; this.notify();
    }
  }
  clear(): void {
    this.generation++; this.controller?.abort(); this.controller = undefined;
    this.image = undefined; this.sessionVersion = undefined; this.consent = false; this.reviewed = false;
    this.fields = fields(); this.categories = []; this.draft = undefined; this.zone = ''; this.notReceipt = false;
    this.availabilityVerified = false; this.refreshingAvailability = false; this.availabilityMessage = '';
    this.available = false; this.provider = 'local'; this.stage = 'idle'; this.error = ''; this.notice = ''; this.notify();
  }
  dispose(): void { this.clear(); this.disposed = true; }
}
