import { MAX_RECEIPT_BYTES } from './receipt-review.js';
import { receiptImageSize } from './receipt-preview.js';

const cameraMessages = {
  RECEIPT_CAMERA_EMPTY: 'La cámara no entregó una foto en el archivo temporal. Vuelve a tomarla o elige una imagen local.',
  RECEIPT_CAMERA_TOO_LARGE: 'La foto supera el límite seguro de captura (48 MiB) o no pudo reducirse a 5 MiB. Elige otra imagen local.',
  RECEIPT_CAMERA_DIMENSIONS: 'La foto supera el límite seguro de captura: 200 megapíxeles o 24000 px por lado. Elige otra imagen local.',
  RECEIPT_CAMERA_FORMAT: 'La cámara no devolvió un JPEG. Selecciona formato JPEG en la cámara o elige una imagen local.',
  RECEIPT_CAMERA_INVALID_IMAGE: 'La foto entregada está incompleta o no es un JPEG compatible. Vuelve a tomarla.',
  RECEIPT_CAMERA_READ_FAILED: 'No se pudo leer el archivo temporal devuelto por la cámara. Vuelve a intentarlo o elige una imagen local.',
  RECEIPT_CAMERA_CLEANUP_FAILED: 'No se pudo confirmar la retirada temporal. Usa Retirar temporales de cámara antes de continuar.',
  RECEIPT_CAMERA_PROCESSING_FAILED: 'Se recibió la foto, pero no se pudo preparar su respuesta. Se descartó la captura; vuelve a intentarlo.',
  RECEIPT_CAMERA_INVALID_RESULT: 'La respuesta de la cámara no pasó la validación. Se descartó la captura; vuelve a intentarlo.',
  RECEIPT_CAMERA_BUSY: 'La cámara anterior sigue abierta. Ciérrala antes de volver a tomar una foto.',
  RECEIPT_CAMERA_UNAVAILABLE: 'No se pudo abrir la cámara. Puedes elegir una imagen local.',
  RECEIPT_CAMERA_CONFIRMATION_REQUIRED: 'Confirma que deseas abrir la cámara para un comprobante ficticio.',
  RECEIPT_CAMERA_UNKNOWN: 'La captura falló por una causa no identificada. Vuelve a intentarlo o elige una imagen local.',
} as const;
export type ReceiptCameraCode = keyof typeof cameraMessages;
export class ReceiptCameraFailure extends Error {
  constructor(readonly code: ReceiptCameraCode) { super(code); }
}
function failureCode(error: unknown): ReceiptCameraCode {
  if (error instanceof ReceiptCameraFailure) return error.code;
  if (error && typeof error === 'object') {
    const code: unknown = Object.getOwnPropertyDescriptor(error, 'code')?.value;
    if (typeof code === 'string' && Object.hasOwn(cameraMessages, code)) return code as ReceiptCameraCode;
  }
  return 'RECEIPT_CAMERA_UNKNOWN';
}
export interface ReceiptCameraPort {
  available(): boolean;
  capture(): Promise<unknown>;
  cancel(): Promise<void>;
  clear(): Promise<void>;
}
function object(value: unknown, keys: string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype
    || Reflect.ownKeys(value).length !== keys.length || keys.some(key => {
      const property = Object.getOwnPropertyDescriptor(value, key);
      return !property || !Object.hasOwn(property, 'value');
    })) throw new ReceiptCameraFailure('RECEIPT_CAMERA_INVALID_RESULT');
  return value as Record<string, unknown>;
}
/** Datos acotados, nunca un file://, content://, ruta o URL enviada por nativo. */
export function receiptCameraBlob(value: unknown): Blob | undefined {
  if (value && typeof value === 'object' && Object.getOwnPropertyDescriptor(value, 'status')?.value === 'cancelled') {
    const cancelled = object(value, ['status', 'temporary_cleanup']);
    if (cancelled['temporary_cleanup'] !== true) throw new ReceiptCameraFailure('RECEIPT_CAMERA_CLEANUP_FAILED');
    return undefined;
  }
  const input = object(value, ['status', 'mime', 'data', 'temporary_cleanup']), data = input['data'];
  if (input['temporary_cleanup'] !== true) throw new ReceiptCameraFailure('RECEIPT_CAMERA_CLEANUP_FAILED');
  if (input['status'] !== 'captured' || input['mime'] !== 'image/jpeg'
    || typeof data !== 'string' || data.length === 0 || data.length > Math.ceil(MAX_RECEIPT_BYTES / 3) * 4
    || data.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) throw new ReceiptCameraFailure('RECEIPT_CAMERA_INVALID_RESULT');
  let decoded: string;
  try { decoded = atob(data); } catch { throw new ReceiptCameraFailure('RECEIPT_CAMERA_INVALID_RESULT'); }
  if (decoded.length > MAX_RECEIPT_BYTES) throw new ReceiptCameraFailure('RECEIPT_CAMERA_INVALID_RESULT');
  const bytes = new Uint8Array(decoded.length);
  try {
    for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i);
    try { receiptImageSize(bytes, 'image/jpeg'); } catch { throw new ReceiptCameraFailure('RECEIPT_CAMERA_INVALID_RESULT'); }
    return new Blob([bytes], { type: 'image/jpeg' });
  } finally { bytes.fill(0); }
}
/** Coordina el puente sin compartir imagen con OCR ni guardar movimientos. */
export class ReceiptCamera {
  private taking = false;
  private cleaning = 0;
  cleanupRequired = false;
  error = '';
  lastFailure?: ReceiptCameraCode;
  private generation = 0;
  private disposed = false;
  constructor(private readonly port: ReceiptCameraPort, private readonly notify: () => void = () => undefined) {}
  get busy(): boolean { return this.taking || this.cleaning > 0; }
  get available(): boolean { return !this.disposed && this.port.available(); }
  async take(consent: boolean): Promise<Blob | undefined> {
    if (this.disposed || this.busy || this.cleanupRequired || consent !== true) return undefined;
    if (!this.available) { this.error = 'La cámara solo está disponible en el APK Android actualizado. Puedes elegir una imagen local.'; this.notify(); return undefined; }
    const generation = ++this.generation;
    this.taking = true; this.error = ''; this.lastFailure = undefined; this.notify();
    try {
      const value = await this.port.capture();
      if (this.disposed || generation !== this.generation) return undefined;
      return receiptCameraBlob(value);
    } catch (error) {
      if (!this.disposed && generation === this.generation) {
        this.showFailure(failureCode(error));
        try { await this.port.clear(); }
        catch { this.cleanupRequired = true; this.showFailure('RECEIPT_CAMERA_CLEANUP_FAILED'); }
      }
      return undefined;
    } finally { this.taking = false; if (!this.disposed) this.notify(); }
  }
  async cancel(): Promise<void> {
    this.generation++;
    if (!this.port.available()) return;
    this.cleaning++;
    try { await this.port.cancel(); }
    catch {
      if (!this.disposed) {
        this.cleanupRequired = true;
        this.showFailure('RECEIPT_CAMERA_CLEANUP_FAILED');
      }
    } finally { this.cleaning--; if (!this.disposed) this.notify(); }
  }
  async clear(): Promise<void> {
    if (this.disposed) return;
    this.generation++;
    this.cleaning++; this.notify();
    try {
      if (this.port.available()) await this.port.clear();
      else if (this.cleanupRequired) throw Error('CAMERA_UNAVAILABLE');
      this.cleanupRequired = false; this.error = ''; this.lastFailure = undefined;
    } catch {
      this.cleanupRequired = true; this.showFailure('RECEIPT_CAMERA_CLEANUP_FAILED');
    } finally { this.cleaning--; if (!this.disposed) this.notify(); }
  }
  private showFailure(code: ReceiptCameraCode): void {
    this.lastFailure = code; this.error = `${cameraMessages[code]} Código: ${code}.`;
  }
  dispose(): void { this.disposed = true; this.generation++; void this.port.clear().catch(() => { /* Próxima entrada revisa los temporales propios. */ }); }
}
