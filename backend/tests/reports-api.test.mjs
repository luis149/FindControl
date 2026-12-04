import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createApp } from '../dist/app.js';
import { ApiError } from '../dist/shared/errors.js';
import { PostgresReportsRepository, MAX_CSV_ROWS, MAX_CSV_BYTES } from '../dist/modules/reports/repository.js';
import { movementCsvLine, transactionsCsvHeader } from '../dist/modules/reports/csv.js';
import { buildOpenApi } from '../operations/generate-openapi.mjs';

// Fastify/inject y serializadores reales; auth/repositorio/pg son DOBLES.
// No SQL/PostgreSQL/TLS/hoja de cálculo/Android reales en estas pruebas.
const A = { userId: randomUUID(), sessionId: randomUUID() }, B = { userId: randomUUID(), sessionId: randomUUID() };
const category = randomUUID();
const row = { id: randomUUID(), occurred_at: '2026-12-01T05:00:00.123456Z', type: 'expense',
  category_name: 'Alimentación', description: '=SUM(A1:A2)', amount: '20.05', user_id: 'PRIVATE_FIELD' };
const totals = { income: '100.10', expense: '20.05', net: '80.05', currency: 'USD', private: 'PRIVATE_FIELD' };
const period = { from: '2026-12-01', to: '2027-01-01', timezone: 'America/Guayaquil' };
const group = { category_id: category, name: 'Alimentación', amount: '20.05', percentage: '100.00', private: 'PRIVATE_FIELD' };
async function fixture(t) {
  const calls = [];
  const reports = {
    async dashboard(identity, month) {
      calls.push({ method: 'dashboard', identity, month });
      return { period: { ...period, month }, balance: { amount: '-500.00', currency: 'USD', scope: 'all_time' },
        totals, expense_distribution: [group], trend: [{ month, ...totals }], recent_transactions: [row], private: 'PRIVATE_FIELD' };
    },
    async summary(identity, filter) {
      calls.push({ method: 'summary', identity, filter });
      return { period, filters: { type: filter.type ?? null, category_id: filter.category_id ?? null },
        totals: identity.userId === A.userId ? totals : { income: '0.00', expense: '0.00', net: '0.00', currency: 'USD' },
        expense_distribution: identity.userId === A.userId ? [group] : [], private: 'PRIVATE_FIELD' };
    },
    async csv(identity, filter) {
      calls.push({ method: 'csv', identity, filter });
      return transactionsCsvHeader + (identity.userId === A.userId ? movementCsvLine(row) : '');
    },
  };
  const app = await createApp({ origins: [], database: { ready: async () => true, close: async () => {} }, reports,
    auth: { authenticate: async header => {
      if (header === 'Bearer synthetic-A') return A;
      if (header === 'Bearer synthetic-B') return B;
      throw new ApiError(401, 'UNAUTHENTICATED', 'Se requiere una sesión válida.');
    }, close: async () => {} } });
  t.after(() => app.close());
  const call = (url, user = 'A', extra = {}) => app.inject({ url: `/v1${url}`,
    headers: user ? { authorization: `Bearer synthetic-${user}` } : {}, ...extra });
  return { app, reports, calls, call };
}
test('reportes: tres rutas autentican antes de validar sin invocar repositorio', async t => {
  const { call, calls } = await fixture(t);
  for (const path of ['/dashboard?month=invalid', '/reports/summary?user_id=x', '/reports/transactions.csv?limit=1']) {
    const response = await call(path, null);
    assert.equal(response.statusCode, 401); assert.equal(response.headers['content-disposition'], undefined);
  }
  assert.equal(calls.length, 0);
});
test('dashboard: saldo histórico separado del mes y serialización allowlist anidada', async t => {
  const { call, calls } = await fixture(t);
  const response = await call('/dashboard?month=2026-12');
  assert.equal(response.statusCode, 200);
  assert.equal(response.json().data.balance.amount, '-500.00');
  assert.equal(response.json().data.balance.scope, 'all_time');
  assert.equal(response.json().data.totals.net, '80.05');
  assert.equal(response.json().data.recent_transactions[0].occurred_at, row.occurred_at);
  assert.equal(response.body.includes('PRIVATE_FIELD'), false);
  assert.deepEqual(calls[0], { method: 'dashboard', identity: A, month: '2026-12' });
  assert.equal(response.headers['cache-control'], 'no-store');
  assert.equal((await call('/dashboard?month=2026-12', 'B')).statusCode, 200);
  assert.deepEqual(calls[1], { method: 'dashboard', identity: B, month: '2026-12' });
});
test('resumen: identidad A/B derivada de Bearer, no del filtro, sin metadatos privados', async t => {
  const { call, calls } = await fixture(t);
  const url = `/reports/summary?from=2026-12-01&to=2027-01-01&type=expense&category_id=${category}`;
  const a = await call(url), b = await call(url, 'B');
  assert.equal(a.statusCode, 200); assert.equal(b.statusCode, 200);
  assert.equal(a.json().data.totals.net, '80.05'); assert.equal(b.json().data.totals.net, '0.00');
  assert.equal(a.body.includes('PRIVATE_FIELD'), false);
  assert.equal(calls[1].identity, B);
  assert.deepEqual(calls[0].filter, { from: period.from, to: period.to, type: 'expense', category_id: category });
});
test('reportes rechazan fechas imposibles, rangos vacíos, campos extra y query repetida', async t => {
  const { call, calls } = await fixture(t);
  for (const path of ['/dashboard', '/dashboard?month=2026-13', '/dashboard?month=2026-12&timezone=UTC',
    '/dashboard?month=2026-12&month=2027-01', '/reports/summary?from=2026-02-30&to=2026-03-01',
    '/reports/summary?from=2026-12-01&to=2026-12-01', '/reports/summary?from=2026-12-01&to=2027-01-01&q=x',
    '/reports/summary?from=2026-12-01&to=2027-01-01&user_id=x']) {
    assert.ok([400, 422].includes((await call(path)).statusCode), path);
  }
  assert.equal(calls.length, 0);
});
test('CSV: texto raw, attachment seguro, no-store/nosniff y solo columnas explícitas', async t => {
  const { call, calls } = await fixture(t);
  const response = await call('/reports/transactions.csv?q=%25_');
  assert.equal(response.statusCode, 200);
  assert.match(response.headers['content-type'], /^text\/csv; charset=utf-8$/);
  assert.equal(response.headers['content-disposition'], 'attachment; filename="fincontrol-movimientos.csv"');
  assert.equal(response.headers['cache-control'], 'no-store');
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
  assert.ok(response.body.startsWith(transactionsCsvHeader)); assert.ok(response.body.includes(`"'=SUM(A1:A2)"`));
  assert.equal(response.body.includes('PRIVATE_FIELD'), false);
  assert.equal(calls[0].filter.q, '%_');
  assert.equal((await call('/reports/transactions.csv', 'B')).body, transactionsCsvHeader);
});
test('CSV sin paginación, identidad, zonas ni búsquedas de más de100puntos Unicode', async t => {
  const { call, calls } = await fixture(t);
  for (const query of ['limit=1', 'cursor=x', `user_id=${B.userId}`, 'timezone=UTC', 'currency=EUR',
    `q=${encodeURIComponent('🌿'.repeat(101))}`, 'from=2026-12-02&to=2026-12-01']) {
    assert.ok([400, 422].includes((await call(`/reports/transactions.csv?${query}`)).statusCode));
  }
  assert.equal(calls.length, 0);
});
test('GET con cuerpo rechazado y fallo exportación devuelve error JSON sin attachment ni archivo parcial', async t => {
  const { call, reports } = await fixture(t);
  const body = await call('/dashboard?month=2026-12', 'A', { method: 'GET', payload: { ignored: true } });
  assert.equal(body.statusCode, 422);
  reports.csv = async () => { throw new ApiError(422, 'EXPORT_TOO_LARGE', 'Reduce filtros.'); };
  const response = await call('/reports/transactions.csv');
  assert.equal(response.statusCode, 422); assert.equal(response.json().error.code, 'EXPORT_TOO_LARGE');
  assert.match(response.headers['content-type'], /^application\/json/);
  assert.equal(response.headers['content-disposition'], undefined);
});
test('CSV acota cuota10/IP/minuto y no invoca repositorio al excederla', async t => {
  const { call, calls } = await fixture(t);
  for (let n = 0; n < 10; n++) assert.equal((await call('/reports/transactions.csv')).statusCode, 200);
  const limited = await call('/reports/transactions.csv');
  assert.equal(limited.statusCode, 429); assert.equal(limited.json().error.code, 'RATE_LIMITED');
  assert.ok(limited.headers['retry-after']); assert.equal(calls.length, 10);
  assert.equal(limited.headers['content-disposition'], undefined);
});
test('sin dependencias de reportes, las rutas no conceden acceso por accidente', async t => {
  const app = await createApp({ origins: [], database: { ready: async () => true, close: async () => {} } });
  t.after(() => app.close());
  for (const path of ['/v1/dashboard?month=2026-12', '/v1/reports/summary', '/v1/reports/transactions.csv']) {
    assert.equal((await app.inject({ url: path })).statusCode, 401);
  }
});
function sqlFixture(data, options = {}) {
  const queries = []; let released = false;
  const client = { async query(text, params) {
    queries.push({ text, params });
    if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(text)) return { rows: [], rowCount: 0 };
    if (text.includes('FROM fincontrol.users')) return { rows: options.inactive ? [] : [{ id: A.userId }], rowCount: options.inactive ? 0 : 1 };
    if (text.includes('FROM fincontrol.sessions')) return { rows: [], rowCount: options.revoked ? 0 : 1 };
    if (text.includes('FROM fincontrol.profiles')) return { rows: [{ timezone: 'America/Guayaquil' }], rowCount: 1 };
    if (!text.startsWith('WITH ')) throw Error('UNEXPECTED_SQL_DOUBLE');
    return { rows: structuredClone(data), rowCount: data.length };
  }, release() { released = true; } };
  return { repository: new PostgresReportsRepository({ connect: async () => client }), queries, released: () => released };
}
const summaryRow = { income: '100.10', expense: '20.05', groups: [{ category_id: category, name: 'Alimentación', amount: '20.05' }] };
test('SQL doble: resumen de statement único parametrizado/propietario/zona, dinero agregado sinfloat', async () => {
  const f = sqlFixture([{ ...summaryRow, income: '9007199254740993.01' }]);
  const result = await f.repository.summary(A, { from: period.from, to: period.to, type: 'expense', category_id: category });
  assert.equal(result.totals.net, '9007199254740972.96');
  assert.equal(result.expense_distribution[0].percentage, '100.00');
  const data = f.queries.filter(q => q.text.startsWith('WITH '));
  assert.equal(data.length, 1); assert.match(data[0].text, /t.user_id=\$1/);
  assert.match(data[0].text, /AT TIME ZONE \$4/);
  assert.match(data[0].text, /c.user_id IS NULL OR c.user_id=t.user_id/);
  assert.deepEqual(data[0].params, [A.userId, period.from, period.to, period.timezone, 'expense', category, null]);
  assert.equal(f.queries.at(-1).text, 'COMMIT'); assert.equal(f.released(), true);
});
test('SQL doble: dashboard único snapshot, histórico independiente, serie por zona y límite5', async () => {
  const f = sqlFixture([{ ...summaryRow, historical_income: '0.00', historical_expense: '500.00',
    trend: [{ month: '2026-11', income: '0.00', expense: '0.00' }, { month: '2026-12', income: '100.10', expense: '20.05' }],
    recent: [row] }]);
  const result = await f.repository.dashboard(A, '2026-12');
  assert.equal(result.balance.amount, '-500.00'); assert.equal(result.totals.net, '80.05');
  assert.equal(result.trend[0].net, '0.00'); assert.equal(result.recent_transactions[0].user_id, undefined);
  const queries = f.queries.filter(q => q.text.startsWith('WITH '));
  assert.equal(queries.length, 1); assert.match(queries[0].text, /greatest\(date '0001-01-01'/);
  assert.match(queries[0].text, /LEFT JOIN owned/); assert.match(queries[0].text, /LIMIT 5/);
  assert.deepEqual(queries[0].params, [A.userId, period.from, period.to, period.timezone]);
});
test('SQL doble: sesión revocada/usuario inactivo falla cerrado antes de leer datos y libera cliente', async () => {
  for (const options of [{ inactive: true }, { revoked: true }]) {
    const f = sqlFixture([summaryRow], options);
    await assert.rejects(f.repository.summary(A, { from: period.from, to: period.to }), error => error.statusCode === 401);
    assert.equal(f.queries.some(q => q.text.startsWith('WITH ')), false);
    assert.equal(f.queries.at(-1).text, 'ROLLBACK'); assert.equal(f.released(), true);
  }
});
test('SQL doble: CSV orden estable, búsqueda literal parametrizada, validación y cabecera vacía', async () => {
  const f = sqlFixture([row]);
  const output = await f.repository.csv(A, { q: "%_' OR 1=1 --" });
  assert.equal(output, transactionsCsvHeader + movementCsvLine(row));
  const query = f.queries.find(q => q.text.startsWith('WITH '));
  assert.equal(query.params[6], "%_' OR 1=1 --"); assert.equal(query.params[7], MAX_CSV_ROWS + 1);
  assert.match(query.text, /strpos\(lower\(t.description\),lower\(\$7\)\)/);
  assert.match(query.text, /ORDER BY occurred_at DESC,id DESC LIMIT \$8/);
  assert.equal(query.text.includes("OR 1=1"), false);
  assert.equal(await sqlFixture([]).repository.csv(A, {}), transactionsCsvHeader);
  await assert.rejects(f.repository.csv(A, { limit: 1 }), error => error.statusCode === 422);
});
test('SQL doble: CSV excedido por filas o UTF8 falla sin truncar y hace rollback', async () => {
  assert.equal(MAX_CSV_BYTES, 5 * 1024 * 1024);
  for (const rows of [Array(MAX_CSV_ROWS + 1).fill(row), Array(1500).fill({ ...row, description: '🌿'.repeat(1000) })]) {
    const f = sqlFixture(rows);
    await assert.rejects(f.repository.csv(A, {}), error => error.publicCode === 'EXPORT_TOO_LARGE');
    assert.equal(f.queries.at(-1).text, 'ROLLBACK'); assert.equal(f.released(), true);
  }
});
test('OpenAPI de CSV distingue éxito text/csv y errores JSON, sin describirlos como archivo', async () => {
  const doc = await buildOpenApi();
  const route = doc.paths['/v1/reports/transactions.csv'].get;
  assert.deepEqual(route.security, [{ bearerAuth: [] }]);
  assert.equal(route.responses['200'].content['text/csv'].schema.type, 'string');
  assert.ok(route.responses['200'].headers['Content-Disposition']);
  assert.ok(route.responses['422'].content['application/json']);
  assert.equal(route.responses['422'].headers['Content-Disposition'], undefined);
  assert.deepEqual(route.parameters.map(p => p.name).sort(), ['from', 'to', 'type', 'category_id', 'q'].sort());
});
