import { Capacitor, registerPlugin } from '@capacitor/core';
import { ReceiptCameraFailure, type ReceiptCameraPort } from './receipt-camera';

interface ReceiptCameraBridge {
  capture(options: { confirmed: true }): Promise<unknown>;
  cancel(options: { confirmed: true }): Promise<unknown>;
  clear(options: { confirmed: true }): Promise<unknown>;
}
const bridge = registerPlugin<ReceiptCameraBridge>('ReceiptCamera');
const available = () => Capacitor.getPlatform() === 'android' && Capacitor.isPluginAvailable('ReceiptCamera');
function cleared(value: unknown): void {
  if (!value || typeof value !== 'object' || !Object.hasOwn(value, 'cleared')
    || (value as Record<string, unknown>)['cleared'] !== true) throw new ReceiptCameraFailure('RECEIPT_CAMERA_CLEANUP_FAILED');
}
export const receiptCamera: ReceiptCameraPort = {
  available,
  async capture() {
    if (!available()) throw new ReceiptCameraFailure('RECEIPT_CAMERA_UNAVAILABLE');
    return bridge.capture({ confirmed: true });
  },
  async cancel() { if (available()) cleared(await bridge.cancel({ confirmed: true })); },
  async clear() { if (available()) cleared(await bridge.clear({ confirmed: true })); },
};
