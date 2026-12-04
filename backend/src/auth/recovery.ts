import { ApiError } from '../shared/errors.js';
import type { AuthRepository } from './repository.js';
import type { Argon2Passwords } from './passwords.js';
import { assertPassword } from './passwords.js';
import { createOpaqueToken, hashOpaqueToken, isOpaqueToken } from './tokens.js';
import type { ResetMailer } from './local-mail.js';
import { isTestEmail } from './local-mail.js';
import type { AuthLimits } from './limits.js';

export function recoveryUnavailable(): ApiError {
  return new ApiError(503, 'RECOVERY_UNAVAILABLE', 'Recuperación de contraseña no disponible.');
}
function invalidReset(): ApiError {
  return new ApiError(422, 'INVALID_RESET', 'No se pudo cambiar la contraseña. Solicita un enlace nuevo.');
}
// Cola exclusivamente de ensayo, no outbox durable: 202 acepta la solicitud,
// nunca garantiza entrega. La respuesta no espera consultas de usuario ni SMTP.
export class PasswordRecovery {
  private readonly pending: string[] = [];
  private running?: Promise<void>;
  private scheduled = false;
  private stopped = false;
  constructor(private readonly repository: AuthRepository, private readonly passwords: Argon2Passwords,
    private readonly mailer: ResetMailer, private readonly limits: AuthLimits,
    private readonly failed: () => void = () => {}) {}
  request(email: string): void {
    if (this.stopped) throw recoveryUnavailable();
    if (!isTestEmail(email)) throw new ApiError(422, 'TEST_EMAIL_REQUIRED', 'Utiliza una dirección ficticia .test.');
    if (!this.limits.take('reset', email, 3, 3600000)) return;
    if (this.pending.length >= 32) throw new ApiError(503, 'AUTH_BUSY', 'Servicio no disponible.');
    this.pending.push(email);
    if (!this.scheduled && !this.running) {
      this.scheduled = true;
      setImmediate(() => { this.scheduled = false; this.start(); });
    }
  }
  private start(): void {
    if (this.running || this.stopped) return;
    this.running = this.work().finally(() => { delete this.running; });
  }
  private async work(): Promise<void> {
    while (this.pending.length && !this.stopped) {
      const email = this.pending.shift()!;
      const token = createOpaqueToken(), tokenHash = hashOpaqueToken(token);
      let created = false;
      try {
        created = await this.repository.createReset(email, tokenHash);
        if (created) await this.mailer.sendReset(email, token);
      } catch {
        if (created) {
          try { await this.repository.invalidateReset(tokenHash); } catch { /* Caduca en 15 minutos si BD sigue caída. */ }
        }
        this.failed(); // Solo evento fijo, no Error/email/enlace/PII.
      }
    }
  }
  async idle(): Promise<void> {
    // Sin sondeo: drenar por promesa en pruebas y cierre.
    if (this.scheduled) await new Promise<void>(resolve => { setImmediate(resolve); });
    await this.running;
  }
  async confirm(token: string, password: string): Promise<void> {
    if (this.stopped) throw recoveryUnavailable();
    if (!isOpaqueToken(token)) throw invalidReset();
    assertPassword(password);
    const encoded = await this.passwords.hash(password);
    if (!await this.repository.consumeReset(hashOpaqueToken(token), encoded)) throw invalidReset();
  }
  async close(): Promise<void> {
    this.stopped = true; this.pending.length = 0;
    await this.running;
  }
}
