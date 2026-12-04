import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = fileURLToPath(new URL('../.tools/native-crypto-tests/', import.meta.url));
mkdirSync(output, { recursive: true });
for (const [command, args] of [
  ['javac', ['-d', output, 'android/app/src/main/java/ec/fincontrol/app/SessionCipher.java', 'tests/native/SessionCipherCheck.java']],
  ['java', ['-cp', output, 'ec.fincontrol.app.SessionCipherCheck']],
]) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', shell: false });
  if (result.error || result.status !== 0) { process.exitCode = 1; break; }
}
