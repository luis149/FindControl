// Extracción acotada solo del paquete QA/UUID; no screenshots globales ni datos del paquete habitual.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function requireReportsReviewId(args) {
  if (args.length !== 2 || args[0] !== '--confirm-collect-synthetic-reports'
    || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(args[1])) throw Error('REPORTS_REVIEW_UUID_REQUIRED');
  return args[1];
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const id = requireReportsReviewId(process.argv.slice(2));
  const adb = path.join(process.env.ANDROID_HOME ?? path.join(homedir(), 'AppData/Local/Android/Sdk'), 'platform-tools/adb.exe');
  const destination = new URL(`../../docs/test-results/phase-09-reports-review-${id}/`, import.meta.url);
  const run = args => {
    const result = spawnSync(adb, args, { encoding: null, maxBuffer: 8 * 1024 * 1024, timeout: 15000 });
    if (result.error || result.status !== 0) throw Error('REPORTS_REVIEW_EXTRACTION_FAILED');
    return result.stdout;
  };
  if (run(['get-state']).toString().trim() !== 'device') throw Error('ONE_AUTHORIZED_DEVICE_REQUIRED');
  const directory = `files/reports-review-${id}`;
  const reportBytes = run(['exec-out', 'run-as', 'ec.fincontrol.app.reportsreview', 'cat', `${directory}/result.json`]);
  if (reportBytes.length > 16384) throw Error('REPORT_TOO_LARGE');
  const report = JSON.parse(reportBytes.toString('utf8'));
  if (report.id !== id || report.api_transport !== 'synthetic_double' || report.native_csv_plugin !== 'real'
    || report.owner_account_accessed !== false || report.database_accessed !== false) throw Error('UNEXPECTED_REPORT');
  // Directorio exclusivo nuevo, no sobrescribir evidencia anterior.
  mkdirSync(destination);
  writeFileSync(new URL('result.json', destination), reportBytes, { flag: 'wx' });
  for (const name of ['dashboard', 'empty', 'summary']) {
    const bytes = run(['exec-out', 'run-as', 'ec.fincontrol.app.reportsreview', 'cat', `${directory}/${name}.png`]);
    if (bytes.length < 100 || bytes.length > 6 * 1024 * 1024
      || bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw Error('INVALID_PNG');
    writeFileSync(new URL(`${name}.png`, destination), bytes, { flag: 'wx' });
  }
  console.log(`Evidencia extraída para UUID ${id}; estado ${report.status}. No se eliminó ningún archivo del teléfono.`);
}
