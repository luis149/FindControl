import test from 'node:test';
import assert from 'node:assert/strict';
import { positiveCents, decimalFromCents, signedMovementCents, categoryName, description,
  resourceId, occurredAt, civilDate, civilRange, newMovement } from '../dist/modules/ledger/values.js';
import { operationFingerprint } from '../dist/modules/ledger/operation-fingerprint.js';

const id = '650a9252-2d38-4559-8ea8-cc908bf1674b';
const valid = { type: 'expense', amount: '20.05', category_id: id, occurred_at: '2026-11-26T09:30:00-05:00' };
const rejects = fn => assert.throws(fn, error => error.statusCode === 422 && error.publicCode === 'VALIDATION_ERROR');

test('dinero exacto:100.10−20.05=80.05 sin floats ni límites de Number', () => {
  assert.equal(positiveCents('100.10'), 10010n);
  assert.equal(decimalFromCents(signedMovementCents('income', '100.10') + signedMovementCents('expense', '20.05')), '80.05');
  assert.equal(decimalFromCents(-1n), '-0.01');
  assert.equal(decimalFromCents(0n), '0.00');
  assert.equal(decimalFromCents(positiveCents('999999999999.99')), '999999999999.99');
  assert.equal(decimalFromCents(100n * positiveCents('999999999999.99')), '99999999999999.00');
});
test('montos inválidos no se redondean/recortan/convierten desde JSON numérico', () => {
  for (const value of [0, 1.01, null, {}, '', '0.00', '-1.00', '+1.00', '1', '1.0', '1.001', '1e2',
    'NaN', 'Infinity', '1,00', ' 1.00', '1.00\n', '1000000000000.00', '１.00']) rejects(() => positiveCents(value));
  rejects(() => signedMovementCents('transfer', '1.00'));
});
test('normalización decimal conserva el valor exacto', () => {
  assert.equal(decimalFromCents(positiveCents('000001.20')), '1.20');
  for (let i = 1n; i <= 500n; i++) assert.equal(positiveCents(decimalFromCents(i)), i);
});
test('fechas civiles validan bisiestos y no admiten normalización silenciosa', () => {
  for (const value of ['2024-02-29', '2000-02-29', '0099-01-01']) assert.equal(civilDate(value), value);
  for (const value of ['2026-02-29', '1900-02-29', '2026-04-31', '2026-13-01', '2026-00-01', '0000-01-01', '2026-1-01', '2026-01-00', '2026-01-01Z']) rejects(() => civilDate(value));
});
test('instantes requieren offset y conservan microsegundos para PostgreSQL', () => {
  assert.equal(occurredAt(valid.occurred_at), valid.occurred_at);
  assert.equal(occurredAt('2024-02-29T23:59:59.123456Z'), '2024-02-29T23:59:59.123456Z');
  for (const value of ['2026-02-29T09:30:00Z', '2026-11-26T09:30:00', '2026-11-26', '2026-11-26T24:00:00Z',
    '2026-11-26T09:60:00Z', '2026-11-26T09:30:60Z', '2026-11-26T09:30:00+05:60',
    '2026-11-26T09:30:00+16:00', '2026-11-26T09:30:00.1234567Z']) rejects(() => occurredAt(value));
});
test('rangos civiles son ordenados con fin excluido, sin zona del equipo', () => {
  assert.deepEqual(civilRange('2026-11-01', '2026-12-01'), { from: '2026-11-01', to: '2026-12-01' });
  assert.deepEqual(civilRange(undefined, '2026-12-01'), { to: '2026-12-01' });
  rejects(() => civilRange('2026-12-01', '2026-12-01'));
  rejects(() => civilRange('2026-12-02', '2026-12-01'));
});
test('nombres/descripciones Unicode tienen límites SQL y rechazan NUL/surrogates', () => {
  assert.equal(categoryName('  Educación  '), 'Educación');
  assert.equal(categoryName('🌱'.repeat(80)), '🌱'.repeat(80));
  assert.equal(description('Línea1\nLínea2\tUSD'), 'Línea1\nLínea2\tUSD');
  for (const value of ['', ' ', 'a'.repeat(81), '\ud800', 'A\0B']) rejects(() => categoryName(value));
  rejects(() => categoryName('A\nB'));
  rejects(() => description('a'.repeat(1001)));
  rejects(() => description('A\0B'));
  rejects(() => description('\udfff'));
});
test('movimiento admite solo contrato y no identidad/scope/created_at externos', () => {
  assert.deepEqual(newMovement(valid), { ...valid, description: '' });
  assert.equal(resourceId(id.toUpperCase()), id);
  for (const key of ['user_id', 'owner_scope', 'category_owner_scope', 'created_at', 'account_id']) rejects(() => newMovement({ ...valid, [key]: id }));
  for (const key of ['type', 'amount', 'category_id', 'occurred_at']) {
    const body = { ...valid }; delete body[key]; rejects(() => newMovement(body));
  }
  rejects(() => newMovement({ ...valid, type: 'transfer' }));
  rejects(() => resourceId('00000000-0000-0000-0000-000000000000'));
  rejects(() => newMovement({ ...valid, category_id: `${id}' OR true` }));
});
test('huella canónica ordena objetos sin perder orden de arrays ni método/ruta', () => {
  const hash = body => operationFingerprint('POST', '/v1/transactions', body);
  assert.equal(hash({ a: 1, b: { z: 'x', a: [1, 2] } }), hash({ b: { a: [1, 2], z: 'x' }, a: 1 }));
  assert.notEqual(hash([1, 2]), hash([2, 1]));
  assert.notEqual(hash({ amount: '1.00' }), hash({ amount: '2.00' }));
  assert.notEqual(operationFingerprint('PATCH', `/v1/transactions/${id}`, {}), operationFingerprint('DELETE', `/v1/transactions/${id}`, {}));
  assert.match(hash(valid), /^[a-f0-9]{64}$/);
});
test('huella rechaza ciclos/tipos no JSON/profundidad/exceso y rutas sensibles', () => {
  const cyclic = {}; cyclic.self = cyclic;
  for (const value of [cyclic, new Date(), { value: undefined }, { value: Infinity }, { value: 1n }, Array(2)]) {
    rejects(() => operationFingerprint('POST', '/v1/transactions', value));
  }
  let nested = null; for (let i = 0; i < 22; i++) nested = { nested };
  rejects(() => operationFingerprint('POST', '/v1/transactions', nested));
  rejects(() => operationFingerprint('POST', '/v1/transactions', 'a'.repeat(65536)));
  rejects(() => operationFingerprint('POST', '/v1/auth/login', {}));
});
