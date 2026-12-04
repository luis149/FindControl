import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { requireReceiptReviewAndroid, validateReceiptReviewResult } from '../operations/verify-receipt-review-android.mjs';
import { receiptReviewChecks, receiptReviewPackage } from '../operations/receipt-review-contract.mjs';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
test('APK de comprobantes aislado sin red/bridge/MainActivity ni proveedores', () => {
  const manifest = read('../android/app/src/receiptReview/AndroidManifest.xml');
  const java = read('../android/app/src/receiptReview/java/ec/fincontrol/app/ReceiptReviewActivity.java');
  const gradle = read('../android/app/build.gradle');
  assert.match(gradle, /applicationIdSuffix "\.receiptreview"/);
  for (const name of ['INTERNET', 'MainActivity', 'CsvExportProvider', 'androidx.core.content.FileProvider'])
    assert.ok(manifest.includes(name));
  assert.match(manifest, /INTERNET" tools:node="remove"/);
  assert.match(java, /setDomStorageEnabled\(false\)/); assert.match(java, /setAllowFileAccess\(false\)/);
  assert.match(java, /connect-src 'none'/); assert.match(java, /StandardOpenOption.CREATE_NEW/);
  assert.match(java, /review-trial/); assert.match(java, /synthetic-only/);
  assert.doesNotMatch(java, /extends BridgeActivity|addJavascriptInterface\s*\(|registerPlugin\s*\(|SessionVault\.|requestPermissions\s*\(|onReceivedSslError/);
});
test('ejecutor exige opt-in exacto y no acepta resultado parcial, otro APK, OCR real ni un JUnit ficticio', () => {
  requireReceiptReviewAndroid(['--confirm-synthetic-receipt-review-android'], 'win32');
  for (const [args, platform] of [[[], 'win32'], [['--force'], 'win32'], [['--confirm-synthetic-receipt-review-android'], 'linux']])
    assert.throws(() => requireReceiptReviewAndroid(args, platform));
  const valid = { id: 'synthetic-id', phase: 10, decision: 'DEC-072', package: receiptReviewPackage,
    status: 'EN_REVISION', synthetic_only: true, real_webview: true, real_ocr: false, api_used: false,
    financial_operations: false, junit_executed: false, ocr_adapter: 'explicit_synthetic_double',
    source_manifest_sha256: 'a'.repeat(64), elapsed_ms: 15000, checks: Object.fromEntries(receiptReviewChecks.map(name => [name, true])) };
  validateReceiptReviewResult(valid, valid.id, valid.source_manifest_sha256);
  for (const patch of [{ real_ocr: true }, { junit_executed: true }, { elapsed_ms: 1 }, { checks: {} },
    { package: 'ec.fincontrol.app' }, { source_manifest_sha256: 'b'.repeat(64) },
    { checks: { ...valid.checks, [receiptReviewChecks[0]]: false } }])
    assert.throws(() => validateReceiptReviewResult({ ...valid, ...patch }, valid.id, valid.source_manifest_sha256));
  const runner = read('../operations/verify-receipt-review-android.mjs');
  assert.match(runner, /INSTALLED_QA_APK_MISMATCH/); assert.match(runner, /RECEIPT_SOURCE_CHANGED/);
  assert.match(runner, /flag: 'wx'/); assert.match(runner, /'force-stop', receiptReviewPackage/);
  assert.doesNotMatch(runner, /--env-file|pm.*grant|pm.*clear|fincontrol_test|\.env|test:mobile:reports|reverse.*tcp/);
});
test('ensayo WebView importa núcleo real y mantiene dobles/timeout reales explícitos, sin eval/fetch/persistencia', () => {
  const script = read('../android/app/src/receiptReview/assets/receipt-review/checks.js');
  const prepare = read('../operations/prepare-receipt-review.mjs');
  assert.match(script, /from '\.\/core\/receipt-review.js'/); assert.match(script, /explicit|DOBLE/);
  assert.match(script, /performance.now\(\) - started >= 14000/);
  assert.match(script, /'TIMEOUT'/); assert.match(script, /flow.clear\(\)/);
  assert.match(prepare, /UNREVIEWED_RECEIPT_IMPORT/); assert.match(prepare, /manifest.sources/);
  assert.doesNotMatch(script, /\beval\s*\(|new Function|window.fetch\s*=|localStorage|sessionStorage|indexedDB|innerHTML|setTimeout\s*=/);
});
