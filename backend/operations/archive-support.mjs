import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const magic = Buffer.from('FCBK01');
const maxBytes = 32 * 1024 * 1024;
export function encryptArchive(plain, key) {
  if (!Buffer.isBuffer(plain) || !plain.length || plain.length > maxBytes || !Buffer.isBuffer(key) || key.length !== 32) {
    throw Error('INVALID_BACKUP_INPUT');
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(magic);
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([magic, iv, cipher.getAuthTag(), encrypted]);
}
export function decryptArchive(archive, key) {
  if (!Buffer.isBuffer(archive) || archive.length < 35 || archive.length > maxBytes + 34
      || !archive.subarray(0, 6).equals(magic) || !Buffer.isBuffer(key) || key.length !== 32) {
    throw Error('INVALID_BACKUP_ENVELOPE');
  }
  const decipher = createDecipheriv('aes-256-gcm', key, archive.subarray(6, 18));
  decipher.setAAD(magic);
  decipher.setAuthTag(archive.subarray(18, 34));
  return Buffer.concat([decipher.update(archive.subarray(34)), decipher.final()]);
}
