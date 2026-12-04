import { Injectable, signal } from '@angular/core';
import { publicConfig } from '../../public-config.generated';
import { ApiClient } from './api-client';
import { MemorySession } from './session';
import { nativeSessionStore } from './native-session-store';
import { SecureStorageFailure } from './session-store';
import { localAlerts } from './local-alerts';
import { csvDestination } from './native-csv-export';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly api = new ApiClient(publicConfig.apiBaseUrl);
  readonly session = new MemorySession(this.api, Date.now, nativeSessionStore());
  readonly signedIn = signal(false);
  readonly startupMessage = signal('');
  private initialization?: Promise<void>;
  initialize(): Promise<void> {
    this.initialization ??= (async () => {
      try { await this.session.restore(); }
      catch { this.startupMessage.set('No pudimos restaurar la sesión segura. Intenta iniciar sesión nuevamente.'); }
      finally { this.signedIn.set(this.session.active); }
    })();
    return this.initialization;
  }
  async login(email: string, password: string): Promise<void> {
    await this.initialize();
    try { await this.session.login(email, password); }
    finally { this.signedIn.set(this.session.active); }
  }
  async logout(): Promise<boolean> {
    this.signedIn.set(false);
    // Avisos genéricos propios; conservar solo dedupe opaco, no sesión ni finanzas.
    void localAlerts.clear().catch(() => {});
    void csvDestination.clear().catch(() => {
      this.startupMessage.set('No se confirmó la retirada de todas las copias temporales CSV. Revisa la limpieza de exportaciones al volver a entrar.');
    });
    return this.session.logout();
  }
  storageError(error: unknown): boolean { return error instanceof SecureStorageFailure; }
}
