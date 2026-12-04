import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const base = '../android/app/src/notificationReview/';
const load = name => readFileSync(new URL(base + name, import.meta.url), 'utf8');
const script = load('assets/notification-review/review.js');
async function harness() {
  const ids = ['prepare', 'block', 'verify', 'restore', 'deliver', 'repeat', 'cleanup', 'state', 'report'];
  const nodes = Object.fromEntries(ids.map(id => [id, {
    disabled: true, textContent: '', addEventListener(_event, listener) { this.listener = listener; },
  }]));
  const state = { blocked: false, appEnabled: true, enabled: false, active: 0, reserved: false, calls: [] };
  const nativePromise = async (plugin, method, options = {}) => {
    state.calls.push({ plugin, method, options });
    if (plugin === 'NotificationReview') {
      if (method === 'begin') return { eventId: '12345678-1234-1234-1234-123456789abc' };
      if (method === 'settings') return {};
      if (method === 'inspect') return { active: state.active, reserved: state.reserved,
        channelExists: true, channelBlocked: state.blocked, appEnabled: state.appEnabled };
      if (method === 'cleanup') { state.active = 0; state.reserved = false; return {}; }
    }
    if (plugin === 'BudgetAlerts') {
      const granted = !state.blocked && state.appEnabled;
      if (method === 'request' || method === 'status') return { granted };
      if (method === 'enable') { state.enabled = options.enabled && granted; return {}; }
      if (method === 'disarm') { state.enabled = false; return {}; }
      if (method === 'show') {
        const shown = state.enabled && granted && !state.reserved;
        if (shown) { state.active = 1; state.reserved = true; }
        return { shown };
      }
    }
    throw Error('UNEXPECTED_NATIVE_CALL');
  };
  vm.runInNewContext(script, {
    document: { getElementById: id => nodes[id], querySelectorAll: () => ids.slice(0, 7).map(id => nodes[id]) },
    window: { Capacitor: { nativePromise }, setTimeout: callback => callback() },
  });
  await new Promise(resolve => setImmediate(resolve));
  return { state, nodes, result: () => JSON.parse(nodes.report.textContent),
    click: async id => { assert.equal(nodes[id].disabled, false, `${id} debe estar habilitado`); await nodes[id].listener(); } };
}
test('APK de revisión aislado: paquete distinto, sin red/MainActivity y plugins limitados', () => {
  const manifest = load('AndroidManifest.xml');
  const activity = load('java/ec/fincontrol/app/NotificationReviewActivity.java');
  const plugin = load('java/ec/fincontrol/app/NotificationReviewPlugin.java');
  const gradle = readFileSync(new URL('../android/app/build.gradle', import.meta.url), 'utf8');
  assert.match(gradle, /applicationIdSuffix "\.notificationreview"/);
  assert.match(manifest, /android.permission.INTERNET" tools:node="remove"/);
  assert.match(manifest, /ec.fincontrol.app.MainActivity" tools:node="remove"/);
  assert.match(manifest, /android.intent.category.LAUNCHER/);
  assert.match(activity, /Arrays.asList\(BudgetAlertsPlugin.class, NotificationReviewPlugin.class\)/);
  assert.match(activity, /setDomStorageEnabled\(false\)/);
  assert.match(activity, /setWebContentsDebuggingEnabled\(false\)/);
  assert.match(plugin, /"ec.fincontrol.app.notificationreview".equals/);
  assert.match(plugin, /Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS/);
  assert.match(plugin, /manager.cancel\("fc-budget-" \+ key, 0\)/);
  assert.match(plugin, /edit\(\).remove\(key\).commit\(\)/);
  assert.doesNotMatch(plugin + script, /grantRuntimePermission|revokeRuntimePermission|setImportance|deleteNotificationChannel|\.clear\(|fetch\(|localStorage|sessionStorage/);
});
test('flujo manual completo con puente DOBLE: bloqueo sin reservar, entrega/dedupe y limpieza', async () => {
  const h = await harness();
  assert.equal(h.result().status, 'PENDIENTE');
  await h.click('prepare'); await h.click('block');
  h.state.blocked = true;
  await h.click('verify');
  assert.equal(h.result().blocked, true);
  assert.equal(h.state.reserved, false);
  await h.click('restore'); h.state.blocked = false;
  await h.click('deliver'); assert.equal(h.state.active, 1);
  await h.click('repeat'); assert.equal(h.result().dedupe, true);
  await h.click('cleanup');
  assert.equal(h.result().status, 'EN_REVISION');
  assert.equal(h.state.reserved, false); assert.equal(h.state.active, 0);
});
test('no confundir canal habilitado o permiso global denegado con prueba de canal bloqueado', async () => {
  for (const mode of ['enabled', 'global-disabled']) {
    const h = await harness();
    await h.click('prepare'); await h.click('block');
    h.state.blocked = mode === 'global-disabled';
    h.state.appEnabled = mode !== 'global-disabled';
    await h.click('verify');
    assert.equal(h.result().status, 'BLOQUEADA');
    assert.equal(h.result().blocked, false);
    assert.equal(h.state.calls.filter(call => call.method === 'show').length, 0);
  }
});
test('limpiar anticipadamente no declara PASS ni permite avanzar sin los pasos anteriores', async () => {
  const h = await harness();
  assert.equal(h.nodes.deliver.disabled, true); assert.equal(h.nodes.repeat.disabled, true);
  await h.click('prepare'); await h.click('cleanup');
  assert.equal(h.result().status, 'INCOMPLETA'); assert.equal(h.result().cleanup, true);
});
test('canal cambiado antes de dedupe no acredita ausencia de duplicado', async () => {
  const h = await harness();
  await h.click('prepare'); await h.click('block'); h.state.blocked = true;
  await h.click('verify'); await h.click('restore'); h.state.blocked = false;
  await h.click('deliver'); h.state.blocked = true;
  await h.click('repeat');
  assert.equal(h.result().dedupe, false); assert.equal(h.result().status, 'BLOQUEADA');
});
