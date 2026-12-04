import { categoryName, description, movementType, occurredAt, positiveCents,
  decimalFromCents, resourceId, type MovementType } from '../ledger/values.js';

/** Todos los campos se entrecomillan; entrecomillar por sí solo NO neutraliza fórmulas. */
export function csvText(value: unknown): string {
  const text = description(value);
  // Detectar también espacios/BOM/tabulaciones/saltos antes del prefijo de fórmula.
  const safe = /^[\s\u0000-\u001f\u007f-\u009f]*[=+\-@]/u.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}
export const transactionsCsvHeader =
  '"ID","Fecha y hora (ISO 8601)","Tipo","Categoría","Descripción","Monto","Moneda"\r\n';
export interface CsvMovement {
  id: string;
  occurred_at: string;
  type: MovementType;
  category_name: string;
  description: string;
  amount: string;
}
/** Serializa solo columnas explícitas; no autoriza, consulta ni descarga datos por sí mismo. */
export function movementCsvLine(row: CsvMovement): string {
  const type = movementType(row.type);
  const cells = [resourceId(row.id), occurredAt(row.occurred_at), type === 'income' ? 'Ingreso' : 'Gasto',
    categoryName(row.category_name), description(row.description),
    decimalFromCents(positiveCents(row.amount)), 'USD'];
  return cells.map(csvText).join(',') + '\r\n';
}
