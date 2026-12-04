import { ApiFailure } from './api-failure.js';

export const MAX_CSV_BYTES = 5 * 1024 * 1024;
export const CSV_HEADER = '"ID","Fecha y hora (ISO 8601)","Tipo","Categoría","Descripción","Monto","Moneda"\r\n';
export interface CsvDocument { text: string; rows: number; bytes: number }
export type CsvOutputResult = { status: 'saved' | 'cancelled'; temporary_cleanup: boolean } | { status: 'chooser_opened' };
export interface CsvExportFilter { from: string; to: string; type?: 'income' | 'expense'; category_id?: string }
export interface CsvDestination {
  available(): boolean;
  output(mode: 'save' | 'share', csv: string): Promise<CsvOutputResult>;
  cancel(): Promise<void>;
  clear(): Promise<void>;
}
export class CsvExportCancelled extends Error { constructor() { super('CSV_EXPORT_CANCELLED'); } }
export class CsvOutputFailure extends Error {
  constructor(readonly reason: 'unavailable' | 'write_failed' | 'cleanup_failed') { super('CSV_OUTPUT_FAILED'); }
}
/** No persiste CSV. Descarga de una sola operación, ligada a sesión y vista vigentes. */
export class CsvExportFlow {
  private generation = 0;
  private disposed = false;
  private working = false;
  get busy(): boolean { return this.working; }
  constructor(private readonly session: { readonly version: number; readonly active: boolean },
    private readonly fetchCsv: (filter: CsvExportFilter) => Promise<CsvDocument>, private readonly destination: CsvDestination) {}
  redact(): void { this.generation++; }
  dispose(): void {
    this.disposed = true; this.redact();
    void this.destination.cancel().catch(() => {}); // Cancelar solo operación pendiente; no copias ya compartidas.
  }
  async export(mode: 'save' | 'share', filter: CsvExportFilter): Promise<CsvOutputResult> {
    if (this.disposed || !this.destination.available()) throw new CsvOutputFailure('unavailable');
    if (this.working) throw new CsvExportCancelled();
    if (!this.session.active) throw new ApiFailure(401);
    const version = this.session.version, generation = this.generation;
    this.working = true;
    try {
      const document = await this.fetchCsv(Object.freeze({ ...filter }));
      if (!this.session.active || version !== this.session.version) throw new ApiFailure(401);
      if (this.disposed || generation !== this.generation) throw new CsvExportCancelled();
      // Un selector del sistema puede pausar la app: el puente guarda SOLO copia privada temporal.
      const result = await this.destination.output(mode, document.text);
      if (!this.session.active || version !== this.session.version) throw new ApiFailure(401);
      if (this.disposed) throw new CsvExportCancelled();
      return result;
    } finally { this.working = false; }
  }
}
/** Lee de forma acotada, sin response.text() que pueda reservar un cuerpo arbitrario. */
export async function readCsvResponse(response: Response): Promise<string> {
  if (!/^text\/csv(?:;\s*charset=utf-8)?$/i.test(response.headers.get('content-type') ?? '')) throw new ApiFailure(502);
  const length = response.headers.get('content-length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_CSV_BYTES)) throw new ApiFailure(413);
  if (!response.body) throw new ApiFailure(502);
  const reader = response.body.getReader(), decoder = new TextDecoder('utf-8', { fatal: true });
  const parts: string[] = [];
  let bytes = 0, chunks = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (++chunks > 16384) throw new ApiFailure(413);
      bytes += chunk.value.byteLength;
      if (bytes > MAX_CSV_BYTES) throw new ApiFailure(413);
      parts.push(decoder.decode(chunk.value, { stream: true }));
    }
    parts.push(decoder.decode());
    return parts.join('');
  } catch (error) {
    await reader.cancel().catch(() => {});
    if (error instanceof ApiFailure) throw error;
    throw new ApiFailure(error instanceof TypeError ? 502 : 0);
  } finally { reader.releaseLock(); }
}
/** Valida el formato del backend antes de entregarlo a un destino externo. No ejecuta celdas. */
export function csvDocument(value: unknown): CsvDocument {
  if (typeof value !== 'string' || !value.startsWith(CSV_HEADER) || !value.endsWith('\r\n')) throw new ApiFailure(502);
  const bytes = new TextEncoder().encode(value).byteLength;
  if (bytes > MAX_CSV_BYTES) throw new ApiFailure(413);
  let cursor = CSV_HEADER.length, count = 0;
  const ids = new Set<string>();
  while (cursor < value.length) {
    const cells: string[] = [];
    for (let column = 0; column < 7; column++) {
      if (value[cursor++] !== '"') throw new ApiFailure(502);
      let cell = '', closed = false;
      while (cursor < value.length) {
        const char = value[cursor++];
        if (char === '"') {
          if (value[cursor] === '"') { cell += '"'; cursor++; }
          else { closed = true; break; }
        } else cell += char;
        if (cell.length > 5000) throw new ApiFailure(502);
      }
      if (!closed || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\uD800-\uDFFF]/u.test(cell)
        || /^[\s\u0000-\u001f\u007f-\u009f]*[=+\-@]/u.test(cell)) throw new ApiFailure(502);
      cells.push(cell);
      const delimiter = column === 6 ? '\r\n' : ',';
      if (value.slice(cursor, cursor + delimiter.length) !== delimiter) throw new ApiFailure(502);
      cursor += delimiter.length;
    }
    const [id = '', instant = '', type = '', category = '', description = '', amount = '', currency = ''] = cells;
    if (ids.has(id) || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id) || /^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(id)
      || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(instant) || !Number.isFinite(Date.parse(instant))
      || instant.startsWith('0000') || new Date(instant).toISOString().slice(0, 19) !== instant.slice(0, 19)
      || !['Ingreso', 'Gasto'].includes(type) || !category.trim() || [...category].length > 81 || [...description].length > 1001
      || !/^(?:0|[1-9]\d{0,11})\.\d{2}$/.test(amount) || BigInt(amount.replace('.', '')) <= 0n || currency !== 'USD') throw new ApiFailure(502);
    ids.add(id);
    if (++count > 5000) throw new ApiFailure(413);
  }
  return { text: value, rows: count, bytes };
}
