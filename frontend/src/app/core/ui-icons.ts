/** Iconos propios, locales y decorativos. Nunca se interpreta SVG de la API. */
const fallback = 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3';
const paths: Record<string, string> = {
  home: 'm3 10 9-7 9 7M5 9v11h5v-6h4v6h5V9',
  movements: 'M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4',
  budget: 'M4 5h16v15H4V5m3-3v6m10-6v6M4 10h16m-12 4h3m3 0h2m-8 3h3',
  goal: 'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5m-5 0 8-8m-4 0h4v4',
  profile: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 8 0 0 1 16 0v2',
  bell: 'M5 16h14l-2-3V9a5 5 0 0 0-10 0v4l-2 3m5 4h4M12 2v2',
  income: 'M5 16 16 5M7 5h9v9M4 21h16',
  expense: 'm5 5 11 11M7 16h9V7M4 21h16',
  chart: 'M4 20h17M7 16v-5m5 5V6m5 10V3',
  spark: fallback,
  assistant: 'M12 2v3M4 10H2m20 0h-2M7 5h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Zm1 6v3m8-3v3m-7 3h6',
  shield: 'm12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3m-4 9 3 3 5-6',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12m13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  plus: 'M12 4v16M4 12h16',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
};
export function uiIconPath(name: string): string {
  return Object.hasOwn(paths, name) ? paths[name] ?? fallback : fallback;
}
