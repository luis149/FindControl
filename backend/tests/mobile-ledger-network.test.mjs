import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { requireMobileLedgerAuthorization } from '../operations/verify-mobile-ledger-network.mjs';
import { require5435Recovery } from '../operations/recover-mobile-ledger-5435.mjs';

const runner = readFileSync(new URL('../operations/verify-mobile-ledger-network.mjs', import.meta.url), 'utf8');
const scope = readFileSync(new URL('../operations/mobile-ledger-scope.mjs', import.meta.url), 'utf8');
const recovery = readFileSync(new URL('../operations/recover-mobile-ledger-5435.mjs', import.meta.url), 'utf8');
test('nuevo ensayo móvil exige flag específico único/Windows antes de API, teléfono o credenciales', () => {
  assert.doesNotThrow(() => requireMobileLedgerAuthorization(['--confirm-test-mobile-ledger-https-own-cleanup'], 'win32'));
  for (const args of [[], ['--confirm-test-ledger-commit-own-cleanup'], ['--confirm-test-mobile-ledger-https-own-cleanup', '--force']]) {
    assert.throws(() => requireMobileLedgerAuthorization(args, 'win32'), /EXPLICIT_MOBILE_LEDGER_AUTHORIZATION_REQUIRED/);
  }
  assert.throws(() => requireMobileLedgerAuthorization(['--confirm-test-mobile-ledger-https-own-cleanup'], 'linux'));
  assert.ok(runner.indexOf('requireMobileLedgerAuthorization(args, platform);') < runner.indexOf("await device(['devices'])"));
});
test('ejecutor real no usa .envdev, dobles, TLSbypass ni MainActivity, y conserva servicios/mapeos ajenos', () => {
  assert.doesNotMatch(runner + scope, /loadEnvFile|database: 'fincontrol_dev'|fincontrol_dev_app|rejectUnauthorized|NODE_TLS_REJECT|MainActivity\.class|ledger-fixture\.js/);
  assert.match(runner, /EXISTING_REVERSE_REFUSE_OVERRIDE/);
  assert.match(runner, /HTTPS_PORT_BUSY/);
  assert.match(runner, /hostname: '127\.0\.0\.1', servername: 'localhost'/);
  assert.match(runner, /path: `\/v1\$\{endpoint\}`, ca/);
  assert.match(runner, /app\.listen\(\{ host: '127\.0\.0\.1', port: 3443 \}\)/);
  assert.match(runner, /LedgerNetworkInstrumentedTest/);
});
test('pérdida de respuesta en onSend ocurre tras COMMIT y debe observar replay/IDs/clave/saldos exactos', () => {
  assert.match(runner, /app\.addHook\('onSend'/);
  assert.match(runner, /reply\.raw\.destroy\(\)/);
  assert.match(runner, /lostKey && lostReplay/);
  assert.match(runner, /createdMovements\.size === 4 && deletedMovements\.size === 2 && keys\.size === 8/);
  assert.match(runner, /'80.05', '70.00', '68.99', '100.10'/);
  assert.match(runner, /createdCategories\.size === 2 && deletedCategories\.size === 2/);
  assert.match(runner, /report.same_key_replay_observed = lostReplay/);
  assert.doesNotMatch(runner, /UPDATE fincontrol\.transactions|INSERT INTO fincontrol\.transactions/);
});
test('alcance SQL exige vacío/marcadores/roles/hash y retirada solo con snapshot/inventario/fixtures bajo locks', () => {
  assert.match(scope, /validateTestCredentials/);
  assert.match(scope, /current_database\(\)='fincontrol_test'/);
  assert.match(scope, /NOT\(rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit\)/);
  assert.match(scope, /await this\.exclusive\(\); await this\.empty\(\)/);
  const drop = scope.indexOf("await this.client.query('DROP SCHEMA fincontrol CASCADE')");
  assert.ok(drop > scope.indexOf('LOCK TABLE ${refs.join'));
  assert.ok(drop > scope.indexOf('STATE_CHANGED_REFUSE_CLEANUP'));
  assert.ok(drop > scope.indexOf('OWNER_CHANGED_REFUSE_CLEANUP'));
  assert.match(scope, /await validateFixtures\(\)/);
  assert.doesNotMatch(scope.slice(scope.indexOf('async close()')), /DROP|DELETE FROM/);
  assert.match(runner, /flag: 'wx'/);
});
test('fixture sintético solo por stdin/archivoUUIDprivado y am instrument async no bloquea API Node', () => {
  assert.match(runner, /child\.stdin\.end\(value\)/);
  assert.match(runner, /umask 077; set -C/);
  assert.match(runner, /ledger-network-\$\{id\}\.json/);
  assert.match(runner, /child = spawn\(adb/);
  assert.doesNotMatch(runner, /spawnSync|execSync|--remove-all|pm.*clear|uninstall/);
  assert.match(runner, /private_synthetic_fixture_removed/);
  assert.doesNotMatch(runner.slice(runner.indexOf('} catch (error) {')), /DROP SCHEMA|removeOwn\(validateFixtures\)/);
});
test('recuperación móvil5435 exige flag único/Windows e informe fallido específico', () => {
  assert.doesNotThrow(() => require5435Recovery(['--confirm-own-5435-mobile-recovery'], 'win32'));
  for (const args of [[], ['--confirm-test-mobile-ledger-https-own-cleanup'], ['--confirm-own-5435-mobile-recovery', '--force']]) {
    assert.throws(() => require5435Recovery(args, 'win32'));
  }
  assert.throws(() => require5435Recovery(['--confirm-own-5435-mobile-recovery'], 'linux'));
  assert.match(recovery, /failedId = '5435fa39-8f22-4190-af62-bb807e6dda0c'/);
  assert.match(recovery, /FAILED_REPORT_MISMATCH/);
});
test('recuperación requiere hashes originales y tres movimientos exactos, no adopta snapshot de datos arbitrarios', () => {
  assert.match(recovery, /scope.inventory\(\) === scope.initialInventory/);
  assert.match(recovery, /failed.initial_seed_hash/);
  assert.match(recovery, /'Comida ensayo real'/);
  assert.match(recovery, /'Gasto privado ensayo B'/);
  assert.match(recovery, /'Ingreso ensayo real'/);
  assert.match(recovery, /network-a-\$\{failedId\}/);
  assert.match(recovery, /await scope.removeOwn\(validate\)/);
  assert.doesNotMatch(recovery, /DROP|fincontrol_dev|cleanup-failed/);
});
