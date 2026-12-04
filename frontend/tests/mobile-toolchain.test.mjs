import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mobileEnvironment, runtimeDirectory, portableNode, portableNpm, toolchain } from '../operations/mobile-toolchain.mjs';
import { mobileCommand } from '../operations/mobile-node.mjs';

test('Node móvil: versión/artefactos fijados, HTTPS y SHA256, no latest dinámico', () => {
  assert.match(toolchain.version, /^24\.\d+\.\d+$/);
  assert.equal(toolchain.source, `https://nodejs.org/dist/v${toolchain.version}/`);
  assert.equal(toolchain.archive, `node-v${toolchain.version}-win-x64.zip`);
  assert.match(toolchain.archiveSha256, /^[a-f0-9]{64}$/);
  assert.match(toolchain.nodeSha256, /^[a-f0-9]{64}$/);
});
test('Node móvil: PATH/caché/prefix solo en copia del entorno hijo', () => {
  const source = { Path: 'original', OTHER: 'keep' };
  const snapshot = { ...source };
  const env = mobileEnvironment(source);
  assert.deepEqual(source, snapshot);
  assert.equal(env.OTHER, 'keep');
  assert.ok(env.Path.startsWith(runtimeDirectory));
  assert.ok(env.Path.endsWith('original'));
  assert.equal(Object.keys(env).filter(key => key.toLowerCase() === 'path').length, 1);
  assert.match(env.npm_config_cache, /\.tools/);
  assert.match(env.npm_config_prefix, /\.tools/);
  assert.equal(env.npm_config_update_notifier, 'false');
});
test('Node móvil: npm se inicia con node.exe portable sin shell ni búsqueda global', () => {
  assert.deepEqual(mobileCommand(['npm', 'run', 'build']), {
    executable: portableNode, args: [portableNpm, 'run', 'build'],
  });
  assert.deepEqual(mobileCommand(['node', '--version']), { executable: portableNode, args: ['--version'] });
  assert.throws(() => mobileCommand(['npx', 'anything']), /Uso:/);
});
test('preparación no usa MSI, NVM, setx, bypass TLS/política o sobrescritura forzada', () => {
  const source = readFileSync(new URL('../operations/prepare-mobile-node.mjs', import.meta.url), 'utf8');
  assert.match(source, /NODE_ARCHIVE_HASH_MISMATCH/);
  assert.match(source, /NODE_PUBLISHED_CHECKSUM_MISMATCH/);
  assert.match(source, /flag: 'wx'/);
  assert.doesNotMatch(source, /-ExecutionPolicy|-Force|setx |nvm use|msiexec|rejectUnauthorized|NODE_TLS_REJECT_UNAUTHORIZED/);
});
