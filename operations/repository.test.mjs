import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectText, privatePath } from './check-repository.mjs';
import { parsePublicConfig } from '../frontend/operations/public-config.mjs';
import { initializeEnvironment } from './init-env.mjs';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { inspectRepository } from './check-repository.mjs';

test('guardia Git excluye credenciales, firmas, datos y archivos locales incluso si se agregan forzados', () => {
  for (const path of ['backend/.env', 'backend/.env.test.dpapi', 'file.dpapi', 'private.key', 'signing.jks',
    'frontend/android/local.properties', 'frontend/.tools/a.json', 'backend/storage/roles.sql', 'release.apk']) {
    assert.equal(privatePath(path), true, path);
  }
  for (const path of ['backend/.env.example', 'frontend/.env.example', 'backend/migrations/001.sql',
    'backend/package-lock.json', 'frontend/android/gradle/wrapper/gradle-wrapper.jar']) assert.equal(privatePath(path), false, path);
});
test('guardia identifica material sensible sin devolver valores y permite plantillas vacías', () => {
  const privateKey = ['-----BEGIN ', 'PRIVATE KEY-----'].join('');
  assert.deepEqual(inspectText(privateKey), ['PRIVATE_KEY_MATERIAL']);
  const url = ['postgres', '://synthetic:fake-password@localhost/db'].join('');
  assert.deepEqual(inspectText(url), ['DATABASE_URL_WITH_PASSWORD']);
  const token = 'gh' + 'p_' + 'a'.repeat(36);
  assert.deepEqual(inspectText(token), ['PROVIDER_CREDENTIAL']);
  assert.deepEqual(inspectText('DB_PASSWORD=\nAPI_BASE_URL=https://127.0.0.1:3443'), []);
});
test('frontend exige configuración explícita, rechaza secretos y conexiones inseguras', () => {
  for (const value of ['', '# comentario', 'DB_PASSWORD=no', 'API_BASE_URL=http://localhost',
    'API_BASE_URL=https://user:password@example.test', 'API_BASE_URL=https://example.test\nTOKEN=no']) {
    assert.throws(() => parsePublicConfig(value));
  }
  assert.deepEqual(parsePublicConfig('API_BASE_URL=https://api.example.test'), { apiBaseUrl: 'https://api.example.test' });
});
test('descarga limpia: crea ambas plantillas sin secretos ni dependencias; segunda ejecución conserva edición local', () => {
  const local = new URL('../.local/', import.meta.url);
  mkdirSync(local, { recursive: true });
  const directory = mkdtempSync(new URL('env-test-', local));
  const root = pathToFileURL(directory + '/');
  try {
    for (const folder of ['backend', 'frontend']) {
      mkdirSync(new URL(folder + '/', root));
      writeFileSync(new URL(`${folder}/.env.example`, root), folder === 'backend' ? 'DB_PASSWORD=\n' : 'API_BASE_URL=https://127.0.0.1:3443\n');
    }
    initializeEnvironment(root);
    assert.equal(existsSync(new URL('backend/.env', root)), false);
    assert.equal(initializeEnvironment(root, ['backend', 'frontend']).length, 2);
    assert.equal(readFileSync(new URL('backend/.env', root), 'utf8'), 'DB_PASSWORD=\n');
    writeFileSync(new URL('backend/.env', root), 'synthetic edit preserved');
    initializeEnvironment(root);
    assert.equal(readFileSync(new URL('backend/.env', root), 'utf8'), 'synthetic edit preserved');
    assert.equal(existsSync(new URL('frontend/node_modules', root)), false);
    assert.throws(() => initializeEnvironment(root, ['unknown']), /INVALID_ENV_TARGET/);
  } finally { rmSync(directory, { recursive: true }); } // Solo fixture creada por este test.
});
test('Git real sintético: detecta secreto forzado en staging aunque se sanee después en disco', () => {
  const local = new URL('../.local/', import.meta.url);
  mkdirSync(local, { recursive: true });
  const directory = mkdtempSync(new URL('git-test-', local));
  const root = pathToFileURL(directory + '/');
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: directory, encoding: 'utf8' });
    assert.equal(result.status, 0, 'git sintético');
  };
  try {
    git('init', '--quiet');
    writeFileSync(new URL('.gitignore', root), '.env\n*.dpapi\n*.key\nlocal.properties\nfrontend/.tools/\n');
    writeFileSync(new URL('config.txt', root), ['postgres', '://synthetic:fake-password@localhost/db'].join(''));
    git('add', '--', 'config.txt');
    writeFileSync(new URL('config.txt', root), 'sanitized');
    const result = inspectRepository(root);
    assert.ok(result.issues.some(issue => issue.path === '[staging]' && issue.code === 'DATABASE_URL_WITH_PASSWORD'));
    mkdirSync(new URL('backend/', root));
    writeFileSync(new URL('backend/.env', root), 'synthetic only');
    git('add', '-f', '--', 'backend/.env');
    assert.ok(inspectRepository(root).issues.some(issue => issue.path === 'backend/.env' && issue.code === 'PRIVATE_FILE_CANDIDATE'));
  } finally { rmSync(directory, { recursive: true }); } // Solo repositorio sintético propio.
});
test('build de copia limpia falla sin .env y genera solo configuración pública tras inicializarla', () => {
  const local = new URL('../.local/', import.meta.url);
  mkdirSync(local, { recursive: true });
  const directory = mkdtempSync(new URL('public-config-test-', local));
  const root = pathToFileURL(directory + '/');
  try {
    for (const folder of ['frontend/operations/', 'frontend/src/']) mkdirSync(new URL(folder, root), { recursive: true });
    writeFileSync(new URL('frontend/operations/public-config.mjs', root),
      readFileSync(new URL('../frontend/operations/public-config.mjs', import.meta.url)));
    writeFileSync(new URL('frontend/src/index.template.html', root), '<meta content="__API_ORIGIN__">');
    writeFileSync(new URL('frontend/.env.example', root), 'API_BASE_URL=https://api.example.test\n');
    const run = () => spawnSync(process.execPath, [fileURLToPath(new URL('frontend/operations/public-config.mjs', root))],
      { cwd: directory, encoding: 'utf8' });
    assert.notEqual(run().status, 0);
    assert.equal(existsSync(new URL('frontend/src/public-config.generated.ts', root)), false);
    initializeEnvironment(root);
    assert.equal(run().status, 0);
    const generated = readFileSync(new URL('frontend/src/public-config.generated.ts', root), 'utf8');
    assert.match(generated, /https:\/\/api\.example\.test/);
    assert.doesNotMatch(generated, /DB_PASSWORD|process\.env|127\.0\.0\.1/);
    assert.throws(() => parsePublicConfig('API_BASE_URL=https://api.example.test\nDB_PASSWORD=synthetic-only'));
  } finally { rmSync(directory, { recursive: true }); }
});
