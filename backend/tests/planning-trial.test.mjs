import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { requirePlanningTrialAuthorization } from '../operations/verify-phase08-planning.mjs';
import { PlanningTrialScope } from '../operations/planning-trial-scope.mjs';

const source = readFileSync(new URL('../operations/verify-phase08-planning.mjs', import.meta.url), 'utf8');
const scopeSource = readFileSync(new URL('../operations/planning-trial-scope.mjs', import.meta.url), 'utf8');
test('fase8:flag exclusivo/Windows antes de conectar o descifrar; sin ejecutores consumados', () => {
  const flag = '--confirm-test-planning-commit-own-cleanup';
  assert.doesNotThrow(() => requirePlanningTrialAuthorization([flag], 'win32'));
  for (const [args, platform] of [[[], 'win32'], [[flag, '--force'], 'win32'], [[flag], 'linux'],
    [['--confirm-test-ledger-commit-own-cleanup'], 'win32']]) assert.throws(() => requirePlanningTrialAuthorization(args, platform));
  assert.ok(source.indexOf('requirePlanningTrialAuthorization(args, platform);') < source.indexOf('await scope.open()'));
  assert.doesNotMatch(source + scopeSource, /import .*verify-phase07|import .*mobile-ledger-scope|recover-|--env-file|DATABASE_URL/);
});
test('fase8:guardias fijas de destino, hashes, roles, vacío y exclusividad antes de migrar', () => {
  assert.match(scopeSource, /validateTestCredentials\(this.credentials\)/);
  assert.match(scopeSource, /current_database\(\)='fincontrol_test' AND current_user='fincontrol_test_migrator'/);
  assert.match(scopeSource, /NOT\(rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit\)/);
  assert.match(scopeSource, /UNREVIEWED_MIGRATION/);
  assert.match(scopeSource, /await this.exclusive\(\); await this.empty\(\)/);
  assert.match(source, /has_table_privilege\(c.oid,'INSERT,UPDATE,DELETE'\)/);
  assert.doesNotMatch(source + scopeSource, /\.listen\(|user: ['"]postgres['"]|GRANT USAGE ON SCHEMA public|fincontrol_dev_app/);
});
test('fase8:concurrencia y persistencia reales planificadas sin afirmar socket/reinicioNode', () => {
  for (const code of ['CONCURRENT_BUDGET_DUPLICATE', 'ENTRY_CONCURRENT_REPLAY_FAILED', 'CONCURRENT_WITHDRAWAL_OVERDREW',
    'RECROSS_DUPLICATED_HISTORY', 'REAL_TRANSACTION_ROLLBACK_FAILED', 'ZONE_NOT_RECONCILED',
    'REASSIGN_COLLISION_CHANGED_SNAPSHOT', 'NEW_INSTANCE_REPLAY_CHANGED', 'GOALS_CHANGED_FINANCIAL_BALANCE']) {
    assert.ok(source.includes(code));
  }
  assert.match(source, /await stopApp\(\); await startApp\(\)/);
  assert.match(source, /Fastify inject real; sin socket HTTPS ni Android/);
  assert.match(source, /await client.query\(text, params\)/);
  assert.match(source, /SYNTHETIC_BEFORE_COMMIT_FAILURE/);
});
function fakeScope({ changed = false, owner = true } = {}) {
  const report = {}, scope = new PlanningTrialScope(report), calls = [];
  scope.seeds = ['seed']; scope.initialInventory = 'inventory';
  scope.exclusive = async () => { calls.push('EXCLUSIVE'); };
  scope.rows = async () => scope.seeds;
  scope.inventory = async () => scope.initialInventory;
  let snapshots = 0;
  scope.snapshot = async () => changed && snapshots++ ? 'changed' : 'snapshot';
  scope.empty = async () => { calls.push('EMPTY_VERIFIED'); };
  scope.client = { query: async sql => { calls.push(sql); return { rows: [{ ok: owner }] }; } };
  return { scope, report, calls };
}
test('fase8:fixtures inválidos detienen retirada antes de BEGIN o DROP (doble)', async () => {
  const { scope, calls, report } = fakeScope();
  await assert.rejects(scope.removeOwn(async () => { throw Error('FIXTURE_MISMATCH'); }), /FIXTURE_MISMATCH/);
  assert.equal(calls.some(sql => /^(BEGIN|DROP)/.test(sql)), false);
  assert.equal(report.own_objects_removed, undefined);
});
test('fase8:snapshot modificado o propietario distinto rechazan DROP bajo lock (doble)', async () => {
  for (const options of [{ changed: true }, { owner: false }]) {
    const { scope, calls, report } = fakeScope(options);
    await assert.rejects(scope.removeOwn(async () => {}), /REFUSE_CLEANUP/);
    assert.ok(calls.some(sql => sql.startsWith('LOCK TABLE')));
    assert.equal(calls.some(sql => sql.startsWith('DROP')), false);
    assert.equal(scope.transaction, true); // close() revierte la transacción, nunca limpia.
    assert.equal(report.own_objects_removed, undefined);
  }
});
test('fase8:retirada propia solo tras dos validaciones/locks y verificación de vacío (doble)', async () => {
  const { scope, report, calls } = fakeScope(); let validations = 0;
  await scope.removeOwn(async () => { validations++; });
  assert.equal(validations, 2);
  assert.ok(calls.indexOf('DROP SCHEMA fincontrol CASCADE') > calls.findIndex(sql => sql.startsWith('LOCK TABLE')));
  assert.ok(calls.indexOf('EMPTY_VERIFIED') > calls.indexOf('COMMIT'));
  assert.equal(report.own_objects_removed, true);
  assert.equal(report.final_test_empty_verified, true);
});
test('fase8:fallo conservaSQL, finalizadores cierran sin limpiar; informe exclusivo sin secretos', () => {
  const failure = source.slice(source.indexOf('  } catch (error) {\n    report.status'));
  assert.doesNotMatch(failure, /DROP|DELETE FROM|removeOwn|runPlanningTrial\(args/);
  assert.match(source, /flag: 'wx'/);
  assert.match(scopeSource, /STATE_CHANGED_REFUSE_CLEANUP/);
  assert.match(source, /HISTORY_CHANGED_REFUSE_CLEANUP/);
  assert.match(source, /AUTH_BASELINE_CHANGED_REFUSE_CLEANUP/);
  assert.match(source, /FINANCIAL_ROWS_REMAIN_REFUSE_CLEANUP/);
  assert.doesNotMatch(source, /console\.log\((?:error|password|issued|emails)/);
});
