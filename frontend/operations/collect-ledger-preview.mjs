// Solo extrae cuatro capturas sintéticas de un UUID de este ensayo.
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const id = process.argv[2];
if (process.argv.length !== 3 || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id ?? '')) throw Error('CAPTURE_UUID_REQUIRED');
const adb = path.join(homedir(), 'AppData/Local/Android/Sdk/platform-tools/adb.exe');
const directory = fileURLToPath(new URL(`../../docs/test-results/phase-07-mobile-ledger-${id}/`, import.meta.url));
mkdirSync(directory); // Exclusivo, no sobrescribe evidencia previa.
const files = ['empty.png', 'form.png', 'list.png', 'categories.png'];
const phoneDirectory = `files/ledger-preview-${id}`;
for (const name of files) {
  const result = spawnSync(adb, ['exec-out', 'run-as', 'ec.fincontrol.app', 'cat', `${phoneDirectory}/${name}`],
    { timeout: 10000, maxBuffer: 8 * 1024 * 1024, windowsHide: true });
  if (result.status !== 0 || !result.stdout.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw Error('SYNTHETIC_CAPTURE_READ_FAILED');
  writeFileSync(path.join(directory, name), result.stdout, { flag: 'wx' });
}
// Solo retirar copias de esos cuatro archivos propios tras guardarlas todas.
const removed = spawnSync(adb, ['shell', 'run-as', 'ec.fincontrol.app', 'rm', ...files.map(name => `${phoneDirectory}/${name}`)],
  { timeout: 10000, windowsHide: true });
if (removed.status !== 0) throw Error('OWN_CAPTURE_REMOVAL_FAILED');
const empty = spawnSync(adb, ['shell', 'run-as', 'ec.fincontrol.app', 'rmdir', phoneDirectory], { timeout: 10000, windowsHide: true });
if (empty.status !== 0) throw Error('OWN_CAPTURE_DIRECTORY_NOT_EMPTY');
console.log(`4 capturas WebView sintético guardadas en docs/test-results/phase-07-mobile-ledger-${id}/; copias propias retiradas del teléfono.`);
