/** Vectores locales: las categorías propias conservan un icono de etiqueta. */
export function categoryVisual(name: string, global: boolean): { path: string; tone: string } {
  const icons: Record<string, { path: string; tone: string }> = {
    'alimentación': { path: 'M4 3v6m3-6v6m3-6v6M4 7h6M7 9v12M17 3v18m0-18c-4 3-4 9 0 9', tone: 'orange' },
    'transporte': { path: 'M9 6V3h6v3M3 12l3-6h12l3 6v7h-3m-12 0H3v-7Zm1 0h16M6 19h12M6 15h2m8 0h2M5 19v2h3v-2m8 0v2h3v-2', tone: 'amber' },
    'educación': { path: 'M12 5v16M12 5C9 2 5 3 2 4v15c3-1 7-2 10 2 3-4 7-3 10-2V4c-3-1-7-2-10 1ZM5 7l4 1M5 11l4 1m6-4 4-1m-4 5 4-1', tone: 'blue' },
    'entretenimiento': { path: 'M5 7h14l3 11-4 1-3-4H9l-3 4-4-1L5 7m1 4h4m-2-2v4m8-3h1m1 3h1', tone: 'amber' },
    'salud': { path: 'M3 7h18v14H3V7m5 0V3h8v4m-4 3v8m-4-4h8', tone: 'rose' },
    'vivienda': { path: 'm3 11 9-8 9 8M5 10v11h5v-7h4v7h5V10', tone: 'violet' },
    'compras': { path: 'M2 3h3l3 13h11l3-9H6m3 4h11M10 21a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3m8 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3', tone: 'orange' },
    'trabajo': { path: 'M3 7h18v14H3V7m5 0V3h8v4M3 12l9 3 9-3m-9 1v4', tone: 'green' },
  };
  const key = name.toLocaleLowerCase('es').trim();
  return global && Object.hasOwn(icons, key) && icons[key]
    || { path: 'M3 3h8l10 10-8 8L3 11V3m4 4h.01', tone: 'violet' };
}
