import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ApiClient } from '../dist/tests/api-client.js';
import { MemorySession } from '../dist/tests/session.js';
import { LedgerWrites } from '../dist/tests/ledger.js';
import { PlanningClient, budgetMoney, monthValue, civilDate, goalName, total, progress, deliverableAlerts } from '../dist/tests/planning.js';

const id = '11111111-1111-4111-8111-111111111111', now = Date.parse('2026-12-01T09:00:00Z');
const instant = '2026-12-01T09:00:00.123456Z';
const json = value => new Response(JSON.stringify(value), { status: 200 });
async function fixture(transport) {
  const session = new MemorySession(new ApiClient('https://synthetic.test', async (url, init) => url.endsWith('/auth/login')
    ? json({ data: { access_token: 'a'.repeat(43), refresh_token: 'r'.repeat(43),
      access_expires_at: new Date(now + 600000).toISOString(), refresh_expires_at: new Date(now + 3600000).toISOString(), session_expires_at: new Date(now + 7200000).toISOString() } })
    : transport(url, init)), () => now);
  await session.login('planning@example.test', 'Contraseña ficticia de pruebas');
  return { session, client: new PlanningClient(session), writes: new LedgerWrites(session) };
}
test('planificación móvil:cero exacto, comas, montos máximos y validación nofloat', () => {
  assert.equal(budgetMoney('0'), '0.00'); assert.equal(budgetMoney('000,00'), '0.00'); assert.equal(budgetMoney('00020,5'), '20.50');
  for (const value of ['-0', '1e3', '0.001', ' 0', '1000000000000.00']) assert.throws(() => budgetMoney(value));
  assert.equal(total(['999999999999.99', '999999999999.99', '0.02']), '2000000000000.00');
  assert.equal(progress('250.00', '200.00'), 100); assert.equal(progress('79.99', '100.00'), 79);
  assert.equal(progress('0.01', '0.00'), 0);
});
test('planificación móvil:mes y fecha civil reales, nombre120puntosUnicode', () => {
  assert.equal(monthValue('2026-12'), '2026-12'); assert.equal(civilDate('2028-02-29'), '2028-02-29');
  for (const value of ['2026-00', '2026-13', '2026-1', '0000-01']) assert.throws(() => monthValue(value));
  assert.throws(() => civilDate('2026-02-29')); assert.throws(() => civilDate('2026-04-31'));
  assert.equal(goalName('  🌱'.trim().repeat(120)), '🌱'.repeat(120));
  assert.throws(() => goalName('🌱'.repeat(121))); assert.throws(() => goalName('A\0B'));
});
test('planificación móvil:allowlist paths/métodos/filtros y permisoSO no es preferenciaAPI', async () => {
  const calls = [], { session } = await fixture(async (url, init) => { calls.push({ url, init }); return new Response(null, { status: 204 }); });
  await session.request('/budgets', 'GET', undefined, { query: { month: '2026-12', limit: '30' } });
  await session.request(`/goals/${id}/entries`, 'POST', { amount: '1.00' }, { key: id });
  await session.request('/me/preferences', 'PATCH', { notification_enabled: false });
  assert.equal(calls[1].init.headers['Idempotency-Key'], id);
  for (const [path, method] of [['/goals/../../me', 'GET'], [`/goals/${id}/entries`, 'DELETE'],
    ['/notifications', 'POST'], ['/me/preferences', 'DELETE'], [`/notifications/${id}`, 'GET']]) {
    await assert.rejects(session.request(path, method), /INVALID_API_/);
  }
  await assert.rejects(session.request('/budgets', 'GET', undefined, { query: { user_id: id } }), /INVALID_API_QUERY/);
  assert.equal(calls.length, 3);
});
test('presupuestos móvil:zero/null coherentes, cantidadesstring y campos internos filtrados', async () => {
  const budget = { id, month: '2026-12', amount: '0.00', spent: '0.01', category_id: null, percentage: null, status: 'exceeded' };
  const { client } = await fixture(async () => json({ data: [{ ...budget, user_id: 'not-for-ui' }], page: { next_cursor: 'opaque' } }));
  assert.deepEqual((await client.budgets('2026-12')).data, [budget]);
  for (const invalid of [{ amount: 0 }, { percentage: '0.00' }, { spent: '-1.00' }, { status: 'within_limit' }]) {
    const state = await fixture(async () => json({ data: [{ ...budget, ...invalid }], page: { next_cursor: null } }));
    await assert.rejects(state.client.budgets('2026-12'));
  }
});
test('metas móvil:125% se conserva sin truncar porcentaje, historial paginado y cursores', async () => {
  const goal = { id, name: 'Estudios', target_amount: '200.00', target_date: '2027-06-30', accumulated: '250.00',
    percentage: '125.00', status: 'archived', created_at: instant };
  const row = { id, goal_id: id, amount: '250.00', type: 'contribution', occurred_at: instant, created_at: instant };
  const { client } = await fixture(async url => json({ data: url.includes('/entries') ? [row] : [goal], page: { next_cursor: null } }));
  assert.deepEqual((await client.goals()).data, [goal]); assert.deepEqual((await client.entries(id)).data, [row]);
  const invalid = await fixture(async () => json({ data: [goal], page: { next_cursor: '' } }));
  await assert.rejects(invalid.client.goals(), { status: 502 });
});
test('preferencias móvil:booleanos estrictos y disponibilidad independiente; cambio notificaciones no otorga consentimientos', async () => {
  const expected = { notification_enabled: false, ai_consent: false, receipt_consent: false, ai_available: false, receipt_available: false };
  const calls = [], { client } = await fixture(async (_url, init) => { calls.push(init); return json({ data: { ...expected, secret: 'no-ui' } }); });
  assert.deepEqual(await client.setNotifications(false), expected);
  assert.deepEqual(JSON.parse(calls[0].body), { notification_enabled: false });
  const available = await fixture(async () => json({ data: { ...expected, ai_available: true } }));
  assert.deepEqual(await available.client.preferences(), { ...expected, ai_available: true });
  const invalid = await fixture(async () => json({ data: { ...expected, ai_available: 'true' } }));
  await assert.rejects(invalid.client.preferences(), { status: 502 });
});
test('alertas móviles:solo activas/no leídas con preferencia; notificación SO no muta historial', () => {
  const base = { id, budget_id: id, event_type: 'threshold_80', period: '2026-12', read_at: null, resolved_at: null, created_at: instant };
  const rows = [base, { ...base, read_at: instant }, { ...base, resolved_at: instant }];
  assert.deepEqual(deliverableAlerts(rows, true), [base]); assert.deepEqual(deliverableAlerts(rows, false), []);
  assert.equal(rows[0].read_at, null); assert.equal(rows[0].resolved_at, null);
});
test('planificación comparte pendiente financiero:retry misma clave/cuerpo y bloquear nuevaacción', async () => {
  const calls = [], { writes } = await fixture(async (_url, init) => { calls.push(init); if (calls.length === 1) throw Error('synthetic loss'); return json({ data: {} }); });
  await assert.rejects(writes.send({ path: `/goals/${id}/entries`, method: 'POST', idempotent: true, body: { amount: '50.00', type: 'contribution', occurred_at: instant } }));
  await assert.rejects(writes.send({ path: '/transactions', method: 'POST', idempotent: true }), { status: 409 });
  await writes.send(); assert.equal(calls.length, 2);
  assert.equal(calls[0].body, calls[1].body); assert.equal(calls[0].headers['Idempotency-Key'], calls[1].headers['Idempotency-Key']);
});
test('UI planificación:labels, limpiar RAM, confirmaciones, totales parciales y sin almacenamiento web', () => {
  const source = readFileSync(new URL('../src/app/features/planning.component.ts', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../src/app/features/planning.component.html', import.meta.url), 'utf8');
  for (const id of ['budget-month', 'budget-category', 'budget-limit', 'goal-name', 'goal-target', 'goal-date', 'entry-type', 'entry-amount', 'entry-date']) {
    assert.ok(html.includes(`for="${id}"`) && (html.includes(`id="${id}"`) || html.includes(`controlId="${id}"`)));
  }
  assert.match(source, /fincontrol:background/); assert.match(source, /this.ledger.writes.redact\(\)/);
  assert.match(source, /window.confirm/); assert.match(html, /total aún es parcial/);
  assert.match(html, /No es dinero adicional/); assert.match(html, /row.status === 'archived'/);
  assert.doesNotMatch(source, /localStorage|sessionStorage|parseFloat|innerHTML|console\.log/);
});
test('plugin avisos:sin red/alarma, permiso explícito, dedupe durable previo a notify, genérico y pausa limpia', () => {
  const source = readFileSync(new URL('../android/app/src/main/java/ec/fincontrol/app/BudgetAlertsPlugin.java', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../src/app/features/alerts.component.ts', import.meta.url), 'utf8');
  assert.match(source, /POST_NOTIFICATIONS/); assert.match(source, /requestPermissionForAlias/);
  assert.ok(source.indexOf('.commit()') < source.indexOf('manager().notify'));
  assert.match(source, /delivered.contains/); assert.match(source, /MAX_EVENTS = 10000/);
  assert.match(source, /MessageDigest.getInstance\("SHA-256"\)/);
  assert.match(source, /handleOnPause\(\) \{ enabled = false;/);
  assert.match(source, /clear\(PluginCall call\) \{\s+enabled = false; cancelDisplayed/);
  assert.doesNotMatch(source, /AlarmManager|WorkManager|HttpClient|access_token|amount|budget_id|window/);
  assert.match(ui, /localAlerts.request\(\)/); assert.match(ui, /deliverableAlerts/);
});
