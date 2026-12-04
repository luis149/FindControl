import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { ApiClient } from '../dist/tests/api-client.js';
import { MemorySession } from '../dist/tests/session.js';
import { ReportsClient } from '../dist/tests/reports.js';
import { requireReportsReviewId } from '../operations/collect-reports-review.mjs';

const source = path => readFileSync(new URL(path, import.meta.url), 'utf8');
test('doble exclusivo de revisión responde al cliente real con totales/filtros/CSV válidos y errores sin fallbackred', async () => {
  const window = {};
  runInNewContext(source('../android/app/src/reportsReview/assets/public/reports-review-fixture.js'),
    { window, URL, URLSearchParams, Response, Date, TypeError });
  const session = new MemorySession(new ApiClient('https://synthetic.test', window.fetch));
  await session.login('reports@example.test', 'Contraseña ficticia');
  const client = new ReportsClient(session);
  const dashboard = await client.dashboard('2026-12');
  assert.equal(dashboard.balance.amount, '130.05'); assert.equal(dashboard.totals.net, '80.05');
  assert.equal((await client.dashboard('2026-11')).totals.net, '0.00');
  const filter = { from: '2026-12-01', to: '2027-01-01', type: 'expense' };
  assert.equal((await client.summary(filter)).totals.net, '-20.05');
  const csv = await client.csv(filter);
  assert.equal(csv.rows, 1); assert.match(csv.text, /'=/); assert.match(csv.text, /Educación 🌿/);
  assert.equal(window.__reportsProbe.csvQueries[0].type, 'expense');
  window.__reportsProbe.failRead = true;
  await assert.rejects(client.summary(filter));
  assert.equal((await client.summary(filter)).totals.expense, '20.05');
});
test('APK reportes separado sin red/MainActivity/proveedorlegacy y solo plugins acotados, sin SessionVault', () => {
  const manifest = source('../android/app/src/reportsReview/AndroidManifest.xml');
  const activity = source('../android/app/src/reportsReview/java/ec/fincontrol/app/ReportsReviewActivity.java');
  const plugin = source('../android/app/src/reportsReview/java/ec/fincontrol/app/ReportsReviewPlugin.java');
  const controls = source('../android/app/src/reportsReview/assets/public/reports-review-controls.js');
  assert.match(manifest, /android.permission.INTERNET" tools:node="remove"/);
  assert.match(manifest, /MainActivity" tools:node="remove"/);
  assert.match(manifest, /androidx.core.content.FileProvider" tools:node="remove"/);
  assert.match(activity, /ec.fincontrol.app.reportsreview/);
  assert.match(activity, /CsvExportPlugin.class, ReportsMemorySessionPlugin.class, ReportsReviewPlugin.class, AppPlugin.class/);
  assert.doesNotMatch(activity, /SecureSessionPlugin.class|BudgetAlertsPlugin.class|SessionVault/);
  assert.match(plugin, /saved_document_matches/); assert.match(plugin, /hasWindowFocus/);
  assert.match(controls, /Comprobar cancelación/); assert.match(controls, /Comprobar guardado/);
  assert.match(controls, /native_chooser_opened_only/); assert.match(controls, /UNAPPLIED_FILTER_EXPORTED/);
  assert.doesNotMatch(controls, /localStorage|sessionStorage|\.innerHTML/);
});
test('resultado de exportación no se borra al ocultar/revalidar la pantalla por selector Android', () => {
  const component = source('../src/app/features/reporting.component.ts');
  const clear = component.slice(component.indexOf('clear(): void'), component.indexOf("  @HostListener('window:fincontrol:foreground')"));
  const load = component.slice(component.indexOf('async load()'), component.indexOf('async exportCsv('));
  assert.doesNotMatch(clear + load, /exportMessage\.set\(''\)/);
  assert.match(clear, /summary.set\(undefined\)/); assert.match(clear, /appliedFilter = undefined/);
});
test('extracción QA exige opt-in/UUID y queda acotada a paquete/archivos propios sin eliminar datos', () => {
  const id = '11111111-1111-4111-8111-111111111111';
  assert.equal(requireReportsReviewId(['--confirm-collect-synthetic-reports', id]), id);
  for (const args of [[], [id], ['--confirm-collect-synthetic-reports', '../private'], ['--confirm-collect-synthetic-reports', id, 'extra']]) {
    assert.throws(() => requireReportsReviewId(args));
  }
  const script = source('../operations/collect-reports-review.mjs');
  assert.match(script, /ec.fincontrol.app.reportsreview/);
  assert.match(script, /89504e470d0a1a0a/); assert.match(script, /flag: 'wx'/);
  assert.doesNotMatch(script, /screencap|rmSync|unlinkSync|shell', 'rm|localStorage|backend\/\.env|readFileSync/);
});
