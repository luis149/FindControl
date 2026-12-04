// Fixtures SINTÉTICOS exclusivamente. Usa el serializador real, sin API/BD/credenciales.
import { mkdirSync, writeFileSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import { movementCsvLine, transactionsCsvHeader } from '../../backend/dist/modules/reports/csv.js';
import { csvDocument } from '../dist/tests/csv-export.js';

if (process.argv.length !== 2) throw Error('NO_ARGUMENTS_ALLOWED');
const id = randomUUID(), directory = new URL(`../.tools/csv-sheet-review-${id}/`, import.meta.url);
mkdirSync(directory);
const descriptions = ['=1+1', '+1+1', '-1+1', '@SUM(1,2)', ' =1+1', '\t=1+1', '\r\n=1+1',
  'Educación 🌿, "comillas"\r\nsegunda línea', "'Texto con apóstrofo"];
const rows = descriptions.map(description => ({ id: randomUUID(), occurred_at: '2026-12-01T05:00:00.123456Z',
  type: 'expense', amount: '20.05', category_name: '=1+1', description }));
const text = transactionsCsvHeader + rows.map(movementCsvLine).join('');
csvDocument(text);
writeFileSync(new URL('fincontrol-sintetico.csv', directory), text, { flag: 'wx', encoding: 'utf8' });
writeFileSync(new URL('manifest.json', directory), JSON.stringify({ format: 'FINCONTROL_CSV_SHEET_REVIEW_V1', id,
  sha256: createHash('sha256').update(text).digest('hex'), rows }, null, 2) + '\n', { flag: 'wx' });
console.log(`CSV_SHEET_REVIEW_ID=${id}`);
