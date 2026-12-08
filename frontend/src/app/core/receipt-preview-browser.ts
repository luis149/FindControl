import { MAX_RECEIPT_BYTES } from './receipt-review.js';
import { receiptImageSize, receiptPixelSize, type ReceiptPreviewPort } from './receipt-preview.js';

function active(signal: AbortSignal): void { if (signal.aborted) throw Error('CANCELLED'); }
function read(file: Blob, signal: AbortSignal): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const cancel = () => reader.abort();
    const finish = () => signal.removeEventListener('abort', cancel);
    reader.onload = () => {
      finish();
      if (reader.result instanceof ArrayBuffer && !signal.aborted) resolve(reader.result);
      else reject(Error('INVALID_IMAGE'));
    };
    reader.onerror = reader.onabort = () => { finish(); reject(Error('INVALID_IMAGE')); };
    signal.addEventListener('abort', cancel, { once: true });
    if (signal.aborted) { finish(); reject(Error('CANCELLED')); return; }
    reader.readAsArrayBuffer(file);
  });
}
/** Canvas de píxeles nuevo, sin copiar EXIF/nombre/ubicación. No sube el archivo. */
export const receiptPreviewBrowser: ReceiptPreviewPort = {
  async decode(file, signal) {
    active(signal);
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size <= 0 || file.size > MAX_RECEIPT_BYTES
      || typeof createImageBitmap !== 'function') throw Error('INVALID_IMAGE');
    const bytes = new Uint8Array(await read(file, signal));
    let bitmap: ImageBitmap | undefined;
    let canvas: HTMLCanvasElement | undefined;
    try {
      active(signal); receiptImageSize(bytes, file.type);
      bitmap = await createImageBitmap(file);
      active(signal); receiptPixelSize(bitmap.width, bitmap.height);
      const ratio = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * ratio)), height = Math.max(1, Math.round(bitmap.height * ratio));
      canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw Error('INVALID_IMAGE');
      context.fillStyle = '#ffffff'; context.fillRect(0, 0, width, height);
      context.drawImage(bitmap, 0, 0, width, height);
      const clean = await new Promise<Blob>((resolve, reject) => canvas?.toBlob(
        blob => { if (blob) resolve(blob); else reject(Error('INVALID_IMAGE')); }, 'image/jpeg', 0.9));
      active(signal);
      if (clean.type !== 'image/jpeg' || clean.size <= 0 || clean.size > MAX_RECEIPT_BYTES) throw Error('INVALID_IMAGE');
      return Object.freeze({ url: URL.createObjectURL(clean), width, height, bytes: clean.size, blob: clean });
    } finally {
      bytes.fill(0); bitmap?.close();
      if (canvas) { canvas.width = 0; canvas.height = 0; }
    }
  },
  release(image) { URL.revokeObjectURL(image.url); },
};
