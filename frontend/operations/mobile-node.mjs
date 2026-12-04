import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  verifyPortableNode, portableNode, portableNpm, frontendDirectory, mobileEnvironment,
} from './mobile-toolchain.mjs';

export function mobileCommand(args) {
  const [command, ...rest] = args;
  if (command === 'node') return { executable: portableNode, args: rest };
  if (command === 'npm') return { executable: portableNode, args: [portableNpm, ...rest] };
  throw Error('Uso: node operations/mobile-node.mjs node|npm <argumentos>');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    verifyPortableNode();
    const command = mobileCommand(process.argv.slice(2));
    const child = spawn(command.executable, command.args, {
      cwd: frontendDirectory, env: mobileEnvironment(), stdio: 'inherit', shell: false,
    });
    child.on('error', () => { console.error('No se pudo iniciar la herramienta móvil.'); process.exitCode = 1; });
    child.on('exit', (code, signal) => { process.exitCode = code ?? (signal ? 1 : 0); });
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'MOBILE_TOOLCHAIN_FAILED');
    process.exitCode = 1;
  }
}
