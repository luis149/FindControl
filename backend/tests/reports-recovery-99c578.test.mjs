import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { failedId, require99c578Recovery, verify99c578Report, verify99c578Fixtures } from '../operations/recover-mobile-reports-99c578.mjs';
import { ReportsTrialScope, tables } from '../operations/reports-trial-scope.mjs';
import { operationFingerprint } from '../dist/modules/ledger/operation-fingerprint.js';

test('recuperación99c578 exige flag específico/Windows e informe original exacto antes de conectar', () => {
  const flag = '--confirm-own-99c578-reports-recovery';
  require99c578Recovery([flag], 'win32');
  for (const [args, platform] of [[[], 'win32'], [[flag, 'extra'], 'win32'], [[flag], 'linux'], [['--force'], 'win32']])
    assert.throws(() => require99c578Recovery(args, platform));
  const original = readFileSync(new URL(`../../docs/test-results/phase-09-mobile-reports-network-${failedId}.json`, import.meta.url));
  assert.equal(verify99c578Report(original).id, failedId);
  assert.throws(() => verify99c578Report(Buffer.concat([original, Buffer.from('\n')])), /ORIGINAL_REPORT_HASH_MISMATCH/);
});
function fixtures() {
  const created_at = '2026-12-03T22:53:20.000000Z', checkedAt = '2026-12-03T22:53:47.833Z';
  const base = { created_at, updated_at: created_at };
  const owners = [randomUUID(), randomUUID()], income = randomUUID(), expense = randomUUID();
  const state = Object.fromEntries(tables.map(table => [table, []]));
  state.users = owners.map((id, n) => ({ ...base, id, email_normalized: `mobile-reports-${['a', 'b'][n]}-${failedId}@example.test`, status: 'active' }));
  state.profiles = owners.map(user_id => ({ ...base, user_id, name: 'Ensayo reportes HTTPS', timezone: 'America/Guayaquil', currency: 'USD' }));
  state.preferences = owners.map(user_id => ({ ...base, user_id, notification_enabled: true, ai_consent: false, receipt_consent: false }));
  state.categories = [{ id: income, name: 'Trabajo', type: 'income', user_id: null },
    { id: expense, name: 'Educación', type: 'expense', user_id: null },
    ...Array.from({ length: 8 }, () => ({ id: randomUUID(), name: 'Otra ficticia', type: 'expense', user_id: null }))];
  state.sessions = [owners[0], owners[0], owners[1]].map(user_id => ({ ...base, id: randomUUID(), user_id,
    absolute_expires_at: '2027-01-02T22:53:20.000000Z', revoked_at: null, reauthenticated_at: null }));
  for (const [t, prefix] of [['access_tokens', 'a'], ['refresh_tokens', 'b']])
    state[t] = state.sessions.map((session, n) => ({ created_at, id: randomUUID(), session_id: session.id, user_id: session.user_id,
      token_hash: prefix + String(n).repeat(63), expires_at: '2026-12-04T22:53:20.000000Z', ...(t === 'refresh_tokens' ? { used_at: null } : {}) }));
  const seeds = [
    [owners[0], income, 'income', '50.00', '2026-11-01T15:00:00.123456Z', 'Histórico ficticio'],
    [owners[0], income, 'income', '100.10', '2026-12-01T15:00:00.123456Z', 'Ingreso ficticio'],
    [owners[0], expense, 'expense', '20.05', '2026-12-02T15:00:00.123456Z', '=1+1, "ficticio"\r\nEducación 🌿'],
    [owners[1], income, 'income', '999.00', '2026-12-01T15:00:00.123456Z', 'Exclusivo usuario B ficticio'],
  ];
  state.transactions = seeds.map(([user_id, category_id, type, amount, occurred_at, description]) => ({ ...base, id: randomUUID(),
    user_id, category_id, type, amount, occurred_at, description, category_owner_scope: '00000000-0000-0000-0000-000000000000' }));
  state.idempotency_operations = state.transactions.map(row => {
    const input = { category_id: row.category_id, type: row.type, amount: row.amount, occurred_at: row.occurred_at, description: row.description };
    return { created_at, user_id: row.user_id, operation_id: randomUUID(), request_hash: operationFingerprint('POST', '/v1/transactions', input),
      response_status: 201, response_body: { data: { id: row.id, ...input, created_at, updated_at: created_at } } };
  });
  return { state, checkedAt };
}
test('fixtures exactos ficticios pasan, cambios/ajenos/duplicados/fechas/estado/tokens/historial impiden recuperación', () => {
  const f = fixtures();
  assert.doesNotThrow(() => verify99c578Fixtures(f.state, f.checkedAt));
  const changes = [
    s => { s.users[0].email_normalized = 'foreign@example.test'; },
    s => { s.transactions[0].amount = '50.01'; },
    s => { s.transactions[0].occurred_at = '2026-11-01T15:00:00.123455Z'; },
    s => { s.transactions[0].category_id = randomUUID(); },
    s => { s.profiles[0].user_id = randomUUID(); },
    s => { s.users[0].created_at = '2026-01-01T00:00:00Z'; },
    s => { s.profiles[0].updated_at = '2026-12-03T22:53:21Z'; },
    s => { s.preferences[0].ai_consent = true; },
    s => { s.sessions[0].revoked_at = '2026-12-03T22:53:21Z'; },
    s => { s.refresh_tokens[0].used_at = '2026-12-03T22:53:21Z'; },
    s => { s.access_tokens[0].token_hash = s.refresh_tokens[0].token_hash; },
    s => { s.idempotency_operations[0].response_body.data.amount = '50.01'; },
    s => { s.idempotency_operations[0].request_hash = '0'.repeat(64); },
    s => { s.idempotency_operations[0] = structuredClone(s.idempotency_operations[1]); },
    s => { s.categories[0].user_id = s.users[0].id; },
    s => { s.notifications.push({}); },
  ];
  for (const change of changes) {
    const state = structuredClone(f.state); change(state);
    assert.throws(() => verify99c578Fixtures(state, f.checkedAt));
  }
});
test('open conserva exigencia de vacío y recuperación no migra ni reintenta ni borra en finalizadores', async () => {
  const scope = new ReportsTrialScope({}), calls = [];
  scope.connect = async () => { calls.push('connect'); };
  scope.exclusive = async () => { calls.push('exclusive'); };
  scope.empty = async () => { calls.push('empty'); };
  await scope.open(); assert.deepEqual(calls, ['connect', 'exclusive', 'empty']);
  const source = readFileSync(new URL('../operations/recover-mobile-reports-99c578.mjs', import.meta.url), 'utf8');
  for (const guard of ['FAILED_SCHEMA_HASH_MISMATCH', 'FAILED_SEED_HASH_MISMATCH', 'VALIDATED_STATE_CHANGED_REFUSE_RECOVERY'])
    assert.ok(source.includes(guard));
  assert.ok(source.indexOf('require99c578Recovery(args, platform)') < source.indexOf('await scope.connect()'));
  assert.match(source, /await scope.removeOwn/);
  const finalizers = source.slice(source.indexOf('  } catch (error) {'), source.indexOf('  return report;'));
  assert.doesNotMatch(finalizers, /removeOwn|DROP|DELETE FROM|recover99c578\(/);
  assert.doesNotMatch(source, /scope.migrate|--env-file|fincontrol_dev|import .*recover-mobile-ledger/);
  assert.match(source, /flag: 'wx'/);
});
