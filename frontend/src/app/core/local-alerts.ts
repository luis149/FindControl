import { Capacitor, registerPlugin } from '@capacitor/core';

interface BudgetAlertsBridge {
  status(): Promise<{ granted: boolean }>;
  request(): Promise<{ granted: boolean }>;
  enable(options: { enabled: boolean }): Promise<void>;
  show(options: { eventId: string }): Promise<{ shown: boolean }>;
  clear(): Promise<void>;
  disarm(): Promise<void>;
}
const bridge = registerPlugin<BudgetAlertsBridge>('BudgetAlerts');
export const localAlerts = {
  available: () => Capacitor.getPlatform() === 'android',
  permission: async () => localAlerts.available() && (await bridge.status()).granted,
  request: async () => localAlerts.available() && (await bridge.request()).granted,
  enable: async (enabled: boolean) => { if (localAlerts.available()) await bridge.enable({ enabled }); },
  show: async (eventId: string) => localAlerts.available() && (await bridge.show({ eventId })).shown,
  clear: async () => { if (localAlerts.available()) await bridge.clear(); },
  pause: async () => { if (localAlerts.available()) await bridge.disarm(); },
};
