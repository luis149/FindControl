import { Capacitor, registerPlugin } from '@capacitor/core';
import { SecureStorageFailure, type SessionStore } from './session-store';

interface SecureSessionBridge {
  read(): Promise<{ value: string | null }>;
  write(options: { value: string }): Promise<void>;
  clear(): Promise<void>;
}
const bridge = registerPlugin<SecureSessionBridge>('SecureSession');
export function nativeSessionStore(): SessionStore | undefined {
  if (Capacitor.getPlatform() === 'web') return undefined; // Solo RAM en navegador.
  if (Capacitor.getPlatform() !== 'android') throw new SecureStorageFailure();
  return {
    read: async () => {
      try {
        const { value } = await bridge.read();
        if (value === null) return null;
        if (typeof value !== 'string' || value.length > 2048) throw new SecureStorageFailure();
        return JSON.parse(value) as unknown;
      } catch { throw new SecureStorageFailure(); }
    },
    write: async value => {
      try { await bridge.write({ value: JSON.stringify(value) }); }
      catch { throw new SecureStorageFailure(); }
    },
    clear: async () => {
      try { await bridge.clear(); }
      catch { throw new SecureStorageFailure(); }
    },
  };
}
