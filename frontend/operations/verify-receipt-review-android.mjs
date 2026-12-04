// Ensayo local WebView, sin OCR/API/SQL. Instalar/verificar APK es un paso previo separado.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { receiptReviewChecks, receiptReviewPackage } from './receipt-review-contract.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const root = new URL('../../', import.meta.url);
export function requireReceiptReviewAndroid(args, platform) {
  if (platform !== 'win32' || args.length !== 1 || args[0] !== '--confirm-synthetic-receipt-review-android')
    throw Error('EXPLICIT_SYNTHETIC_RECEIPT_ANDROID_REQUIRED');
}
export function validateReceiptReviewResult(value, id, manifestHash) {
  if (value?.id !== id || value.phase !== 10 || value.decision !== 'DEC-072'
    || value.package !== receiptReviewPackage || value.status !== 'EN_REVISION'
    || value.synthetic_only !== true || value.real_webview !== true || value.real_ocr !== false || value.api_used !== false
    || value.financial_operations !== false || value.junit_executed !== false || value.ocr_adapter !== 'explicit_synthetic_double'
    || value.source_manifest_sha256 !== manifestHash
    || !Number.isInteger(value.elapsed_ms) || value.elapsed_ms < 14000 || value.elapsed_ms > 60000
    || Object.keys(value.checks ?? {}).sort().join(',') !== [...receiptReviewChecks].sort().join(',')
    || !receiptReviewChecks.every(key => value.checks[key] === true)) throw Error('INCOMPLETE_LOCAL_WEBVIEW_RESULT');
}
export async function runReceiptReviewAndroid(args = process.argv.slice(2), platform = process.platform) {
  const id = randomUUID(), report = { id, phase: 10, decision: 'DEC-072', status: 'EN_PROGRESO', stage: 'preflight',
    synthetic_only: true, real_ocr: false, api_used: false, sql_used: false, owner_account_accessed: false,
    junit_executed: false, package: receiptReviewPackage };
  const run = promisify(execFile), adb = path.join(homedir(), 'AppData/Local/Android/Sdk/platform-tools/adb.exe');
  let serial, launched = false;
  async function device(args_) {
    return (await run(adb, [...(serial ? ['-s', serial] : []), ...args_],
      { timeout: 10000, windowsHide: true, maxBuffer: 8 * 1024 * 1024 })).stdout;
  }
  function check(value, code) { if (!value) throw Error(code); }
  try {
    requireReceiptReviewAndroid(args, platform);
    const manifestBytes = readFileSync(new URL('frontend/.tools/receipt-review-assets/receipt-review/manifest.json', root));
    const manifest = JSON.parse(manifestBytes);
    const sources = ['receipt-review.ts', 'ledger.ts', 'planning.ts', 'api-client.ts', 'api-failure.ts', 'csv-export.ts'];
    check(manifest.format === 'FINCONTROL_RECEIPT_ASSETS_V1' && manifest.synthetic_only === true && manifest.ocr_engine === false
      && JSON.stringify(manifest.checks) === JSON.stringify(receiptReviewChecks)
      && Object.keys(manifest.sources ?? {}).sort().join(',') === sources.sort().join(',')
      && Object.values(manifest.sources).every(hash => /^[0-9a-f]{64}$/.test(hash)), 'INVALID_LOCAL_ASSET_MANIFEST');
    for (const [name, hash] of Object.entries(manifest.sources))
      check(digest(readFileSync(new URL(`frontend/src/app/core/${name}`, root))) === hash, 'RECEIPT_SOURCE_CHANGED');
    report.source_manifest_sha256 = digest(manifestBytes);
    const apk = readFileSync(new URL('frontend/android/app/build/outputs/apk/receiptReview/app-receiptReview.apk', root));
    report.apk_sha256 = digest(apk);
    const devices = (await device(['devices'])).split(/\r?\n/).map(line => line.match(/^(\S+)\s+device$/)?.[1]).filter(Boolean);
    check(devices.length === 1 && devices[0] === '148027057P015192', 'ONE_AUTHORIZED_PHONE_REQUIRED'); serial = devices[0];
    const policy = await device(['shell', 'dumpsys', 'window', 'policy']);
    check(policy.includes('interactiveState=INTERACTIVE_STATE_AWAKE') && /\bshowing=false/.test(policy), 'PHONE_AWAKE_UNLOCKED_REQUIRED');
    const activity = await device(['shell', 'dumpsys', 'activity']);
    check(/^ACTIVITY MANAGER\b/m.test(activity) && !/ActiveInstrumentation\{/.test(activity), 'OTHER_INSTRUMENTATION_REFUSED');
    const packageInfo = await device(['shell', 'dumpsys', 'package', receiptReviewPackage]);
    check(!/android.permission.(INTERNET|CAMERA|READ_MEDIA_IMAGES|READ_EXTERNAL_STORAGE)/.test(packageInfo), 'UNEXPECTED_QA_PERMISSION');
    const installed = (await device(['shell', 'pm', 'path', receiptReviewPackage])).trim();
    const installedPath = installed.match(/^package:(\/data\/app\/[A-Za-z0-9_~+=./-]+\/base\.apk)$/)?.[1];
    check(installedPath, 'ISOLATED_QA_APK_REQUIRED');
    const installedHash = (await device(['shell', 'sha256sum', installedPath])).match(/^[0-9a-f]{64}/)?.[0];
    check(installedHash === report.apk_sha256, 'INSTALLED_QA_APK_MISMATCH');
    const name = `receipt-review-${id}.json`;
    await device(['shell', `run-as ${receiptReviewPackage} sh -c 'test ! -e files/${name} && test ! -e files/${name}.ready'`]);
    report.stage = 'webview';
    const launch = await device(['shell', 'am', 'start', '-W', '-n', `${receiptReviewPackage}/ec.fincontrol.app.ReceiptReviewActivity`,
      '--ez', 'synthetic-only', 'true', '--es', 'review-trial', id]);
    check(/Status: ok/.test(launch), 'ISOLATED_ACTIVITY_START_FAILED'); launched = true;
    // Espera acotada del ensayo en el dispositivo; no consulta jobs del harness.
    let native;
    for (let attempt = 0; attempt < 80; attempt++) {
      const exists = await device(['shell', `run-as ${receiptReviewPackage} sh -c 'if test -f files/${name}.ready; then echo READY; fi'`]);
      if (exists.trim() === 'READY') {
        const text = await device(['exec-out', 'run-as', receiptReviewPackage, 'cat', `files/${name}`]);
        check(Buffer.byteLength(text) <= 8192, 'LOCAL_RESULT_TOO_LARGE');
        native = JSON.parse(text); break;
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    check(native, 'LOCAL_WEBVIEW_RESULT_TIMEOUT');
    report.device_result = native;
    validateReceiptReviewResult(native, id, report.source_manifest_sha256);
    report.status = 'EN_REVISION'; report.stage = 'completed';
  } catch (error) {
    report.status = 'BLOQUEADA';
    report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'LOCAL_RECEIPT_ANDROID_FAILED';
    process.exitCode = 1;
  } finally {
    if (launched) await device(['shell', 'am', 'force-stop', receiptReviewPackage])
      .then(() => { report.isolated_package_stopped = true; }).catch(() => { report.isolated_package_stop_failed = true; });
    report.checked_at = new Date().toISOString();
    const name = `phase-10-local-android-${id}.json`;
    writeFileSync(new URL(`docs/test-results/${name}`, root), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    console.log(`Prueba local de comprobantes: ${report.status}; ${name}. No OCR/API/SQL ni reintento automático.`);
  }
  return report;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await runReceiptReviewAndroid();
