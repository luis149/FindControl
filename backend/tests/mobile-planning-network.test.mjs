import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { requireMobilePlanningAuthorization, requireNoActiveInstrumentation } from '../operations/verify-mobile-planning-network.mjs';

test('ensayo móvil8 exige consentimiento exacto/Windows sin ejecutar ensayo53 ni desarrollo', () => {
  requireMobilePlanningAuthorization(['--confirm-test-mobile-planning-human-own-cleanup'], 'win32');
  for (const args of [[], ['--force'], ['--confirm-test-mobile-planning-human-own-cleanup', '--force']]) {
    assert.throws(() => requireMobilePlanningAuthorization(args, 'win32'));
  }
  assert.throws(() => requireMobilePlanningAuthorization(['--confirm-test-mobile-planning-human-own-cleanup'], 'linux'));
  const source = readFileSync(new URL('../operations/verify-mobile-planning-network.mjs', import.meta.url), 'utf8');
  assert.match(source, /PlanningTrialScope/);
  const forbidden = /import.*verify-phase08-planning|import.*mobile-ledger-scope|--env-file|readFileSync\(.*['"]\.env['"]|\btcpip\b|\bpm\s+grant\b|['"]pm['"]\s*,\s*['"]grant['"]/;
  assert.match("adb shell pm grant ec.fincontrol.app permission", forbidden);
  assert.match("['shell', 'pm', 'grant', 'ec.fincontrol.app']", forbidden);
  assert.doesNotMatch(source, forbidden);
  assert.match(source, /EXACTLY_ONE_AUTHORIZED_DEVICE_REQUIRED/);
  assert.match(source, /EXISTING_REVERSE_REFUSE_OVERRIDE/);
  assert.match(source, /'--no-rebind'/);
  assert.match(source, /host: '127.0.0.1'/);
});
test('ensayo móvil8 conserva SQL tras fallo y verifica fixtures/historial/propiedad antes de retirar', () => {
  const source = readFileSync(new URL('../operations/verify-mobile-planning-network.mjs', import.meta.url), 'utf8');
  assert.match(source, /await scope\.removeOwn\(validateFixtures\)/);
  assert.match(source, /FINAL_FIXTURES_CHANGED_REFUSE_CLEANUP/);
  assert.match(source, /FOREIGN_OWNER_REFUSE_CLEANUP/);
  assert.match(source, /UNEXPECTED_HISTORY_REFUSE_CLEANUP/);
  assert.match(source, /UNEXPECTED_TOKENS_REFUSE_CLEANUP/);
  assert.match(source, /ACTUAL_SAME_KEY_REPLAY_NOT_OBSERVED/);
  assert.match(source, /reply\.getHeaders\(\)/); // Conservar CORS al cortar cuerpo después de COMMIT.
  assert.match(source, /GOALS_ALTERED_FINANCIAL_BALANCE/);
  assert.match(source, /WAITING_FOR_HUMAN_PLANNING_REVIEW/);
  const cleanup = source.slice(source.indexOf('} finally {'));
  assert.doesNotMatch(cleanup, /scope\.removeOwn|DROP SCHEMA|DROP TABLE/);
});
test('preflight de instrumentación usa dumpsys activity válido y falla cerrado ante salida desconocida', () => {
  requireNoActiveInstrumentation('ACTIVITY MANAGER ACTIVITIES (dumpsys activity activities)\nActivityRecord{fixture} mFinished=false');
  assert.throws(() => requireNoActiveInstrumentation(
    'ACTIVITY MANAGER INSTRUMENTATION\nInstrumentation #0: ActiveInstrumentation{fixture} mFinished=false'), /OTHER_INSTRUMENTATION_ACTIVE/);
  for (const value of ['', null, 'Unknown command: instrumentation\nBad activity command',
    'ACTIVITY MANAGER\nUnknown command: instrumentation']) {
    assert.throws(() => requireNoActiveInstrumentation(value), /INVALID_ACTIVITY_DIAGNOSTIC/);
  }
  const source = readFileSync(new URL('../operations/verify-mobile-planning-network.mjs', import.meta.url), 'utf8');
  assert.match(source, /requireNoActiveInstrumentation\(await device\(\['shell', 'dumpsys', 'activity'\]\)\)/);
  assert.doesNotMatch(source, /\['shell', 'dumpsys', 'activity', 'instrumentation'\]/);
});
