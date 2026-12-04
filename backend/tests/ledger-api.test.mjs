import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createApp } from '../dist/app.js';
import { ApiError } from '../dist/shared/errors.js';
import { pageCursor, readCursor } from '../dist/modules/ledger/pagination.js';
import { PostgresLedgerRepository } from '../dist/modules/ledger/repository.js';

// DOBLE explícito de persistencia/identidad. Ejecuta Fastify real, NO PostgreSQL,
// ni TLS/socket/locks/concurrencia. SQL y Android reales siguen pendientes.
const A = { userId: randomUUID(), sessionId: randomUUID() }, B = { userId: randomUUID(), sessionId: randomUUID() };
const missing = () => { throw new ApiError(404, 'NOT_FOUND', 'Recurso no disponible.'); };
const conflict = () => { throw new ApiError(409, 'IDEMPOTENCY_CONFLICT', 'Conflicto.'); };
class FixtureRepository {
  categoriesStore = new Map();
  movementStore = new Map();
  history = new Map();
  calls = [];
  constructor() {
    this.globalId = randomUUID();
    this.categoriesStore.set(this.globalId, { id: this.globalId, name: 'Alimentación', type: 'expense', active: true, is_global: true, owner: null });
  }
  visible(identity, id, write = false) {
    const row = this.categoriesStore.get(id);
    if (!row || row.owner && row.owner !== identity.userId) missing();
    if (write && row.is_global) throw new ApiError(403, 'READ_ONLY_RESOURCE', 'Solo lectura.');
    return row;
  }
  async categories(identity, filter) {
    this.calls.push({ name: 'categories', identity, filter });
    return { data: [...this.categoriesStore.values()].filter(row => (!row.owner || row.owner === identity.userId)
      && (!filter.type || row.type === filter.type) && (filter.active === undefined || row.active === filter.active)),
    page: { next_cursor: null } };
  }
  async createCategory(identity, input) {
    const row = { ...input, id: randomUUID(), active: true, is_global: false, owner: identity.userId, internal_secret: 'DO_NOT_SERIALIZE' };
    this.categoriesStore.set(row.id, row); return row;
  }
  async updateCategory(identity, id, patch) { const row = this.visible(identity, id, true); Object.assign(row, patch); return row; }
  async deleteCategory(identity, id) {
    this.visible(identity, id, true);
    if ([...this.movementStore.values()].some(row => row.category_id === id)) throw new ApiError(409, 'CATEGORY_IN_USE', 'En uso.');
    this.categoriesStore.delete(id);
  }
  async reassignCategory(identity, key, hash, id, replacementId) {
    this.calls.push({ name: 'reassign', identity, key, hash, id, replacementId });
    const scopedKey = `${identity.userId}:${key}`, saved = this.history.get(scopedKey);
    if (saved) { if (hash !== saved.hash) conflict(); return; }
    if (id === replacementId) throw new ApiError(422, 'VALIDATION_ERROR', 'Revisa los campos.');
    const source = this.visible(identity, id, true), target = this.visible(identity, replacementId, true);
    if (source.type !== target.type || !target.active) throw new ApiError(422, 'VALIDATION_ERROR', 'Revisa los campos.');
    for (const row of this.movementStore.values()) {
      if (row.owner === identity.userId && row.category_id === id) row.category_id = replacementId;
    }
    this.categoriesStore.delete(id);
    this.history.set(scopedKey, { hash, result: { status: 204, body: null } });
  }
  async movement(identity, id) {
    const row = this.movementStore.get(id);
    if (!row || row.owner !== identity.userId) missing();
    return structuredClone(row);
  }
  async movements(identity, filter) {
    this.calls.push({ name: 'movements', identity, filter });
    return { data: [...this.movementStore.values()].filter(row => row.owner === identity.userId), page: { next_cursor: null } };
  }
  async writeMovement(identity, key, hash, operation) {
    this.calls.push({ name: 'write', identity, key, hash, operation });
    const scopedKey = `${identity.userId}:${key}`;
    const saved = this.history.get(scopedKey);
    if (saved) { if (hash !== saved.hash) conflict(); return structuredClone(saved.result); }
    let result;
    if (operation.method === 'DELETE') {
      await this.movement(identity, operation.id); this.movementStore.delete(operation.id);
      result = { status: 204, body: null };
    } else {
      const old = operation.method === 'PATCH' ? await this.movement(identity, operation.id) : undefined;
      const value = operation.method === 'POST' ? operation.input : { ...old, ...operation.patch };
      const category = this.visible(identity, value.category_id);
      if (value.type !== category.type || !category.active && (!old || old.category_id !== value.category_id || old.type !== value.type)) {
        throw new ApiError(422, 'VALIDATION_ERROR', 'Revisa los campos.');
      }
      const timestamp = '2026-12-01T09:00:00.000000Z';
      const row = { ...value, owner: identity.userId, id: old?.id ?? randomUUID(), created_at: old?.created_at ?? timestamp, updated_at: timestamp };
      this.movementStore.set(row.id, row);
      result = { status: old ? 200 : 201, body: { data: row } };
    }
    this.history.set(scopedKey, { hash, result: structuredClone(result) });
    return result;
  }
}
async function fixture(t) {
  const repository = new FixtureRepository();
  const auth = { authenticate: async header => {
    if (header === 'Bearer synthetic-A') return A;
    if (header === 'Bearer synthetic-B') return B;
    throw new ApiError(401, 'UNAUTHENTICATED', 'Se requiere una sesión válida.');
  }, close: async () => {} };
  const app = await createApp({ origins: [], database: { ready: async () => true, close: async () => {} }, auth, ledger: repository });
  t.after(() => app.close());
  const call = (method, path, payload, user = 'A', key) => app.inject({ method, url: `/v1${path}`,
    ...(payload === undefined ? {} : { payload }), headers: {
      ...(user ? { authorization: `Bearer synthetic-${user}` } : {}), ...(key ? { 'idempotency-key': key } : {}),
    } });
  const input = () => ({ type: 'expense', amount: '20.05', category_id: repository.globalId,
    occurred_at: '2026-11-26T09:30:00-05:00', description: 'Almuerzo %_ literal' });
  return { app, repository, call, input };
}
test('rutas financieras deniegan anónimo antes de parsear cuerpo, incluida reasignación', async t => {
  const { call, repository } = await fixture(t);
  for (const [method, path] of [['GET', '/categories'], ['POST', '/categories'], ['PATCH', `/categories/${randomUUID()}`],
    ['DELETE', `/categories/${randomUUID()}`], ['GET', '/transactions'], ['GET', `/transactions/${randomUUID()}`],
    ['POST', '/transactions'], ['PATCH', `/transactions/${randomUUID()}`], ['DELETE', `/transactions/${randomUUID()}`],
    ['POST', `/categories/${randomUUID()}/reassign`]]) {
    assert.equal((await call(method, path, method === 'POST' || method === 'PATCH' ? { user_id: B.userId } : undefined, null)).statusCode, 401);
  }
  assert.equal(repository.calls.length, 0);
  assert.equal((await call('POST', `/categories/${repository.globalId}/reassign`, { confirm: true })).statusCode, 400);
});
test('reasignación API: confirmación/clave obligatorias, allowlist, replay tras borrado y conflicto entre rutas (doble)', async t => {
  const { call, input, repository } = await fixture(t);
  const source = (await call('POST', '/categories', { name: 'Origen', type: 'expense' })).json().data;
  const target = (await call('POST', '/categories', { name: 'Destino', type: 'expense' })).json().data;
  const path = `/categories/${source.id}/reassign`, body = { replacement_category_id: target.id, confirm: true };
  for (const payload of [{ replacement_category_id: target.id }, { ...body, confirm: false }, { ...body, user_id: B.userId }]) {
    assert.equal((await call('POST', path, payload, 'A', randomUUID())).statusCode, 400);
  }
  assert.equal((await call('POST', path, body)).statusCode, 400);
  assert.equal(repository.calls.filter(c => c.name === 'reassign').length, 0);
  const movement = (await call('POST', '/transactions', { ...input(), category_id: source.id }, 'A', randomUUID())).json().data;
  const key = randomUUID();
  const response = await call('POST', path, body, 'A', key);
  assert.equal(response.statusCode, 204); assert.equal(response.body, '');
  assert.equal((await call('GET', `/transactions/${movement.id}`)).json().data.category_id, target.id);
  assert.equal((await call('POST', path, body, 'A', key)).statusCode, 204);
  assert.equal((await call('POST', path, { ...body, replacement_category_id: randomUUID() }, 'A', key)).statusCode, 409);
  assert.equal((await call('POST', '/transactions', input(), 'A', key)).statusCode, 409);
  assert.equal((await call('DELETE', `/categories/${source.id}`)).statusCode, 404);
});
test('reasignación API: A/B, globales readonly, destino activo/distinto/compatible (doble)', async t => {
  const { call, repository } = await fixture(t);
  const source = (await call('POST', '/categories', { name: 'Origen', type: 'expense' })).json().data;
  const foreign = (await call('POST', '/categories', { name: 'Ajena', type: 'expense' }, 'B')).json().data;
  const income = (await call('POST', '/categories', { name: 'Ingreso', type: 'income' })).json().data;
  const inactive = (await call('POST', '/categories', { name: 'Inactiva', type: 'expense' })).json().data;
  await call('PATCH', `/categories/${inactive.id}`, { active: false });
  for (const [id, target, user, status] of [
    [source.id, foreign.id, 'A', 404], [source.id, randomUUID(), 'A', 404], [source.id, income.id, 'A', 422],
    [source.id, source.id, 'A', 422], [source.id, inactive.id, 'A', 422], [source.id, repository.globalId, 'A', 403],
    [repository.globalId, source.id, 'A', 403], [source.id, foreign.id, 'B', 404],
  ]) {
    assert.equal((await call('POST', `/categories/${id}/reassign`, { replacement_category_id: target, confirm: true }, user, randomUUID())).statusCode, status);
  }
  assert.ok(repository.categoriesStore.has(source.id));
});
test('categorías: global+propias, propiedad A/B, global403, tipo inmutable y serialización allowlist', async t => {
  const { call, repository } = await fixture(t);
  const response = await call('POST', '/categories', { name: '  Transporte  ', type: 'expense' });
  assert.equal(response.statusCode, 201);
  const category = response.json().data;
  assert.equal(category.name, 'Transporte');
  assert.deepEqual(Object.keys(category).sort(), ['active', 'id', 'is_global', 'name', 'type']);
  assert.equal((await call('GET', '/categories', undefined, 'A')).json().data.length, 2);
  assert.equal((await call('GET', '/categories', undefined, 'B')).json().data.length, 1);
  for (const method of ['PATCH', 'DELETE']) {
    assert.equal((await call(method, `/categories/${category.id}`, method === 'PATCH' ? { name: 'Ajena' } : undefined, 'B')).statusCode, 404);
    assert.equal((await call(method, `/categories/${repository.globalId}`, method === 'PATCH' ? { name: 'Global' } : undefined)).statusCode, 403);
  }
  assert.equal((await call('PATCH', `/categories/${category.id}`, { type: 'income' })).statusCode, 400);
  assert.equal((await call('PATCH', `/categories/${category.id}`, { active: false })).json().data.active, false);
  assert.equal((await call('DELETE', `/categories/${category.id}`)).statusCode, 204);
});
test('categorías usadas producen409 y categoría ajena/inexistente en movimiento son404', async t => {
  const { call, input } = await fixture(t);
  const category = (await call('POST', '/categories', { name: 'Privada', type: 'expense' })).json().data;
  assert.equal((await call('POST', '/transactions', { ...input(), category_id: category.id }, 'A', randomUUID())).statusCode, 201);
  assert.equal((await call('DELETE', `/categories/${category.id}`)).json().error.code, 'CATEGORY_IN_USE');
  assert.equal((await call('POST', '/transactions', { ...input(), category_id: category.id }, 'B', randomUUID())).statusCode, 404);
  assert.equal((await call('POST', '/transactions', { ...input(), category_id: randomUUID() }, 'B', randomUUID())).statusCode, 404);
});
test('esquemas y semántica rechazan dinero numérico/cero/campos extra/fechas y claves inválidas', async t => {
  const { call, input, repository } = await fixture(t);
  for (const extra of [{ amount: 20.05 }, { user_id: A.userId }, { account_id: randomUUID() }]) {
    assert.equal((await call('POST', '/transactions', { ...input(), ...extra }, 'A', randomUUID())).statusCode, 400);
  }
  for (const extra of [{ amount: '0.00' }, { occurred_at: '2026-02-29T09:00:00Z' }, { description: 'A\0B' }]) {
    assert.equal((await call('POST', '/transactions', { ...input(), ...extra }, 'A', randomUUID())).statusCode, 422);
  }
  assert.equal((await call('POST', '/transactions', input())).statusCode, 400);
  assert.equal((await call('POST', '/transactions', input(), 'A', 'not-uuid')).statusCode, 400);
  assert.equal(repository.calls.filter(c => c.name === 'write').length, 0);
});
test('movimientos idempotentes: replay original incluso tras PATCH/borrado, conflicto409 y clave por usuario (doble)', async t => {
  const { call, input } = await fixture(t);
  const key = randomUUID(), payload = input();
  const first = await call('POST', '/transactions', payload, 'A', key);
  assert.equal(first.statusCode, 201);
  const id = first.json().data.id;
  assert.deepEqual((await call('POST', '/transactions', { description: payload.description, occurred_at: payload.occurred_at,
    category_id: payload.category_id, amount: payload.amount, type: payload.type }, 'A', key)).json(), first.json());
  assert.equal((await call('POST', '/transactions', { ...payload, amount: '1.00' }, 'A', key)).statusCode, 409);
  assert.equal((await call('PATCH', `/transactions/${id}`, { amount: '9.01' }, 'A', randomUUID())).json().data.amount, '9.01');
  const deletionKey = randomUUID();
  const deletion = await call('DELETE', `/transactions/${id}`, undefined, 'A', deletionKey);
  assert.equal(deletion.statusCode, 204); assert.equal(deletion.body, '');
  assert.equal((await call('DELETE', `/transactions/${id}`, undefined, 'A', deletionKey)).statusCode, 204);
  assert.deepEqual((await call('POST', '/transactions', payload, 'A', key)).json(), first.json());
  assert.equal((await call('GET', `/transactions/${id}`)).statusCode, 404);
  const byB = await call('POST', '/transactions', payload, 'B', key);
  assert.equal(byB.statusCode, 201); assert.notEqual(byB.json().data.id, id);
});
test('movimientos A/B no permiten leer/editar/borrar recursos ajenos y tipos requieren categoría compatible', async t => {
  const { call, input } = await fixture(t);
  const created = await call('POST', '/transactions', input(), 'A', randomUUID());
  const id = created.json().data.id;
  for (const [method, body] of [['GET', undefined], ['PATCH', { amount: '1.00' }], ['DELETE', undefined]]) {
    assert.equal((await call(method, `/transactions/${id}`, body, 'B', randomUUID())).statusCode, 404);
  }
  assert.equal((await call('GET', '/transactions', undefined, 'B')).json().data.length, 0);
  assert.equal((await call('PATCH', `/transactions/${id}`, { type: 'income' }, 'A', randomUUID())).statusCode, 422);
  const category = (await call('POST', '/categories', { name: 'Trabajo', type: 'income' })).json().data;
  assert.equal((await call('PATCH', `/transactions/${id}`, { type: 'income', category_id: category.id }, 'A', randomUUID())).statusCode, 200);
});
test('filtros allowlist: rango civil válido, q literal, límite/cursor tipados y sin control de identidad', async t => {
  const { call, repository } = await fixture(t);
  const response = await call('GET', '/transactions?from=2026-11-01&to=2026-12-01&type=expense&q=%25_%5C&limit=2');
  assert.equal(response.statusCode, 200);
  assert.deepEqual(repository.calls.at(-1).filter, { from: '2026-11-01', to: '2026-12-01', type: 'expense', q: '%_\\', limit: 2 });
  for (const query of ['limit=0', 'limit=101', 'limit=2&limit=3', 'user_id=other', 'timezone=UTC', 'q=' + 'a'.repeat(101)]) {
    assert.equal((await call('GET', `/transactions?${query}`)).statusCode, 400);
  }
  assert.equal((await call('GET', '/transactions?from=2026-12-01&to=2026-11-01')).statusCode, 422);
  assert.equal((await call('GET', '/categories?active=false&type=expense&limit=100')).statusCode, 200);
  assert.equal(repository.calls.at(-1).filter.active, false);
});
test('cursor validado vincula recurso/usuario/zona/filtro, conserva microsegundos y no es autorización', () => {
  const scope = `transactions:${A.userId}:America/Guayaquil`, filter = { type: 'expense', limit: 2 };
  const position = { id: randomUUID(), occurred_at: '2026-11-26T14:30:00.123456Z' };
  const cursor = pageCursor(scope, filter, position);
  assert.deepEqual(readCursor(cursor, scope, { ...filter, limit: 100 }, true), position);
  for (const [text, owner, query] of [[cursor, `transactions:${B.userId}:America/Guayaquil`, filter],
    [cursor, scope + 'otherzone', filter], [cursor, scope, { type: 'income' }], ['%bad', scope, filter], [cursor + '=', scope, filter]]) {
    assert.throws(() => readCursor(text, owner, query, true), error => error.statusCode === 400);
  }
});
function sqlFixture(handler) {
  const calls = [];
  const client = { query: async (sql, params) => {
    calls.push({ sql, params });
    if (sql.startsWith('SELECT id FROM fincontrol.users')) return { rowCount: 1, rows: [{ id: A.userId }] };
    if (sql.startsWith('SELECT id FROM fincontrol.sessions')) return { rowCount: 1, rows: [{ id: A.sessionId }] };
    if (sql.startsWith('SELECT timezone')) return { rowCount: 1, rows: [{ timezone: 'America/Guayaquil' }] };
    return handler(sql, params);
  }, release: () => calls.push({ sql: 'RELEASE' }) };
  return { repository: new PostgresLedgerRepository({ connect: async () => client }), calls };
}
test('reasignación SQL doble: orden de cambios/owner/scope e historial comparten COMMIT, sin tocar importes ni notificaciones', async () => {
  const source = randomUUID(), target = randomUUID(), key = randomUUID(), hash = 'a'.repeat(64);
  const { repository, calls } = sqlFixture((sql, params) => {
    if (sql.startsWith('SELECT id, name')) return { rowCount: 1, rows: [{ id: params[0], is_global: false, type: 'expense', active: true }] };
    return { rowCount: 0, rows: [] };
  });
  await repository.reassignCategory(A, key, hash, source, target);
  const changes = calls.filter(c => /^(UPDATE|DELETE|INSERT)/.test(c.sql));
  assert.equal(changes.length, 4);
  assert.match(changes[0].sql, /UPDATE fincontrol.transactions/);
  assert.match(changes[1].sql, /UPDATE fincontrol.budgets/);
  for (const query of changes.slice(0, 2)) {
    assert.deepEqual(query.params, [A.userId, source, target]);
    assert.match(query.sql, /WHERE user_id=\$1 AND category_id=\$2/);
    assert.match(query.sql, /category_owner_scope=\$1/);
    assert.doesNotMatch(query.sql, /amount=|month=|category_type=|type=/);
  }
  assert.match(changes[2].sql, /DELETE FROM fincontrol.categories WHERE id=\$1 AND user_id=\$2/);
  assert.deepEqual(changes[2].params, [source, A.userId]);
  assert.deepEqual(changes[3].params, [A.userId, key, hash, 204, 'null']);
  assert.ok(calls.some(c => c.sql === 'COMMIT'));
  assert.ok(!calls.some(c => c.sql.includes('fincontrol.notifications')));
});
test('reasignación SQL doble: colisión de presupuestos409 antes de cambiar referencias y ROLLBACK', async () => {
  const { repository, calls } = sqlFixture((sql, params) => {
    if (sql.startsWith('SELECT id, name')) return { rowCount: 1, rows: [{ id: params[0], is_global: false, type: 'expense', active: true }] };
    return { rowCount: sql.includes('JOIN fincontrol.budgets') ? 1 : 0, rows: [] };
  });
  await assert.rejects(repository.reassignCategory(A, randomUUID(), 'a'.repeat(64), randomUUID(), randomUUID()),
    e => e.statusCode === 409 && e.publicCode === 'BUDGET_CONFLICT');
  const query = calls.find(c => c.sql.includes('JOIN fincontrol.budgets'));
  assert.match(query.sql, /target.user_id=source.user_id AND target.month=source.month/);
  assert.equal(query.params[0], A.userId);
  assert.ok(calls.some(c => c.sql === 'ROLLBACK'));
  assert.ok(!calls.some(c => /^(UPDATE|DELETE|INSERT)/.test(c.sql)));
});
test('reasignación SQL doble: valida origen/destino en repositorio antes de cualquier cambio', async () => {
  for (const scenario of ['same', 'sourceMissing', 'targetMissing', 'sourceGlobal', 'targetGlobal', 'inactive', 'wrongType']) {
    const source = randomUUID(), target = scenario === 'same' ? source : randomUUID();
    const { repository, calls } = sqlFixture((sql, params) => {
      if (!sql.startsWith('SELECT id, name')) return { rowCount: 0, rows: [] };
      const isSource = params[0] === source;
      if (scenario === 'sourceMissing' && isSource || scenario === 'targetMissing' && !isSource) return { rowCount: 0, rows: [] };
      return { rowCount: 1, rows: [{ id: params[0],
        is_global: scenario === 'sourceGlobal' && isSource || scenario === 'targetGlobal' && !isSource,
        active: !(scenario === 'inactive' && !isSource),
        type: scenario === 'wrongType' && !isSource ? 'income' : 'expense' }] };
    });
    const status = scenario.includes('Missing') ? 404 : scenario.includes('Global') ? 403 : 422;
    await assert.rejects(repository.reassignCategory(A, randomUUID(), 'a'.repeat(64), source, target), e => e.statusCode === status);
    assert.ok(calls.some(c => c.sql === 'ROLLBACK'));
    assert.ok(!calls.some(c => /^(UPDATE|DELETE|INSERT)/.test(c.sql)));
    for (const query of calls.filter(c => c.sql.startsWith('SELECT id, name'))) {
      assert.equal(query.params[1], A.userId);
      assert.match(query.sql, /WHERE id=\$1 AND \(user_id=\$2 OR user_id IS NULL\) FOR UPDATE/);
    }
  }
});
test('saldo y reasignación SQL doble: usuario inactivo o sesión revocada deniegan acceso antes de recursos', async () => {
  for (const denied of ['users', 'sessions']) {
    for (const operation of ['balance', 'reassign']) {
      const calls = [];
      const client = { query: async sql => {
        calls.push(sql);
        if (sql.includes('FROM fincontrol.users')) return { rowCount: denied === 'users' ? 0 : 1, rows: [] };
        return { rowCount: 0, rows: [] };
      }, release: () => {} };
      const repository = new PostgresLedgerRepository({ connect: async () => client });
      await assert.rejects(operation === 'balance' ? repository.balance(A)
        : repository.reassignCategory(A, randomUUID(), 'a'.repeat(64), randomUUID(), randomUUID()), e => e.statusCode === 401);
      assert.ok(calls.includes('ROLLBACK'));
      assert.ok(!calls.some(sql => /fincontrol\.(categories|transactions|budgets|idempotency_operations)/.test(sql)));
    }
  }
});
test('reasignación SQL doble: replay204 antes de buscar origen eliminado y conflicto de huella', async () => {
  for (const hash of ['a'.repeat(64), 'b'.repeat(64)]) {
    const { repository, calls } = sqlFixture(sql => ({
      rowCount: sql.includes('SELECT request_hash') ? 1 : 0,
      rows: sql.includes('SELECT request_hash') ? [{ request_hash: 'a'.repeat(64), response_status: 204, response_body: null }] : [],
    }));
    const promise = repository.reassignCategory(A, randomUUID(), hash, randomUUID(), randomUUID());
    if (hash.startsWith('a')) await promise;
    else await assert.rejects(promise, e => e.publicCode === 'IDEMPOTENCY_CONFLICT');
    assert.ok(!calls.some(c => c.sql.includes('fincontrol.categories') || c.sql.includes('fincontrol.budgets') || c.sql.includes('fincontrol.transactions')));
    assert.ok(calls.some(c => c.sql === (hash.startsWith('a') ? 'COMMIT' : 'ROLLBACK')));
  }
});
test('reasignación SQL doble: fallo en presupuestos/borrado/historial revierte la transacción completa', async () => {
  for (const failure of ['UPDATE fincontrol.budgets', 'DELETE FROM fincontrol.categories', 'INSERT INTO fincontrol.idempotency_operations']) {
    const { repository, calls } = sqlFixture((sql, params) => {
      if (sql.startsWith('SELECT id, name')) return { rowCount: 1, rows: [{ id: params[0], is_global: false, type: 'expense', active: true }] };
      if (sql.startsWith(failure)) throw Error('SYNTHETIC_WRITE_FAILURE');
      return { rowCount: 0, rows: [] };
    });
    await assert.rejects(repository.reassignCategory(A, randomUUID(), 'a'.repeat(64), randomUUID(), randomUUID()), /SYNTHETIC_WRITE_FAILURE/);
    assert.ok(calls.some(c => c.sql.startsWith('UPDATE fincontrol.transactions')));
    assert.ok(calls.some(c => c.sql === 'ROLLBACK'));
    assert.ok(!calls.some(c => c.sql === 'COMMIT'));
  }
});
test('saldo SQL doble: una consulta numeric histórica propia sin paginación/metas ni conversiones float', async () => {
  // Comprueba cableado y SQL, NO ejecuta la aritmética PostgreSQL.
  for (const totals of [
    { income: '100.10', expense: '20.05', balance: '80.05' },
    { income: '0.00', expense: '20.05', balance: '-20.05' },
    { income: '0.00', expense: '0.00', balance: '0.00' },
    { income: '1999999999999.98', expense: '0.00', balance: '1999999999999.98' },
  ]) {
    const { repository, calls } = sqlFixture(sql => ({ rowCount: sql.includes('sum(amount)') ? 1 : 0,
      rows: sql.includes('sum(amount)') ? [totals] : [] }));
    assert.deepEqual(await repository.balance(A), { ...totals, currency: 'USD' });
    const queries = calls.filter(c => c.sql.includes('fincontrol.transactions'));
    assert.equal(queries.length, 1);
    assert.deepEqual(queries[0].params, [A.userId]);
    assert.match(queries[0].sql, /WHERE user_id=\$1/);
    assert.match(queries[0].sql, /\(income-expense\)::text AS balance/);
    assert.doesNotMatch(queries[0].sql, /float|double|LIMIT|goals|goal_entries|budgets/);
    assert.ok(calls.some(c => c.sql === 'COMMIT'));
  }
});
test('repositorio SQL doble: replay consulta después de locks y antes de recurso borrado, con scope usuario+clave', async () => {
  const key = randomUUID(), hash = 'a'.repeat(64);
  const { repository, calls } = sqlFixture(sql => ({
    rowCount: sql.includes('idempotency_operations') ? 1 : 0,
    rows: sql.includes('idempotency_operations') ? [{ request_hash: hash, response_status: 204, response_body: null }] : [],
  }));
  assert.deepEqual(await repository.writeMovement(A, key, hash, { method: 'DELETE', id: randomUUID() }), { status: 204, body: null });
  const lock = calls.findIndex(c => c.sql.includes('sessions')), history = calls.findIndex(c => c.sql.includes('idempotency_operations'));
  assert.ok(history > lock);
  assert.deepEqual(calls[history].params, [A.userId, key]);
  assert.ok(calls.some(c => c.sql === 'COMMIT')); assert.ok(!calls.some(c => c.sql.includes('fincontrol.transactions')));
});
test('repositorio SQL doble: conflicto revierte y no borra historial ni toca movimiento', async () => {
  const { repository, calls } = sqlFixture(sql => ({
    rowCount: 1, rows: sql.includes('idempotency_operations') ? [{ request_hash: 'a'.repeat(64), response_status: 204, response_body: null }] : [],
  }));
  await assert.rejects(repository.writeMovement(A, randomUUID(), 'b'.repeat(64), { method: 'DELETE', id: randomUUID() }), e => e.statusCode === 409);
  assert.ok(calls.some(c => c.sql === 'ROLLBACK')); assert.ok(!calls.some(c => c.sql === 'COMMIT'));
});
test('repositorio SQL doble: filtros siempre parametrizados, microcursor y zona de perfil; no interpolar q', async () => {
  const attack = "%_' OR true --";
  const { repository, calls } = sqlFixture(() => ({ rowCount: 0, rows: [] }));
  assert.deepEqual(await repository.movements(A, { limit: 1, q: attack, from: '2026-11-01', to: '2026-12-01' }),
    { data: [], page: { next_cursor: null } });
  const query = calls.find(c => c.sql.includes('FROM fincontrol.transactions'));
  assert.ok(query.params.includes(attack)); assert.ok(query.params.includes('America/Guayaquil'));
  assert.ok(!query.sql.includes(attack)); assert.match(query.sql, /WHERE user_id=\$1/);
  assert.match(query.sql, /strpos\(lower\(description\),lower\(\$7\)\)/);
  assert.match(query.sql, /AT TIME ZONE \$3/);
});
test('repositorio SQL doble: categoría usada convierte FK en409 y revierte, sin revelar SQL', async () => {
  const id = randomUUID();
  const { repository, calls } = sqlFixture(sql => {
    if (sql.startsWith('SELECT id, name')) return { rowCount: 1, rows: [{ id, is_global: false }] };
    if (sql.startsWith('DELETE')) throw Object.assign(new Error('SQL_PRIVATE_VALUE'), { code: '23503' });
    return { rowCount: 0, rows: [] };
  });
  await assert.rejects(repository.deleteCategory(A, id), error => error.statusCode === 409 && error.publicCode === 'CATEGORY_IN_USE' && !error.message.includes('SQL_PRIVATE'));
  assert.ok(calls.some(c => c.sql === 'ROLLBACK'));
});
test('repositorio SQL doble: sesión revocada no llega a leer categorías o historial', async () => {
  const calls = [];
  const client = { query: async sql => {
    calls.push(sql);
    if (sql.includes('FROM fincontrol.users')) return { rowCount: 1, rows: [{}] };
    return { rowCount: 0, rows: [] };
  }, release: () => {} };
  const repository = new PostgresLedgerRepository({ connect: async () => client });
  await assert.rejects(repository.writeMovement(A, randomUUID(), 'a'.repeat(64), { method: 'DELETE', id: randomUUID() }),
    error => error.statusCode === 401);
  assert.ok(calls.includes('ROLLBACK'));
  assert.ok(!calls.some(sql => sql.includes('idempotency_operations') || sql.includes('FROM fincontrol.transactions')));
});
test('repositorio SQL doble: cambio y resultado idempotente comparten COMMIT; fallo al guardar resultado revierte', async () => {
  for (const failHistory of [false, true]) {
    const id = randomUUID(), categoryId = randomUUID();
    const { repository, calls } = sqlFixture(sql => {
      if (sql.includes('SELECT request_hash')) return { rows: [], rowCount: 0 };
      if (sql.includes('SELECT owner_scope')) return { rows: [{ owner_scope: A.userId, type: 'expense', active: true }], rowCount: 1 };
      if (sql.startsWith('INSERT INTO fincontrol.transactions')) return { rows: [{ id, type: 'expense', amount: '1.01',
        category_id: categoryId, occurred_at: '2026-12-01T00:00:00.123456Z', description: '',
        created_at: '2026-12-01T00:00:00.000000Z', updated_at: '2026-12-01T00:00:00.000000Z' }], rowCount: 1 };
      if (sql.startsWith('INSERT INTO fincontrol.idempotency_operations') && failHistory) throw Error('SYNTHETIC_HISTORY_WRITE_FAILED');
      return { rows: [], rowCount: 0 };
    });
    const operation = { method: 'POST', input: { type: 'expense', amount: '1.01', category_id: categoryId,
      occurred_at: '2026-12-01T00:00:00.123456Z', description: '' } };
    const promise = repository.writeMovement(A, randomUUID(), 'a'.repeat(64), operation);
    if (failHistory) await assert.rejects(promise, /SYNTHETIC_HISTORY_WRITE_FAILED/);
    else assert.equal((await promise).status, 201);
    assert.ok(calls.findIndex(c => c.sql.startsWith('INSERT INTO fincontrol.transactions'))
      < calls.findIndex(c => c.sql.startsWith('INSERT INTO fincontrol.idempotency_operations')));
    assert.ok(calls.some(c => c.sql === (failHistory ? 'ROLLBACK' : 'COMMIT')));
    assert.ok(!calls.some(c => c.sql === (failHistory ? 'COMMIT' : 'ROLLBACK')));
    const insert = calls.find(c => c.sql.startsWith('INSERT INTO fincontrol.transactions'));
    assert.equal(insert.params[0], A.userId);
    assert.equal(insert.params[2], '1.01');
  }
});
