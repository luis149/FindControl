import { constants, statSync } from 'node:fs';
import { lstat, mkdir, open, readFile, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, join, parse } from 'node:path';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const marker = 'FinControl private files v1\n';
const maxBytes = 5 * 1024 * 1024;
export type PrivateMediaType = 'image/png' | 'image/jpeg' | 'application/pdf';

async function plainDirectory(path: string): Promise<void> {
  const info = await lstat(path);
  if (info.isSymbolicLink() || !info.isDirectory()) throw Error('UNSAFE_PRIVATE_DIRECTORY');
}
async function plainAncestors(path: string): Promise<void> {
  for (let current = path; ; current = dirname(current)) {
    await plainDirectory(current);
    if (current === parse(current).root) break;
  }
}
function restrictDirectory(path: string, create = true): void {
  if (process.platform !== 'win32') {
    if ((statSync(path).mode & 0o077) !== 0) throw Error('PRIVATE_DIRECTORY_PERMISSIONS_FAILED');
    return;
  }
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `
    $ErrorActionPreference='Stop'
    $sid=[System.Security.Principal.WindowsIdentity]::GetCurrent().User
    if($env:FINCONTROL_STORE_CREATE -eq 'yes'){
      $acl=New-Object System.Security.AccessControl.DirectorySecurity
      $acl.SetAccessRuleProtection($true,$false)
      $rule=New-Object System.Security.AccessControl.FileSystemAccessRule($sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow')
      $acl.AddAccessRule($rule)
      Set-Acl -LiteralPath $env:FINCONTROL_STORE_DIRECTORY -AclObject $acl
    }
    $actual=Get-Acl -LiteralPath $env:FINCONTROL_STORE_DIRECTORY
    if(-not $actual.AreAccessRulesProtected){exit 2}
    if($actual.Access.Count -lt 1){exit 4}
    foreach($entry in $actual.Access){
      if($entry.IdentityReference.Translate([System.Security.Principal.SecurityIdentifier]).Value -ne $sid.Value){exit 3}
      if($entry.AccessControlType -ne 'Allow' -or ($entry.FileSystemRights -band [System.Security.AccessControl.FileSystemRights]::FullControl) -ne [System.Security.AccessControl.FileSystemRights]::FullControl){exit 5}
    }
  `], { env: { ...process.env, FINCONTROL_STORE_DIRECTORY: path, FINCONTROL_STORE_CREATE: create ? 'yes' : 'no' },
    timeout: 15000, windowsHide: true, stdio: 'ignore' });
  if (result.error || result.status !== 0) throw Error('PRIVATE_DIRECTORY_ACL_FAILED');
}
function validMedia(data: Buffer, media: PrivateMediaType): boolean {
  if (media === 'image/png') return data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  if (media === 'image/jpeg') return data.length >= 3 && data.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'));
  if (media === 'application/pdf') return data.subarray(0, 5).toString('ascii') === '%PDF-';
  return false;
}
// Servicio interno: ownerId debe derivarse de sesión autenticada en fases futuras,
// nunca del cuerpo del cliente. No registra rutas HTTP ni publica este directorio.
export class PrivateFileStore {
  private constructor(private readonly root: string) {}
  static async initialize(path: string): Promise<PrivateFileStore> {
    if (!isAbsolute(path)) throw Error('ABSOLUTE_PRIVATE_ROOT_REQUIRED');
    await plainAncestors(dirname(path));
    try {
      await mkdir(path, { mode: 0o700 });
      restrictDirectory(path); // ANTES de escribir datos.
      const file = await open(join(path, '.fincontrol-store'), 'wx', 0o600);
      try { await file.writeFile(marker); } finally { await file.close(); }
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST')) throw error;
      await plainAncestors(path);
      const info = await lstat(join(path, '.fincontrol-store'));
      if (!info.isFile() || info.isSymbolicLink() || await readFile(join(path, '.fincontrol-store'), 'utf8') !== marker) {
        throw Error('UNOWNED_PRIVATE_ROOT');
      }
      restrictDirectory(path, false); // Reapertura: verificar, no reaplicar Set-Acl al árbol.
    }
    await plainAncestors(path);
    return new PrivateFileStore(await realpath(path));
  }
  private async ownerPath(ownerId: string, create: boolean): Promise<string> {
    if (!uuid.test(ownerId)) throw Error('INVALID_OWNER');
    await plainAncestors(this.root);
    const path = join(this.root, ownerId.toLowerCase());
    if (create) {
      try { await mkdir(path, { mode: 0o700 }); }
      catch (error) { if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST')) throw error; }
    }
    await plainDirectory(path);
    return path;
  }
  async put(ownerId: string, data: Buffer, media: PrivateMediaType): Promise<string> {
    if (!Buffer.isBuffer(data) || data.length === 0 || data.length > maxBytes || !validMedia(data, media)) {
      throw Error('INVALID_PRIVATE_FILE');
    }
    const directory = await this.ownerPath(ownerId, true);
    const id = randomUUID();
    const file = await open(join(directory, id), 'wx', 0o600);
    try { await file.writeFile(data); await file.sync(); } finally { await file.close(); }
    return id;
  }
  async read(ownerId: string, fileId: string): Promise<Buffer> {
    if (!uuid.test(fileId)) throw Error('INVALID_FILE_ID');
    const path = join(await this.ownerPath(ownerId, false), fileId.toLowerCase());
    const info = await lstat(path);
    if (info.isSymbolicLink() || !info.isFile() || info.nlink !== 1 || info.size > maxBytes) throw Error('UNSAFE_PRIVATE_FILE');
    const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const actual = await file.stat();
      if (actual.ino !== info.ino || actual.dev !== info.dev) throw Error('PRIVATE_FILE_CHANGED');
      const data = await file.readFile();
      if (data.length > maxBytes) throw Error('PRIVATE_FILE_TOO_LARGE');
      return data;
    } finally { await file.close(); }
  }
}
