// Contenido ficticio para revisar estilos reales sin una cuenta ni llamadas API.
import { readFileSync } from 'node:fs';
import { uiIconPath } from '../dist/tests/ui-icons.js';
import { categoryVisual } from '../dist/tests/category-visual.js';
import { reviewBrandImage } from './review-brand.mjs';

const source = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
export const ui = name => `<app-ui-icon><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${uiIconPath(name)}"/></svg></app-ui-icon>`;
const category = name => {
  const { path, tone } = categoryVisual(name, true);
  return `<app-category-icon><span class="icon ${tone}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></span></app-category-icon>`;
};
const iconsCss = source('app/shared/ui-icon.component.ts').match(/styles:\s*\[\s*`([\s\S]*?)`/)?.[1]
  .replaceAll(':host', 'app-ui-icon').replace(/\bsvg \{/g, 'app-ui-icon svg {');
const categoryCss = source('app/shared/category-icon.component.ts').match(/styles:\s*\[\s*`([\s\S]*?)`/)?.[1]
  .replaceAll(':host', 'app-category-icon').replace(/\bsvg \{/g, 'app-category-icon svg {');
if (!iconsCss || !categoryCss) throw Error('DESIGN_COMPONENT_CSS_NOT_FOUND');
const baseCss = source('styles.css').replace(/^@import .*;$/gm, '');
const brand = reviewBrandImage();
const assistantMark = source('app/features/assistant.component.html').match(/<span class="assistant-mascot"[\s\S]*?<\/span>/)?.[0]
  ?.replace('<app-mascot />', `<img width="144" height="164" alt="" src="data:image/svg+xml;base64,${Buffer.from(source('assets/illustrations/assistant-cat.svg')).toString('base64')}">`);
if (!assistantMark) throw Error('DESIGN_ASSISTANT_MARK_NOT_FOUND');
const navigation = (selected, tabs) => `<nav class="tabs" aria-label="Navegación de ejemplo">${tabs.map(([label, name]) => `<button type="button"${selected === label ? ' aria-current="page"' : ''}><span aria-hidden="true">${ui(name)}</span>${label}</button>`).join('')}</nav>`;
const balance = `<section class="balance"><div class="balance-title"><h2>Saldo general histórico</h2><button class="balance-visibility" type="button">${ui('eye')}Ocultar saldo</button></div><p class="balance-amount">$ 485.50</p><p>USD · Ingresos menos gastos. Las metas virtuales no lo descuentan.</p></section>`;
const totals = `<div class="totals"><section class="card income"><span class="metric-icon">${ui('income')}</span><h2>Ingresos</h2><strong>$ 850.00</strong></section><section class="card expense"><span class="metric-icon">${ui('expense')}</span><h2>Gastos</h2><strong>$ 364.50</strong></section></div>`;
const dashboard = `<div class="reporting"><div class="greeting"><div><p class="eyebrow">TU RESUMEN FINANCIERO</p><h2>Hola, Alex</h2></div><button class="icon-button" aria-label="Avisos">${ui('bell')}</button></div>${balance}${totals}<section class="card"><h2 class="icon-heading">${ui('chart')}Distribución de gastos</h2><div class="distribution"><div class="donut" aria-hidden="true" style="background:conic-gradient(#b58af6 0% 45%,#93c5fd 45% 75%,#fcd38a 75% 100%)"></div><ul class="legend"><li><span class="swatch" style="background:#b58af6"></span>Alimentación · 45%</li><li><span class="swatch" style="background:#93c5fd"></span>Transporte · 30%</li><li><span class="swatch" style="background:#fcd38a"></span>Otros · 25%</li></ul></div></section><div class="quick-actions"><button>${ui('goal')}Ver mis metas</button><button>${ui('spark')}Consultar asistente IA</button></div></div>`;
const rows = [
  ['Compras', 'Compra de la semana', '− $ 32.50', '14:20'],
  ['Transporte', 'Taxi a la universidad', '− $ 4.00', '12:35'],
  ['Alimentación', 'Almuerzo', '− $ 6.00', '12:00'],
  ['Salud', 'Farmacia', '− $ 8.50', '10:15'],
  ['Educación', 'Material de estudio', '− $ 12.00', '09:30'],
  ['Trabajo', 'Ingreso de ejemplo', '+ $ 100.00', '08:00'],
];
const movements = `<section class="ledger"><form class="search"><label for="movement-search">Buscar movimientos</label><div class="search-row"><input id="movement-search" type="search" placeholder="Descripción del movimiento"><button type="button">Buscar</button></div></form><div class="segments" role="group" aria-label="Tipo de movimiento"><button aria-pressed="true">Todos</button><button>Ingresos</button><button>Gastos</button></div><div class="actions"><button>Filtros de fecha y categoría</button><button>Categorías</button></div><section class="date-group"><h2>Hoy · Ejemplos ficticios</h2>${rows.map(([name, description, amount, hour]) => `<button class="movement-row" type="button">${category(name)}<span class="movement-description"><strong>${description}</strong><small>${name}</small></span><span class="amount${name === 'Trabajo' ? ' income' : ''}">${amount}<small>${hour}</small></span></button>`).join('')}</section><button class="add-movement" aria-label="Crear movimiento">+</button></section>`;
const budgets = `<section class="planning"><section class="card summary"><h2>Gasto total del mes</h2><strong>USD 364.50</strong><p>de USD 600.00</p><progress max="100" value="60.75" aria-label="Consumo general"></progress><p>60.75% del límite</p></section><div class="actions"><h2>Mis presupuestos</h2><button>＋ Crear presupuesto</button></div>${[['Alimentación', '180.00', '250.00', '72'], ['Transporte', '45.00', '100.00', '45'], ['Compras', '32.50', '80.00', '40.63']].map(([name, spent, limit, percentage]) => `<article class="card item"><div class="item-heading">${category(name)}<h3>${name}</h3></div><p>USD ${spent} de USD ${limit}</p><progress max="100" value="${percentage}" aria-label="Consumo de ${name}"></progress><p>${percentage}% · Dentro del límite</p><button>Editar límite</button></article>`).join('')}</section>`;
const assistant = `<section class="assistant"><header class="assistant-heading">${assistantMark}<div><p class="eyebrow">ASISTENTE CON GEMINI</p><h2>Análisis de tus finanzas</h2></div></header><p>Orientación educativa. No registra gastos, modifica movimientos ni ejecuta pagos.</p><div class="card configuration" role="status"><h3>Asistente pendiente de configuración</h3><p>No hay respuestas simuladas. Esta vista local no envía consultas.</p></div><button>Actualizar disponibilidad</button><section class="suggestions"><button>¿Cómo puedo organizar mis gastos?</button><button>Resume mi balance del mes</button></section><form><label for="month">Mes para analizar</label><input id="month" type="month" value="2026-12"><label for="question">Tu pregunta</label><textarea id="question" rows="3" placeholder="Escribe tu pregunta financiera…"></textarea><p class="hint">Vista sin conexión. No se envían datos a Google.</p><button class="primary" disabled>Enviar consulta</button></form></section>`;
export const views = [
  { name: 'inicio', label: 'Inicio', body: dashboard, css: 'reporting' },
  { name: 'movimientos', label: 'Movimientos', body: movements, css: 'movements' },
  { name: 'presupuestos', label: 'Presupuestos', body: budgets, css: 'planning' },
  { name: 'asistente', label: 'Asistente IA', body: assistant, css: 'assistant' },
];
export function designHtml(view) {
  const css = source(`app/features/${view.css}.component.css`);
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>FinControl · ${view.label} · Vista de diseño</title><style>${baseCss}\n${css}\n${iconsCss}\n${categoryCss}
/* Solo encuadre offline: no se ejecuta Ionic/Angular. */
.preview-header{padding:16px;background:var(--fc-surface);border-bottom:1px solid var(--fc-border)}
.preview-header .brand{color:var(--fc-text)}.preview-note{margin:0;padding:10px 16px;background:var(--fc-selected);color:var(--fc-accent);font-size:12px}
.tabs{position:sticky;bottom:0}.workspace{min-height:calc(100vh - 230px)}
</style></head><body><header class="preview-header"><div class="brand">${brand}<div><strong>FinControl</strong><small>Tu dinero, en buenas manos</small></div></div></header>
<p class="preview-note">Vista de diseño · datos ficticios · sin conexión</p><main class="workspace">${view.name === 'inicio' ? '' : `<h1>${view.label}</h1>`}${view.body}</main>
${navigation(view.name === 'asistente' ? 'Perfil' : view.label, [['Inicio', 'home'], ['Movimientos', 'movements'], ['Presupuestos', 'budget'], ['Metas', 'goal'], ['Perfil', 'profile']])}</body></html>`;
}
