import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AssistantFlow } from '../dist/tests/assistant.js';
import { ApiClient } from '../dist/tests/api-client.js';
const status = available => ({ data: { available, reason: available ? 'ready' : 'not_configured',
  provider: 'gemini', daily_request_limit: 5, max_question_length: 400 } });
const reply = () => ({ data: { summary: 'Fixture de contrato, no respuesta visible real.', suggestions: ['Consejo de test.'],
  notice: 'Orientación educativa de prueba.', saved: false, month: '2026-12' } });
function fixture(available = false, analyze = async () => reply()) {
  const calls = [], session = { active: true, version: 1, request: async (path, method, body, options) => {
    calls.push({ path, method, body, options });
    if (path === '/assistant/status') return status(available);
    if (path === '/me/preferences') return { data: { ai_consent: body?.ai_consent ?? false } };
    return analyze();
  } };
  return { session, calls, flow: new AssistantFlow(session) };
}
test('sin clave: muestra disponibilidad falsa, nunca POST ni respuestas simuladas', async () => {
  const f = fixture(); await f.flow.check(); f.flow.setConsent(true); await f.flow.ask('2026-12', 'Pregunta');
  assert.equal(f.flow.available, false); assert.deepEqual(f.flow.messages, []);
  assert.deepEqual(f.calls.map(row => row.method), ['GET', 'GET']);
});
test('consentimiento explícito por consulta, preferencia revocable, sin historial/contexto enviados ni mutaciones financieras', async () => {
  const f = fixture(true); await f.flow.check();
  await f.flow.ask('2026-12', 'Pregunta'); assert.equal(f.calls.length, 2);
  f.flow.setConsent('true'); await f.flow.ask('2026-12', 'Pregunta'); assert.equal(f.calls.length, 2);
  f.flow.setConsent(true); await f.flow.ask('2026-12', 'Pregunta');
  assert.equal(f.flow.messages.length, 1); assert.equal(f.flow.consent, false);
  assert.deepEqual(f.calls[2].body, { ai_consent: true });
  assert.deepEqual(f.calls[3].body, { month: '2026-12', question: 'Pregunta', consent: true });
  assert.ok(f.calls[3].options.signal instanceof AbortSignal);
  await f.flow.ask('2026-12', 'Segunda'); assert.equal(f.calls.length, 4);
  assert.ok(f.calls.every(row => row.path === '/me/preferences' || row.path.startsWith('/assistant/')));
});
test('fondo/salida/cambio de sesión abortan y descartan respuesta tardía; no almacenamiento persistente', async () => {
  for (const action of ['clear', 'dispose', 'session', 'expired']) {
    let entered, complete;
    const ready = new Promise(resolve => { entered = resolve; });
    const f = fixture(true, async () => { entered(); return new Promise(resolve => { complete = resolve; }); });
    await f.flow.check(); f.flow.setConsent(true);
    const task = f.flow.ask('2026-12', 'Pregunta'); await ready;
    if (action === 'session') { f.session.version++; f.flow.validateSession(); }
    else if (action === 'expired') f.session.active = false;
    else f.flow[action]();
    complete(reply()); await task; assert.deepEqual(f.flow.messages, []);
    assert.equal(f.calls[3].options.signal.aborted, true);
    assert.equal(f.flow.busy, false);
  }
});
test('respuesta malformada no se muestra ni reintenta, revocación limpia y solo PATCH preferencia', async () => {
  const f = fixture(true, async () => ({ data: { ...reply().data, saved: true } }));
  await f.flow.check(); f.flow.setConsent(true); await f.flow.ask('2026-12', 'Pregunta');
  assert.equal(f.flow.messages.length, 0); assert.ok(f.flow.error);
  await f.flow.revoke(); assert.equal(f.calls.at(-1).path, '/me/preferences');
  assert.deepEqual(f.calls.at(-1).body, { ai_consent: false });
  assert.equal(f.flow.available, false); assert.deepEqual(f.flow.messages, []);
});
test('cliente restringe rutas/métodos/querys de IA y no permite claves en solicitud', async () => {
  let count = 0;
  const client = new ApiClient('https://localhost', async () => { count++; return new Response('{}'); });
  for (const [path, method, body, options] of [
    ['/assistant/status', 'POST', {}], ['/assistant/analyze', 'GET'],
    ['/assistant/analyze', 'POST', {}, { query: { user_id: 'other' } }],
    ['/assistant/analyze', 'POST', {}, { key: '11111111-1111-4111-8111-111111111111' }],
  ]) await assert.rejects(client.request(path, method, body, 'token', options));
  assert.equal(count, 0);
});
test('pantalla sin respuestas predefinidas ni HTML ejecutable, accesos Inicio/Perfil y sin claves en frontend', () => {
  const html = readFileSync(new URL('../src/app/features/assistant.component.html', import.meta.url), 'utf8');
  const component = readFileSync(new URL('../src/app/features/assistant.component.ts', import.meta.url), 'utf8');
  const flow = readFileSync(new URL('../src/app/core/assistant.ts', import.meta.url), 'utf8');
  assert.match(html, /Asistente pendiente de configuración/);
  assert.match(html, /\[disabled\]="!flow.available/);
  assert.match(html, /aria-live="polite"/);
  assert.doesNotMatch(html + component + flow, /innerHTML|localStorage|OPENAI_API_KEY|GEMINI_API_KEY|api\.openai\.com|generativelanguage\.googleapis\.com/);
  assert.match(html, /Autorizo enviar estos datos a Google Gemini/);
  assert.match(html, /nivel gratuito Google puede usar el contenido/);
  assert.match(readFileSync(new URL('../src/app/features/shell.page.ts', import.meta.url), 'utf8'), /<app-assistant/);
  assert.match(readFileSync(new URL('../src/app/features/reporting.component.html', import.meta.url), 'utf8'), /Asistente IA/);
});
test('disponibilidad de proveedor anterior/desconocido falla cerrado sin consentimiento ni análisis', async () => {
  for (const provider of ['openai', 'unknown']) {
    const flow = new AssistantFlow({ active: true, version: 1, request: async path =>
      path === '/assistant/status' ? { data: { ...status(true).data, provider } } : { data: { ai_consent: false } } });
    await flow.check(); assert.equal(flow.available, false); assert.ok(flow.error);
    assert.equal(flow.consent, false); assert.deepEqual(flow.messages, []);
  }
});
