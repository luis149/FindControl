import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { reviewBrandImage } from '../operations/review-brand.mjs';

const source = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
test('referencia: logo F aprobado local, sin sustituirlo por otro logo ni usar imágenes de pantalla', () => {
  const brand = source('app/shared/brand.component.ts');
  assert.match(brand, /src="assets\/brand\/fincontrol-mark\.webp"/);
  assert.match(brand, /alt="" aria-hidden="true"/);
  assert.doesNotMatch(brand, /<svg|https?:|innerHTML/);
  const image = readFileSync(new URL('../src/assets/brand/fincontrol-mark.webp', import.meta.url));
  assert.equal(createHash('sha256').update(image).digest('hex'), '12dcb9b62bd4e777ef8cdc8f5f269338f031b2fa11e104805ca90b2fc2ae114e');
  assert.ok(reviewBrandImage().includes(image.toString('base64')));
  const wallet = source('assets/illustrations/wallet.svg');
  assert.match(wallet, /<linearGradient/);
  assert.doesNotMatch(wallet, /<script|<image|<foreignObject|href=|url\((?!#)/i);
});
test('referencia: UI real conserva datos, cinco destinos, saldo ocultable y proveedores apagados', () => {
  const template = source('app/features/reporting.component.html');
  assert.match(template, /data\.balance\.amount/);
  assert.match(template, /data\.totals\.income/);
  assert.match(template, /data\.totals\.expense/);
  assert.match(template, /hidden\(\) \? '••••••'/);
  assert.match(template, /class="balance-waves"/);
  assert.match(template, /assets\/illustrations\/wallet\.svg/);
  assert.match(template, /<details class="period-disclosure">/);
  assert.match(template, /id="dashboard-month"/);
  assert.doesNotMatch(template, /485\.50|850\.00|364\.50|Alex|badge.*Nuevo/);
  const preview = source('review/main.ts');
  assert.match(preview, /<app-reporting/);
  assert.match(preview, /useValue/);
  assert.doesNotMatch(source('main.ts'), /review\/|__designReview/);
});
