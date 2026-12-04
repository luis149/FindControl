/** Vectores locales: las categorías propias conservan un icono de etiqueta. */
export function categoryVisual(name: string, global: boolean): { path: string; tone: string } {
  const icons: Record<string, { path: string; tone: string }> = {
    'alimentación': { path: 'M4 3v6m3-6v6m3-6v6M4 7h6M7 9v12M17 3v18m0-18c-4 3-4 9 0 9', tone: 'orange' },
    'transporte': { path: 'M5 16H3V9l3-5h12l3 5v7h-2M5 16h14M4 9h16M7 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4m10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4', tone: 'blue' },
    'educación': { path: 'm2 8 10-5 10 5-10 5-10-5m4 3v6l6 3 6-3v-6m4-3v9', tone: 'blue' },
    'entretenimiento': { path: 'M5 7h14l3 11-4 1-3-4H9l-3 4-4-1L5 7m1 4h4m-2-2v4m8-3h1m1 3h1', tone: 'amber' },
    'salud': { path: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3', tone: 'rose' },
    'vivienda': { path: 'm3 11 9-8 9 8M5 10v11h5v-7h4v7h5V10', tone: 'violet' },
    'compras': { path: 'M4 7h16l-1 14H5L4 7m4 0V5a4 4 0 0 1 8 0v2', tone: 'orange' },
    'trabajo': { path: 'M3 7h18v14H3V7m5 0V3h8v4M3 12l9 3 9-3m-9 1v4', tone: 'green' },
  };
  const key = name.toLocaleLowerCase('es').trim();
  return global && Object.hasOwn(icons, key) && icons[key]
    || { path: 'M3 3h8l10 10-8 8L3 11V3m4 4h.01', tone: 'violet' };
}
