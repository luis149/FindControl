import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { buildReview } from './build-review.mjs';

const source = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const tokens = Object.fromEntries([...source('tokens.css').matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((match) => [match[1], match[2]]));
function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map((value) => {
    const component = Number.parseInt(value, 16) / 255;
    return component <= 0.04045 ? component / 12.92 : ((component + 0.055) / 1.055) ** 2.4;
  });
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
function contrast(first, second) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
for (const [foreground, background] of [
  ['text', 'surface'], ['muted', 'surface'], ['muted', 'background'],
  ['surface', 'forest'], ['surface', 'primary'],
  ['income', 'income-soft'], ['expense', 'expense-soft'],
  ['income', 'surface'], ['expense', 'surface'],
  ['orange', 'surface'], ['blue', 'surface'], ['purple', 'surface'], ['yellow', 'surface'],
]) {
  test(`Contraste AA de tokens ${foreground}/${background}`, () => {
    const ratio = contrast(tokens[foreground], tokens[background]);
    assert.ok(ratio >= 4.5, `Contraste ${ratio.toFixed(2)}:1 < 4.5:1`);
  });
}
test('El prototipo no conecta proveedores ni almacena datos', () => {
  const script = ['prototype.js', 'secondary.js', 'validation.js'].map(source).join('\n');
  assert.doesNotMatch(script, /\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB)\b/);
  assert.match(source('index.html'), /connect-src 'none'/);
  assert.doesNotMatch(source('index.html'), /https?:\/\//);
});
const validate = (kind, values) => runInNewContext(
  `${source('validation.js')}\nprototypeValidation(kind, values)`, { kind, values },
);
test('Montos exactos: precisión, cero y límite de retiro', () => {
  for (const amount of ['-1', '1.001', '1e2', 'NaN', '01.00', '', '1000000000000.00']) {
    assert.equal(validate('movement', { amount }).field, 'amount');
  }
  assert.equal(validate('movement', { amount: '0' }).field, 'amount');
  assert.equal(validate('budget', { amount: '0.00' }), null);
  assert.equal(validate('movement', { amount: '0,01' }), null);
  assert.equal(validate('withdrawal', { amount: '70.01', available: '70.00' }).field, 'amount');
  assert.equal(validate('withdrawal', { amount: '70.00', available: '70.00' }), null);
  assert.equal(runInNewContext(`${source('validation.js')}\nprototypeCents('999999999999.99')`), 99999999999999n);
});
test('Rango temporal y confirmación destructiva explícitos', () => {
  assert.equal(validate('filters', { from: '2026-12-01', to: '2026-11-01' }).field, 'to');
  assert.equal(validate('reports', { from: '2026-11-01', to: '2026-11-30' }), null);
  assert.equal(validate('delete-account', { confirmation: 'eliminar' }).field, 'confirmation');
  assert.equal(validate('delete-account', { confirmation: 'ELIMINAR' }), null);
});
test('Contraseñas ficticias: puntos de código y coincidencia sin normalizar', () => {
  assert.equal(validate('register', { password: '123', confirmPassword: '123' }).field, 'password');
  const password = '🌱'.repeat(15);
  assert.equal(validate('register', { password, confirmPassword: password }), null);
  assert.equal(validate('reset-password', { password: 'a'.repeat(129) }).field, 'password');
  assert.equal(validate('register', { password: 'a'.repeat(15), confirmPassword: 'a'.repeat(15) + ' ' }).field, 'confirm-password');
});
test('La referencia no se incrusta como interfaz y el logo es vector propio', () => {
  assert.doesNotMatch(source('index.html') + source('prototype.css'), /fincontrol-referencia/);
  assert.match(source('logo.svg'), /<svg/);
  assert.doesNotMatch(source('logo.svg'), /<image/);
});
test('Tokens mínimos de tacto, áreas seguras y foco explícito', () => {
  assert.match(source('tokens.css'), /--touch: 48px/);
  assert.match(source('prototype.css'), /safe-area-inset-bottom/);
  assert.match(source('prototype.css'), /focus-visible/);
});
test('Archivo de revisión autocontenido reproducible y con CSP por hashes', () => {
  const html = buildReview();
  assert.equal(source('../../docs/design/mobile-review/fincontrol-review.html'), html);
  assert.match(html, /script-src 'sha256-[A-Za-z0-9+/=]+'/);
  assert.match(html, /style-src 'sha256-[A-Za-z0-9+/=]+'/);
  assert.doesNotMatch(html, /unsafe-inline|unsafe-eval|<script src=|<link rel="stylesheet"/);
  assert.match(html, /connect-src 'none'/);
});
