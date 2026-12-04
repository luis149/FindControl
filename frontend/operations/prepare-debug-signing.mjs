// SOLO firma APK de depuración: no es la clave AndroidKeyStore de la sesión.
// Contraseñas estándar públicas Android; jamás usar este certificado para producción.
import { existsSync, mkdirSync, openSync, closeSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { toolsDirectory } from './mobile-toolchain.mjs';

if (process.argv.length !== 2) throw Error('NO_ARGUMENTS_ALLOWED');
mkdirSync(toolsDirectory, { recursive: true });
const destination = path.join(toolsDirectory, 'android-debug.keystore');
if (existsSync(destination)) {
  console.log('Firma debug local existente conservada, sin sobrescritura.');
} else {
  // No rehacer automáticamente una generación fallida o incompleta.
  closeSync(openSync(path.join(toolsDirectory, 'android-debug-signing.lock'), 'wx'));
  const result = spawnSync('keytool', [
    '-genkeypair', '-noprompt', '-keystore', destination, '-storetype', 'PKCS12',
    '-alias', 'androiddebugkey', '-storepass', 'android', '-keypass', 'android',
    '-keyalg', 'RSA', '-keysize', '3072', '-validity', '3650',
    '-dname', 'CN=FinControl Local Debug Only,O=FinControl,C=EC',
  ], { stdio: 'inherit', shell: false });
  if (result.error || result.status !== 0) throw Error('DEBUG_SIGNING_FAILED: conservar estado para inspección.');
}
