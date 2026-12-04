// Señales sin credenciales: notificar plazo real o confirmar retorno humano.
import { readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const [mode, path] = process.argv.slice(2);
if (process.argv.length !== 4 || !['notify', 'confirm-human-return'].includes(mode)
  || !/^storage\/mobile-coordinated-expiry\/[a-f0-9-]{36}\.json$/.test(path ?? '')) throw Error('INVALID_COORDINATION_SCOPE');
const state = () => JSON.parse(readFileSync(path, 'utf8'));
const current = state();
const readyAt = Date.parse(current.ready_at), expiresAt = Date.parse(current.expires_at);
if (!['WAITING_TTL', 'READY_FOR_HUMAN'].includes(current.status) || !Number.isFinite(readyAt)
  || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) throw Error('COORDINATION_NOT_ACTIVE');
if (mode === 'notify') {
  await delay(Math.max(0, readyAt - Date.now()) + 1000);
  const latest = state();
  console.log(JSON.stringify({ action: 'ASK_OWNER_UNLOCK_AND_OPEN_FINCONTROL',
    state: latest.status, coordination: path,
    services_still_expected: latest.status !== 'CLOSED' }));
} else {
  if (Date.now() < readyAt) throw Error('REAL_ACCESS_TTL_NOT_ELAPSED');
  const run = promisify(execFile);
  const adb = 'C:\\Users\\Hp\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe';
  const read = async name => (await run(adb, ['-s', '148027057P015192', 'shell', 'dumpsys', name],
    { timeout: 10000, maxBuffer: 4 * 1024 * 1024 })).stdout;
  if (!(await read('power')).includes('mWakefulness=Awake')
    || !(await read('window')).includes('mDreamingLockscreen=false')) throw Error('HUMAN_UNLOCK_REQUIRED');
  writeFileSync(`${path}.resume`, 'Human confirmed return; no credentials.\n', { flag: 'wx' });
  console.log('HUMAN_RETURN_CONFIRMED');
}
