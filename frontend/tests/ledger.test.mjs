import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ApiClient } from '../dist/tests/api-client.js';
import { MemorySession } from '../dist/tests/session.js';
import { LedgerClient, LedgerWrites, money, categoryName, wallTime, zonedInstant } from '../dist/tests/ledger.js';

const id = '11111111-1111-4111-8111-111111111111', now = Date.parse('2026-12-01T09:00:00Z');
const data = { data: { access_token: 'a'.repeat(43), refresh_token: 'r'.repeat(43),
  access_expires_at: new Date(now + 600000).toISOString(), refresh_expires_at: new Date(now + 3600000).toISOString(),
  session_expires_at: new Date(now + 7200000).toISOString() } };
const json = value => new Response(JSON.stringify(value), { status: 200 });
test('revisión humana Android requiere opt-in, sandbox sin bridge y cierre acotado, no aceptación automática', () => {
  const source = readFileSync(new URL('../android/app/src/androidTest/java/ec/fincontrol/app/LedgerManualReviewInstrumentedTest.java', import.meta.url), 'utf8');
  assert.match(source, /assumeTrue/);
  assert.match(source, /getString\("manualSyntheticReview"\)/);
  assert.match(source, /LedgerPreviewActivity.class/);
  assert.match(source, /putExtra\("synthetic-only", true\)/);
  assert.match(source, /putExtra\("review-controls", true\)/);
  assert.match(source, /!window.androidBridge&&!window.Capacitor/);
  assert.match(source, /elapsedRealtime\(\) \+ 600000/);
  assert.match(source, /SESSION_ENDED_NOT_HUMAN_ACCEPTANCE/);
  assert.match(source, /activity.finish\(\)/);
  assert.doesNotMatch(source, /MainActivity.class|LedgerNetworkActivity.class|__ledgerProbe\.loseNext|\.capture\(/);
});
async function fixture(transport) {
  const session = new MemorySession(new ApiClient('https://synthetic.test', async (url, init) =>
    url.endsWith('/auth/login') ? json(data) : transport(url, init)), () => now);
  await session.login('a@example.test', 'synthetic-password-only');
  return { session, client: new LedgerClient(session), writes: new LedgerWrites(session) };
}
const operation = () => ({ path: '/transactions', method: 'POST', idempotent: true,
  body: { amount: '1.01', type: 'expense', category_id: id, occurred_at: '2026-11-01T05:00:00.000Z', description: 'ficticio' } });

test('dinero móvil: cadenas normalizadas con BigInt, coma decimal y límites sin floats', () => {
  assert.equal(money('00020,5'), '20.50');
  assert.equal(money('999999999999.99'), '999999999999.99');
  for (const value of ['0', '-1', '1e3', '1.001', ' 1.00', '1,000.00', '1000000000000.00']) assert.throws(() => money(value));
  assert.equal(categoryName('  Transporte  '), 'Transporte');
  assert.throws(() => categoryName('a'.repeat(81)));
  assert.throws(() => categoryName('A\0B'));
});
test('fecha móvil usa zona del perfil y rechaza fechas imposibles/horas DST ambiguas o inexistentes', () => {
  assert.equal(zonedInstant('2026-11-01T00:00', 'America/Guayaquil'), '2026-11-01T05:00:00.000Z');
  assert.equal(wallTime('2026-11-01T04:59:59.999999Z', 'America/Guayaquil'), '2026-10-31T23:59');
  assert.throws(() => zonedInstant('2026-02-29T12:00', 'America/Guayaquil'));
  assert.throws(() => zonedInstant('2026-03-08T02:30', 'America/New_York'));
  assert.throws(() => zonedInstant('2026-11-01T01:30', 'America/New_York'));
});
test('API móvil financiera limita paths/query, escapa búsqueda y envía PATCH/DELETE/clave sin URLs arbitrarias', async () => {
  const calls = [];
  const { session } = await fixture(async (url, init) => { calls.push({ url, init }); return new Response(null, { status: 204 }); });
  await session.request(`/transactions/${id}`, 'DELETE', undefined, { key: id });
  assert.equal(calls[0].init.headers['Idempotency-Key'], id);
  assert.equal(calls[0].init.headers.Authorization, `Bearer ${'a'.repeat(43)}`);
  await session.request('/transactions', 'GET', undefined, { query: { q: '%_ & x', limit: '30' } });
  assert.equal(new URL(calls[1].url).searchParams.get('q'), '%_ & x');
  for (const path of ['/transactions/../../me', '/categories/foo', `/transactions/${id}?user_id=x`, '//evil.test']) {
    await assert.rejects(session.request(path, 'GET'), /INVALID_API_PATH/);
  }
  await assert.rejects(session.request('/transactions', 'GET', undefined, { query: { user_id: id } }), /INVALID_API_QUERY/);
  assert.equal(calls.length, 2);
});
test('categorías: recorre todas las páginas y filtra campos internos de la respuesta (API doble)', async () => {
  let calls = 0;
  const { client } = await fixture(async () => {
    calls++;
    return json({ data: [{ id, name: 'Ficticia', type: 'expense', active: true, is_global: false, secret: 'no-ui' }],
      page: { next_cursor: calls === 1 ? 'cursor' : null } });
  });
  assert.equal((await client.categories()).length, 2);
  assert.equal(calls, 2);
  assert.equal('secret' in (await client.categories())[0], false);
});
test('categorías: cursor cíclico/malformed falla cerrado sin bucle infinito', async () => {
  let count = 0;
  const { client } = await fixture(async () => { count++; return json({ data: [], page: { next_cursor: 'same' } }); });
  await assert.rejects(client.categories(), { status: 502 });
  assert.equal(count, 2);
});
test('movimientos: mantiene dinero cadena y microsegundos sin campos extra; valida página', async () => {
  const row = { id, category_id: id, type: 'expense', amount: '20.05', description: 'ficticio',
    occurred_at: '2026-11-01T05:00:00.123456Z', created_at: '2026-12-01T09:00:00.000000Z', updated_at: '2026-12-01T09:00:00.000000Z' };
  const { client } = await fixture(async () => json({ data: [{ ...row, user_id: 'not-for-ui' }], page: { next_cursor: null } }));
  assert.deepEqual((await client.movements({})).data, [row]);
  const invalid = await fixture(async () => json({ data: [{ ...row, amount: 20.05 }], page: { next_cursor: null } }));
  await assert.rejects(invalid.client.movements({}), { status: 502 });
});
test('respuesta perdida: nueva acción bloqueada y reintento explícito conserva clave/cuerpo inmutable', async () => {
  const calls = [];
  const { writes } = await fixture(async (_url, init) => {
    calls.push(init);
    if (calls.length === 1) throw Error('synthetic lost response');
    return json({ data: {} });
  });
  const task = operation();
  await assert.rejects(writes.send(task), { status: 0 });
  task.body.amount = '999.99';
  assert.equal(writes.uncertain, true); assert.equal(writes.retryable, true);
  await assert.rejects(writes.send(operation()), { status: 409 });
  assert.equal(calls.length, 1);
  await writes.send();
  assert.equal(calls.length, 2);
  assert.equal(calls[0].headers['Idempotency-Key'], calls[1].headers['Idempotency-Key']);
  assert.equal(calls[0].body, calls[1].body);
  assert.equal(JSON.parse(calls[1].body).amount, '1.01');
  assert.equal(writes.uncertain, false);
});
test('mutación no tiene reintento automático; doble toque ocupado bloqueado y error5xx conserva clave', async () => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const { writes } = await fixture(async () => { await gate; return new Response(null, { status: 503 }); });
  const first = writes.send(operation());
  await assert.rejects(writes.send(operation()), { status: 409 });
  release(); await assert.rejects(first, { status: 503 });
  assert.equal(writes.busy, false); assert.equal(writes.retryable, true);
});
test('errores definitivos400/409/422 liberan acción pero401 invalida sesión', async () => {
  for (const status of [400, 409, 422, 401]) {
    const { session, writes } = await fixture(async () => new Response(null, { status }));
    await assert.rejects(writes.send(operation()), { status });
    assert.equal(writes.uncertain, false);
    assert.equal(session.active, status !== 401);
  }
});
test('fondo: borra cuerpo pendiente y deshabilita retry; advertencia permanece hasta revisión humana', async () => {
  let count = 0;
  const { writes } = await fixture(async () => { count++; throw Error('offline'); });
  await assert.rejects(writes.send(operation()));
  writes.redact();
  assert.equal(writes.uncertain, true); assert.equal(writes.retryable, false);
  assert.equal(JSON.stringify(writes.pending).includes('ficticio'), false);
  await assert.rejects(writes.send(), { status: 409 });
  assert.equal(count, 1);
  writes.acknowledge(); assert.equal(writes.uncertain, false);
});
test('creación categoría sin contrato idempotente no se reintenta tras respuesta incierta', async () => {
  let count = 0;
  const { writes } = await fixture(async () => { count++; throw Error('offline'); });
  await assert.rejects(writes.send({ path: '/categories', method: 'POST', body: { name: 'Ficticia', type: 'expense' }, idempotent: false }));
  assert.equal(writes.uncertain, true); assert.equal(writes.retryable, false);
  await assert.rejects(writes.send(), { status: 409 }); assert.equal(count, 1);
});
test('cambio de sesión descarta pendiente y respuesta financiera tardía nunca se entrega a otro usuario', async () => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const { session, writes } = await fixture(async () => { await gate; return json({ data: {} }); });
  const request = writes.send(operation()), rejection = assert.rejects(request, { status: 401 });
  session.clear(); release(); await rejection;
  assert.equal(writes.uncertain, false); assert.equal(session.active, false);
});
test('estructura móvil: CRUD categorías/movimientos, reassign, filtros, limpieza y sin almacenamiento financiero web', () => {
  const text = readFileSync(new URL('../src/app/features/movements.component.ts', import.meta.url), 'utf8');
  const template = readFileSync(new URL('../src/app/features/movements.component.html', import.meta.url), 'utf8');
  for (const field of ['movement-type', 'movement-amount', 'movement-category', 'movement-date', 'movement-description', 'category-name']) {
    assert.ok(template.includes(`for="${field}"`) && (template.includes(`id="${field}"`) || template.includes(`controlId="${field}"`)));
  }
  assert.match(text, /fincontrol:background/); assert.match(text, /this\.ledger\.writes\.redact\(\)/);
  assert.match(template, /Hasta \(excluido\)/);
  assert.match(text, /window\.confirm/); assert.match(text, /idempotent: true/);
  assert.doesNotMatch(text, /localStorage|sessionStorage|parseFloat|console\.log|innerHTML/);
});
test('sandbox Android debug no exportado, red bloqueada y sin bridge/MainActivity/Keystore', () => {
  const activity = readFileSync(new URL('../android/app/src/debug/java/ec/fincontrol/app/LedgerPreviewActivity.java', import.meta.url), 'utf8');
  const manifest = readFileSync(new URL('../android/app/src/debug/AndroidManifest.xml', import.meta.url), 'utf8');
  assert.match(manifest, /android:exported="false"/);
  assert.match(activity, /setDomStorageEnabled\(false\)/);
  assert.match(activity, /shouldInterceptRequest/);
  assert.match(activity, /getBooleanExtra\("synthetic-only", false\)/);
  assert.doesNotMatch(activity, /extends MainActivity|addJavascriptInterface|SessionVault|SecureSession|onReceivedSslError|\.proceed\(/);
  const test = readFileSync(new URL('../android/app/src/androidTest/java/ec/fincontrol/app/LedgerPreviewInstrumentedTest.java', import.meta.url), 'utf8');
  assert.match(test, /LedgerPreviewActivity\.class/);
  assert.match(test, /document\.getAnimations\(\)/);
  assert.match(test, /postVisualStateCallback/);
  assert.doesNotMatch(test, /MainActivity\.class|SessionVault/);
});
test('extracción de capturas limita UUID/nombres, valida PNG y no elimina rutas amplias ni datos de sesión', () => {
  const source = readFileSync(new URL('../operations/collect-ledger-preview.mjs', import.meta.url), 'utf8');
  assert.match(source, /CAPTURE_UUID_REQUIRED/);
  assert.match(source, /flag: 'wx'/);
  assert.match(source, /'empty.png', 'form.png', 'list.png', 'categories.png'/);
  assert.match(source, /result.stdout.subarray\(0, 8\)/);
  assert.doesNotMatch(source, /rm -r|rm -f|pm.*clear|\.env|SessionVault|noBackupFilesDir/);
});
test('ensayo de red debug: allowlist HTTPS exacta, fetch nativo sin fixture mock y sin bypass TLS', () => {
  const activity = readFileSync(new URL('../android/app/src/debug/java/ec/fincontrol/app/LedgerNetworkActivity.java', import.meta.url), 'utf8');
  const test = readFileSync(new URL('../android/app/src/androidTest/java/ec/fincontrol/app/LedgerNetworkInstrumentedTest.java', import.meta.url), 'utf8');
  assert.match(activity, /fixtureScript\(\) \{ return null; \}/);
  assert.match(activity, /"127.0.0.1".equals\(url.getHost\(\)\) && url.getPort\(\) == 3443/);
  assert.match(activity, /fixture.isFile\(\)/);
  assert.doesNotMatch(activity + test, /onReceivedSslError|\.proceed\(|MainActivity\.class|SessionVault|window\.fetch\s*=/);
  assert.match(test, /MOCK_TRANSPORT_FORBIDDEN/);
  assert.match(test, /native code/);
  assert.match(test, /Reintentar la misma operación/);
  assert.match(test, /LEDGER_NET_RETRY_EXPLICIT/);
  assert.match(test, /LEDGER_NET_RETRY_BROWSER/);
  assert.match(test, /getInstrumentation\(\)\.addResults\(result\)/);
  assert.match(test, /assertTrue\("LEDGER_NET_FIXTURE_DELETE_FAILED", fixture.delete\(\)\)/);
});
