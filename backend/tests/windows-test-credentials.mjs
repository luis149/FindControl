import { spawnSync } from 'node:child_process';

export function protectWindowsPayload(plaintext) {
  const result = spawnSync('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-Command',
    '$value = [Console]::In.ReadToEnd(); ConvertTo-SecureString -String $value -AsPlainText -Force | ConvertFrom-SecureString',
  ], {
    input: plaintext, encoding: 'utf8', windowsHide: true,
    timeout: 15_000, maxBuffer: 64 * 1024,
  });
  const encrypted = result.stdout?.trim();
  if (result.error || result.status !== 0 || !encrypted || !/^[0-9a-f]+$/i.test(encrypted)) {
    throw new Error('No se pudo proteger configuración con Windows DPAPI; operación detenida.');
  }
  return encrypted;
}

export function unprotectWindowsPayload(encrypted) {
  if (!/^[0-9a-f]+$/i.test(encrypted)) throw new Error('Configuración cifrada inválida.');
  const result = spawnSync('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-Command',
    '$value = [Console]::In.ReadToEnd(); $secure = ConvertTo-SecureString -String $value; $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure); try { [Console]::Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }',
  ], {
    input: encrypted, encoding: 'utf8', windowsHide: true,
    timeout: 15_000, maxBuffer: 64 * 1024,
  });
  if (result.error || result.status !== 0 || !result.stdout) {
    throw new Error('No se pudo descifrar la configuración bajo este usuario Windows.');
  }
  return result.stdout;
}
