import { wallTime, type Category, type MovementInput } from './ledger.js';
import { ReceiptReviewFailure, ReceiptReviewFlow, type ReceiptCandidates, type ReceiptOcrAdapter } from './receipt-review.js';

export type ReceiptDemoScenario = 'complete' | 'incomplete' | 'error';
export type ReceiptDemoStage = 'idle' | 'loading' | 'review' | 'prepared' | 'error';
export interface ReceiptReviewFields { merchant: string; date: string; time: string; total: string; category_id: string }
export const receiptDemoCategories: readonly Readonly<Category>[] = Object.freeze([
  Object.freeze({ id: '11111111-1111-4111-8111-111111111111', name: 'Educación · ejemplo', type: 'expense' as const, active: true, is_global: true }),
  Object.freeze({ id: '22222222-2222-4222-8222-222222222222', name: 'Alimentación · ejemplo', type: 'expense' as const, active: true, is_global: true }),
]);
const emptyFields = (): ReceiptReviewFields => ({ merchant: '', date: '', time: '', total: '', category_id: '' });
const completeCandidates: Readonly<ReceiptCandidates> = Object.freeze({
  merchant: 'Papelería de ejemplo', date: '2026-12-03', total: '20.05', currency: 'USD', category: 'Educación',
});
/** DOBLE de demostración visible. No lee imagen ni llama a un motor o proveedor. */
export function receiptDemoAdapter(scenario: ReceiptDemoScenario): ReceiptOcrAdapter {
  return {
    available: true,
    extract(_image, signal) {
      return new Promise((resolve, reject) => {
        if (signal.aborted) { reject(new ReceiptReviewFailure('CANCELLED')); return; }
        const cancel = () => {
          clearTimeout(timer); reject(new ReceiptReviewFailure('CANCELLED'));
        };
        const timer = setTimeout(() => {
          signal.removeEventListener('abort', cancel);
          if (scenario === 'error') reject(new ReceiptReviewFailure('EXTRACTION_FAILED'));
          else resolve(scenario === 'incomplete'
            ? { merchant: null, date: null, total: null, currency: 'USD', category: null }
            : { ...completeCandidates });
        }, 350);
        signal.addEventListener('abort', cancel, { once: true });
      });
    },
  };
}
/** Controlador solo de la demo: nunca usa la sesión/categorías/cuenta de producción. */
export class ReceiptReviewScreen {
  readonly zone = 'America/Guayaquil';
  readonly categories = receiptDemoCategories;
  readonly example = completeCandidates;
  private readonly session = { active: true, version: 1 }; // DOBLE RAM, no sesión autenticada.
  private flow?: ReceiptReviewFlow;
  private generation = 0;
  private disposed = false;
  private fields = emptyFields();
  private source?: Readonly<ReceiptCandidates>;
  private prepared?: Readonly<MovementInput>;
  stage: ReceiptDemoStage = 'idle';
  scenario: ReceiptDemoScenario = 'complete';
  consent = false;
  reviewed = false;
  error = '';
  notice = '';
  get form(): Readonly<ReceiptReviewFields> { return Object.freeze({ ...this.fields }); }
  get candidates(): Readonly<ReceiptCandidates> | undefined { return this.source; }
  get draft(): Readonly<MovementInput> | undefined { return this.prepared; }
  get draftLocal(): string { return this.prepared ? wallTime(this.prepared.occurred_at, this.zone).replace('T', ' · ') : ''; }
  constructor(private readonly notify: () => void = () => undefined,
    private readonly adapter: (scenario: ReceiptDemoScenario) => ReceiptOcrAdapter = receiptDemoAdapter) {}
  setScenario(value: unknown): void {
    if (this.disposed || !['idle', 'error'].includes(this.stage)) return;
    if (value === 'complete' || value === 'incomplete' || value === 'error') this.scenario = value;
    this.notify();
  }
  setConsent(value: unknown): void {
    if (this.disposed) return;
    if (value !== true) { this.cancel(); return; }
    this.consent = true; this.error = ''; this.notify();
  }
  async start(): Promise<void> {
    if (this.disposed || !['idle', 'error'].includes(this.stage)) return;
    if (!this.consent) { this.error = 'Confirma que deseas probar datos ficticios, sin activar el OCR.'; this.notify(); return; }
    this.flow?.clear(); this.generation++;
    const generation = this.generation;
    this.fields = emptyFields(); this.source = undefined; this.prepared = undefined;
    this.reviewed = false; this.error = ''; this.notice = ''; this.stage = 'loading'; this.notify();
    const flow = new ReceiptReviewFlow(this.session, this.adapter(this.scenario)); this.flow = flow;
    try {
      // Cabecera sintética para ejercitar el contrato; NO es una foto decodificable.
      await flow.extract({ mime: 'image/png', bytes: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0]) },
        { enabled: true, consent: this.consent });
      if (this.disposed || generation !== this.generation) return;
      const source = flow.candidates;
      if (!source) throw new ReceiptReviewFailure('INVALID_CANDIDATES');
      this.source = source;
      this.fields = { merchant: source.merchant ?? '', date: source.date ?? '', time: '',
        total: source.total ?? '', category_id: '' };
      this.stage = 'review';
      this.notice = 'Campos ficticios cargados. Corrige lo necesario y elige explícitamente hora y categoría.';
    } catch (error) {
      if (this.disposed || generation !== this.generation) return;
      this.source = undefined; this.fields = emptyFields(); this.stage = 'error';
      this.error = error instanceof ReceiptReviewFailure && error.code === 'TIMEOUT'
        ? 'La demostración agotó su tiempo de espera. No se preparó ni guardó ningún gasto.'
        : 'No se pudieron cargar los campos ficticios. Puedes cambiar de escenario o volver a intentarlo; no se guardó nada.';
    } finally { if (!this.disposed && generation === this.generation) this.notify(); }
  }
  edit(field: keyof ReceiptReviewFields, value: unknown): void {
    if (this.disposed || this.stage !== 'review') return;
    this.reviewed = false; this.error = '';
    const limits: Record<keyof ReceiptReviewFields, number> = { merchant: 240, date: 10, time: 5, total: 30, category_id: 36 };
    if (!Object.hasOwn(limits, field) || typeof value !== 'string' || value.length > limits[field]) {
      this.error = 'Revisa el campo editado; no se aceptan valores excesivos ni tipos distintos de texto.';
    } else this.fields = { ...this.fields, [field]: value };
    this.notify();
  }
  setReviewed(value: unknown): void {
    if (this.disposed || this.stage !== 'review') return;
    this.reviewed = value === true; this.notify();
  }
  prepare(): void {
    if (this.disposed || this.stage !== 'review' || !this.flow) return;
    this.error = '';
    try {
      this.prepared = this.flow.prepare({ confirmed: this.reviewed, merchant: this.fields.merchant,
        occurred_local: `${this.fields.date}T${this.fields.time}`, total: this.fields.total,
        currency: 'USD', category_id: this.fields.category_id }, this.categories, this.zone);
      this.stage = 'prepared'; this.source = undefined; this.fields = emptyFields();
      this.reviewed = false; this.consent = false;
      this.notice = 'Borrador ficticio preparado. No se registró ningún gasto y no se enviará a la API.';
    } catch {
      this.error = 'Revisa establecimiento, fecha, hora, importe positivo y categoría. Debes confirmar la revisión antes de preparar el borrador.';
    }
    this.notify();
  }
  cancel(): void {
    if (this.disposed) return;
    this.reset(); this.notice = 'Demostración cancelada. Se descartaron los campos y el borrador; no se guardó nada.'; this.notify();
  }
  background(): void {
    if (this.disposed) return;
    this.reset(); this.notice = 'Al salir de la vista se descartaron los datos de demostración. No se recargan automáticamente.'; this.notify();
  }
  dispose(): void {
    this.reset(); this.disposed = true; this.session.active = false;
  }
  private reset(): void {
    this.generation++; this.session.version++; this.flow?.clear(); this.flow = undefined;
    this.fields = emptyFields(); this.source = undefined; this.prepared = undefined;
    this.stage = 'idle'; this.consent = false; this.reviewed = false; this.error = ''; this.notice = '';
  }
}
