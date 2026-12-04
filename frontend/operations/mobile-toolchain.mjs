import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const frontendDirectory = fileURLToPath(new URL('../', import.meta.url));
export const toolchain = JSON.parse(readFileSync(new URL('./mobile-toolchain.json', import.meta.url), 'utf8'));
export const toolsDirectory = path.join(frontendDirectory, '.tools');
export const runtimeDirectory = path.join(toolsDirectory, `node-v${toolchain.version}-win-x64`);
export const portableNode = path.join(runtimeDirectory, 'node.exe');
export const portableNpm = path.join(runtimeDirectory, 'node_modules', 'npm', 'bin', 'npm-cli.js');
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export function verifyPortableNode() {
  if (process.platform !== toolchain.platform || process.arch !== toolchain.arch) throw Error('MOBILE_TOOLCHAIN_REQUIRES_WINDOWS_X64');
  if (!existsSync(portableNode) || !existsSync(portableNpm)) throw Error('MOBILE_NODE_MISSING: ejecuta node operations/prepare-mobile-node.mjs con autorización.');
  if (sha256(readFileSync(portableNode)) !== toolchain.nodeSha256) throw Error('MOBILE_NODE_HASH_MISMATCH');
}
// Solo entorno del proceso hijo; no asigna process.env ni persiste PATH/registro.
export function mobileEnvironment(environment = process.env) {
  const result = { ...environment };
  const pathKey = Object.keys(result).find(key => key.toLowerCase() === 'path') ?? 'Path';
  result[pathKey] = runtimeDirectory + path.delimiter + (result[pathKey] ?? '');
  result['npm_config_cache'] = path.join(toolsDirectory, 'npm-cache');
  result['npm_config_prefix'] = path.join(toolsDirectory, 'npm-prefix');
  result['npm_config_update_notifier'] = 'false';
  return result;
}
