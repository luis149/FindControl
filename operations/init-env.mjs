// Solo plantillas sin secretos. No sobrescribe, conecta, instala o inicia servicios.
import { copyFileSync, constants, existsSync, lstatSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function initializeEnvironment(root, folders = ['frontend']) {
  const result = [];
  for (const folder of folders) {
    if (!['backend', 'frontend'].includes(folder)) throw Error('INVALID_ENV_TARGET');
    const destination = new URL(`${folder}/.env`, root);
    if (existsSync(destination)) {
      if (!lstatSync(destination).isFile() || lstatSync(destination).isSymbolicLink()) throw Error('UNSAFE_ENV_TARGET');
      result.push(`${folder}: configuración existente conservada`);
      continue;
    }
    copyFileSync(new URL(`${folder}/.env.example`, root), destination, constants.COPYFILE_EXCL);
    result.push(`${folder}: plantilla creada; completar configuración local antes de arrancar`);
  }
  return result;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 2) throw Error('NO_ARGUMENTS_ALLOWED');
  for (const message of initializeEnvironment(new URL('../', import.meta.url))) console.log(message);
  console.log('Backend: configurar después de preparar la BD; ver docs/CLONE-SETUP.md. No se crean claves ni BD automáticamente.');
}
