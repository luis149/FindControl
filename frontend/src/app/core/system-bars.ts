import { Capacitor, registerPlugin } from '@capacitor/core';

interface NativeSystemBars {
  setStyle(options: { style: 'LIGHT' | 'DARK'; bar: 'StatusBar' }): Promise<void>;
}
const bars = registerPlugin<NativeSystemBars>('SystemBars');
let tail = Promise.resolve();

// SystemBars de Capacitor9: LIGHT=fondo claro/iconos oscuros.
export function setStatusBarBackground(dark: boolean): void {
  if (!Capacitor.isNativePlatform()) return;
  tail = tail.then(() => bars.setStyle({ style: dark ? 'DARK' : 'LIGHT', bar: 'StatusBar' }))
    .catch(() => {}); // Cosmético: nunca alterar sesión ni seguridad por fallo de estilo.
}
