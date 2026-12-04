export interface StoredSession {
  version: 1;
  origin: string;
  refresh_token: string;
  refresh_expires_at: string;
  session_expires_at: string;
}
export interface SessionStore {
  read(): Promise<unknown>;
  write(value: StoredSession): Promise<void>;
  clear(): Promise<void>;
}
export class SecureStorageFailure extends Error {
  constructor() { super('No se pudo confirmar el almacenamiento seguro de la sesión.'); }
}
