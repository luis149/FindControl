// Ensayo manual nativo sin SQL/API/cuenta. Ningún permiso se concede desde ADB.
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function requireNativeReviewAuthorization(args, platform) {
  if (platform !== 'win32' || args.length !== 2 || args[0] !== '--confirm-human-native-alert-review'
    || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(args[1])) throw Error('EXPLICIT_HUMAN_NATIVE_REVIEW_UUID_REQUIRED');
  return args[1];
}
export async function runNativeReview(args = process.argv.slice(2)) {
  const id = requireNativeReviewAuthorization(args, process.platform);
  const root = new URL('../../docs/test-results/', import.meta.url);
  const adb = path.join(homedir(), 'AppData/Local/Android/Sdk/platform-tools/adb.exe');
  const report = { phase: 8, decision: 'DEC-056', id, status: 'EN_PROGRESO',
    native_bridge_real: false, notification_delivery_verified: false, native_dedupe_verified: false,
    denied_permission_verified: false, own_cleanup_verified: false,
    owner_session_accessed: false, postgres_accessed: false, permissions_granted_by_agent: false };
  let output = '', waitingSaved = false;
  const preflight = args_ => {
    const result = spawnSync(adb, args_, { timeout: 10000, maxBuffer: 1024 * 1024, encoding: 'utf8', windowsHide: true });
    if (result.status !== 0) throw Error('ADB_PREFLIGHT_FAILED');
    return result.stdout;
  };
  try {
    if (preflight(['get-state']).trim() !== 'device') throw Error('PHONE_NOT_AUTHORIZED');
    const policy = preflight(['shell', 'dumpsys', 'window', 'policy']);
    if (!policy.includes('interactiveState=INTERACTIVE_STATE_AWAKE') || !/^\s+showing=false/m.test(policy)) throw Error('PHONE_AWAKE_UNLOCKED_REQUIRED');
    if (/ActiveInstrumentation\{|mFinished=false/.test(preflight(['shell', 'dumpsys', 'activity', 'instrumentation']))) throw Error('OTHER_INSTRUMENTATION_ACTIVE');
    const result = await new Promise((resolve, reject) => {
      const child = spawn(adb, ['shell', 'am', 'instrument', '-w', '-r',
        '-e', 'class', 'ec.fincontrol.app.NativeAlertsInstrumentedTest',
        '-e', 'manualNotificationReview', 'true', '-e', 'eventId', id,
        'ec.fincontrol.app.test/androidx.test.runner.AndroidJUnitRunner'],
      { timeout: 750000, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
      const collect = chunk => {
        output += chunk.toString();
        if (output.length > 4 * 1024 * 1024) { child.kill(); return; }
        if (!waitingSaved && output.includes('WAITING_FOR_HUMAN_PERMISSION')) {
          waitingSaved = true;
          writeFileSync(new URL(`phase-08-native-alert-waiting-${id}.json`, root),
            JSON.stringify({ id, status: 'EN_PROGRESO', stage: 'WAITING_FOR_HUMAN_PERMISSION', permission_by_human_only: true }, null, 2) + '\n', { flag: 'wx' });
          console.log('WAITING_FOR_HUMAN_PERMISSION: pulsa Solicitar permiso en la pantalla del teléfono y responde a Android.');
        }
      };
      child.stdout.on('data', collect); child.stderr.on('data', collect);
      child.on('error', reject); child.on('exit', (code, signal) => resolve({ code, signal }));
    });
    report.adb_exit_code = result.code;
    report.adb_signal = result.signal;
    for (const key of ['native_bridge_real', 'notification_delivery_verified', 'native_dedupe_verified',
      'denied_permission_verified', 'own_cleanup_verified', 'initial_permission_granted', 'final_permission_granted']) {
      const found = output.match(new RegExp(`INSTRUMENTATION_RESULT: ${key}=(true|false)`));
      if (found) report[key] = found[1] === 'true';
    }
    report.junit_passed = result.code === 0 && /OK \(1 test\)/.test(output)
      && !/FAILURES!!!|INSTRUMENTATION_FAILED|Process crashed/.test(output);
    if (!report.junit_passed || !report.own_cleanup_verified) throw Error('NATIVE_ALERT_REVIEW_FAILED');
    report.status = 'EN_REVISION';
    report.coverage = report.notification_delivery_verified && report.native_dedupe_verified
      ? 'native_delivery_and_dedupe_verified' : 'permission_denied_only_no_delivery_claim';
  } catch (error) {
    report.status = 'BLOQUEADA';
    report.failure_code = /^[A-Z0-9_]+$/.test(error.message ?? '') ? error.message : 'NATIVE_ALERT_REVIEW_FAILED';
    process.exitCode = 1;
  } finally {
    report.checked_at = new Date().toISOString();
    writeFileSync(new URL(`phase-08-native-alert-${id}.json`, root), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    if (output) writeFileSync(new URL(`phase-08-native-alert-${id}.txt`, root), output, { flag: 'wx' });
    console.log(`Native alerts: ${report.status}; informe phase-08-native-alert-${id}.json.`);
  }
  return report;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await runNativeReview();
