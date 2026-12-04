// Instrumentación UI sintética: no API/SQL/permisos/ajustes/actividad habitual.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function requirePreviewAuthorization(args, platform) {
  if (platform !== 'win32' || args.length !== 2 || args[0] !== '--confirm-synthetic-ui-review'
    || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(args[1])) throw Error('EXPLICIT_SYNTHETIC_UI_UUID_REQUIRED');
  return args[1];
}
export function runPreview(args = process.argv.slice(2)) {
  const id = requirePreviewAuthorization(args, process.platform);
  const adb = path.join(homedir(), 'AppData/Local/Android/Sdk/platform-tools/adb.exe');
  const report = { phase: 8, decision: 'DEC-055', id, status: 'EN_PROGRESO', api: 'explicit in-memory test double',
    real_android_webview_angular: true, postgres_accessed: false, native_bridge_used: false,
    owner_activity_opened: false, owner_session_accessed: false, notification_permission_requested: false,
    notification_delivery_tested: false };
  let output = '';
  const call = arguments_ => {
    const result = spawnSync(adb, arguments_, { timeout: 10000, maxBuffer: 1024 * 1024, windowsHide: true, encoding: 'utf8' });
    if (result.status !== 0) throw Error('ADB_PREFLIGHT_FAILED');
    return result.stdout;
  };
  try {
    if (call(['get-state']).trim() !== 'device') throw Error('PHONE_NOT_AUTHORIZED');
    const policy = call(['shell', 'dumpsys', 'window', 'policy']);
    if (!policy.includes('interactiveState=INTERACTIVE_STATE_AWAKE') || !/^\s+showing=false/m.test(policy)) throw Error('PHONE_AWAKE_UNLOCKED_REQUIRED');
    if (/ActiveInstrumentation\{|mFinished=false/.test(call(['shell', 'dumpsys', 'activity', 'instrumentation']))) throw Error('OTHER_INSTRUMENTATION_ACTIVE');
    const result = spawnSync(adb, ['shell', 'am', 'instrument', '-w', '-r',
      '-e', 'class', 'ec.fincontrol.app.PlanningPreviewInstrumentedTest',
      '-e', 'captureId', id, 'ec.fincontrol.app.test/androidx.test.runner.AndroidJUnitRunner'],
    { timeout: 210000, maxBuffer: 4 * 1024 * 1024, windowsHide: true, encoding: 'utf8' });
    output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
    report.adb_exit_code = result.status;
    report.passed = result.status === 0 && /OK \(1 test\)/.test(output) && !/FAILURES!!!|INSTRUMENTATION_FAILED|Process crashed/.test(output);
    if (!report.passed) throw Error('ANDROID_SYNTHETIC_UI_CHECK_FAILED');
    report.status = 'EN_REVISION';
  } catch (error) {
    report.status = 'BLOQUEADA';
    report.failure_code = /^[A-Z0-9_]+$/.test(error.message) ? error.message : 'ANDROID_SYNTHETIC_UI_CHECK_FAILED';
    process.exitCode = 1;
  } finally {
    report.checked_at = new Date().toISOString();
    const root = new URL('../../docs/test-results/', import.meta.url);
    writeFileSync(new URL(`phase-08-preview-${id}.json`, root), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    if (output) writeFileSync(new URL(`phase-08-preview-${id}.txt`, root), output, { flag: 'wx' });
    console.log(`Planning Android UI: ${report.status}; informe phase-08-preview-${id}.json`);
  }
  return report;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) runPreview();
