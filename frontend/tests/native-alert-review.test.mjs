import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { requireNativeReviewAuthorization } from '../operations/verify-native-alert-review.mjs';
const load = path => readFileSync(new URL(path, import.meta.url), 'utf8');
test('ensayo nativo requiere flag humano/UUID/Windows; sin concesión ADB ni backend', () => {
  const id = crypto.randomUUID();
  assert.equal(requireNativeReviewAuthorization(['--confirm-human-native-alert-review', id], 'win32'), id);
  for (const args of [[], [id], ['--confirm-human-native-alert-review', '../escape'], ['--confirm-human-native-alert-review', id, '--force']]) {
    assert.throws(() => requireNativeReviewAuthorization(args, 'win32'));
  }
  assert.throws(() => requireNativeReviewAuthorization(['--confirm-human-native-alert-review', id], 'linux'));
  const source = load('../operations/verify-native-alert-review.mjs');
  assert.doesNotMatch(source, /pm.*grant|pm.*revoke|settings.*put|--env-file|\.env|postgresql:\/\/|reverse/);
  assert.match(source, /WAITING_FOR_HUMAN_PERMISSION/);
  assert.match(source, /permission_denied_only_no_delivery_claim/);
  assert.match(source, /own_cleanup_verified/);
});
test('harness nativo no abre Angular/cuenta; solo assets locales y plugin avisos real', () => {
  const source = load('../android/app/src/debug/java/ec/fincontrol/app/NativeAlertsPreviewActivity.java');
  const html = load('../android/app/src/debug/assets/native-alert-preview/index.html');
  const script = load('../android/app/src/debug/assets/native-alert-preview/review.js');
  assert.match(source, /setServerPath/); assert.match(source, /ASSET_PATH, "native-alert-preview"/);
  assert.match(source, /setPlugins\(new ArrayList<>\(Collections.singletonList\(BudgetAlertsPlugin.class\)\)\)/);
  assert.match(source, /setDomStorageEnabled\(false\)/); assert.match(source, /setWebContentsDebuggingEnabled\(false\)/);
  assert.match(html, /connect-src 'none'/); assert.match(script, /addEventListener\('click'/);
  assert.match(script, /nativePromise\('BudgetAlerts', 'request'/);
  assert.doesNotMatch(script, /fetch\(|localStorage|sessionStorage|access_token|\.click\(/);
});
test('prueba nativa espera al humano y distingue deny/delivery; limpia únicamente UUID nuevos', () => {
  const source = load('../android/app/src/androidTest/java/ec/fincontrol/app/NativeAlertsInstrumentedTest.java');
  assert.match(source, /manualNotificationReview/); assert.match(source, /WAITING_FOR_HUMAN_PERMISSION/);
  assert.match(source, /EXISTING_BUDGET_NOTICES_REFUSE_TEST/);
  assert.match(source, /EVENT_ALREADY_EXISTS_REFUSE_TEST/);
  assert.match(source, /SAME_EVENT_REDELIVERED/); assert.match(source, /NEW_INSTANCE_REDELIVERED_FIRST/);
  assert.match(source, /DENIED_EVENT_RESERVED/); assert.match(source, /own_cleanup_verified/);
  assert.match(source, /editor.remove\(firstKey\)/); assert.match(source, /editor.remove\(secondKey\)/);
  assert.doesNotMatch(source, /editor.clear\(|grantRuntimePermission|revokeRuntimePermission|MainActivity.class|SessionVault|setImportance/);
});
