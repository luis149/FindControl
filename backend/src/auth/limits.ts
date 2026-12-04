import { createHmac, randomBytes } from 'node:crypto';
import { ApiError } from '../shared/errors.js';

interface Counter { count: number; expires: number }
// Instancia única local. No correo/IP en las claves y no expulsar contadores
// vigentes al saturar: fallar cerrado, sin permitir evasión por cardinalidad.
export class AuthLimits {
  private readonly secret = randomBytes(32);
  private readonly counters = new Map<string, Counter>();
  constructor(private readonly clock: () => number = Date.now, private readonly capacity = 10000) {}
  private key(namespace: string, value: string): string {
    return createHmac('sha256', this.secret).update(namespace).update('\0').update(value).digest('hex');
  }
  take(namespace: string, value: string, max: number, windowMs: number): boolean {
    const now = this.clock();
    for (const [key, counter] of this.counters) if (counter.expires <= now) this.counters.delete(key);
    const key = this.key(namespace, value);
    let counter = this.counters.get(key);
    if (!counter) {
      if (this.counters.size >= this.capacity) throw new ApiError(503, 'AUTH_BUSY', 'Servicio no disponible.');
      counter = { count: 0, expires: now + windowMs };
      this.counters.set(key, counter);
    }
    if (counter.count >= max) return false;
    counter.count++;
    return true;
  }
  // Reservar antes del await evita que peticiones concurrentes salten la cuota.
  reserveLogin(email: string): boolean { return this.take('login', email, 5, 15 * 60000); }
  loginSucceeded(email: string): void { this.counters.delete(this.key('login', email)); }
}
