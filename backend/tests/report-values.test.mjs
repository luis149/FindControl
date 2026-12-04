import test from 'node:test';
import assert from 'node:assert/strict';
import { financialTotals, expenseDistribution } from '../dist/modules/reports/values.js';
import { csvText, movementCsvLine, transactionsCsvHeader } from '../dist/modules/reports/csv.js';
import { dashboardPeriod, summaryFilter, csvFilter } from '../dist/modules/reports/filters.js';

const ids = ['11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'];
const rejects = fn => assert.throws(fn, error => error.statusCode === 422 && error.publicCode === 'VALIDATION_ERROR');
const row = { id: ids[0], occurred_at: '2026-12-02T09:30:00.123456-05:00', type: 'expense',
  category_name: 'Alimentación', description: 'Compra ficticia', amount: '20.05' };

test('totales exactos: 100.10 menos20.05, vacío, saldo negativo y USD sin metas', () => {
  assert.deepEqual(financialTotals(10010n, 2005n), { income: '100.10', expense: '20.05', net: '80.05', currency: 'USD' });
  assert.deepEqual(financialTotals(0n, 0n), { income: '0.00', expense: '0.00', net: '0.00', currency: 'USD' });
  assert.equal(financialTotals(0n, 1n).net, '-0.01');
  assert.equal(financialTotals(0n, 10000n).net, '-100.00');
});
test('agregados no tienen el límite por fila ni pierden precisión fuera de Number seguro', () => {
  const large = 99999999999999n * 10000n;
  assert.equal(financialTotals(large, 1n).income, '9999999999999900.00');
  assert.equal(financialTotals(large, 1n).net, '9999999999999899.99');
  for (const value of [-1n, 0, NaN, Infinity, '0', null]) {
    rejects(() => financialTotals(value, 0n)); rejects(() => financialTotals(0n, value));
  }
});
test('distribución exacta por categoría, orden por importe y sin mutar entradas', () => {
  const groups = Object.freeze([
    Object.freeze({ category_id: ids[1], name: 'Educación', cents: 2005n }),
    Object.freeze({ category_id: ids[0], name: 'Alimentación', cents: 8005n }),
  ]);
  assert.deepEqual(expenseDistribution(groups), [
    { category_id: ids[0], name: 'Alimentación', amount: '80.05', percentage: '79.97' },
    { category_id: ids[1], name: 'Educación', amount: '20.05', percentage: '20.03' },
  ]);
  assert.equal(groups[0].category_id, ids[1]);
});
test('distribución vacía/cero no divide; categorías cero no añaden porciones ficticias', () => {
  assert.deepEqual(expenseDistribution([]), []);
  assert.deepEqual(expenseDistribution([{ category_id: ids[0], name: 'Otros', cents: 0n }]), []);
  assert.deepEqual(expenseDistribution([
    { category_id: ids[0], name: 'Otros', cents: 0n }, { category_id: ids[1], name: 'Salud', cents: 1n },
  ]), [{ category_id: ids[1], name: 'Salud', amount: '0.01', percentage: '100.00' }]);
});
test('empates estables por UUID; redondeo independiente no altera montos aunque sume99.99%', () => {
  const groups = [2, 1, 0].map(n => ({ category_id: ids[n], name: 'Otros', cents: 1n }));
  const result = expenseDistribution(groups);
  assert.deepEqual(result.map(row => row.category_id), ids);
  assert.deepEqual(result.map(row => row.percentage), ['33.33', '33.33', '33.33']);
  assert.deepEqual(result.map(row => row.amount), ['0.01', '0.01', '0.01']);
  assert.equal(expenseDistribution([{ category_id: ids[0], name: 'Otros', cents: 1n },
    { category_id: ids[1], name: 'Salud', cents: 799n }])[1].percentage, '0.13');
});
test('distribución valida UUID/nombre, centavos y duplicados tras normalizar mayúsculas', () => {
  const good = { category_id: ids[1], name: 'Salud', cents: 1n };
  rejects(() => expenseDistribution([good, { ...good, category_id: ids[1].toUpperCase() }]));
  for (const cents of [-1n, 0, 1.01, '1']) rejects(() => expenseDistribution([{ ...good, cents }]));
  rejects(() => expenseDistribution([{ ...good, category_id: 'not-an-id' }]));
  rejects(() => expenseDistribution([{ ...good, name: '\0' }]));
});
test('CSV siempre entrecomilla, duplica comillas, conserva comas y saltos en una celda', () => {
  assert.equal(csvText('Nota, "doble"\r\nsegunda\ntercera'), '"Nota, ""doble""\r\nsegunda\ntercera"');
  assert.equal(csvText(''), '""');
  assert.equal(csvText('Español 🌱'), '"Español 🌱"');
});
test('CSV neutraliza fórmulas textuales = + - @ y espacios/controles precedentes', () => {
  for (const prefix of ['=', '+', '-', '@']) {
    for (const space of ['', ' ', '\t', '\r', '\n', '\r\n \t', '\uFEFF', '\u00A0']) {
      const text = space + prefix + '1+1';
      assert.equal(csvText(text), `"\'${text}"`);
    }
  }
  assert.equal(csvText('Texto =SUM(A1)'), '"Texto =SUM(A1)"');
  assert.equal(csvText("'=1+1"), '"\'=1+1"'); // No añadir apóstrofos repetidos.
});
test('CSV rechaza tipos coercibles, NUL, otros controles y Unicode inválido', () => {
  for (const text of [null, undefined, 123, { toString: () => '=1' }, '\0=1', '\x1b=1', '\ud800', 'x'.repeat(1001)]) {
    rejects(() => csvText(text));
  }
});
test('fila CSV valida dinero positivo/fecha, no inventa zona ni trunca microsegundos', () => {
  const line = movementCsvLine(row);
  assert.equal(line, `"${ids[0]}","2026-12-02T09:30:00.123456-05:00","Gasto","Alimentación","Compra ficticia","20.05","USD"\r\n`);
  assert.match(movementCsvLine({ ...row, type: 'income', amount: '000.01' }), /"Ingreso".*"0.01","USD"/);
  assert.match(movementCsvLine({ ...row, category_name: '=1+1', description: '@SUM(A1)' }), /"'=1\+1","'@SUM\(A1\)"/);
  for (const amount of ['-1.00', '0.00', '1.001', '1e2', 1.01]) rejects(() => movementCsvLine({ ...row, amount }));
  rejects(() => movementCsvLine({ ...row, occurred_at: '2026-12-02T09:30:00' }));
  rejects(() => movementCsvLine({ ...row, type: 'contribution' }));
});
test('CSV usa columnas fijas, sin exportar campos extra privados ni introducir columnas por comas', () => {
  assert.equal(movementCsvLine({ ...row, user_id: 'owner-secret', access_token: 'token-secret', password_hash: 'hash-secret' }),
    movementCsvLine(row));
  assert.equal(transactionsCsvHeader, '"ID","Fecha y hora (ISO 8601)","Tipo","Categoría","Descripción","Monto","Moneda"\r\n');
});
test('dashboard calcula límites civiles mensuales sin suponer zona y cambia de año correctamente', () => {
  assert.deepEqual(dashboardPeriod({ month: '2026-12' }), { month: '2026-12', from: '2026-12-01', to: '2027-01-01' });
  assert.deepEqual(dashboardPeriod({ month: '2024-02' }), { month: '2024-02', from: '2024-02-01', to: '2024-03-01' });
  assert.equal(dashboardPeriod({ month: '0099-12' }).to, '0100-01-01');
  for (const month of [undefined, null, '2026-2', '2026-00', '2026-13', '0000-01', '9999-12', '2026-01-01']) {
    rejects(() => dashboardPeriod({ month }));
  }
});
test('resumen exige ambos límites [from,to), valida fechas civiles y normaliza dimensiones', () => {
  const input = { from: '2024-02-29', to: '2024-03-01', type: 'expense', category_id: ids[1].toUpperCase() };
  assert.deepEqual(summaryFilter(input), { ...input, category_id: ids[1] });
  for (const range of [{}, { from: '2026-12-01' }, { to: '2027-01-01' },
    { from: '2026-12-01', to: '2026-12-01' }, { from: '2027-01-01', to: '2026-12-01' },
    { from: '2026-02-29', to: '2026-03-01' }, { from: '2026-12-01T00:00:00Z', to: '2027-01-01' }]) {
    rejects(() => summaryFilter(range));
  }
});
test('exportación acepta filtros completos sin paginación, búsqueda literal y rango opcional', () => {
  assert.deepEqual(csvFilter({}), {});
  assert.deepEqual(csvFilter({ from: '2026-12-01', q: '%_texto literal', type: 'income' }),
    { from: '2026-12-01', q: '%_texto literal', type: 'income' });
  assert.equal(csvFilter({ q: '🌱'.repeat(100) }).q, '🌱'.repeat(100));
  for (const q of ['🌱'.repeat(101), '\0', 12]) rejects(() => csvFilter({ q }));
  for (const pagination of [{ limit: '30' }, { cursor: 'fake' }]) rejects(() => csvFilter(pagination));
});
test('filtros rechazan identidad/zona/moneda del cliente, arrays, prototipos y claves simbólicas', () => {
  for (const [parse, good] of [[dashboardPeriod, { month: '2026-12' }],
    [summaryFilter, { from: '2026-12-01', to: '2027-01-01' }], [csvFilter, {}]]) {
    for (const key of ['user_id', 'scope', 'timezone', 'currency', 'balance']) rejects(() => parse({ ...good, [key]: 'fake' }));
    rejects(() => parse({ ...good, [Symbol('hidden')]: true }));
    for (const value of [null, [], 'query', new Date(), Object.create({ ...good })]) rejects(() => parse(value));
    assert.deepEqual(parse(Object.assign(Object.create(null), good)), parse(good));
  }
  rejects(() => summaryFilter({ from: '2026-12-01', to: '2027-01-01', q: 'not-contracted' }));
});
test('filtros no convierten tipos desconocidos ni categoría inválida en selección implícita', () => {
  for (const parse of [summaryFilter, csvFilter]) {
    const range = { from: '2026-12-01', to: '2027-01-01' };
    for (const type of ['withdrawal', null, '', ['expense']]) rejects(() => parse({ ...range, type }));
    for (const category_id of ['not-a-uuid', null, '00000000-0000-0000-0000-000000000000']) {
      rejects(() => parse({ ...range, category_id }));
    }
  }
});
