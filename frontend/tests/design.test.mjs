import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { categoryVisual } from '../dist/tests/category-visual.js';
import { uiIconPath } from '../dist/tests/ui-icons.js';

const source = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
test('diseño: carrito de compras, taxi con rótulo, libros y botiquín locales distintos y fallback propio intacto', () => {
  const cart = categoryVisual('Compras', true), taxi = categoryVisual('Transporte', true);
  assert.match(cart.path, /^M2 3h3/); assert.match(cart.path, /1\.5/);
  assert.match(taxi.path, /^M9 6V3h6v3/); assert.equal(taxi.tone, 'amber');
  const paths = ['Compras', 'Transporte', 'Educación', 'Salud', 'Vivienda', 'Trabajo', 'Alimentación', 'Entretenimiento']
    .map(name => categoryVisual(name, true).path);
  assert.equal(new Set(paths).size, 8);
  for (const name of ['Compras', '<script>', 'constructor']) {
    assert.equal(categoryVisual(name, false).path, categoryVisual('Nueva', false).path);
  }
  for (const path of [...paths, uiIconPath('<img>'), uiIconPath('constructor')]) {
    assert.match(path, /^[MmLlHhVvCcSsQqTtAaZz\d.,\s-]+$/);
  }
});
test('diseño: cinco pestañas SVG, etiquetas y selección conservadas; iconos decorativos sin HTML remoto', () => {
  const shell = source('app/features/shell.page.ts');
  const tabs = shell.slice(shell.indexOf('readonly tabs = ['), shell.indexOf('readonly selected'));
  assert.equal((tabs.match(/label:/g) ?? []).length, 5);
  for (const name of ['home', 'movements', 'budget', 'goal', 'profile']) {
    assert.notEqual(uiIconPath(name), uiIconPath('unknown'));
    assert.ok(tabs.includes(`icon: '${name}'`));
  }
  assert.match(shell, /aria-current/); assert.match(shell, /tab\.label/);
  const icon = source('app/shared/ui-icon.component.ts');
  assert.match(icon, /aria-hidden="true"/); assert.match(icon, /focusable="false"/);
  assert.doesNotMatch(icon, /innerHTML|fetch\(|https:|localStorage/);
});
test('diseño: presupuestos respetan icono global y datos; fuentes sin descargas, tacto y movimiento reducido', () => {
  assert.match(source('app/features/planning.component.html'), /\[global\]="globalCategory\(row\.category_id\)"/);
  assert.match(source('app/features/planning.component.ts'), /is_global === true/);
  const css = source('styles.css');
  assert.match(css, /--fc-font-display:/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /transition: none !important/);
  assert.match(css, /button \{[^}]*min-height: 48px/);
  assert.doesNotMatch(css, /@font-face|url\(https?:/);
  assert.doesNotMatch(source('app/features/shell.page.ts'), /pelusita-concept|pelusa/i);
});
