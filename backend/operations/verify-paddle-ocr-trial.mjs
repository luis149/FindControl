// Solo ensayo DEC-107: no API/SQL/cuentas ni integración de producción.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseOcrText } from '../dist/modules/receipts/ocr-values.js';

if (process.argv.slice(2).join(' ') !== '--confirm-fixed-local-trial') throw Error('EXPLICIT_TRIAL_FLAG_REQUIRED');
const id = randomUUID();
const python = fileURLToPath(new URL('../storage/paddle-ocr-trial/venv/Scripts/python.exe', import.meta.url));
const child = spawn(python, ['-I', '-X', 'utf8', fileURLToPath(new URL('./paddle-ocr-trial.py', import.meta.url)),
  '--confirm-fixed-local-trial'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
let stdout = '', stderrBytes = 0, timedOut = false;
const deadline = setTimeout(() => { timedOut = true; child.kill(); }, 180_000);
child.stdout.on('data', data => {
  stdout += data.toString('utf8');
  if (Buffer.byteLength(stdout) > 512 * 1024) child.kill();
});
child.stderr.on('data', data => { stderrBytes += data.length; }); // No texto OCR/log a disco.
const result = await new Promise(resolve => {
  child.on('error', () => resolve({ error: 'TRIAL_CHILD_START_FAILED' }));
  child.on('close', code => resolve({ code }));
});
clearTimeout(deadline);
let report;
try {
  if (timedOut) throw Error('TRIAL_DIAGNOSTIC_TIMEOUT');
  const line = stdout.split(/\r?\n/).findLast(item => item.startsWith('FINCONTROL_TRIAL_RESULT='));
  if (!line) throw Error('TRIAL_RESULT_MISSING');
  const data = JSON.parse(line.slice('FINCONTROL_TRIAL_RESULT='.length));
  const rows = data.rows.map(({ rawText, groupedText, ...row }) => {
    for (const text of [rawText, groupedText]) if (typeof text !== 'string' || Buffer.byteLength(text) > 32768) throw Error('TRIAL_TEXT_INVALID');
    return { ...row, directCandidates: parseOcrText(rawText).candidates,
      geometricCandidates: parseOcrText(groupedText).candidates,
      signals: { merchantExact: /\bTIENDA\s+ALFA\b/iu.test(rawText),
        dateExact: rawText.includes(row.name.startsWith('handwritten') ? '2026-12-07' : '2026-12-04'),
        amountExact: /20[.,]05/u.test(rawText) } };
  });
  delete data.rows;
  report = { id, decision: 'DEC-107', ...data, rows, childExitCode: result.code, stderrBytes,
    realOcr: true, api: false, sql: false, productionChanged: false,
    lockSha256: createHash('sha256').update(readFileSync(new URL('./paddle-ocr-trial.lock', import.meta.url))).digest('hex') };
} catch (error) {
  report = { id, decision: 'DEC-107', status: 'failed',
    error: error instanceof Error ? error.message : 'TRIAL_FAILED', rawTextSaved: false };
}
stdout = '';
writeFileSync(new URL(`../../docs/test-results/phase-10-paddle-trial-${id}.json`, import.meta.url),
  JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(report));
if (report.status !== 'completed') process.exitCode = 1;
