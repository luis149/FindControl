import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { requireLedgerTrialAuthorization } from '../operations/verify-phase07-ledger.mjs';
import { requireEmptyTrialRecovery } from '../operations/recover-phase07-empty-trial.mjs';

const source = readFileSync(new URL('../operations/verify-phase07-ledger.mjs', import.meta.url), 'utf8');
const inspector = readFileSync(new URL('../operations/inspect-phase07-ledger.mjs', import.meta.url), 'utf8');
const recovery = readFileSync(new URL('../operations/recover-phase07-empty-trial.mjs', import.meta.url), 'utf8');
test('ensayo financiero exige flag específico único y Windows antes de descifrar credenciales', () => {
  assert.doesNotThrow(() => requireLedgerTrialAuthorization(['--confirm-test-ledger-commit-own-cleanup'], 'win32'));
  for (const [args, platform] of [[[], 'win32'], [['--confirm-test-auth-commit-cleanup'], 'win32'],
    [['--confirm-test-ledger-commit-own-cleanup', '--force'], 'win32'], [['--confirm-test-ledger-commit-own-cleanup'], 'linux']]) {
    assert.throws(() => requireLedgerTrialAuthorization(args, platform), /EXPLICIT_TEST_LEDGER_AUTHORIZATION_REQUIRED/);
  }
  assert.ok(source.indexOf('requireLedgerTrialAuthorization(args, platform);') < source.indexOf('credentials = JSON.parse'));
});
test('guardias del ensayo: destino fijo, vacío, hashes, roles limitados y conexión exclusiva antes de migración', () => {
  assert.match(source, /validateTestCredentials\(credentials\)/);
  assert.match(source, /approvedMigrationHash = '[0-9a-f]{64}'/);
  assert.match(source, /current_database\(\)='fincontrol_test' AND current_user='fincontrol_test_migrator'/);
  assert.match(source, /NOT\(rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit\)/);
  assert.ok(source.indexOf('await noOtherConnections(); await empty();') < source.indexOf('await runner('));
  assert.doesNotMatch(source, /new pg\.Client\(\{[^}]*user: ['"]postgres['"]/);
  assert.doesNotMatch(source, /verify-phase05-auth\.mjs|cleanup-failed-reset\.mjs|DATABASE_URL|--env-file/);
});
test('retirada dedicada solo tras inventario/fixtures y snapshot bloqueado; catch/finally no borran ni reintentan', () => {
  const drop = source.indexOf("await primary.query('DROP SCHEMA fincontrol CASCADE')");
  const lock = source.indexOf('LOCK TABLE ${refs.join');
  assert.ok(drop > lock && lock > source.indexOf("await ids('users', owners)"));
  assert.ok(source.indexOf('STATE_CHANGED_REFUSE_CLEANUP') < drop);
  assert.ok(source.indexOf('OWNER_CHANGED_REFUSE_CLEANUP') < drop);
  assert.ok(source.indexOf('UNEXPECTED_SCHEMA_REFUSE_CLEANUP') < drop);
  assert.match(source, /failure_preserves_state: true/);
  const failure = source.slice(source.indexOf('} catch (error) {'));
  assert.doesNotMatch(failure, /DROP|DELETE FROM|runLedgerTrial\(args/);
  assert.match(source, /flag: 'wx'/);
  assert.match(source, /await empty\(\);\s+report.own_objects_removed = true/);
});
test('ensayo declara límites de transporte y crea nuevas instancias, no presume HTTPS/Android o reinicio del proceso', () => {
  assert.match(source, /Fastify inject real; sin socket HTTPS ni Android/);
  assert.match(source, /await stopApp\(\); await startApp\(\);/);
  assert.match(source, /eight_simultaneous_same_key_one_row/);
  assert.match(source, /budget_collision_409_full_database_snapshot_unchanged/);
  assert.match(source, /Método interno real del repositorio/);
  assert.doesNotMatch(source, /\.listen\(|LocalMailCapture|fincontrol_dev_app|fincontrol_dev_migrator/);
});
test('comprobación ACL de versiones usa OID sin exigir USAGE de public ni ampliar permisos', () => {
  assert.match(source, /NOT has_table_privilege\(c\.oid,'INSERT,UPDATE,DELETE'\)/);
  assert.match(source, /n\.nspname='public' AND c\.relname='fincontrol_migrations'/);
  assert.doesNotMatch(source, /has_table_privilege\('public\.fincontrol_migrations'/);
  assert.doesNotMatch(source, /GRANT USAGE ON SCHEMA public/);
  assert.match(source, /report.initial_inventory_hash = initialInventory/);
});
test('diagnóstico separado fuerza conexiones SQL de solo lectura y no modifica esquema ni datos', () => {
  assert.match(inspector, /options: '-c default_transaction_read_only=on'/);
  assert.match(inspector, /current_setting\('transaction_read_only'\)='on'/);
  assert.match(inspector, /validateTestCredentials\(credentials\)/);
  assert.doesNotMatch(inspector, /client\.query\(['"`](?:DROP|CREATE|INSERT|DELETE|UPDATE|GRANT|REVOKE)/i);
  assert.doesNotMatch(inspector, /import .*verify-phase07-ledger|await runner\(|unprotectWindowsPayload.*\.env['"]/);
});
test('recuperación b51f6746 exige autorización específica, nunca destino o intento arbitrarios', () => {
  assert.doesNotThrow(() => requireEmptyTrialRecovery(['--confirm-own-b51f6746-empty-recovery'], 'win32'));
  for (const args of [[], ['--confirm-test-ledger-commit-own-cleanup'], ['--confirm-own-b51f6746-empty-recovery', '--force']]) {
    assert.throws(() => requireEmptyTrialRecovery(args, 'win32'), /EXPLICIT_B51F6746_RECOVERY_REQUIRED/);
  }
  assert.throws(() => requireEmptyTrialRecovery(['--confirm-own-b51f6746-empty-recovery'], 'linux'));
  assert.match(recovery, /failedId = 'b51f6746-d8be-4c09-b540-dac3cbe9304e'/);
  assert.match(recovery, /!failed.synthetic_data_committed/);
  assert.doesNotMatch(recovery, /database: 'fincontrol_dev'|cleanup-failed-reset\.mjs/);
});
test('recuperación exige cero datos de usuario y semillas exactas bajo lock antes de DROP; fallo conserva', () => {
  const drop = recovery.indexOf("await client.query('DROP SCHEMA fincontrol CASCADE')");
  for (const guard of ['UNEXPECTED_TABLES_REFUSE_RECOVERY', 'UNRELATED_OBJECTS_REFUSE_RECOVERY',
    'STATE_CHANGED_REFUSE_RECOVERY', 'UNEXPECTED_ROWS_REFUSE_RECOVERY', 'UNEXPECTED_SEEDS_REFUSE_RECOVERY',
    'UNEXPECTED_VERSION_REFUSE_RECOVERY', 'STATE_CHANGED_BEFORE_DROP']) {
    assert.ok(recovery.indexOf(guard) > 0 && recovery.indexOf(guard) < drop);
  }
  assert.ok(recovery.indexOf('LOCK TABLE ${') < drop);
  assert.match(recovery, /table === 'categories' \? 10 : 0/);
  assert.match(recovery, /row.user_id === null && row.active === true/);
  assert.match(recovery, /flag: 'wx'/);
  assert.doesNotMatch(recovery.slice(recovery.indexOf('} catch (error) {')), /DROP|DELETE FROM/);
});
