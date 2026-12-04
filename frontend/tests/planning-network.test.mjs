import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = name => readFileSync(new URL(`../android/app/src/debug/java/ec/fincontrol/app/${name}.java`, import.meta.url), 'utf8');
test('planificación conectada usa Angular y plugins reales con opt-in previo al puente', () => {
  const activity = source('PlanningNetworkActivity');
  assert.match(activity, /if \(!authorized\(\)\) \{ finish\(\); return; \}/);
  assert.match(activity, /BudgetAlertsPlugin\.class, PlanningMemorySessionPlugin\.class, AppPlugin\.class/);
  assert.match(activity, /ASSET_PATH, "public"/);
  assert.match(activity, /uri\.getPort\(\) == 3443/);
  assert.match(activity, /"127\.0\.0\.1"\.equals/);
  assert.match(activity, /setDomStorageEnabled\(false\)/);
  assert.doesNotMatch(activity, /SecureSessionPlugin\.class|MainActivity\.class|setServerUrl|\.proceed\(|setAllowMixedContent\(true\)/);
});
test('almacenamiento de ensayo es un doble RAM explícito sin acceso a sesión habitual', () => {
  const memory = source('PlanningMemorySessionPlugin');
  assert.match(memory, /@CapacitorPlugin\(name = "SecureSession"\)/);
  assert.match(memory, /private String value/);
  assert.match(memory, /handleOnDestroy\(\) \{ value = null; \}/);
  assert.doesNotMatch(memory, /new SessionVault|getSharedPreferences|FileInputStream|KeyStore|localStorage|static String value/);
  const manifest = readFileSync(new URL('../android/app/src/debug/AndroidManifest.xml', import.meta.url), 'utf8');
  assert.match(manifest, /PlanningNetworkActivity" android:exported="false"/);
});
test('instrumentación integra formularios y puente, exige revisión humana y solo retira hashes autorizados', () => {
  const java = readFileSync(new URL('../android/app/src/androidTest/java/ec/fincontrol/app/PlanningNetworkInstrumentedTest.java', import.meta.url), 'utf8');
  assert.match(java, /manualPlanningReview/);
  assert.match(java, /REAL_SESSION_STORE_FORBIDDEN/);
  assert.match(java, /WAITING_FOR_HUMAN_PLANNING_REVIEW/);
  assert.match(java, /HUMAN_FINISH_REQUIRED/);
  assert.match(java, /OWN_EVENT_ALREADY_DELIVERED/);
  assert.match(java, /allowedKeys\.containsAll\(newKeys\)/);
  assert.match(java, /baseline, preferences\.getAll\(\)/);
  assert.match(java, /editor\.remove\(key\)/);
  assert.doesNotMatch(java, /editor\.clear\(|grantRuntimePermission|revokeRuntimePermission|MainActivity\.class/);
});
