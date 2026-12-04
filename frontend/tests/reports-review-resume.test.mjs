import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const initial = Object.fromEntries(['dashboard_totals_and_historical_balance', 'empty_month', 'applied_filter_summary',
  'network_error_and_retry', 'csv_uses_applied_not_edited_filter', 'native_save_cancel_and_cleanup',
  'native_save_bytes_and_cleanup', 'native_chooser_opened_only'].map(key => [key, true]));
function harness(saved = initial, temporary = 0) {
  const nodes = [], records = [], calls = [];
  const probe = { checks: {}, state: 'PENDIENTE', loginCount: 0, logoutCount: 0 };
  let mounted, page = 'login';
  const element = () => ({
    textContent: '', style: {}, listeners: {}, children: [], disabled: false,
    setAttribute() {}, append(node) { this.children.push(node); nodes.push(node); },
    addEventListener(name, callback) { this.listeners[name] = callback; },
    dispatchEvent() {}, click() { return this.listeners.click?.(); },
  });
  const email = element(), password = element();
  const logout = element(); logout.textContent = 'Cerrar sesión';
  logout.listeners.click = () => { probe.logoutCount++; page = 'login'; };
  const profile = element(); profile.textContent = 'Perfil'; profile.listeners.click = () => { page = 'profile'; };
  const document = {
    addEventListener(_name, callback) { mounted = callback; },
    createElement: element,
    body: { append(node) { nodes.push(node); } },
    getElementById: id => page === 'login' ? id === 'email' ? email : id === 'password' ? password : null : null,
    querySelector(selector) {
      if (selector === 'app-access form') return { requestSubmit() { probe.loginCount++; page = 'app'; } };
      if (selector === 'app-reporting') return page !== 'login' ? { textContent: 'Resumen ficticio' } : null;
      if (selector === 'app-reporting .totals') return page !== 'login' ? element() : null;
      if (selector.startsWith('app-shell')) return page !== 'login' ? element() : null;
      return null;
    },
    querySelectorAll(selector) {
      if (selector === '.tabs button') return [profile];
      if (selector === 'app-shell button') return page === 'profile' ? [logout] : [];
      return [];
    },
  };
  const window = { __reportsProbe: probe, Capacitor: { async nativePromise(plugin, method, options) {
    assert.equal(plugin, 'ReportsReview'); calls.push(method);
    if (method === 'resume') return { id: '11111111-1111-4111-8111-111111111111', checks: { ...saved }, source_evidence: 'result.json' };
    if (method === 'inspect') return { temporary_files: temporary };
    if (method === 'record') { records.push(JSON.parse(JSON.stringify(options))); return; }
    throw Error('UNEXPECTED_NATIVE_METHOD');
  } } };
  runInNewContext(readFileSync(new URL('../android/app/src/reportsReview/assets/public/reports-review-controls.js', import.meta.url), 'utf8'),
    { window, document, Event: class {}, setTimeout: callback => queueMicrotask(callback) });
  mounted();
  return { probe, calls, records, nodes, async click(label) {
    const button = nodes.find(node => node.textContent === label);
    assert.ok(button); await button.click();
  }, status: () => nodes.find(node => node.textContent.startsWith('No se declara éxito:'))?.textContent };
}
test('reproduce pérdida de RAM: finalizar una guía recién abierta no reconstruye ni aprueba resultados históricos', async () => {
  const h = harness();
  await h.click('Finalizar revisión');
  assert.match(h.status(), /REQUIRED_STEPS_INCOMPLETE/);
  assert.equal(h.records.length, 0); assert.equal(h.probe.loginCount, 0);
});
test('retoma ocho resultados guardados sin exportar, verifica cache y sesión ficticia nueva antes de finalizar', async () => {
  const h = harness();
  await h.click('Retomar revisión guardada');
  assert.equal(h.records.at(-1).state, 'EN_PROGRESO');
  assert.equal(h.probe.checks.temporary_cache_empty_on_resume, true);
  await h.click('Finalizar revisión');
  assert.equal(h.records.at(-1).state, 'EN_REVISION');
  assert.equal(h.probe.checks.continuation_fresh_login_logout, true);
  assert.equal(h.probe.checks.logout_and_cache_empty, true);
  assert.equal(h.probe.loginCount, 1); assert.equal(h.probe.logoutCount, 1);
  assert.deepEqual(h.calls, ['resume', 'inspect', 'record', 'inspect', 'record']);
  assert.equal(h.calls.includes('begin'), false); assert.equal(h.calls.includes('capture'), false);
});
test('no retoma evidencia incompleta ni convierte cache no vacía en éxito', async () => {
  const incomplete = harness({ dashboard_totals_and_historical_balance: true });
  await incomplete.click('Retomar revisión guardada');
  assert.match(incomplete.status(), /SAVED_EVIDENCE_INCOMPLETE/);
  assert.equal(incomplete.records.length, 0);
  const dirty = harness(initial, 1);
  await dirty.click('Retomar revisión guardada');
  assert.match(dirty.status(), /CACHE_NOT_EMPTY/);
  await dirty.click('Finalizar revisión');
  assert.notEqual(dirty.records.at(-1)?.state, 'EN_REVISION');
  assert.equal(dirty.probe.loginCount, 0);
});
test('continuación nativa exige paquete/optin/archivo único propio y escribe otro archivo, no result.json', () => {
  const java = readFileSync(new URL('../android/app/src/reportsReview/java/ec/fincontrol/app/ReportsReviewPlugin.java', import.meta.url), 'utf8');
  assert.match(java, /Boolean.TRUE.equals\(call.getBoolean\("confirmed"\)\)/);
  assert.match(java, /candidates.length != 1/); assert.match(java, /LinkOption.NOFOLLOW_LINKS/);
  assert.match(java, /"continuation-" \+ UUID.randomUUID/);
  assert.match(java, /new File\(directory, reportName\)/); assert.match(java, /"historical_checks", historicalChecks/);
  assert.match(java, /"source_evidence", "result.json"/);
});
