// Mantiene las láminas HTML antiguas sin red tras el cambio autorizado de logo.
import { readFileSync } from 'node:fs';
export function reviewBrandImage() {
  const bytes = readFileSync(new URL('../src/assets/brand/fincontrol-mark.webp', import.meta.url));
  return `<img class="brand-mark" width="52" height="52" alt="" aria-hidden="true" src="data:image/webp;base64,${bytes.toString('base64')}">`;
}
