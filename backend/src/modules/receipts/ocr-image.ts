import sharp from 'sharp';
import { OCR_MAX_BYTES, ocrImageHeader } from './ocr-values.js';

/** Solo en el hijo aislado OCR; nunca decodificar dentro del proceso HTTP. */
export async function normalizeOcrImage(input: Uint8Array): Promise<Buffer> {
  const header = ocrImageHeader(input);
  sharp.cache(false); sharp.concurrency(1);
  const source = Buffer.from(input);
  try {
    const decoder = sharp(source, { limitInputPixels: 12_000_000, failOn: 'warning', animated: false });
    const metadata = await decoder.metadata();
    if (metadata.format !== (header.mime === 'image/png' ? 'png' : 'jpeg')
      || metadata.width !== header.width || metadata.height !== header.height || (metadata.pages ?? 1) !== 1) throw Error('OCR_INVALID_IMAGE');
    const result = await decoder.autoOrient().resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true })
      // PNG RGB puede superar5MiB aunque el JPEG de cámara sea válido.
      // Gris real de un canal (no solo grayscale(), que exporta sRGB) conserva
      // el texto y acota el tamaño sin aumentar límites ni recortar el documento.
      .flatten({ background: '#ffffff' }).toColourspace('b-w').png().toBuffer(); // Sin keepMetadata/withMetadata.
    if (result.length > OCR_MAX_BYTES) { result.fill(0); throw Error('OCR_INVALID_IMAGE'); }
    return result;
  } catch { throw Error('OCR_INVALID_IMAGE'); }
  finally { source.fill(0); }
}

/** Segundo intento acotado: contraste local del documento sin umbral destructivo.
 * Recibe únicamente el PNG normalizado; conserva tamaño, no amplía entrada.
 */
export async function enhanceOcrImage(input: Uint8Array): Promise<Buffer> {
  ocrImageHeader(input);
  const result = await sharp(input, { limitInputPixels: 12_000_000, failOn: 'warning' })
    .grayscale().normalise().sharpen({ sigma: 1 }).toColourspace('b-w').png().toBuffer();
  if (result.length > OCR_MAX_BYTES) { result.fill(0); throw Error('OCR_INVALID_IMAGE'); }
  return result;
}
