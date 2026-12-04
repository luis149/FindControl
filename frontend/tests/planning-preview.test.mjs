import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { requirePreviewAuthorization } from '../operations/verify-planning-preview.mjs';
const source = readFileSync(new URL('../android/app/src/debug/assets/public/planning-fixture.js', import.meta.url), 'utf8');
function fixture() {
  const window = {};
  runInNewContext(source, { window, URL, Response, crypto, structuredClone, Date });
  const call = (path, method = 'GET', body, key) => window.fetch(`https://synthetic.test/v1${path}`, {
    method, headers: { ...(key ? { 'Idempotency-Key': key } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  return { window, call };
}
test('sandboxplanning:fixturedebug sin fallbackred y clave estable/replay sin doble presupuesto', async () => {
  const { window, call } = fixture(), key = crypto.randomUUID();
  const body = { month: '2026-12', amount: '0.00', category_id: null };
  window.__planningProbe.loseNext = true;
  await assert.rejects(call('/budgets', 'POST', body, key));
  const replay = await call('/budgets', 'POST', body, key);
  assert.equal(replay.status, 201); assert.equal(window.__planningProbe.budgets(), 1);
  assert.equal(window.__planningProbe.replay, 1);
  const list = await (await call('/budgets?month=2026-12')).json();
  assert.equal(list.data[0].percentage, null);
  assert.equal((await call('/unknown')).status, 404);
});
test('sandboxplanning:metas125, retiroexcesivo sin cambio y preferencia real del doble', async () => {
  const { call, window } = fixture();
  const goal = (await (await call('/goals', 'POST', { name: 'Estudios', target_amount: '200.00', target_date: '2027-06-30' }, crypto.randomUUID())).json()).data;
  const entry = (amount, type = 'contribution') => ({ amount, type, occurred_at: '2026-12-01T09:00:00-05:00' });
  for (const amount of ['50.00', '200.00']) assert.equal((await call(`/goals/${goal.id}/entries`, 'POST', entry(amount), crypto.randomUUID())).status, 201);
  const current = (await (await call('/goals')).json()).data[0];
  assert.equal(current.accumulated, '250.00'); assert.equal(current.percentage, '125.00');
  assert.equal((await call(`/goals/${goal.id}/entries`, 'POST', entry('250.01', 'withdrawal'), crypto.randomUUID())).status, 409);
  assert.equal(window.__planningProbe.entries(), 2);
  await call('/me/preferences', 'PATCH', { notification_enabled: false });
  assert.equal((await (await call('/me/preferences')).json()).data.notification_enabled, false);
});
test('sandboxplanning:aislamiento Android sin MainActivity/bridge y capturas acotadas', () => {
  const activity = readFileSync(new URL('../android/app/src/debug/java/ec/fincontrol/app/PlanningPreviewActivity.java', import.meta.url), 'utf8');
  const java = readFileSync(new URL('../android/app/src/androidTest/java/ec/fincontrol/app/PlanningPreviewInstrumentedTest.java', import.meta.url), 'utf8');
  const collector = readFileSync(new URL('../operations/collect-planning-preview.mjs', import.meta.url), 'utf8');
  assert.match(activity, /extends LedgerPreviewActivity/);
  assert.match(activity, /planning-fixture.js/);
  assert.match(java, /synthetic-only/); assert.match(java, /review-controls/);
  assert.match(java, /PixelCopy.request/); assert.match(java, /setTextZoom\(200\)/);
  assert.match(java, /CANCEL_DELETED_GOAL/); assert.match(java, /PLANNING_ISOLATION/);
  assert.match(collector, /CAPTURE_UUID_REQUIRED/); assert.match(collector, /flag: 'wx'/);
  assert.doesNotMatch(activity + java + collector, /MainActivity\.class|SessionVault|pm.*clear|rm -r|POST_NOTIFICATIONS|grantRuntimePermission/);
});
test('ejecutorUI8:permiso/UUID/Windows obligatorios y no aprobar por adbexit0sinJUnit', () => {
  const id = crypto.randomUUID();
  assert.equal(requirePreviewAuthorization(['--confirm-synthetic-ui-review', id], 'win32'), id);
  for (const args of [[], [id], ['--confirm-synthetic-ui-review', '../escape'], ['--confirm-synthetic-ui-review', id, '--force']]) {
    assert.throws(() => requirePreviewAuthorization(args, 'win32'));
  }
  assert.throws(() => requirePreviewAuthorization(['--confirm-synthetic-ui-review', id], 'linux'));
  const runner = readFileSync(new URL('../operations/verify-planning-preview.mjs', import.meta.url), 'utf8');
  assert.match(runner, /OK \\\(1 test\\\)/);
  assert.match(runner, /PHONE_AWAKE_UNLOCKED_REQUIRED/); assert.match(runner, /OTHER_INSTRUMENTATION_ACTIVE/);
  assert.doesNotMatch(runner, /pm.*grant|pm.*clear|MainActivity|\.env|reverse|postgresql:\/\//);
});
