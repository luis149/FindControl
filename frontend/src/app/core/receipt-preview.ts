import { MAX_RECEIPT_BYTES } from './receipt-review.js';

export const MAX_RECEIPT_PIXELS = 12_000_000;
export const MAX_RECEIPT_SIDE = 6000;
export const RECEIPT_PICKER_MS = 60_000;
export const RECEIPT_SELECTION_MS = 60_000;
export const RECEIPT_PREVIEW_MS = 15_000;
export interface ImageSize { readonly width: number; readonly height: number }
export function receiptImageSize(bytes: Uint8Array, mime: string): ImageSize {
  if (!bytes.length || bytes.length > MAX_RECEIPT_BYTES) throw Error('INVALID_IMAGE');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let width = 0, height = 0;
  if (mime === 'image/png') {
    if (bytes.length < 33 || ![137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v)
      || view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) throw Error('INVALID_IMAGE');
    width = view.getUint32(16); height = view.getUint32(20);
  } else if (mime === 'image/jpeg') {
    if (bytes[0] !== 255 || bytes[1] !== 216) throw Error('INVALID_IMAGE');
    let offset = 2;
    while (offset + 3 < bytes.length) {
      if (bytes[offset++] !== 255) throw Error('INVALID_IMAGE');
      while (offset < bytes.length && bytes[offset] === 255) offset++;
      const marker = bytes[offset++];
      if (marker === undefined || marker === 0xda || marker === 0xd9 || marker === 0) break;
      if (offset + 2 > bytes.length) throw Error('INVALID_IMAGE');
      const length = view.getUint16(offset);
      if (length < 2 || offset + length > bytes.length) throw Error('INVALID_IMAGE');
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        if (length < 8 || bytes[offset + 2] !== 8) throw Error('INVALID_IMAGE');
        height = view.getUint16(offset + 3); width = view.getUint16(offset + 5); break;
      }
      offset += length;
    }
  } else throw Error('INVALID_IMAGE');
  return receiptPixelSize(width, height);
}
export function receiptPixelSize(width: number, height: number): ImageSize {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0
    || width > MAX_RECEIPT_SIDE || height > MAX_RECEIPT_SIDE || width * height > MAX_RECEIPT_PIXELS) throw Error('INVALID_IMAGE');
  return Object.freeze({ width, height });
}
export interface ReceiptPreviewImage extends ImageSize { readonly url: string; readonly bytes: number; readonly blob?: Blob }
export interface ReceiptPreviewPort {
  decode(file: Blob, signal: AbortSignal): Promise<ReceiptPreviewImage>;
  release(image: ReceiptPreviewImage): void;
}
/** Solo vista local. No usa OCR, sesión, catálogo, finanzas o red. */
export class ReceiptPreview {
  stage: 'idle' | 'choosing' | 'selected' | 'decoding' | 'rendering' | 'ready' | 'error' = 'idle';
  consent = false;
  error = '';
  notice = '';
  image?: Readonly<ReceiptPreviewImage>;
  private file?: Blob;
  private selectionSource?: 'file' | 'camera';
  private generation = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private controller?: AbortController;
  private visible = true;
  private disposed = false;
  constructor(private readonly port: ReceiptPreviewPort, private readonly notify: () => void = () => undefined) {}
  setConsent(value: unknown): void {
    if (this.disposed) return;
    this.consent = value === true;
    if (!this.consent) this.clear();
    this.notify();
  }
  choose(): boolean {
    if (this.disposed || !this.visible || !this.consent || ['choosing', 'decoding', 'rendering'].includes(this.stage)) return false;
    this.reset(); this.stage = 'choosing'; this.consent = true;
    this.timer = setTimeout(() => this.clear('El selector agotó su tiempo. No se cargó ninguna imagen.'), RECEIPT_PICKER_MS);
    this.notify(); return true;
  }
  selected(file?: Blob, source: 'file' | 'camera' = 'file'): void {
    if (this.disposed || this.stage !== 'choosing' || this.file) return;
    if (!file) { this.clear('Selección cancelada. No se cargó ninguna imagen.'); return; }
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size <= 0 || file.size > MAX_RECEIPT_BYTES) {
      this.reset(); this.stage = 'error'; this.error = 'Elige un JPEG o PNG de hasta 5 MiB. No se cargó la imagen.'; this.notify(); return;
    }
    // El selector es una actividad externa. Al regresar se exige otra acción y
    // consentimiento antes de leer bytes; nunca decodificar automáticamente.
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.file = file; this.selectionSource = source; this.consent = false;
    this.timer = setTimeout(() => this.clear('La imagen seleccionada expiró. Vuelve a elegirla o tomarla.'), RECEIPT_SELECTION_MS);
    // El callback nativo puede adelantarse a la revalidación de sesión y a
    // otros eventos pause/visibilitychange del MISMO retorno. No presentarlo
    // como selección revisable hasta el foreground validado, ni leer bytes.
    if (!this.visible) {
      this.notice = 'Imagen recibida. Esperando volver a la aplicación y comprobar la sesión…';
      this.notify(); return;
    }
    this.acceptSelection();
  }
  private acceptSelection(): void {
    this.stage = 'selected'; this.consent = false;
    this.notice = this.selectionSource === 'camera'
      ? 'Foto recibida, copia temporal nativa retirada. Confirma y pulsa Previsualizar; todavía no hay OCR.'
      : 'Imagen elegida, todavía sin leer. Confirma y pulsa Previsualizar.';
    this.notify();
  }
  async preview(): Promise<void> {
    if (this.disposed || !this.visible || !this.consent || this.stage !== 'selected' || !this.file) return;
    if (this.timer !== undefined) clearTimeout(this.timer);
    const file = this.file; this.file = undefined;
    const generation = ++this.generation, controller = new AbortController();
    this.controller = controller; this.stage = 'decoding'; this.error = ''; this.notice = ''; this.notify();
    let expiry: ReturnType<typeof setTimeout> | undefined;
    let aborted: (() => void) | undefined;
    try {
      const interrupt = new Promise<never>((_resolve, reject) => {
        aborted = () => reject(Error('CANCELLED'));
        controller.signal.addEventListener('abort', aborted, { once: true });
        expiry = setTimeout(() => controller.abort(), RECEIPT_PREVIEW_MS);
      });
      const decode = this.port.decode(file, controller.signal).then(image => {
        if (controller.signal.aborted || generation !== this.generation || this.disposed) {
          this.port.release(image); throw Error('CANCELLED');
        }
        return image;
      });
      const image = await Promise.race([decode, interrupt]);
      if (controller.signal.aborted || generation !== this.generation || this.disposed) {
        this.port.release(image); return;
      }
      this.image = Object.freeze({ ...image }); this.stage = 'rendering'; this.consent = false;
      this.notice = 'Imagen preparada. Esperando a que se muestre la vista previa…';
      this.timer = setTimeout(() => this.renderFailed(image.url), RECEIPT_PREVIEW_MS);
    } catch {
      if (generation !== this.generation || this.disposed) return;
      this.reset(); this.stage = 'error';
      this.error = 'No se pudo preparar la imagen: revisa formato, tamaño y dimensiones (máximo 12 megapíxeles y 6000 px por lado). Puedes elegir otra.';
    } finally {
      if (expiry !== undefined) clearTimeout(expiry);
      if (aborted) controller.signal.removeEventListener('abort', aborted);
      if (!this.disposed) this.notify();
    }
  }
  rendered(url: string): void {
    if (this.disposed || this.stage !== 'rendering' || this.image?.url !== url) return;
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined; this.stage = 'ready';
    this.notice = 'Vista local cargada. No se extrajeron campos ni se guardó un gasto.'; this.notify();
  }
  renderFailed(url: string): void {
    if (this.disposed || !['rendering', 'ready'].includes(this.stage) || this.image?.url !== url) return;
    this.reset(); this.stage = 'error';
    this.error = 'La imagen se preparó, pero no se pudo mostrar. Vuelve a elegirla y previsualizarla; no se guardó ningún gasto.';
    this.notify();
  }
  background(): void {
    this.visible = false;
    if (this.stage === 'choosing') { this.consent = false; this.notify(); return; }
    this.clear('Al salir se retiró la imagen. No se recarga automáticamente.');
  }
  foreground(): void {
    if (this.disposed) return;
    this.visible = true;
    if (this.stage === 'choosing' && this.file) this.acceptSelection();
    else this.notify();
  }
  /** Solo píxeles normalizados tras render visible, nunca archivo original/EXIF. */
  normalizedImage(): Blob | undefined { return this.visible && this.stage === 'ready' ? this.image?.blob : undefined; }
  clear(notice = 'Imagen descartada. No se envió ni guardó ningún gasto.'): void {
    if (this.disposed) return;
    this.reset(); this.notice = notice; this.notify();
  }
  dispose(): void { this.reset(); this.disposed = true; }
  private reset(): void {
    this.generation++; this.controller?.abort(); this.controller = undefined;
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
    if (this.image) this.port.release(this.image);
    this.image = undefined; this.file = undefined; this.selectionSource = undefined; this.consent = false;
    this.error = ''; this.notice = ''; this.stage = 'idle';
  }
}
