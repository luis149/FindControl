import { civilDate, decimalFromCents, positiveCents } from '../ledger/values.js';

export const OCR_MAX_BYTES = 5 * 1024 * 1024;
export const OCR_MAX_TEXT_BYTES = 32 * 1024;
export interface OcrCandidates {
  merchant: string | null;
  date: string | null;
  total: string | null;
  currency: 'USD' | null;
  category: null;
}
export const emptyOcrCandidates = (): OcrCandidates => ({
  merchant: null, date: null, total: null, currency: null, category: null,
});
/** Cabecera antes del decoder. Nunca acepta rutas, URLs, SVG o PDF. */
export function ocrImageHeader(input: Uint8Array): { mime: 'image/jpeg' | 'image/png'; width: number; height: number } {
  if (!(input instanceof Uint8Array) || input.length === 0 || input.length > OCR_MAX_BYTES) throw Error('OCR_INVALID_IMAGE');
  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  let width = 0, height = 0, mime: 'image/jpeg' | 'image/png';
  if (input.length >= 33 && [137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => input[i] === n)
    && view.getUint32(8) === 13 && view.getUint32(12) === 0x49484452) {
    mime = 'image/png'; width = view.getUint32(16); height = view.getUint32(20);
    for (let offset = 8; offset + 12 <= input.length;) {
      const length = view.getUint32(offset);
      if (offset + length + 12 > input.length) break; // Decoder comprobará corrupción.
      if (view.getUint32(offset + 4) === 0x6163544c) throw Error('OCR_INVALID_IMAGE'); // acTL/APNG.
      offset += length + 12;
    }
  } else if (input[0] === 255 && input[1] === 216) {
    mime = 'image/jpeg';
    let offset = 2;
    while (offset + 3 < input.length) {
      if (input[offset++] !== 255) throw Error('OCR_INVALID_IMAGE');
      while (input[offset] === 255) offset++;
      const marker = input[offset++];
      if (marker === undefined || marker === 0xda || marker === 0xd9 || marker === 0) break;
      if (offset + 2 > input.length) break;
      const length = view.getUint16(offset);
      if (length < 2 || offset + length > input.length) break;
      if ([0xc0, 0xc1, 0xc2].includes(marker)) {
        if (length < 8 || input[offset + 2] !== 8) break;
        height = view.getUint16(offset + 3); width = view.getUint16(offset + 5); break;
      }
      offset += length;
    }
  } else throw Error('OCR_INVALID_IMAGE');
  if (!width || !height || width > 6000 || height > 6000 || width * height > 12_000_000) throw Error('OCR_INVALID_IMAGE');
  return { mime, width, height };
}
function unique(values: (string | null)[]): string | null {
  if (!values.length || values.includes(null)) return null;
  const distinct = [...new Set(values)]; return distinct.length === 1 ? distinct[0]! : null;
}
/** Etiqueta completa: nunca confundir SUBTOTAL/IVA/vencimiento con el total/fecha. */
function labelled(lines: string[], index: number, label: string): string | undefined {
  const line = lines[index]!;
  const match = new RegExp(`^(?:${label})(?:\\s*[:=]\\s*|\\s+)(.*)$`, 'iu').exec(line);
  const bare = new RegExp(`^(?:${label})\\s*[:=]?\\s*$`, 'iu').test(line);
  if (!match && !bare) return undefined;
  return match?.[1]?.trim() || lines[index + 1] || '';
}
function receiptDate(value: string): string | null {
  // Hora opcional no reemplaza la hora que el usuario debe confirmar.
  const match = /^([0-9]{4}[-/][0-9]{2}[-/][0-9]{2}|[0-9]{2}[-/][0-9]{2}[-/][0-9]{4})(?:\s+(?:[01][0-9]|2[0-3]):[0-5][0-9](?::[0-5][0-9])?)?$/.exec(value);
  if (!match) return null;
  const parts = match[1]!.split(/[-/]/);
  const iso = parts[0]!.length === 4 ? parts.join('-') : `${parts[2]}-${parts[1]}-${parts[0]}`;
  try { return civilDate(iso); } catch { return null; }
}
function receiptAmount(value: string, declaredUsd: boolean, conflictingCurrency: boolean): string | null {
  if (conflictingCurrency) return null;
  // Solo normaliza espacio alrededor del separador decimal; nunca O→0, miles
  // ni dígitos faltantes. USD sigue siendo obligatorio o declarado explícitamente.
  value = value.replace(/([0-9])\s*([.,])\s*([0-9]{2})(?=\s|$)/gu, '$1$2$3');
  const explicit = /^(?:USD\s*\$?\s*([0-9]{1,12}[.,][0-9]{2})|\$?\s*([0-9]{1,12}[.,][0-9]{2})\s*USD)$/iu.exec(value);
  // $ por sí solo no identifica USD; requiere MONEDA USD en el documento.
  const contextual = declaredUsd ? /^\$?\s*([0-9]{1,12}[.,][0-9]{2})$/.exec(value) : null;
  const amount = explicit?.[1] ?? explicit?.[2] ?? contextual?.[1];
  try { return amount ? decimalFromCents(positiveCents(amount.replace(',', '.'))) : null; }
  catch { return null; }
}
/** Extractor conservador, no intérprete de instrucciones ni clasificador financiero. */
export function parseOcrText(text: string): { candidates: OcrCandidates; warnings: string[] } {
  if (typeof text !== 'string' || Buffer.byteLength(text) > OCR_MAX_TEXT_BYTES
    || /[\u0000-\u0008\u000b\u000e-\u001f\u007f-\u009f\uD800-\uDFFF]/u.test(text)) throw Error('OCR_INVALID_TEXT');
  const warnings = ['MANUAL_REVIEW_REQUIRED', 'CATEGORY_REQUIRED'];
  if (/\b(?:transferencia|transfer|comprobante bancario)\b/iu.test(text)) {
    return { candidates: emptyOcrCandidates(), warnings: [...warnings, 'NOT_A_RECEIPT'] };
  }
  const lines = text.normalize('NFC').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const currencyDeclarations = lines.map((_, index) => labelled(lines, index, 'MONEDA|CURRENCY'))
    .filter((value): value is string => value !== undefined);
  const declaredUsd = currencyDeclarations.length > 0 && currencyDeclarations.every(value => /^USD$/iu.test(value));
  const conflictingCurrency = currencyDeclarations.some(value => !/^USD$/iu.test(value));
  const merchants: (string | null)[] = [], dates: (string | null)[] = [], totals: (string | null)[] = [];
  for (let index = 0; index < lines.length; index++) {
    const merchant = labelled(lines, index, 'COMERCIO|ESTABLECIMIENTO|RAZ[OÓ]N SOCIAL|NOMBRE COMERCIAL');
    if (merchant) merchants.push([...merchant].length <= 120 && !/[<>]/u.test(merchant) ? merchant : null);
    const date = labelled(lines, index, 'FECHA(?: (?:DE )?EMISI[OÓ]N)?');
    if (date !== undefined) dates.push(receiptDate(date));
    const totalLine = labelled(lines, index, 'TOTAL(?: A PAGAR)?|IMPORTE TOTAL|VALOR TOTAL');
    if (totalLine !== undefined) {
      let amount = totalLine;
      // Tesseract puede separar la moneda del valor en otra línea. Solo una
      // continuación numérica completa; nunca atravesar etiquetas ni instrucciones.
      if (/^USD\s*\$?$/iu.test(amount)) {
        const next = lines[index + (lines[index + 1] === amount ? 2 : 1)];
        if (next && /^\$?\s*[0-9]{1,12}\s*[.,]\s*[0-9]{2}$/u.test(next)) amount += ` ${next}`;
      }
      totals.push(receiptAmount(amount, declaredUsd, conflictingCurrency));
    }
  }
  const total = unique(totals);
  return { candidates: { merchant: unique(merchants), date: unique(dates), total, currency: total ? 'USD' : null, category: null }, warnings };
}
