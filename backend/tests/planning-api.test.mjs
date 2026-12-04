import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createApp } from '../dist/app.js';
import { ApiError } from '../dist/shared/errors.js';
import { budgetSummary, goalSummary, nextGoalTotal } from '../dist/modules/planning/values.js';
import { PostgresPlanningRepository } from '../dist/modules/planning/repository.js';
import { PostgresLedgerRepository } from '../dist/modules/ledger/repository.js';
import { PostgresAuthRepository } from '../dist/auth/repository.js';
import { reconcileBudgetAlerts } from '../dist/modules/planning/alerts.js';
import { operationFingerprint } from '../dist/modules/ledger/operation-fingerprint.js';

// Fastify real + dobles explícitos. NO PostgreSQL/TLS/Android/concurrencia reales.
const A = { userId: randomUUID(), sessionId: randomUUID() }, B = { userId: randomUUID(), sessionId: randomUUID() };
const timestamp = '2026-12-01T14:30:00.123456Z';
const absent = () => { throw new ApiError(404, 'NOT_FOUND', 'No disponible.'); };
const fail409 = code => { throw new ApiError(409, code, 'Conflicto.'); };
class FixturePlanning {
  budgetsStore = new Map(); goalsStore = new Map(); entriesStore = new Map(); alerts = new Map(); history = new Map(); calls = [];
  preferencesStore = new Map();
  async preferences(identity, patch) {
    const row = this.preferencesStore.get(identity.userId) ?? { notification_enabled: true, ai_consent: false, receipt_consent: false };
    Object.assign(row, patch); this.preferencesStore.set(identity.userId, row);
    return { ...row, ai_available: false, receipt_available: false, secret: 'NO_SERIALIZAR' };
  }
  own(store, identity, id) { const row = store.get(id); if (!row || row.owner !== identity.userId) absent(); return row; }
  async budget(identity, id) { return structuredClone(this.own(this.budgetsStore, identity, id)); }
  async goal(identity, id) { return structuredClone(this.own(this.goalsStore, identity, id)); }
  async budgets(identity, filter) {
    this.calls.push({ identity, filter }); return { data: [...this.budgetsStore.values()].filter(row => row.owner === identity.userId && row.month === filter.month), page: { next_cursor: null } };
  }
  async goals(identity) { return { data: [...this.goalsStore.values()].filter(row => row.owner === identity.userId), page: { next_cursor: null } }; }
  async entries(identity, id) {
    await this.goal(identity, id);
    return { data: [...this.entriesStore.values()].filter(row => row.owner === identity.userId && row.goal_id === id), page: { next_cursor: null } };
  }
  async write(identity, key, hash, operation) {
    this.calls.push({ identity, key, hash, operation });
    const scoped = `${identity.userId}:${key}`, saved = this.history.get(scoped);
    if (saved) { if (saved.hash !== hash) fail409('IDEMPOTENCY_CONFLICT'); return structuredClone(saved.result); }
    const store = operation.kind === 'budget' ? this.budgetsStore : this.goalsStore;
    let result;
    if (operation.kind === 'entry') {
      const goal = this.own(this.goalsStore, identity, operation.goalId);
      if (goal.status !== 'active') fail409('GOAL_ARCHIVED');
      const total = nextGoalTotal(BigInt(goal.accumulated.replace('.', '')), operation.input.type, operation.input.amount);
      Object.assign(goal, goalSummary(goal.target_amount, total));
      const row = { ...operation.input, id: randomUUID(), goal_id: goal.id, created_at: timestamp,
        accumulated: goal.accumulated, percentage: goal.percentage, owner: identity.userId, secret: 'NO_SERIALIZAR' };
      this.entriesStore.set(row.id, row); result = { status: 201, body: { data: row } };
    } else if (operation.method === 'POST') {
      const row = { ...operation.input, id: randomUUID(), owner: identity.userId, secret: 'NO_SERIALIZAR',
        ...(operation.kind === 'budget' ? budgetSummary(operation.input.amount, 0n) : { ...goalSummary(operation.input.target_amount, 0n), status: 'active', created_at: timestamp }) };
      if (operation.kind === 'budget' && [...store.values()].some(item => item.owner === identity.userId && item.month === row.month && item.category_id === row.category_id)) fail409('DUPLICATE_RESOURCE');
      store.set(row.id, row); result = { status: 201, body: { data: row } };
    } else {
      const row = this.own(store, identity, operation.id);
      if (operation.method === 'DELETE') {
        store.delete(row.id);
        if (operation.kind === 'goal') for (const [id, entry] of this.entriesStore) if (entry.goal_id === row.id) this.entriesStore.delete(id);
        result = { status: 204, body: null };
      } else {
        Object.assign(row, operation.kind === 'budget' ? budgetSummary(operation.amount, 0n) : operation.patch);
        if (operation.kind === 'goal') Object.assign(row, goalSummary(row.target_amount, BigInt(row.accumulated.replace('.', ''))));
        result = { status: 200, body: { data: row } };
      }
    }
    this.history.set(scoped, { hash, result: structuredClone(result) }); return result;
  }
  async notifications(identity, filter) {
    return { data: [...this.alerts.values()].filter(row => row.owner === identity.userId && (filter.unread === undefined || (row.read_at === null) === filter.unread)), page: { next_cursor: null } };
  }
  async markRead(identity, id) { const row = this.own(this.alerts, identity, id); row.read_at ??= timestamp; return row; }
}
async function fixture(t) {
  const repository = new FixturePlanning();
  const auth = { authenticate: async header => {
    if (header === 'Bearer synthetic-A') return A;
    if (header === 'Bearer synthetic-B') return B;
    throw new ApiError(401, 'UNAUTHENTICATED', 'Se requiere una sesión válida.');
  }, close: async () => {} };
  const app = await createApp({ origins: [], database: { ready: async () => true, close: async () => {} }, auth, planning: repository });
  t.after(() => app.close());
  const call = (method, path, payload, user = 'A', key) => app.inject({ method, url: `/v1${path}`,
    ...(payload === undefined ? {} : { payload }), headers: {
      ...(user ? { authorization: `Bearer synthetic-${user}` } : {}), ...(key ? { 'idempotency-key': key } : {}) } });
  const write = (method, path, payload, user = 'A', key = randomUUID()) => call(method, path, payload, user, key);
  return { repository, app, call, write };
}
const newBudget = { month: '2026-12', amount: '100.00', category_id: null };
const newGoal = { name: 'Estudios', target_amount: '200.00', target_date: '2027-06-30' };
const contribution = { type: 'contribution', amount: '50.00', occurred_at: timestamp };

test('planificación:14 operaciones deniegan anónimo antes de validación y sin tocar repositorio', async t => {
  const { call, repository } = await fixture(t), id = randomUUID();
  for (const [method, path] of [['GET', '/budgets'], ['POST', '/budgets'], ['GET', `/budgets/${id}`], ['PATCH', `/budgets/${id}`],
    ['DELETE', `/budgets/${id}`], ['GET', '/goals'], ['POST', '/goals'], ['GET', `/goals/${id}`], ['PATCH', `/goals/${id}`],
    ['DELETE', `/goals/${id}`], ['GET', `/goals/${id}/entries`], ['POST', `/goals/${id}/entries`], ['GET', '/notifications'], ['PATCH', `/notifications/${id}`]]) {
    assert.equal((await call(method, path, ['POST', 'PATCH'].includes(method) ? { user_id: B.userId } : undefined, null)).statusCode, 401);
  }
  assert.equal(repository.calls.length, 0);
});
test('presupuestos:CRUD propio, cero/nullporcentaje, scopeA/B, campos internos fuera de JSON', async t => {
  const { call, write } = await fixture(t);
  const created = await write('POST', '/budgets', newBudget); assert.equal(created.statusCode, 201);
  const row = created.json().data; assert.equal(row.spent, '0.00'); assert.equal('owner' in row, false);
  const patch = await write('PATCH', `/budgets/${row.id}`, { amount: '0.00' }); assert.equal(patch.statusCode, 200);
  assert.equal(patch.json().data.percentage, null);
  for (const method of ['GET', 'PATCH', 'DELETE']) assert.equal((await write(method, `/budgets/${row.id}`, method === 'PATCH' ? { amount: '1.00' } : undefined, 'B')).statusCode, 404);
  assert.equal((await call('GET', '/budgets?month=2026-12', undefined, 'B')).json().data.length, 0);
  assert.equal((await call('GET', '/budgets?month=2026-12')).json().data.length, 1);
  assert.equal((await write('DELETE', `/budgets/${row.id}`)).body, '');
  assert.equal((await call('GET', `/budgets/${row.id}`)).statusCode, 404);
  assert.equal(created.body.includes('NO_SERIALIZAR'), false);
});
test('planificación exige Idempotency-Key, allowlist y reglas monetarias/fecha reales', async t => {
  const { call, write } = await fixture(t);
  assert.equal((await call('POST', '/budgets', newBudget)).statusCode, 400);
  assert.equal((await call('GET', '/budgets')).statusCode, 400);
  for (const payload of [{ ...newBudget, month: '2026-13' }, { ...newBudget, amount: '-1.00' }, { ...newBudget, amount: 2 },
    { ...newBudget, user_id: A.userId }, { ...newBudget, spent: '0.00' }]) assert.ok([400, 422].includes((await write('POST', '/budgets', payload)).statusCode));
  assert.equal((await write('POST', '/goals', { ...newGoal, target_amount: '0.00' })).statusCode, 422);
  assert.equal((await write('POST', '/goals', { ...newGoal, target_date: '2027-02-29' })).statusCode, 422);
  assert.equal((await write('POST', '/goals', { ...newGoal, name: '🌱'.repeat(121) })).statusCode, 422);
  const id = (await write('POST', '/budgets', newBudget)).json().data.id;
  assert.equal((await write('PATCH', `/budgets/${id}`, { amount: '1.00', month: '2027-01' })).statusCode, 400);
  assert.equal((await call('GET', '/budgets?month=2026-12&user_id=x')).statusCode, 400);
});
test('namespace clave:replayoriginal tras cambiar/borrar, conflicto otrobody/ruta, clave independiente porusuario', async t => {
  const { write } = await fixture(t), key = randomUUID();
  const original = await write('POST', '/budgets', newBudget, 'A', key), id = original.json().data.id;
  await write('PATCH', `/budgets/${id}`, { amount: '0.00' });
  await write('DELETE', `/budgets/${id}`);
  const replay = await write('POST', '/budgets', newBudget, 'A', key);
  assert.equal(replay.statusCode, 201); assert.deepEqual(replay.json(), original.json());
  assert.equal((await write('POST', '/budgets', { ...newBudget, amount: '2.00' }, 'A', key)).statusCode, 409);
  assert.equal((await write('POST', '/goals', newGoal, 'A', key)).statusCode, 409);
  assert.equal((await write('POST', '/budgets', newBudget, 'B', key)).statusCode, 201);
});
test('metas:aportes50+200=125%, retiroexcesivo409, archivada consulta/sin entradas hasta reactivar', async t => {
  const { call, write } = await fixture(t);
  const goal = (await write('POST', '/goals', newGoal)).json().data, path = `/goals/${goal.id}`, entries = `${path}/entries`;
  assert.equal((await write('POST', entries, contribution)).json().data.accumulated, '50.00');
  const extra = await write('POST', entries, { ...contribution, amount: '200.00' });
  assert.equal(extra.json().data.percentage, '125.00');
  assert.equal((await write('POST', entries, { ...contribution, type: 'withdrawal', amount: '250.01' })).statusCode, 409);
  assert.equal((await call('GET', path)).json().data.accumulated, '250.00');
  assert.equal((await write('PATCH', path, { target_amount: '100.00' })).json().data.percentage, '250.00');
  assert.equal((await write('PATCH', path, { status: 'archived' })).statusCode, 200);
  for (const type of ['contribution', 'withdrawal']) assert.equal((await write('POST', entries, { ...contribution, type })).statusCode, 409);
  assert.equal((await call('GET', entries)).json().data.length, 2);
  await write('PATCH', path, { status: 'active' });
  assert.equal((await write('POST', entries, { ...contribution, type: 'withdrawal', amount: '250.00' })).json().data.accumulated, '0.00');
  for (const query of [path, entries]) assert.equal((await call('GET', query, undefined, 'B')).statusCode, 404);
  assert.equal((await write('PATCH', path, {})).statusCode, 400);
  assert.equal((await write('PATCH', path, { status: 'done' })).statusCode, 400);
});
test('metas:replayentrada no agrega otra y permaneceoriginal aunque meta eliminada, sin secretos serializados', async t => {
  const { call, write } = await fixture(t), key = randomUUID();
  const goal = (await write('POST', '/goals', newGoal)).json().data, path = `/goals/${goal.id}`;
  const original = await write('POST', `${path}/entries`, contribution, 'A', key);
  assert.equal(original.statusCode, 201); assert.equal(original.body.includes('NO_SERIALIZAR'), false);
  await write('DELETE', path);
  assert.equal((await call('GET', path)).statusCode, 404);
  assert.deepEqual((await write('POST', `${path}/entries`, contribution, 'A', key)).json(), original.json());
});
test('notificaciones propias:filtro unread y lectura coalesce, no falsificar eventos/resolved/pertenencia', async t => {
  const { call, repository } = await fixture(t), id = randomUUID();
  repository.alerts.set(id, { id, owner: A.userId, budget_id: randomUUID(), event_type: 'threshold_80', period: '2026-12',
    read_at: null, resolved_at: null, created_at: timestamp, secret: 'NO_SERIALIZAR' });
  assert.equal((await call('GET', '/notifications?unread=true')).json().data.length, 1);
  assert.equal((await call('PATCH', `/notifications/${id}`, { read: true }, 'B')).statusCode, 404);
  const read = await call('PATCH', `/notifications/${id}`, { read: true }); assert.equal(read.statusCode, 200);
  assert.equal(read.body.includes('NO_SERIALIZAR'), false);
  assert.equal((await call('GET', '/notifications?unread=true')).json().data.length, 0);
  assert.equal((await call('GET', '/notifications', undefined, 'B')).json().data.length, 0);
  assert.equal((await call('PATCH', `/notifications/${id}`, { read: false })).statusCode, 400);
  assert.equal((await call('PATCH', `/notifications/${id}`, { read: true, resolved_at: timestamp })).statusCode, 400);
});

function sqlFixture(handler = () => ({ rows: [], rowCount: 0 })) {
  const calls = [];
  const client = { query: async (text, params) => {
    const sql = text.trim(); calls.push({ sql, params });
    if (sql.startsWith('SELECT id FROM fincontrol.users')) return { rowCount: 1, rows: [{ id: A.userId }] };
    if (sql.startsWith('SELECT id FROM fincontrol.sessions')) return { rowCount: 1, rows: [{ id: A.sessionId }] };
    if (sql.startsWith('SELECT timezone')) return { rowCount: 1, rows: [{ timezone: 'America/Guayaquil' }] };
    return handler(sql, params);
  }, release: () => calls.push({ sql: 'RELEASE' }) };
  const pool = { connect: async () => client };
  return { repository: new PostgresPlanningRepository(pool), pool, calls, client };
}
const rawGoal = (id = randomUUID(), accumulated = '50.00', status = 'active') =>
  ({ ...newGoal, id, accumulated, status, created_at: timestamp });
test('SQLdoble:budget página ligada owner/zona/filtro, límites civiles semiabiertos y sumar solo gastos', async () => {
  const first = randomUUID(), second = randomUUID();
  const { repository, calls } = sqlFixture(sql => ({ rowCount: 2, rows: sql.includes('FROM fincontrol.budgets b')
    ? [first, second].map(id => ({ ...newBudget, id, spent: '80.00' })) : [] }));
  const page = await repository.budgets(A, { month: '2026-12', limit: 1 });
  assert.equal(page.data.length, 1); assert.equal(page.data[0].percentage, '80.00'); assert.ok(page.page.next_cursor);
  const query = calls.find(c => c.sql.includes('FROM fincontrol.budgets b'));
  assert.deepEqual(query.params, [A.userId, 'America/Guayaquil', '2026-12-01', null, 2]);
  assert.match(query.sql, /t.user_id=b.user_id/); assert.match(query.sql, /t.type='expense'/);
  assert.match(query.sql, /occurred_at >=/); assert.match(query.sql, /occurred_at </); assert.match(query.sql, /AT TIME ZONE \$2/);
  await assert.rejects(repository.budgets(B, { month: '2026-12', limit: 1, cursor: page.page.next_cursor }), e => e.statusCode === 400);
  assert.ok(calls.some(c => c.sql === 'ROLLBACK'));
});
test('SQLdoble:crear presupuesto0 con gasto genera alertaúnica e historial en mismaTX antesCOMMIT', async () => {
  const id = randomUUID(), key = randomUUID(), hash = 'a'.repeat(64);
  const { repository, calls } = sqlFixture((sql) => {
    if (sql.startsWith('INSERT INTO fincontrol.budgets')) return { rows: [{ id }], rowCount: 1 };
    if (sql.includes('FROM fincontrol.budgets b')) return { rows: [{ ...newBudget, id, amount: '0.00', spent: '0.01', period: '2026-12-01' }], rowCount: 1 };
    return { rows: [], rowCount: 0 };
  });
  const result = await repository.write(A, key, hash, { kind: 'budget', method: 'POST', input: { ...newBudget, amount: '0.00' } });
  assert.equal(result.body.data.percentage, null); assert.equal(result.body.data.status, 'exceeded');
  const budgetInsert = calls.find(c => c.sql.startsWith('INSERT INTO fincontrol.budgets'));
  assert.deepEqual(budgetInsert.params, [A.userId, '2026-12-01', '0.00', null, null, null]);
  const alert = calls.findIndex(c => c.sql.startsWith('INSERT INTO fincontrol.notifications'));
  const history = calls.findIndex(c => c.sql.startsWith('INSERT INTO fincontrol.idempotency_operations'));
  assert.deepEqual(calls[alert].params, [A.userId, id, '2026-12-01', 'zero_exceeded']);
  assert.match(calls[alert].sql, /ON CONFLICT \(budget_id,period,event_type\) DO NOTHING/);
  assert.ok(alert < history && history < calls.findIndex(c => c.sql === 'COMMIT'));
  assert.deepEqual(calls[history].params.slice(0, 4), [A.userId, key, hash, 201]);
});
test('SQLdoble:replayplanificación después de locks y antes de recurso borrado; clave globalyconflicto', async () => {
  const hash = 'a'.repeat(64), body = { data: { id: randomUUID() } };
  const { repository, calls } = sqlFixture(sql => ({ rows: sql.includes('FROM fincontrol.idempotency_operations')
    ? [{ request_hash: hash, response_status: 201, response_body: body }] : [], rowCount: 1 }));
  const operation = { kind: 'goal', method: 'DELETE', id: randomUUID() };
  assert.deepEqual(await repository.write(A, randomUUID(), hash, operation), { status: 201, body });
  assert.equal(calls.some(c => c.sql.includes('FROM fincontrol.goals')), false);
  assert.match(calls[1].sql, /FOR UPDATE/); assert.match(calls[2].sql, /FOR UPDATE/);
  await assert.rejects(repository.write(A, randomUUID(), 'b'.repeat(64), operation), e => e.publicCode === 'IDEMPOTENCY_CONFLICT');
  assert.ok(calls.some(c => c.sql === 'ROLLBACK'));
});
test('SQLdoble:no borrar presupuesto/meta ajenos ni mutar antes de404, FK yduplicados son409sinfiltración', async () => {
  for (const kind of ['budget', 'goal']) {
    const { repository, calls } = sqlFixture();
    await assert.rejects(repository.write(A, randomUUID(), 'a'.repeat(64), { kind, method: 'DELETE', id: randomUUID() }), e => e.statusCode === 404);
    assert.equal(calls.some(c => /^(INSERT|DELETE|UPDATE)/.test(c.sql)), false);
    assert.ok(calls.some(c => c.sql === 'ROLLBACK'));
  }
  for (const code of ['23503', '23505']) {
    const { repository } = sqlFixture(sql => {
      if (sql.startsWith('INSERT INTO fincontrol.goals')) throw Object.assign(Error('SQL_PRIVATE'), { code });
      return { rows: [], rowCount: 0 };
    });
    await assert.rejects(repository.write(A, randomUUID(), 'a'.repeat(64), { kind: 'goal', method: 'POST', input: newGoal }),
      e => e.statusCode === 409 && !e.publicMessage.includes('SQL_PRIVATE'));
  }
});
test('SQLdoble:aportes virtuales bajo locks,125% devuelto sin mutar movimientos; retiroexcesivo/archivada sinINSERT', async () => {
  const id = randomUUID();
  const { repository, calls } = sqlFixture(sql => {
    if (sql.includes('FROM fincontrol.goals g')) return { rows: [rawGoal(id)], rowCount: 1 };
    if (sql.startsWith('INSERT INTO fincontrol.goal_entries')) return { rows: [{ ...contribution, id: randomUUID(), goal_id: id, amount: '200.00', created_at: timestamp }], rowCount: 1 };
    return { rows: [], rowCount: 0 };
  });
  const result = await repository.write(A, randomUUID(), 'a'.repeat(64), { kind: 'entry', method: 'POST', goalId: id, input: { ...contribution, amount: '200.00' } });
  assert.equal(result.body.data.accumulated, '250.00'); assert.equal(result.body.data.percentage, '125.00');
  assert.match(calls.find(c => c.sql.includes('FROM fincontrol.goals g')).sql, /FOR UPDATE OF g/);
  assert.ok(!calls.some(c => /(?:INSERT INTO|UPDATE|DELETE FROM) fincontrol.transactions/.test(c.sql)));
  for (const [status, type, amount, code] of [['active', 'withdrawal', '50.01', 'GOAL_WITHDRAWAL_EXCEEDED'],
    ['archived', 'contribution', '1.00', 'GOAL_ARCHIVED'], ['archived', 'withdrawal', '1.00', 'GOAL_ARCHIVED']]) {
    const state = sqlFixture(sql => ({ rows: sql.includes('FROM fincontrol.goals g') ? [rawGoal(id, '50.00', status)] : [], rowCount: 1 }));
    await assert.rejects(state.repository.write(A, randomUUID(), 'a'.repeat(64), { kind: 'entry', method: 'POST', goalId: id, input: { ...contribution, type, amount } }),
      e => e.publicCode === code);
    assert.equal(state.calls.some(c => c.sql.startsWith('INSERT')), false);
  }
});
test('SQLdoble:historial de meta ajena404, notificaciones soloowner/markRead conserva fecha', async () => {
  const { repository, calls } = sqlFixture();
  await assert.rejects(repository.entries(A, randomUUID(), { limit: 10 }), e => e.statusCode === 404);
  assert.equal(calls.some(c => /SELECT id,goal_id/.test(c.sql)), false);
  await repository.notifications(A, { limit: 5, unread: false });
  const query = calls.find(c => c.sql.includes('ORDER BY created_at DESC,id DESC'));
  assert.equal(query.params[0], A.userId); assert.equal(query.params[1], false);
  await assert.rejects(repository.markRead(A, randomUUID()), e => e.statusCode === 404);
  const update = calls.find(c => c.sql.startsWith('UPDATE fincontrol.notifications'));
  assert.match(update.sql, /read_at=coalesce\(read_at,clock_timestamp\(\)\)/);
  assert.match(update.sql, /WHERE user_id=\$1 AND id=\$2/);
});
test('SQLdoble:alertas resuelven/reabren mismoevento por usuario/periodo, sin nuevaentrega ni borrar historia', async () => {
  const id = randomUUID();
  for (const [spent, resolved, expected] of [['0.00', false, 'resolved_at=clock_timestamp()'], ['100.00', true, 'resolved_at=NULL']]) {
    const state = sqlFixture(sql => {
      if (sql.includes('FROM fincontrol.budgets b')) return { rows: [{ id, amount: '100.00', period: '2026-12-01', spent }], rowCount: 1 };
      if (sql.startsWith('SELECT event_type')) return { rows: ['threshold_80', 'threshold_100'].map(event_type => ({ event_type, resolved })), rowCount: 2 };
      return { rows: [], rowCount: 0 };
    });
    await reconcileBudgetAlerts(state.client, A.userId, 'America/Guayaquil');
    const update = state.calls.find(c => c.sql.startsWith('UPDATE fincontrol.notifications'));
    assert.ok(update.sql.includes(expected)); assert.deepEqual(update.params, [A.userId, id, '2026-12-01', ['threshold_80', 'threshold_100']]);
    assert.equal(state.calls.some(c => /^(INSERT|DELETE)/.test(c.sql)), false);
    assert.doesNotMatch(update.sql, /SET read_at|SET created_at/);
  }
});
test('SQLdoble:fallo al recalcular alertas revierte movimiento e historial, no COMMIT parcial', async () => {
  const state = sqlFixture(sql => {
    if (sql.startsWith('SELECT owner_scope')) return { rows: [{ owner_scope: A.userId, active: true, type: 'expense' }], rowCount: 1 };
    if (sql.startsWith('INSERT INTO fincontrol.transactions')) return { rows: [{ id: randomUUID() }], rowCount: 1 };
    if (sql.includes('FROM fincontrol.budgets b')) throw Error('SYNTHETIC_ALERT_FAILURE');
    return { rows: [], rowCount: 0 };
  });
  await assert.rejects(new PostgresLedgerRepository(state.pool).writeMovement(A, randomUUID(), 'a'.repeat(64), { method: 'POST',
    input: { type: 'expense', amount: '1.00', category_id: randomUUID(), occurred_at: timestamp, description: '' } }), /SYNTHETIC_ALERT_FAILURE/);
  assert.ok(state.calls.some(c => c.sql === 'ROLLBACK'));
  assert.equal(state.calls.some(c => c.sql === 'COMMIT' || c.sql.startsWith('INSERT INTO fincontrol.idempotency_operations')), false);
});
test('SQLdoble:cambio de zona reevaluación en mismaTX y falla revierte perfil, no consulta finanzas ajenas', async () => {
  const calls = [], client = { query: async (sql, params) => {
    sql = sql.trim(); calls.push({ sql, params });
    if (sql.includes('FROM fincontrol.budgets b')) { assert.deepEqual(params, [A.userId, 'UTC']); throw Error('ZONE_ALERT_FAILURE'); }
    return { rows: [{ id: A.userId, status: 'active' }], rowCount: 1 };
  }, release() {} };
  await assert.rejects(new PostgresAuthRepository({ connect: async () => client }).profile(A, { timezone: 'UTC' }), /ZONE_ALERT_FAILURE/);
  assert.ok(calls.find(c => c.sql.startsWith('UPDATE fincontrol.profiles')));
  assert.ok(calls.some(c => c.sql === 'ROLLBACK')); assert.equal(calls.some(c => c.sql === 'COMMIT'), false);
});
test('huella financiera admite solo rutas de planificación aprobadas, no preferencias/credenciales', () => {
  const id = randomUUID();
  for (const [method, path] of [['POST', '/v1/budgets'], ['POST', '/v1/goals'], ['POST', `/v1/goals/${id}/entries`],
    ['PATCH', `/v1/goals/${id}`], ['DELETE', `/v1/budgets/${id}`]]) assert.match(operationFingerprint(method, path, null), /^[a-f0-9]{64}$/);
  for (const path of ['/v1/auth/login', '/v1/me/preferences', `/v1/goals/${id}/entries/evil`, '/v1/budgets?user_id=B']) {
    assert.throws(() => operationFingerprint('POST', path, null));
  }
});
test('SQLdoble:identidad inválida/sesión revocada detiene acceso antes de recursos y hace rollback', async () => {
  for (const stopped of ['fincontrol.users', 'fincontrol.sessions']) {
    const calls = [], client = { query: async (sql, params) => {
      sql = sql.trim(); calls.push({ sql, params });
      if (sql.startsWith('SELECT id FROM')) return { rows: [], rowCount: sql.includes(stopped) ? 0 : 1 };
      return { rows: [], rowCount: 0 };
    }, release() {} };
    const repository = new PostgresPlanningRepository({ connect: async () => client });
    await assert.rejects(repository.budget(A, randomUUID()), e => e.statusCode === 401);
    assert.equal(calls.some(c => c.sql.includes('fincontrol.budgets')), false);
    assert.ok(calls.some(c => c.sql === 'ROLLBACK'));
  }
});
test('SQLdoble:categoría presupuesto visible/activa/gasto; general usaFKsnull, global usa scope SQLreal', async () => {
  for (const scenario of ['missing', 'income', 'inactive', 'global']) {
    const category = randomUUID(), budgetId = randomUUID(), global = '00000000-0000-0000-0000-000000000000';
    const state = sqlFixture(sql => {
      if (sql.startsWith('SELECT owner_scope')) return { rows: scenario === 'missing' ? [] : [{
        owner_scope: global, type: scenario === 'income' ? 'income' : 'expense', active: scenario !== 'inactive',
      }], rowCount: scenario === 'missing' ? 0 : 1 };
      if (sql.startsWith('INSERT INTO fincontrol.budgets')) return { rows: [{ id: budgetId }], rowCount: 1 };
      if (sql.includes('b.id=$3')) return { rows: [{ ...newBudget, id: budgetId, category_id: category, spent: '0.00' }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    });
    const request = state.repository.write(A, randomUUID(), 'a'.repeat(64), { kind: 'budget', method: 'POST', input: { ...newBudget, category_id: category } });
    if (scenario === 'global') {
      await request;
      assert.deepEqual(state.calls.find(c => c.sql.startsWith('INSERT INTO fincontrol.budgets')).params.slice(3), [category, global, 'expense']);
    } else {
      await assert.rejects(request, e => e.statusCode === (scenario === 'missing' ? 404 : 422));
      assert.equal(state.calls.some(c => c.sql.startsWith('INSERT')), false);
    }
  }
});
test('SQLdoble:eliminar presupuesto retira SOLO sus alertas antes del padre, historial no se elimina', async () => {
  const id = randomUUID();
  const state = sqlFixture(sql => ({ rows: sql.includes('b.id=$3') ? [{ ...newBudget, id, spent: '0.00' }] : [], rowCount: 1 }));
  await state.repository.write(A, randomUUID(), 'a'.repeat(64), { kind: 'budget', method: 'DELETE', id });
  const deletes = state.calls.filter(c => c.sql.startsWith('DELETE'));
  assert.equal(deletes.length, 2);
  assert.match(deletes[0].sql, /notifications WHERE user_id=\$1 AND budget_id=\$2/);
  assert.match(deletes[1].sql, /budgets WHERE user_id=\$1 AND id=\$2/);
  for (const change of deletes) assert.deepEqual(change.params, [A.userId, id]);
  assert.ok(state.calls.some(c => c.sql.startsWith('INSERT INTO fincontrol.idempotency_operations')));
});
test('preferencias:sesión/propiedadA-B, booleanos estrictos y disponibilidad IA/OCR apagada', async t => {
  const { call } = await fixture(t);
  for (const method of ['GET', 'PATCH']) assert.equal((await call(method, '/me/preferences', method === 'PATCH' ? {} : undefined, null)).statusCode, 401);
  const initial = await call('GET', '/me/preferences');
  assert.equal(initial.statusCode, 200); assert.equal(initial.body.includes('NO_SERIALIZAR'), false);
  const update = await call('PATCH', '/me/preferences', { notification_enabled: false, ai_consent: true, receipt_consent: true });
  assert.deepEqual(update.json().data, { notification_enabled: false, ai_consent: true, receipt_consent: true, ai_available: false, receipt_available: false });
  assert.equal((await call('GET', '/me/preferences', undefined, 'B')).json().data.notification_enabled, true);
  for (const body of [{}, { notification_enabled: 'false' }, { user_id: B.userId }, { ai_available: true }, { notification_enabled: null }]) {
    assert.equal((await call('PATCH', '/me/preferences', body)).statusCode, 400);
  }
  assert.equal((await call('GET', '/me/preferences?user_id=x')).statusCode, 400);
  assert.equal((await call('GET', '/me/preferences', { user_id: B.userId })).statusCode, 422);
});
test('SQLdoble:preferencias owner/locks y false preservado sin activar proveedores', async () => {
  const { repository, calls } = sqlFixture(sql => ({ rows: /fincontrol.preferences/.test(sql)
    ? [{ notification_enabled: false, ai_consent: true, receipt_consent: false }] : [], rowCount: 1 }));
  const result = await repository.preferences(A, { notification_enabled: false, ai_consent: true });
  assert.equal(result.ai_available, false); assert.equal(result.receipt_available, false);
  const update = calls.find(call => call.sql.startsWith('UPDATE fincontrol.preferences'));
  assert.deepEqual(update.params, [A.userId, false, true, null]); assert.match(update.sql, /WHERE user_id=\$1/);
  assert.match(calls[1].sql, /FOR UPDATE/); assert.equal(calls.at(-2).sql, 'COMMIT');
  await repository.preferences(B);
  const select = calls.find(call => call.sql.startsWith('SELECT notification_enabled'));
  assert.deepEqual(select.params, [B.userId]);
});
test('SQLdoble:preferencias faltantes404 y falloSQL revierte sin cambiar otros datos', async () => {
  const missing = sqlFixture();
  await assert.rejects(missing.repository.preferences(A), e => e.statusCode === 404);
  assert.ok(missing.calls.some(call => call.sql === 'ROLLBACK'));
  const failure = sqlFixture(sql => { if (sql.startsWith('UPDATE fincontrol.preferences')) throw Error('PREFERENCE_FAILURE'); return { rows: [], rowCount: 0 }; });
  await assert.rejects(failure.repository.preferences(A, { notification_enabled: false }), /PREFERENCE_FAILURE/);
  assert.equal(failure.calls.some(call => call.sql === 'COMMIT'), false);
  assert.ok(failure.calls.some(call => call.sql === 'ROLLBACK'));
});
