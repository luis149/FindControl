import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, rm, symlink, writeFile, link } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { existsSync } from 'node:fs';
import { PrivateFileStore } from '../dist/shared/private-files.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';
import { createApp } from '../dist/app.js';
import { encryptArchive, decryptArchive } from '../operations/archive-support.mjs';

const png = Buffer.from('89504e470d0a1a0a00000000', 'hex'); // Fixture de firma, no imagen decodificada.
const approvedTemp = join(process.env.LOCALAPPDATA ?? tmpdir(), 'Temp', 'opencode');
const tempBase = process.platform === 'win32' && existsSync(approvedTemp) ? approvedTemp : tmpdir();
async function context(t) {
  const dir = await mkdtemp(join(tempBase, 'fincontrol-files-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const root = join(dir, 'private');
  return { dir, root, store: await PrivateFileStore.initialize(root) };
}
test('archivo interno por propietario: escritura exclusiva, lectura exacta y sin lectura cruzada', async t => {
  const { store } = await context(t);
  const a = randomUUID(), b = randomUUID();
  const id = await store.put(a, png, 'image/png');
  await store.put(b, png, 'image/png');
  assert.deepEqual(await store.read(a, id), png);
  await assert.rejects(store.read(b, id));
  await assert.rejects(store.read(randomUUID(), id));
});
test('archivo privado rechaza traversal, UUID arbitrario, MIME/firma y tamaño inválidos', async t => {
  const { store } = await context(t);
  const owner = randomUUID();
  for (const media of ['text/html', 'image/jpeg', 'application/pdf']) await assert.rejects(store.put(owner, png, media));
  await assert.rejects(store.put(owner, Buffer.alloc(0), 'image/png'));
  await assert.rejects(store.put(owner, Buffer.alloc(5 * 1024 * 1024 + 1), 'image/png'));
  await assert.rejects(store.put('../escape', png, 'image/png'));
  await assert.rejects(store.read(owner, '../.env'));
  await assert.rejects(PrivateFileStore.initialize('relative-root'));
});
test('no adopta una carpeta ajena sin marcador ni un root symlink/junction', async t => {
  const { dir } = await context(t);
  const other = join(dir, 'other'); await mkdir(other);
  await assert.rejects(PrivateFileStore.initialize(other));
  const alias = join(dir, 'alias');
  await symlink(other, alias, process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(PrivateFileStore.initialize(alias));
});
test('no sigue junction en carpeta de propietario ni hardlink de archivo', async t => {
  const { root, store, dir } = await context(t);
  const other = join(dir, 'external'); await mkdir(other);
  const owner = randomUUID();
  await symlink(other, join(root, owner), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(store.put(owner, png, 'image/png'));
  const a = randomUUID(), b = randomUUID();
  const id = await store.put(a, png, 'image/png');
  await store.put(b, png, 'image/png');
  const hardId = randomUUID();
  await link(join(root, a, id), join(root, b, hardId));
  await assert.rejects(store.read(b, hardId));
});
test('reinicializar root propio conserva archivos sin sobrescribir', async t => {
  const { root, store } = await context(t);
  const owner = randomUUID(), id = await store.put(owner, png, 'image/png');
  const reopened = await PrivateFileStore.initialize(root);
  assert.deepEqual(await reopened.read(owner, id), png);
  await writeFile(join(root, '.fincontrol-store'), 'unowned');
  await assert.rejects(PrivateFileStore.initialize(root));
});
test('logs allowlist no serializan URLs, Bearer, SQL, usuario, cuerpo ni stack', () => {
  const lines = [], log = createOperationalLog(line => lines.push(line));
  log.emit('request_completed', { requestId: 'secret\ninjected', statusCode: 401, url: '/secret', password: 'secret' });
  log.emit('secret', { statusCode: 200 });
  log.emit('process_failed', new Error('secret'));
  assert.equal(lines.length, 2);
  for (const line of lines) {
    assert.doesNotMatch(line, /secret|password|stack|url|Bearer/);
    assert.match(JSON.parse(line).run_id, /^[0-9a-f-]{36}$/);
  }
  assert.doesNotThrow(() => createOperationalLog(() => { throw Error('sink'); }).emit('api_started'));
});
test('API registra solo request_id del servidor y status; no ruta/headers ni error privado', async t => {
  const lines = [];
  const app = await createApp({
    database: { ready: async () => { throw Error('sensitive-sql'); }, close: async () => {} },
    origins: [], log: createOperationalLog(line => lines.push(line)),
  });
  t.after(() => app.close());
  await app.inject({ url: '/v1/secret?email=private', headers: { authorization: 'Bearer secret', 'x-request-id': 'secret' } });
  await app.inject('/v1/health/ready');
  assert.equal(lines.length, 2);
  assert.doesNotMatch(lines.join(''), /secret|private|sensitive|email|Bearer|sql/);
  assert.deepEqual(lines.map(line => JSON.parse(line).status_code), [401, 500]);
});
test('respaldo AES256GCM conserva bytes, usa nonce distinto y rechaza corrupción/clave errónea', () => {
  const key = randomBytes(32), plain = Buffer.from('synthetic-pg-dump');
  const encrypted = encryptArchive(plain, key);
  assert.deepEqual(decryptArchive(encrypted, key), plain);
  assert.notDeepEqual(encrypted, encryptArchive(plain, key));
  assert.equal(encrypted.includes(plain), false);
  for (const pos of [0, 6, 18, encrypted.length - 1]) {
    const corrupt = Buffer.from(encrypted); corrupt[pos] ^= 1;
    assert.throws(() => decryptArchive(corrupt, key));
  }
  assert.throws(() => decryptArchive(encrypted, randomBytes(32)));
  assert.throws(() => encryptArchive(plain, Buffer.alloc(0)));
  assert.throws(() => decryptArchive(Buffer.alloc(0), key));
  assert.throws(() => encryptArchive(Buffer.alloc(33 * 1024 * 1024), key));
});
test('módulo de archivos no registra rutas HTTP ni elimina archivos existentes', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(resolve('src/shared/private-files.ts'), 'utf8');
  assert.doesNotMatch(source, /app\.(?:get|post|register)|unlink|rmSync/);
  assert.match(source, /'wx'/);
  assert.match(source, /O_NOFOLLOW/);
});
test('API no publica storage ni rutas de archivos aunque se invente Bearer/owner', async t => {
  const app = await createApp({ database: { ready: async () => false, close: async () => {} }, origins: [] });
  t.after(() => app.close());
  for (const url of ['/storage/private-files/synthetic', '/.env']) {
    assert.equal((await app.inject(url)).statusCode, 404);
  }
  for (const method of ['GET', 'POST']) {
    assert.equal((await app.inject({ method, url: '/v1/files/synthetic?owner_id=synthetic',
      headers: { authorization: 'Bearer synthetic' } })).statusCode, 401);
  }
});
