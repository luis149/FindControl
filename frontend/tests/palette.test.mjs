import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
const tokens = Object.fromEntries([...css.matchAll(/--fc-([\w-]+):\s*(#[a-f\d]{6}(?:[a-f\d]{2})?);/gi)]
  .map(([, key, value]) => [key, value]));
const definedTokens = new Set([...css.matchAll(/--fc-([\w-]+):/g)].map(([, key]) => key));
function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255)
    .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
}
function contrast(a, b) {
  const values = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (values[1] + .05) / (values[0] + .05);
}
test('paleta oscura amatista: textos, semántica y extremos de degradado con contraste mínimo AA', () => {
  for (const surface of ['background', 'surface', 'surface-raised', 'selected']) {
    for (const foreground of ['text', 'muted', 'accent', 'income', 'expense']) {
      assert.ok(contrast(tokens[foreground], tokens[surface]) >= 4.5, `${foreground}/${surface}`);
    }
    assert.ok(contrast(tokens.focus, tokens[surface]) >= 3, `focus/${surface}`);
  }
  for (const end of ['primary', 'primary-end']) assert.ok(contrast('#ffffff', tokens[end]) >= 4.5);
  for (const [fg, bg] of [['expense', 'error-surface'], ['warning', 'warning-surface']]) {
    assert.ok(contrast(tokens[fg], tokens[bg]) >= 4.5, `${fg}/${bg}`);
  }
  for (const tone of ['orange', 'blue', 'violet', 'amber', 'rose', 'green']) {
    assert.ok(contrast(tokens[`icon-${tone}`], tokens[`icon-${tone}-bg`]) >= 4.5, tone);
  }
  assert.ok(contrast(tokens['input-border'], tokens['surface-raised']) >= 3);
  assert.notEqual(tokens.income, tokens.expense);
  for (const name of ['card-gradient', 'income-gradient', 'expense-gradient']) {
    const value = new RegExp(`--fc-${name}:([^;]+);`).exec(css)?.[1];
    assert.ok(value, name);
    for (const background of value.match(/#[a-f\d]{6}/gi) ?? []) {
      assert.ok(contrast(tokens.text, background) >= 4.5, `text/${name}`);
      assert.ok(contrast(tokens.muted, background) >= 4.5, `muted/${name}`);
    }
  }
});
test('colores centralizados en componentes; fuentes locales, foco y privacidad coherentes', () => {
  for (const name of ['assistant', 'movements', 'planning', 'reporting', 'receipt-review']) {
    const source = readFileSync(new URL(`../src/app/features/${name}.component.css`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /#[a-f\d]{3,8}\b/i, name);
    for (const [, token] of source.matchAll(/var\(--fc-([\w-]+)\)/g)) {
      assert.ok(definedTokens.has(token), token);
    }
  }
  assert.match(css, /--ion-font-family: 'Segoe UI', Roboto, system-ui, sans-serif/);
  assert.match(css, /--fc-font-display:/);
  assert.doesNotMatch(css, /fonts\.google|@font-face|url\(https?:/);
  assert.match(css, /color-scheme: dark/);
  assert.match(css, /\.privacy-screen[^}]*background: var\(--fc-background\)/);
  assert.match(css, /:focus-visible[^}]*var\(--fc-focus\)/);
});
test('tema oscuro mantiene píldoras, campos y panel moderno sin alterar su geometría', () => {
  assert.equal(tokens.background, '#0c0f19');
  assert.equal(tokens.primary, '#7c3aed');
  assert.match(css, /button \{[^}]*border-radius: 999px/);
  assert.match(css, /\.choice-trigger \{[^}]*min-height:56px[^}]*border-radius:18px/);
  assert.match(css, /\.choice-panel \{[^}]*border-radius:32px/);
  assert.match(css, /\.choice-panel::backdrop[^}]*blur\(6px\)/);
});
