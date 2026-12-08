import { ApiFailure, record } from './api-client.js';
import type { MemorySession } from './session.js';
import { monthRange } from './reports.js';

type Session = Pick<MemorySession, 'active' | 'version' | 'request'>;
export interface AssistantMessage { question: string; summary: string; suggestions: string[]; month: string; notice: string }
function data(value: unknown): Record<string, unknown> {
  if (!record(value) || !record(value['data'])) throw new ApiFailure(502);
  return value['data'];
}
function text(value: unknown, max: number): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max
    || /[\u0000-\u0008\u000b-\u001f\u007f-\u009f<>]/u.test(value)) throw new ApiFailure(502);
  return value;
}
/** No respuestas locales/simuladas. Cada respuesta procede de la API autenticada.
 * Historial solo en RAM, no se reenvía a Gemini ni sobrevive al fondo/sesión.
 */
export class AssistantFlow {
  available = false;
  checking = false;
  sending = false;
  consent = false;
  storedConsent = false;
  limit = 5;
  error = '';
  messages: AssistantMessage[] = [];
  private generation = 0;
  private version?: number;
  private controller?: AbortController;
  private disposed = false;
  constructor(private readonly session: Session, private readonly notify: () => void = () => {}) {}
  get busy(): boolean { return this.checking || this.sending; }
  private current(generation: number): boolean {
    return !this.disposed && generation === this.generation && this.session.active && this.session.version === this.version;
  }
  async check(): Promise<void> {
    this.validateSession();
    if (this.disposed || this.busy) return;
    if (!this.session.active) { this.clear(); return; }
    const generation = ++this.generation; this.version = this.session.version;
    this.checking = true; this.error = ''; this.available = false; this.notify();
    try {
      const [status, preferences] = await Promise.all([
        this.session.request('/assistant/status', 'GET'), this.session.request('/me/preferences', 'GET'),
      ]);
      const row = data(status), preference = data(preferences);
      if (typeof row['available'] !== 'boolean' || row['provider'] !== 'gemini'
        || !['ready', 'not_configured'].includes(String(row['reason']))
        || row['reason'] !== (row['available'] ? 'ready' : 'not_configured')
        || !Number.isInteger(row['daily_request_limit']) || Number(row['daily_request_limit']) < 1
        || Number(row['daily_request_limit']) > 10 || row['max_question_length'] !== 400
        || typeof preference['ai_consent'] !== 'boolean') throw new ApiFailure(502);
      if (!this.current(generation)) return;
      this.available = row['available']; this.storedConsent = preference['ai_consent'];
      this.limit = Number(row['daily_request_limit']);
    } catch { if (this.current(generation)) this.error = 'No pudimos consultar el asistente. Comprueba la conexión y tu sesión.'; }
    finally { this.validateSession(); if (this.current(generation)) { this.checking = false; this.notify(); } }
  }
  setConsent(value: unknown): void {
    this.consent = value === true;
    if (!this.consent && this.sending) this.clear();
    this.notify();
  }
  async ask(month: string, question: string): Promise<void> {
    this.validateSession();
    if (this.disposed || this.busy || !this.available || !this.consent || !this.session.active) return;
    try {
      monthRange(month);
      if (!question.trim() || question.length > 400 || /[<>\u0000-\u001f]/u.test(question)) throw Error();
    } catch { this.error = 'Selecciona un mes válido y escribe una pregunta de hasta 400 caracteres.'; this.notify(); return; }
    const generation = ++this.generation, controller = new AbortController();
    this.version = this.session.version; this.controller = controller;
    this.sending = true; this.consent = false; this.error = ''; this.notify();
    try {
      // El checkbox autoriza esta consulta y habilitar su preferencia revocable.
      const preference = data(await this.session.request('/me/preferences', 'PATCH', { ai_consent: true }, { signal: controller.signal }));
      if (!this.current(generation) || controller.signal.aborted) return;
      if (preference['ai_consent'] !== true) throw new ApiFailure(403);
      this.storedConsent = true;
      const row = data(await this.session.request('/assistant/analyze', 'POST',
        { month, question: question.trim(), consent: true }, { signal: controller.signal }));
      if (!this.current(generation) || controller.signal.aborted) return;
      if (row['saved'] !== false || row['month'] !== month || !Array.isArray(row['suggestions']) || row['suggestions'].length > 3
        || Object.keys(row).sort().join(',') !== 'month,notice,saved,suggestions,summary') throw new ApiFailure(502);
      const answer: AssistantMessage = { question: question.trim(), month, summary: text(row['summary'], 1800),
        suggestions: row['suggestions'].map(item => text(item, 500)), notice: text(row['notice'], 300) };
      this.messages = [...this.messages.slice(-9), answer];
    } catch (error) {
      if (this.current(generation) && !controller.signal.aborted) {
        this.error = error instanceof ApiFailure && error.status === 429 ? 'Límite de consultas alcanzado. No se reintentó.'
          : error instanceof ApiFailure && error.status === 403 ? 'No se confirmó el consentimiento. No se mostrará una respuesta.'
          : error instanceof ApiFailure && error.status === 503 ? 'Asistente no disponible o análisis fallido. No se reintentó ni se modificaron tus movimientos.'
          : 'No se pudo confirmar la respuesta. No se reintentó automáticamente.';
      }
    } finally { this.validateSession(); if (this.current(generation)) { this.sending = false; this.controller = undefined; this.notify(); } }
  }
  async revoke(): Promise<void> {
    if (this.disposed || !this.session.active) return;
    this.clear(); const generation = this.generation; this.version = this.session.version;
    this.checking = true; this.notify();
    try {
      const row = data(await this.session.request('/me/preferences', 'PATCH', { ai_consent: false }));
      if (!this.current(generation)) return;
      if (row['ai_consent'] !== false) throw new ApiFailure(502);
      this.storedConsent = false;
    } catch { if (this.current(generation)) this.error = 'No se confirmó la revocación en el servidor. Vuelve a intentarlo; esta pantalla quedó limpia.'; }
    finally { this.validateSession(); if (this.current(generation)) { this.checking = false; this.notify(); } }
  }
  validateSession(): void {
    if (this.version !== undefined && (!this.session.active || this.version !== this.session.version)) this.clear();
  }
  clear(): void {
    this.generation++; this.controller?.abort(); this.controller = undefined;
    this.messages = []; this.consent = false; this.available = false; this.version = undefined;
    this.storedConsent = false;
    this.checking = false; this.sending = false; this.error = '';
  }
  dispose(): void { this.clear(); this.disposed = true; }
}
