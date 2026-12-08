import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ApiClient } from '../dist/tests/api-client.js';
import { MemorySession } from '../dist/tests/session.js';
import { ReportsClient, reportCents, monthRange, chartWidth, donutBackground, leadingSlice, greetingDate, percentageLabel } from '../dist/tests/reports.js';

// Transporte y respuestas DOBLES explícitos. No navegador/Android/BD reales.
const id = '11111111-1111-4111-8111-111111111111', now = Date.parse('2026-12-01T09:00:00Z');
const totals = { income: '100.10', expense: '20.05', net: '80.05', currency: 'USD' };
const slice = { category_id: id, name: 'Alimentación', amount: '20.05', percentage: '100.00' };
const period = { month: '2026-12', from: '2026-12-01', to: '2027-01-01', timezone: 'America/Guayaquil' };
const recent = { id, type: 'expense', amount: '20.05', category_name: 'Alimentación', description: 'Ficticio',
  occurred_at: '2026-12-01T05:00:00.123456Z' };
const dashboard = () => ({ period, totals, balance: { amount: '-500.00', currency: 'USD', scope: 'all_time' },
  expense_distribution: [slice], recent_transactions: [recent],
  trend: ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].map(month =>
    ({ month, ...(month === '2026-12' ? totals : { income: '0.00', expense: '0.00', net: '0.00', currency: 'USD' }) })) });
const json = value => new Response(JSON.stringify(value), { status: 200 });
async function fixture(transport) {
  const session = new MemorySession(new ApiClient('https://synthetic.test', async (url, init) =>
    url.endsWith('/auth/login') ? json({ data: { access_token: 'a'.repeat(43), refresh_token: 'r'.repeat(43),
      access_expires_at: new Date(now + 600000).toISOString(), refresh_expires_at: new Date(now + 3600000).toISOString(),
      session_expires_at: new Date(now + 7200000).toISOString() } }) : transport(url, init)), () => now);
  await session.login('reports@example.test', 'Contraseña ficticia de pruebas');
  return { session, client: new ReportsClient(session) };
}
test('reportes cliente: montos exactos grandes/negativos y límites civiles sin UTC99 ni zona del host', () => {
  assert.equal(reportCents('9007199254740993.01'), 900719925474099301n);
  assert.equal(reportCents('-0.01', true), -1n);
  for (const value of [20, '-1.00', '1.001', '1e3', '01.00']) assert.throws(() => reportCents(value));
  assert.throws(() => reportCents('-0.00', true));
  assert.deepEqual(monthRange('2026-12'), { month: '2026-12', from: '2026-12-01', to: '2027-01-01' });
  assert.equal(monthRange('0099-12').to, '0100-01-01');
  assert.throws(() => monthRange('9999-12')); assert.throws(() => monthRange('2026-13'));
});
test('reportes cliente: allowlist GET y filtros, no body/key/identidad/rutas arbitrarias', async () => {
  const calls = [], { session } = await fixture(async (url, init) => { calls.push({ url, init }); return json({}); });
  await session.request('/dashboard', 'GET', undefined, { query: { month: '2026-12' } });
  await session.request('/reports/summary', 'GET', undefined, { query: { from: period.from, to: period.to, category_id: id } });
  assert.match(calls[0].url, /\/v1\/dashboard\?month=2026-12$/);
  assert.equal(calls[0].init.headers.Authorization, `Bearer ${'a'.repeat(43)}`);
  for (const path of ['/dashboard', '/reports/summary']) {
    await assert.rejects(session.request(path, 'POST', {}), /INVALID_API_METHOD/);
    await assert.rejects(session.request(path, 'GET', {}), /INVALID_API_METHOD/);
    await assert.rejects(session.request(path, 'GET', undefined, { key: id }), /INVALID_API_METHOD/);
    await assert.rejects(session.request(path, 'GET', undefined, { query: { user_id: id } }), /INVALID_API_QUERY/);
  }
  await assert.rejects(session.request('/reports/../me', 'GET'), /INVALID_API_PATH/);
  assert.equal(calls.length, 2);
});
test('dashboard cliente: saldo histórico independiente, UTCmicrosegundos y sin campos internos', async () => {
  const data = structuredClone(dashboard());
  data.user_id = 'PRIVATE'; data.totals.secret = 'PRIVATE'; data.expense_distribution[0] = { ...slice, secret: 'PRIVATE' };
  data.recent_transactions[0] = { ...recent, secret: 'PRIVATE' };
  const { client } = await fixture(async () => json({ data }));
  const result = await client.dashboard('2026-12');
  assert.equal(result.balance.amount, '-500.00'); assert.equal(result.totals.net, '80.05');
  assert.equal(result.recent_transactions[0].occurred_at, recent.occurred_at);
  assert.equal(JSON.stringify(result).includes('PRIVATE'), false);
});
test('dashboard cliente rechaza totales/distribución/mes/trend/recientes incoherentes', async () => {
  for (const mutate of [
    data => { data.totals.net = '80.04'; },
    data => { data.balance.scope = 'month'; },
    data => { data.expense_distribution[0].amount = '1.00'; },
    data => { data.expense_distribution[0].percentage = '99.99'; },
    data => { data.period.month = '2026-11'; },
    data => { data.trend = data.trend.slice(1); },
    data => { data.trend.at(-1).expense = '0.00'; },
    data => { data.recent_transactions = Array(6).fill(recent); },
    data => { data.recent_transactions = [recent, recent]; },
    data => { data.period.timezone = 'invalid/zone'; },
  ]) {
    const data = structuredClone(dashboard()); mutate(data);
    const { client } = await fixture(async () => json({ data }));
    await assert.rejects(client.dashboard('2026-12'), { status: 502 });
  }
});
test('dashboard0001 y resumen vacío conservan ceros, sin división por cero', async () => {
  const zero = { income: '0.00', expense: '0.00', net: '0.00', currency: 'USD' };
  const data = { ...dashboard(), period: { month: '0001-01', from: '0001-01-01', to: '0001-02-01', timezone: 'UTC' },
    totals: zero, expense_distribution: [], trend: [{ month: '0001-01', ...zero }], recent_transactions: [] };
  const { client } = await fixture(async () => json({ data }));
  assert.deepEqual((await client.dashboard('0001-01')).expense_distribution, []);
  assert.equal(chartWidth('0.00', '0.00'), 0); assert.equal(donutBackground([]), 'var(--fc-border)');
});
test('resumen cliente conserva filtros y periodo completos; rechaza respuesta de otra consulta', async () => {
  const input = { from: period.from, to: period.to, type: 'expense', category_id: id };
  const data = { period, totals, expense_distribution: [slice], filters: { type: 'expense', category_id: id }, private: 'PRIVATE' };
  const calls = [], f = await fixture(async (url, init) => { calls.push({ url, init }); return json({ data }); });
  const result = await f.client.summary(input);
  assert.equal(result.filters.category_id, id); assert.equal(JSON.stringify(result).includes('PRIVATE'), false);
  assert.match(calls[0].url, /type=expense/);
  for (const invalid of [{ ...input, from: '2026-02-30' }, { ...input, to: input.from }, { ...input, type: 'invalid' }]) {
    await assert.rejects(f.client.summary(invalid), { status: 422 });
  }
  const changed = await fixture(async () => json({ data: { ...data, filters: { type: 'income', category_id: id } } }));
  await assert.rejects(changed.client.summary(input), { status: 502 });
});
test('gráficos solo convierten proporciones acotadas; nombres no se insertan en CSS', () => {
  assert.equal(chartWidth('999999999999999999.99', '999999999999999999.99'), 100);
  assert.equal(chartWidth('1.00', '4.00'), 25); assert.equal(chartWidth('5.00', '4.00'), 100);
  const css = donutBackground([{ ...slice, name: 'url(https://untrusted.test)' }]);
  assert.equal(css, 'conic-gradient(#9b59ff 0% 100%)'); assert.equal(css.includes('untrusted'), false);
});
test('presentación: categoría líder exacta y fecha de saludo según zona sin mutar los datos', () => {
  assert.equal(leadingSlice([]), undefined);
  const rows = [{ ...slice, amount: '9007199254740993.01' }, { ...slice, amount: '9007199254740993.00' }];
  const before = JSON.stringify(rows);
  assert.equal(leadingSlice(rows), rows[0]);
  assert.equal(leadingSlice([rows[0], { ...rows[0] }]), rows[0]);
  assert.equal(JSON.stringify(rows), before);
  assert.equal(greetingDate('2026-12-08T01:00:00Z', 'America/Guayaquil'), 'Hoy, 7 de diciembre');
  assert.equal(greetingDate('2026-12-08T01:00:00Z', 'UTC'), 'Hoy, 8 de diciembre');
  assert.equal(percentageLabel('43.00'), '43');
  assert.equal(percentageLabel('43.10'), '43.1');
  assert.equal(percentageLabel('43.01'), '43.01');
});
test('respuesta tardía de reportes no reaparece después de cerrar sesión', async () => {
  let release;
  const f = await fixture(async () => new Promise(resolve => { release = resolve; }));
  const pending = f.client.dashboard('2026-12');
  await new Promise(resolve => setImmediate(resolve));
  f.session.clear(); release(json({ data: dashboard() }));
  await assert.rejects(pending, { status: 401 });
});
test('UI reportes: estados, limpieza RAM, saldo ocultable y navegación sin persistencia ni exportación ficticia', () => {
  const component = readFileSync(new URL('../src/app/features/reporting.component.ts', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../src/app/features/reporting.component.html', import.meta.url), 'utf8');
  const shell = readFileSync(new URL('../src/app/features/shell.page.ts', import.meta.url), 'utf8');
  assert.match(component, /fincontrol:background/); assert.match(component, /fincontrol:foreground/);
  assert.match(component, /this.dashboard.set\(undefined\); this.summary.set\(undefined\)/);
  assert.match(component, /readonly hidden = signal\(true\)/);
  assert.match(component, /generation === this.generation/);
  assert.match(html, /role="alert"/); assert.match(html, /role="status"/);
  assert.match(html, /Saldo general histórico/); assert.match(html, /Últimos movimientos del mes/);
  assert.match(html, /Hasta \(excluido\)/); assert.match(html, /aria-hidden="true"/);
  assert.match(html, /Guardar reporte/); assert.match(html, /Compartir reporte/);
  assert.match(html, /último reporte consultado/);
  assert.match(shell, /app-reporting section="dashboard"/); assert.match(shell, /app-reporting section="summary"/);
  assert.doesNotMatch(component + html, /localStorage|sessionStorage|innerHTML|https:\/\/synthetic|485\.50/);
});
