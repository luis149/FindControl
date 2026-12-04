import { randomBytes } from 'node:crypto';
import { hash, parseOptions, verify, type Algorithm, type Version } from '@node-rs/argon2';
import { ApiError } from '../shared/errors.js';
import { HashWorkQueue } from './hash-work-queue.js';

// Los .d.ts de la dependencia declaran const enum ambientales: importación solo
// de tipo para preservar verbatimModuleSyntax. Valores oficiales N-API, probados
// contra la exportación nativa y el PHC real; 1 es V0x13 (PHC v=19), no v=1.
const argon2id: Algorithm = 2;
const version13: Version = 1;

export const passwordPolicy = Object.freeze({
  minCodePoints: 15, maxCodePoints: 128, maxBytes: 512,
  memoryKiB: 65536, iterations: 3, parallelism: 1, saltBytes: 16, outputBytes: 32,
});
export function isValidPassword(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 256 || Buffer.byteLength(value, 'utf8') > passwordPolicy.maxBytes) return false;
  const characters = [...value];
  return characters.length >= passwordPolicy.minCodePoints && characters.length <= passwordPolicy.maxCodePoints
    // JSON puede contener sustitutos aislados; no convertirlos silenciosamente a U+FFFD.
    && characters.every(character => {
      const code = character.codePointAt(0)!;
      return code < 0xd800 || code > 0xdfff;
    });
}
export function assertPassword(value: unknown): asserts value is string {
  if (!isValidPassword(value)) throw new ApiError(422, 'VALIDATION_ERROR', 'Revisa los campos indicados.');
}
// Solo formato/política conocida: no ejecutar costes arbitrarios provenientes de un PHC.
export function isCurrentPasswordHash(encoded: unknown): encoded is string {
  if (typeof encoded !== 'string'
    || !/^\$argon2id\$v=19\$m=65536,t=3,p=1\$[A-Za-z0-9+/]{22}\$[A-Za-z0-9+/]{43}$/.test(encoded)) return false;
  try {
    const options = parseOptions(encoded);
    return options.algorithm === argon2id && options.version === version13
      && options.memoryCost === passwordPolicy.memoryKiB && options.timeCost === passwordPolicy.iterations
      && options.parallelism === passwordPolicy.parallelism && options.saltLen === passwordPolicy.saltBytes
      && options.outputLen === passwordPolicy.outputBytes;
  } catch { return false; }
}
export class Argon2Passwords {
  private readonly queue = new HashWorkQueue();
  async hash(password: string): Promise<string> {
    assertPassword(password);
    return this.queue.run(() => hash(password, {
      algorithm: argon2id, version: version13,
      memoryCost: passwordPolicy.memoryKiB, timeCost: passwordPolicy.iterations,
      parallelism: passwordPolicy.parallelism, outputLen: passwordPolicy.outputBytes,
      salt: randomBytes(passwordPolicy.saltBytes),
    }));
  }
  async verify(password: string, encoded: string): Promise<boolean> {
    if (!isValidPassword(password) || !isCurrentPasswordHash(encoded)) return false;
    return this.queue.run(() => verify(encoded, password));
  }
}
