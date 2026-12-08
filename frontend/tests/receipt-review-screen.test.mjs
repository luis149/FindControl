import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ReceiptReviewScreen, receiptDemoAdapter } from '../dist/tests/receipt-review-screen.js';

const candidate = () => ({ merchant: 'Papelería ficticia', date: '2026-12-03', total: '20.05', currency: 'USD', category: 'Educación' });
function fixture(extract = async () => candidate()) {
  const calls = [];
  const model = new ReceiptReviewScreen(() => undefined, scenario => ({
    available: true, extract(image, signal) { calls.push({ scenario, image, signal }); return extract(image, signal); },
  }));
  return { model, calls };
}
function fill(model) {
  model.edit('merchant', 'Comercio ficticio corregido'); model.edit('date', '2026-12-03');
  model.edit('time', '10:30'); model.edit('total', '100,10'); model.edit('category_id', model.categories[0].id);
}
test('pantalla de ejemplo no carga sola ni activa motor/privacidad; consentimiento literal antes del doble', async () => {
  const f = fixture();
  assert.equal(f.model.stage, 'idle'); assert.equal(f.model.consent, false); assert.equal(f.calls.length, 0);
  await f.model.start(); assert.equal(f.calls.length, 0); assert.ok(f.model.error.includes('datos ficticios'));
  f.model.setConsent('true'); await f.model.start(); assert.equal(f.calls.length, 0);
  f.model.setConsent(true); await f.model.start();
  assert.equal(f.calls.length, 1); assert.equal(f.model.stage, 'review');
  assert.equal(f.model.form.time, ''); assert.equal(f.model.form.category_id, '');
  assert.ok(f.model.categories.every(row => row.name.includes('ejemplo')));
});
test('corrección/confirmación prepara solo borrador inmutable, no hay confirmación implícita ni doble operación', async () => {
  const f = fixture(); f.model.setConsent(true); await f.model.start();
  f.model.prepare(); assert.equal(f.model.stage, 'review'); assert.equal(f.model.draft, undefined);
  fill(f.model); f.model.prepare(); assert.equal(f.model.draft, undefined);
  f.model.setReviewed(true); f.model.prepare();
  assert.equal(f.model.stage, 'prepared');
  assert.deepEqual(f.model.draft, { type: 'expense', category_id: f.model.categories[0].id,
    occurred_at: '2026-12-03T15:30:00.000Z', amount: '100.10', description: 'Comercio ficticio corregido' });
  assert.equal(f.model.draftLocal, '2026-12-03 · 10:30');
  assert.equal(Object.isFrozen(f.model.draft), true);
  assert.equal(f.model.candidates, undefined); assert.equal(f.model.consent, false);
  assert.ok(Object.values(f.model.form).every(value => value === ''));
  assert.ok(f.model.notice.includes('No se registró'));
  const draft = f.model.draft; f.model.prepare(); await f.model.start();
  assert.equal(f.model.draft, draft); assert.equal(f.calls.length, 1);
});
test('editar invalida revisión y limita tipos/tamaños; fecha/hora/categoría se eligen y validan', async () => {
  const f = fixture(); f.model.setConsent(true); await f.model.start(); fill(f.model);
  f.model.setReviewed(true); f.model.edit('total', '0.00');
  assert.equal(f.model.reviewed, false);
  f.model.setReviewed(true); f.model.prepare(); assert.equal(f.model.draft, undefined);
  f.model.edit('total', '20.05'); f.model.edit('time', ''); f.model.setReviewed(true); f.model.prepare();
  assert.equal(f.model.draft, undefined);
  f.model.edit('time', '10:30'); f.model.edit('category_id', '33333333-3333-4333-8333-333333333333');
  f.model.setReviewed(true); f.model.prepare(); assert.equal(f.model.draft, undefined);
  f.model.edit('total', 20.05); assert.ok(f.model.error); assert.equal(f.model.reviewed, false);
  f.model.edit('merchant', 'a'.repeat(241)); assert.ok(f.model.error);
  assert.throws(() => { f.model.form.total = '999.00'; });
});
test('campos faltantes no se inventan y el usuario puede completarlos explícitamente', async () => {
  const f = fixture(async () => ({ merchant: null, date: null, total: null, currency: 'USD', category: null }));
  f.model.setScenario('incomplete'); f.model.setConsent(true); await f.model.start();
  assert.equal(f.calls[0].scenario, 'incomplete');
  assert.ok(Object.values(f.model.form).every(value => value === ''));
  fill(f.model); f.model.setReviewed(true); f.model.prepare(); assert.equal(f.model.stage, 'prepared');
});
test('error del doble no expone mensajes internos ni reintenta solo; se puede cambiar escenario y repetir explícitamente', async () => {
  let fail = true;
  const f = fixture(async () => { if (fail) throw Error('PRIVATE fixture error'); return candidate(); });
  f.model.setScenario('error'); f.model.setConsent(true); await f.model.start();
  assert.equal(f.model.stage, 'error'); assert.equal(f.calls.length, 1);
  assert.equal(f.model.error.includes('PRIVATE'), false); assert.equal(f.model.draft, undefined);
  fail = false; f.model.setScenario('complete'); await f.model.start();
  assert.equal(f.calls.length, 2); assert.equal(f.model.stage, 'review');
});
test('cancelación/revocación/fondo borran datos; respuestas tardías y doble toque no restauran ejemplo', async () => {
  let release;
  const f = fixture(() => new Promise(resolve => { release = resolve; }));
  f.model.setConsent(true); const pending = f.model.start();
  assert.equal(f.model.stage, 'loading'); await f.model.start(); assert.equal(f.calls.length, 1);
  f.model.setScenario('error'); assert.equal(f.model.scenario, 'complete');
  f.model.setConsent(false); await pending; release(candidate()); await Promise.resolve();
  assert.equal(f.model.stage, 'idle'); assert.equal(f.model.candidates, undefined); assert.equal(f.model.consent, false);
  assert.ok(f.calls[0].image.bytes.every(byte => byte === 0)); assert.equal(f.calls[0].signal.aborted, true);
  const ready = fixture(); ready.model.setConsent(true); await ready.model.start(); fill(ready.model);
  ready.model.setReviewed(true); ready.model.prepare(); ready.model.background();
  assert.equal(ready.model.draft, undefined); assert.equal(ready.model.consent, false);
  assert.ok(Object.values(ready.model.form).every(value => value === ''));
  await ready.model.start(); assert.equal(ready.calls.length, 1); // No recarga automática tras fondo.
});
test('destruir durante carga descarta resultados y bloquea reinicio con el modelo antiguo', async () => {
  let release;
  const f = fixture(() => new Promise(resolve => { release = resolve; }));
  f.model.setConsent(true); const pending = f.model.start(); f.model.dispose(); await pending;
  release(candidate()); await Promise.resolve();
  f.model.setConsent(true); await f.model.start();
  assert.equal(f.calls.length, 1); assert.equal(f.model.stage, 'idle'); assert.equal(f.model.candidates, undefined);
});
test('adaptador por defecto de la demo es ficticio/abortable y distingue completo, vacío y error', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    for (const scenario of ['complete', 'incomplete', 'error']) {
      const f = new ReceiptReviewScreen(); f.setScenario(scenario); f.setConsent(true);
      const pending = f.start(); mock.timers.tick(350); await pending;
      assert.equal(f.stage, scenario === 'error' ? 'error' : 'review');
      if (scenario === 'incomplete') assert.equal(f.form.total, '');
      if (scenario === 'complete') assert.equal(f.form.total, '20.05');
      f.dispose();
    }
    const controller = new AbortController();
    const pending = receiptDemoAdapter('complete').extract({ mime: 'image/png', bytes: new Uint8Array() }, controller.signal);
    controller.abort(); await assert.rejects(pending, { code: 'CANCELLED' });
  } finally { mock.timers.reset(); }
});
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
test('UI Angular mantiene avisos ficticios, inputs con labels, estados/foco, limpieza y sin red/almacenamiento', () => {
  const component = read('../src/app/features/receipt-review.component.ts');
  const html = read('../src/app/features/receipt-review.component.html');
  const model = read('../src/app/core/receipt-review-screen.ts');
  const css = read('../src/app/features/receipt-review.component.css');
  assert.match(component, /imports: \[FormsModule, ChoiceComponent, ReceiptPreviewComponent, ReceiptExtractionComponent\]/);
  assert.match(html, /<app-receipt-preview \(normalized\)="normalizedImage.set\(\$event\)" \/>/);
  assert.match(component, /window:fincontrol:background/); assert.match(component, /screen.dispose\(\)/);
  assert.match(component, /requestAnimationFrame/); assert.match(component, /this.screen.background\(\); this.navigate.emit\(destination\)/);
  for (const id of ['receipt-merchant', 'receipt-date', 'receipt-time', 'receipt-total', 'receipt-category', 'receipt-reviewed'])
    assert.ok(html.includes(`for="${id}"`) && (html.includes(`id="${id}"`) || html.includes(`controlId="${id}"`)));
  for (const text of ['DEMOSTRACIÓN LOCAL', 'No introduzcas datos reales', 'NO GUARDADO', 'no se transferirá al formulario real'])
    assert.ok(html.includes(text));
  assert.match(html, /role="alert"/); assert.match(html, /role="status"/); assert.match(html, /aria-busy/);
  assert.match(html, /!vm.reviewed \|\| receiptForm.invalid/);
  assert.match(css, /min-height:48px/);
  assert.doesNotMatch(model + component + html, /localStorage|sessionStorage|indexedDB|LedgerService|AuthService|\.request\(|\.write\(|\bfetch\s*\(|innerHTML|type="file"|navigator\.mediaDevices|registerPlugin/);
});
test('entrada desde Perfil conserva cinco pestañas y atrás devuelve a Perfil sin tocar guard de sesión', () => {
  const shell = read('../src/app/features/shell.page.ts');
  const routes = read('../src/app/app.routes.ts');
  assert.match(shell, /Revisar factura de ejemplo/); assert.match(shell, /<app-receipt-review \(navigate\)="select\(\$event\)" \/>/);
  assert.match(shell, /if \(this.selected\(\) === 'Reportes' \|\| this.selected\(\) === 'Facturas' \|\| this.selected\(\) === 'Asistente IA'\) this.select\('Perfil'\)/);
  const tabs = shell.slice(shell.indexOf('readonly tabs = ['), shell.indexOf('readonly selected'));
  assert.equal((tabs.match(/label:/g) ?? []).length, 5); assert.doesNotMatch(tabs, /Facturas/);
  assert.match(routes, /path: 'app', canActivate: \[sessionGuard\]/);
});
