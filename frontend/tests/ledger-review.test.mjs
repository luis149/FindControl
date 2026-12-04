import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { categoryVisual } from '../dist/tests/category-visual.js';

const source = readFileSync(new URL('../android/app/src/debug/assets/ledger-fixture.js', import.meta.url), 'utf8');
function fixture(native = true) {
  const confirm = () => false, window = { confirm };
  runInNewContext(source, { window, location: { href: `https://localhost/${native ? '?review-controls=1' : ''}` },
    URL, Response, crypto, structuredClone, setTimeout });
  return { window, confirm, get: async query => {
    const response = await window.fetch(`https://synthetic.test/v1/transactions?${query}`);
    return { status: response.status, body: await response.json() };
  } };
}
test('doble de revisión preserva confirmación nativa opt-in y doble previo por defecto', () => {
  const { window, confirm } = fixture();
  assert.equal(window.confirm, confirm);
  assert.equal(window.confirm(), false);
  assert.equal(fixture(false).window.confirm(), true);
});
test('doble paginado:65IDs únicos/30+30+5, filtros reinician recorrido, fechas superior excluido', async () => {
  const { window, get } = fixture(); window.__ledgerProbe.seedPages();
  const a = await get('limit=30'), b = await get(`limit=30&cursor=${a.body.page.next_cursor}`);
  const c = await get(`limit=30&cursor=${b.body.page.next_cursor}`);
  assert.deepEqual([a.body.data.length, b.body.data.length, c.body.data.length], [30, 30, 5]);
  assert.equal(c.body.page.next_cursor, null);
  const all = [...a.body.data, ...b.body.data, ...c.body.data];
  assert.equal(new Set(all.map(row => row.id)).size, 65);
  assert.equal(all[0].description, 'Ensayo página 01');
  assert.equal(all.at(-1).description, 'Ensayo página 65');
  assert.equal((await get('type=expense&limit=100')).body.data.length, 33);
  assert.equal((await get('q=página%2065')).body.data.length, 1);
  assert.equal((await get('from=2026-11-26&to=2026-11-27&limit=100')).body.data.length, 65);
  assert.equal((await get('to=2026-11-26')).body.data.length, 0);
  assert.equal((await get('cursor=bad')).status, 400);
});
test('doble de lectura fallida se recupera sin mutar registros y sin éxito ficticio inicial', async () => {
  const { window, get } = fixture(); window.__ledgerProbe.seedPages();
  window.__ledgerProbe.failRead = true;
  await assert.rejects(get(''), /Synthetic read unavailable/);
  assert.equal(window.__ledgerProbe.rows(), 65); assert.equal(window.__ledgerProbe.writes, 0);
  assert.equal((await get('')).body.data.length, 30);
});
test('iconos por categoría global, fallback propio y contraste AA de textos/paleta', () => {
  assert.notEqual(categoryVisual('Alimentación', true).path, categoryVisual('Trabajo', true).path);
  assert.equal(categoryVisual('  SALUD ', true).tone, 'rose');
  assert.equal(categoryVisual('Salud', false).path, categoryVisual('Nueva', false).path);
  assert.equal(categoryVisual('<script>', true).tone, 'violet');
  assert.equal(categoryVisual('constructor', true).tone, 'violet');
  function luminance(hex) {
    const parts = hex.match(/[a-f\d]{2}/gi).map(value => parseInt(value, 16) / 255)
      .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
    return parts[0] * .2126 + parts[1] * .7152 + parts[2] * .0722;
  }
  for (const [fg, bg] of [
    ['ffffff', '064e3b'], ['ffffff', '166534'], ['0f172a', 'ffffff'], ['475569', 'ffffff'],
    ['475569', 'f8fafc'], ['475569', 'e9f0ed'], ['b91c1c', 'f8fafc'], ['166534', 'f8fafc'],
    ['713f12', 'fffbeb'], ['9a3412', 'ffedd5'], ['1e40af', 'dbeafe'],
    ['5b21b6', 'ede9fe'], ['92400e', 'fef3c7'], ['9f1239', 'ffe4e6'], ['166534', 'dcfce7'],
  ]) {
    const values = [luminance(fg), luminance(bg)].sort((a, b) => a - b);
    assert.ok((values[1] + .05) / (values[0] + .05) >= 4.5, `${fg}/${bg}`);
  }
});
test('revisión Android exige diálogo nativo sin autoaceptar, cancelación sin writes y paginación/zoom/foco', () => {
  const activity = readFileSync(new URL('../android/app/src/debug/java/ec/fincontrol/app/LedgerPreviewActivity.java', import.meta.url), 'utf8');
  const instrument = readFileSync(new URL('../android/app/src/androidTest/java/ec/fincontrol/app/LedgerReviewInstrumentedTest.java', import.meta.url), 'utf8');
  assert.match(activity, /getBooleanExtra\("review-controls", false\)/);
  assert.match(activity, /setNegativeButton\("Cancelar"/);
  assert.match(activity, /setOnCancelListener/);
  assert.match(activity, /finishConfirmation\(false\)/);
  assert.match(instrument, /nativeButton\("Cancelar"\)/);
  assert.match(instrument, /nativeButton\("Confirmar"\)/);
  assert.match(instrument, /text.equalsIgnoreCase/);
  assert.match(instrument, /REVIEW_CANCEL_NO_WRITE/);
  assert.match(instrument, /setTextZoom\(200\)/);
  assert.match(instrument, /PixelCopy.request\(activity.getWindow\(\), rectangle/);
  assert.match(instrument, /getLocationInWindow/);
  assert.match(instrument, /originalHeadingHeight \* 1.5/);
  assert.match(instrument, /scrollIntoView/);
  assert.match(instrument, /"ec.fincontrol.app".contentEquals/);
  assert.match(instrument, /list\(activity, 65\)/);
  assert.doesNotMatch(instrument, /MainActivity.class|LedgerNetworkActivity.class|SessionVault|settings put|setFontScale/);
});
