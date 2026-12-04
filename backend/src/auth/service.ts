import { randomBytes } from 'node:crypto';
import { ApiError } from '../shared/errors.js';
import { Argon2Passwords, assertPassword, isValidPassword } from './passwords.js';
import { AuthLimits } from './limits.js';
import type { AuthIdentity, AuthRepository } from './repository.js';
import { hashOpaqueToken, isOpaqueToken } from './tokens.js';
import { PasswordRecovery, recoveryUnavailable } from './recovery.js';
import type { ResetMailer } from './local-mail.js';

export function unauthenticated(): ApiError {
  return new ApiError(401, 'UNAUTHENTICATED', 'Se requiere una sesión válida.');
}
export class AuthService {
  private recovery?: PasswordRecovery;
  private constructor(private readonly repository: AuthRepository, private readonly passwords: Argon2Passwords,
    private readonly dummyHash: string, private readonly limits: AuthLimits) {}
  static async create(repository: AuthRepository, recovery?: { mailer: ResetMailer; failed?: () => void }): Promise<AuthService> {
    const passwords = new Argon2Passwords();
    const dummyHash = await passwords.hash(randomBytes(32).toString('base64url'));
    const limits = new AuthLimits();
    const service = new AuthService(repository, passwords, dummyHash, limits);
    if (recovery) service.recovery = new PasswordRecovery(repository, passwords, recovery.mailer, limits, recovery.failed);
    return service;
  }
  async register(email: string, password: string, name: string): Promise<void> {
    assertPassword(password);
    // Mismo trabajo costoso aunque el correo ya exista, sin emitir sesión.
    await this.repository.register(email, await this.passwords.hash(password), name);
  }
  async login(email: string, password: string) {
    const allowed = this.limits.reserveLogin(email);
    if (!isValidPassword(password)) throw unauthenticated();
    const user = await this.repository.findUser(email);
    const valid = await this.passwords.verify(password, user?.status === 'active' ? user.password_hash : this.dummyHash);
    if (!allowed || !valid || !user || user.status !== 'active') throw unauthenticated();
    const credentials = await this.repository.login(user.id, user.password_hash);
    if (!credentials) throw unauthenticated();
    this.limits.loginSucceeded(email);
    return credentials;
  }
  async authenticate(header: string | undefined): Promise<AuthIdentity> {
    const match = header?.match(/^Bearer ([A-Za-z0-9_-]{43})$/);
    if (!match || !isOpaqueToken(match[1])) throw unauthenticated();
    const identity = await this.repository.authenticate(hashOpaqueToken(match[1]));
    if (!identity) throw unauthenticated();
    return identity;
  }
  async refresh(token: string) {
    if (!isOpaqueToken(token)) throw unauthenticated();
    const credentials = await this.repository.refresh(hashOpaqueToken(token));
    if (!credentials) throw unauthenticated();
    return credentials;
  }
  async logout(identity: AuthIdentity): Promise<void> { await this.repository.revoke(identity, identity.sessionId); }
  async logoutAll(identity: AuthIdentity): Promise<void> { await this.repository.revokeAll(identity); }
  async sessions(identity: AuthIdentity) {
    return (await this.repository.sessions(identity)).map(session => ({
      ...session, is_current: session.id === identity.sessionId,
    }));
  }
  async revoke(identity: AuthIdentity, sessionId: string): Promise<void> {
    if (!await this.repository.revoke(identity, sessionId)) throw new ApiError(404, 'NOT_FOUND', 'Recurso no disponible.');
  }
  async reauthenticate(identity: AuthIdentity, password: string): Promise<void> {
    const allowed = this.limits.reserveLogin(identity.userId);
    if (!isValidPassword(password)) throw unauthenticated();
    const user = await this.repository.password(identity.userId);
    const valid = await this.passwords.verify(password, user?.status === 'active' ? user.password_hash : this.dummyHash);
    if (!allowed || !valid || !user || !await this.repository.reauthenticate(identity, user.password_hash)) throw unauthenticated();
    this.limits.loginSucceeded(identity.userId);
  }
  async profile(identity: AuthIdentity, patch?: { name?: string; timezone?: string }) {
    const profile = await this.repository.profile(identity, patch);
    if (!profile) throw unauthenticated();
    return profile;
  }
  requestReset(email: string): void {
    if (!this.recovery) throw recoveryUnavailable();
    this.recovery.request(email);
  }
  get recoveryEnabled(): boolean { return this.recovery !== undefined; }
  async confirmReset(token: string, password: string): Promise<void> {
    if (!this.recovery) throw recoveryUnavailable();
    await this.recovery.confirm(token, password);
  }
  async recoveryIdle(): Promise<void> { await this.recovery?.idle(); }
  async close(): Promise<void> { await this.recovery?.close(); }
}
