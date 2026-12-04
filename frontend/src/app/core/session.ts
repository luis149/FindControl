import { ApiClient, ApiFailure, record, type ApiPath, type ApiMethod, type ApiOptions } from './api-client.js';
import { SecureStorageFailure, type SessionStore, type StoredSession } from './session-store.js';

interface Credentials {
  access: string;
  refresh: string;
  accessDeadline: number;
  refreshDeadline: number;
  absoluteDeadline: number;
}
export interface Profile { name: string; email: string; timezone: string }
function credentials(value: unknown): Credentials {
  if (!record(value) || !record(value['data'])) throw new ApiFailure(502);
  const data = value['data'];
  const token = (key: string) => {
    const text = data[key];
    if (typeof text !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(text)) throw new ApiFailure(502);
    return text;
  };
  const deadline = (key: string) => {
    const text = data[key];
    const number = typeof text === 'string' ? Date.parse(text) : NaN;
    if (!Number.isFinite(number)) throw new ApiFailure(502);
    return number;
  };
  return { access: token('access_token'), refresh: token('refresh_token'),
    accessDeadline: deadline('access_expires_at'), refreshDeadline: deadline('refresh_expires_at'),
    absoluteDeadline: deadline('session_expires_at') };
}
// Access solo en RAM. Persistencia opcional exclusivamente mediante adaptador nativo.
export class MemorySession {
  private current?: Credentials;
  private epoch = 0;
  private refreshing?: Promise<void>;
  private storageTail: Promise<void> = Promise.resolve();
  private storageFailed = false;
  constructor(private readonly api: ApiClient, private readonly clock = Date.now, private readonly store?: SessionStore) {}
  get active(): boolean { return !!this.current && this.current.absoluteDeadline > this.clock() && this.current.refreshDeadline > this.clock(); }
  get version(): number { return this.epoch; }
  private storageOperation<T>(task: () => Promise<T>): Promise<T> {
    const operation = this.storageTail.then(task);
    this.storageTail = operation.then(() => {}, () => { this.storageFailed = true; });
    return operation;
  }
  private async storageReady(): Promise<void> {
    await this.storageTail;
    if (this.storageFailed) throw new SecureStorageFailure();
  }
  clear(): void {
    this.epoch++; this.current = undefined; this.refreshing = undefined;
    if (this.store) {
      const store = this.store;
      void this.storageOperation(async () => {
        await store.clear();
        this.storageFailed = false;
      }).catch(() => {}); // Se comunica por storageReady; sin rechazo no observado.
    }
  }
  async clearDurably(): Promise<void> {
    this.clear();
    if (this.store) await this.storageReady();
  }
  private async persist(value: Credentials, epoch: number): Promise<void> {
    if (!this.store) return;
    const store = this.store;
    const saved: StoredSession = {
      version: 1, origin: this.api.origin, refresh_token: value.refresh,
      refresh_expires_at: new Date(value.refreshDeadline).toISOString(),
      session_expires_at: new Date(value.absoluteDeadline).toISOString(),
    };
    try {
      await this.storageOperation(async () => {
        if (epoch !== this.epoch) throw new ApiFailure(401);
        await store.write(saved);
      });
    } catch {
      if (epoch === this.epoch) { this.clear(); await this.storageReady(); }
      throw new SecureStorageFailure();
    }
    if (epoch !== this.epoch) throw new ApiFailure(401);
  }
  async restore(): Promise<boolean> {
    if (!this.store) return this.active;
    const store = this.store;
    const epoch = ++this.epoch;
    this.current = undefined;
    try {
      const saved = await this.storageOperation(() => store.read());
      if (epoch !== this.epoch) return false;
      if (saved === null) return false;
      if (!record(saved) || Object.keys(saved).sort().join(',') !== 'origin,refresh_expires_at,refresh_token,session_expires_at,version'
        || saved['version'] !== 1 || saved['origin'] !== this.api.origin) throw new ApiFailure(401);
      const value = credentials({ data: { ...saved, access_token: 'A'.repeat(43), access_expires_at: new Date(0).toISOString() } });
      if (value.refreshDeadline > value.absoluteDeadline) throw new ApiFailure(401);
      this.current = value;
      await this.access(); // Siempre revalidar/rotar en API, nunca confiar solo en disco.
      return epoch === this.epoch && this.active;
    } catch (error) {
      if (epoch === this.epoch) { this.clear(); await this.storageReady(); }
      if (error instanceof SecureStorageFailure || this.storageFailed) throw new SecureStorageFailure();
      return false; // Caducidad, revocación, corrupción o sin red: no sesión offline.
    }
  }
  async login(email: string, password: string): Promise<void> {
    this.clear();
    const epoch = this.epoch;
    if (this.store) await this.storageReady();
    const result = credentials(await this.api.request('/auth/login', 'POST', { email: email.trim().toLowerCase(), password }));
    if (epoch !== this.epoch) throw new ApiFailure(401);
    await this.persist(result, epoch);
    if (epoch !== this.epoch) throw new ApiFailure(401);
    this.current = result;
    if (!this.active) { this.clear(); throw new ApiFailure(401); }
  }
  private async access(): Promise<string> {
    if (!this.active) { this.clear(); throw new ApiFailure(401); }
    if (this.current && this.current.accessDeadline > this.clock() + 30000) return this.current.access;
    if (!this.refreshing) {
      const epoch = this.epoch;
      const refresh = this.current?.refresh;
      this.refreshing = (async () => {
        try {
          if (this.store) {
            // Quitar generación persistida ANTES de consumir refresh; caída/respuesta
            // perdida exige login, en vez de reutilizar un token usado al reiniciar.
            const store = this.store;
            await this.storageOperation(() => store.clear());
            if (epoch !== this.epoch) throw new ApiFailure(401);
          }
          const result = credentials(await this.api.request('/auth/refresh', 'POST', { refresh_token: refresh }));
          if (epoch !== this.epoch) throw new ApiFailure(401);
          await this.persist(result, epoch);
          if (epoch !== this.epoch) throw new ApiFailure(401);
          this.current = result;
        } catch (error) {
          // Respuesta perdida puede haber consumido refresh: no reintentar automáticamente.
          if (epoch === this.epoch) { this.clear(); if (this.store) await this.storageReady(); }
          throw error;
        } finally { if (epoch === this.epoch) this.refreshing = undefined; }
      })();
    }
    await this.refreshing;
    if (!this.active || !this.current) throw new ApiFailure(401);
    return this.current.access;
  }
  async profile(): Promise<Profile> {
    const epoch = this.epoch;
    try {
      const token = await this.access();
      if (epoch !== this.epoch) throw new ApiFailure(401);
      const value = await this.api.request('/me', 'GET', undefined, token);
      if (epoch !== this.epoch) throw new ApiFailure(401);
      if (!record(value) || !record(value['data'])) throw new ApiFailure(502);
      const data = value['data'];
      if (typeof data['name'] !== 'string' || typeof data['email'] !== 'string' || typeof data['timezone'] !== 'string') throw new ApiFailure(502);
      return { name: data['name'], email: data['email'], timezone: data['timezone'] };
    } catch (error) {
      if (epoch === this.epoch && error instanceof ApiFailure && error.status === 401) this.clear();
      throw error;
    }
  }
  async request(path: ApiPath, method: ApiMethod, body?: object, options?: ApiOptions): Promise<unknown> {
    const epoch = this.epoch;
    try {
      const token = await this.access();
      if (epoch !== this.epoch) throw new ApiFailure(401);
      const value = await this.api.request(path, method, body, token, options);
      if (epoch !== this.epoch) throw new ApiFailure(401);
      return value;
    } catch (error) {
      if (epoch === this.epoch && error instanceof ApiFailure && error.status === 401) this.clear();
      throw error;
    }
  }
  async logout(): Promise<boolean> {
    const token = this.current?.access;
    this.clear(); // Siempre salir localmente, incluso sin red; no restaurar respuesta tardía.
    let revoked = false;
    if (token) {
      try { await this.api.request('/auth/logout', 'POST', undefined, token); revoked = true; }
      catch { /* No prometer revocación remota sin respuesta. */ }
    }
    if (this.store) await this.storageReady(); // No dar borrado durable por confirmado si falló.
    return revoked;
  }
}
