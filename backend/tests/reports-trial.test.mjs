import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { requireReportsTrialAuthorization, parseQuotedCsv, verifyBulkRows } from '../operations/verify-phase09-reports.mjs';
import { ReportsTrialScope } from '../operations/reports-trial-scope.mjs';
import { transactionsCsvHeader, movementCsvLine } from '../dist/modules/reports/csv.js';
const source = readFileSync(new URL('../operations/verify-phase09-reports.mjs', import.meta.url), 'utf8');
const scopeSource = readFileSync(new URL('../operations/reports-trial-scope.mjs', import.meta.url), 'utf8');
test('fase9: flag exclusivo y Windows antes de credenciales/conexión; sin runners consumados ni móvil', () => {
  const flag = '--confirm-test-reports-commit-own-cleanup';
  assert.doesNotThrow(() => requireReportsTrialAuthorization([flag], 'win32'));
  for (const [args, platform] of [[[], 'win32'], [[flag, '--force'], 'win32'], [[flag], 'linux'],
    [['--confirm-test-planning-commit-own-cleanup'], 'win32']]) assert.throws(() => requireReportsTrialAuthorization(args, platform));
  assert.ok(source.indexOf('requireReportsTrialAuthorization(args, platform);') < source.indexOf('await scope.open()'));
  assert.doesNotMatch(source + scopeSource, /import .*verify-phase0[78]|import .*planning-trial-scope|recover-|--env-file|DATABASE_URL|\.listen\(|adb\.exe/);
});
test('fase9: destino fijo, hashescore/grants, roles mínimos/exclusividad/vacío y sin permiso a DEV', () => {
  assert.match(scopeSource, /validateTestCredentials\(this.credentials\)/);
  assert.match(scopeSource, /UNREVIEWED_GRANTS/); assert.match(scopeSource, /UNREVIEWED_MIGRATION/);
  assert.match(scopeSource, /current_database\(\)='fincontrol_test' AND current_user='fincontrol_test_migrator'/);
  assert.match(scopeSource, /NOT\(rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit\)/);
  assert.match(scopeSource, /await this.exclusive\(\); await this.empty\(\)/);
  assert.match(source, /has_table_privilege\(c.oid,'INSERT,UPDATE,DELETE'\)/);
  assert.doesNotMatch(source + scopeSource, /user: ['"]postgres['"]|GRANT USAGE ON SCHEMA public|fincontrol_dev_app/);
});
test('lector del CSV conserva comas/comillas/CRLF y nunca evalúa fórmulas; no es hoja real', () => {
  const row = { id: '12345678-1234-1234-1234-123456789abc', occurred_at: '2026-12-01T05:00:00.123456Z',
    type: 'expense', amount: '20.05', category_name: '=SUM(A1:A2)', description: ' \t=SUM(A1:A2),"ficticio"\r\nlínea %_' };
  const parsed = parseQuotedCsv(transactionsCsvHeader + movementCsvLine(row));
  assert.equal(parsed.length, 2); assert.equal(parsed[1][3], "'=SUM(A1:A2)");
  assert.equal(parsed[1][4], `'${row.description}`);
  assert.throws(() => parseQuotedCsv('"sin cerrar'), /CSV_MALFORMED/);
  assert.throws(() => parseQuotedCsv('"a","b"\r\n'), /CSV_COLUMN_COUNT/);
});
test('volumen: comparación de filas completas detecta cambios/extra/faltantes y no adopta otro fixture', () => {
  assert.doesNotThrow(() => verifyBulkRows(['B', 'A'], ['A', 'B']));
  for (const [actual, expected] of [[['A'], ['B']], [['A', 'B'], ['A']], [['A'], ['A', 'B']], [[], []]]) {
    assert.throws(() => verifyBulkRows(actual, expected));
  }
  assert.match(source, /verifyBulkRows\(current.rows.map/);
  assert.match(source, /WHERE id=ANY\(\$1::uuid\[\]\) AND user_id=\$2 AND category_id=\$3/);
  assert.match(source, /RETURNING row_to_json\(t\)::text AS row/);
});
function fakeScope({ changed = false, owner = true } = {}) {
  const report = {}, scope = new ReportsTrialScope(report), calls = [];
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
test('fase9: fixtures inválidos o snapshot/propietario modificado impiden DROP (dobles)', async () => {
  const refused = fakeScope();
  await assert.rejects(refused.scope.removeOwn(async () => { throw Error('FIXTURE_MISMATCH'); }), /FIXTURE_MISMATCH/);
  assert.equal(refused.calls.some(sql => /^(BEGIN|DROP)/.test(sql)), false);
  for (const options of [{ changed: true }, { owner: false }]) {
    const f = fakeScope(options);
    await assert.rejects(f.scope.removeOwn(async () => {}), /REFUSE_CLEANUP/);
    assert.ok(f.calls.some(sql => sql.startsWith('LOCK TABLE')));
    assert.equal(f.calls.some(sql => sql.startsWith('DROP')), false);
    assert.equal(f.report.own_objects_removed, undefined);
  }
});
test('fase9: retirada propia valida dos veces bajo locks y verifica vacío final (doble)', async () => {
  const f = fakeScope(); let validations = 0;
  await f.scope.removeOwn(async () => { validations++; });
  assert.equal(validations, 2);
  assert.ok(f.calls.indexOf('DROP SCHEMA fincontrol CASCADE') > f.calls.findIndex(sql => sql.startsWith('LOCK TABLE')));
  assert.ok(f.calls.indexOf('EMPTY_VERIFIED') > f.calls.indexOf('COMMIT'));
  assert.equal(f.report.own_objects_removed, true); assert.equal(f.report.final_test_empty_verified, true);
});
test('fase9: fallos conservan SQL; informes exclusivos/sinsecretos y cobertura móvil diferida', () => {
  const failure = source.slice(source.indexOf('  } catch (error) {\n    report.status'));
  assert.doesNotMatch(failure, /DROP|DELETE FROM|removeOwn|runReportsTrial\(args/);
  assert.match(source, /flag: 'wx'/); assert.match(source, /mobile_tests_deferred: true/);
  assert.match(source, /AUTH_BASELINE_CHANGED_REFUSE_CLEANUP/);
  assert.match(source, /HISTORY_CHANGED_REFUSE_CLEANUP/);
  assert.match(source, /FINANCIAL_ROWS_REMAIN_REFUSE_CLEANUP/);
  assert.match(source, /CSV_FORMULA_OR_ESCAPING_FAILED/);
  assert.match(source, /DST_23_HOUR_CIVIL_DAY_FAILED/);
  assert.match(source, /EXACT_5000_EXPORT_IDS_MISMATCH/);
  assert.match(source, /await stopApp\(\); await startApp\(\)/);
  assert.doesNotMatch(source, /console\.log\((?:error|password|issued|emails)/);
});
