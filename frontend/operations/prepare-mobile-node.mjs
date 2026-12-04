import { existsSync, mkdirSync, readFileSync, writeFileSync, openSync, closeSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import {
  toolchain, toolsDirectory, runtimeDirectory, portableNode, portableNpm, sha256, verifyPortableNode,
} from './mobile-toolchain.mjs';

if (process.platform !== toolchain.platform || process.arch !== toolchain.arch) throw Error('MOBILE_TOOLCHAIN_REQUIRES_WINDOWS_X64');
if (process.argv.length !== 2) throw Error('NO_ARGUMENTS_ALLOWED');
if (existsSync(runtimeDirectory)) {
  verifyPortableNode();
  console.log('Node portable ya existe y su hash coincide; no se sobrescribe.');
} else {
  mkdirSync(toolsDirectory, { recursive: true });
  // Marcador exclusivo: no sobrescribir una descarga/instalación fallida o ajena.
  const marker = path.join(toolsDirectory, `prepare-node-${toolchain.version}.json`);
  const fd = openSync(marker, 'wx');
  closeSync(fd);
  const options = { redirect: 'error', signal: AbortSignal.timeout(180000) };
  const sumsResponse = await fetch(new URL('SHASUMS256.txt', toolchain.source), options);
  if (!sumsResponse.ok) throw Error('NODE_CHECKSUM_DOWNLOAD_FAILED');
  const sums = await sumsResponse.text();
  const archiveLine = `${toolchain.archiveSha256}  ${toolchain.archive}`;
  const nodeLine = `${toolchain.nodeSha256}  win-x64/node.exe`;
  if (!sums.split(/\r?\n/).includes(archiveLine) || !sums.split(/\r?\n/).includes(nodeLine)) throw Error('NODE_PUBLISHED_CHECKSUM_MISMATCH');
  const response = await fetch(new URL(toolchain.archive, toolchain.source), options);
  if (!response.ok || Number(response.headers.get('content-length')) > 128 * 1024 * 1024) throw Error('NODE_ARCHIVE_DOWNLOAD_FAILED');
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 128 * 1024 * 1024) throw Error('NODE_ARCHIVE_TOO_LARGE');
    chunks.push(chunk);
  }
  const archive = Buffer.concat(chunks);
  if (sha256(archive) !== toolchain.archiveSha256) throw Error('NODE_ARCHIVE_HASH_MISMATCH');
  const archiveFile = path.join(toolsDirectory, toolchain.archive);
  writeFileSync(archiveFile, archive, { flag: 'wx' });
  writeFileSync(path.join(toolsDirectory, `SHASUMS256-node-${toolchain.version}.txt`), sums, { flag: 'wx' });
  // Comando fijo local, no script remoto ni bypass de política de ejecución.
  const extraction = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    "$ErrorActionPreference='Stop'; Expand-Archive -LiteralPath $env:FINCONTROL_NODE_ARCHIVE -DestinationPath $env:FINCONTROL_NODE_DESTINATION"],
  { env: { ...process.env, FINCONTROL_NODE_ARCHIVE: archiveFile, FINCONTROL_NODE_DESTINATION: toolsDirectory }, encoding: 'utf8' });
  if (extraction.error || extraction.status !== 0) throw Error('NODE_EXTRACTION_FAILED: se conserva el estado para inspección, sin borrado automático.');
  verifyPortableNode();
  const node = spawnSync(portableNode, ['--version'], { encoding: 'utf8' });
  const npm = spawnSync(portableNode, [portableNpm, '--version'], { encoding: 'utf8' });
  if (node.status !== 0 || node.stdout.trim() !== `v${toolchain.version}` || npm.status !== 0) throw Error('NODE_RUNTIME_VERIFICATION_FAILED');
  writeFileSync(marker, JSON.stringify({
    status: 'verified', node: node.stdout.trim(), npm: npm.stdout.trim(),
    archive_sha256: sha256(archive), node_sha256: sha256(readFileSync(portableNode)),
    source: toolchain.source, global_path_modified: false,
  }, null, 2) + '\n');
  console.log(`Node ${node.stdout.trim()} portable y npm ${npm.stdout.trim()} verificados. Sin MSI, NVM, PATH global ni registro modificados.`);
}
