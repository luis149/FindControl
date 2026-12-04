import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ApiClient } from '../dist/tests/api-client.js';
import { MemorySession } from '../dist/tests/session.js';
import { ReportsClient } from '../dist/tests/reports.js';
import { CSV_HEADER, MAX_CSV_BYTES, csvDocument, readCsvResponse, CsvExportFlow } from '../dist/tests/csv-export.js';

const id = '11111111-1111-4111-8111-111111111111', filter = { from: '2026-12-01', to: '2027-01-01', type: 'expense', category_id: id };
const line = `"${id}","2026-12-01T05:00:00.123456Z","Gasto","'=SUM(A1:A2)","' \t=SUM(A1:A2),""ficticio""\r\nlínea 🌿","20.05","USD"\r\n`;
const csv = CSV_HEADER + line;
const csvResponse = (text = csv, headers = {}) => new Response(text, { headers: { 'content-type': 'text/csv; charset=utf-8', ...headers } });
test('CSV: valida cabecera, celdas entrecomilladas, fórmulas neutralizadas, Unicode y exactitud de bytes', () => {
  assert.deepEqual(csvDocument(csv), { text: csv, rows: 1, bytes: new TextEncoder().encode(csv).length });
  assert.equal(csvDocument(CSV_HEADER).rows, 0);
  for (const text of [csv.replace('"Gasto"', '"Pago"'), csv.replace('"USD"', '"EUR"'), csv.replace('"20.05"', '"0.00"'),
    csv.replace('2026-12-01', '2026-02-30'), CSV_HEADER + line + line,
    csv.replace(`"'=SUM`, `"=SUM`), csv.replace(`"' \t=SUM`, `" \t=SUM`),
    csv.replace('línea 🌿', '\0'), csv.slice(0, -2), csv.replace('línea 🌿', '\ud800')]) {
    assert.throws(() => csvDocument(text), { status: 502 });
  }
});
test('CSV: rechaza más de5000filas y5MiB sin devolver un archivo parcial', () => {
  let large = CSV_HEADER;
  for (let n = 0; n < 5001; n++) large += line.replace(id, `${n.toString(16).padStart(8, '0')}-1111-4111-8111-111111111111`);
  assert.throws(() => csvDocument(large), { status: 413 });
  assert.throws(() => csvDocument(CSV_HEADER + 'a'.repeat(MAX_CSV_BYTES) + '\r\n'), { status: 413 });
});
test('lector streaming: UTF8 partido entre chunks conserva texto, sin respuestaJSON ni Content-Length abusivo', async () => {
  const bytes = new TextEncoder().encode(csv);
  let position = 0;
  const stream = new ReadableStream({ pull(controller) {
    if (position === bytes.length) { controller.close(); return; }
    controller.enqueue(bytes.slice(position, ++position));
  } });
  assert.equal(await readCsvResponse(new Response(stream, { headers: { 'content-type': 'text/csv; charset=utf-8' } })), csv);
  await assert.rejects(readCsvResponse(new Response('{}', { headers: { 'content-type': 'application/json' } })), { status: 502 });
  await assert.rejects(readCsvResponse(csvResponse(csv, { 'content-length': String(MAX_CSV_BYTES + 1) })), { status: 413 });
  await assert.rejects(readCsvResponse(csvResponse(csv, { 'content-length': 'invalid' })), { status: 413 });
  await assert.rejects(readCsvResponse(new Response(new Uint8Array([0xc3, 0x28]), { headers: { 'content-type': 'text/csv' } })), { status: 502 });
});
test('lector corta y cancela al exceder bytes o número de chunks, sin fallback response.text', async () => {
  let cancelled = false;
  const body = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(MAX_CSV_BYTES + 1)); },
    cancel() { cancelled = true; } });
  await assert.rejects(readCsvResponse(new Response(body, { headers: { 'content-type': 'text/csv' } })), { status: 413 });
  assert.equal(cancelled, true);
  const fragments = new ReadableStream({ pull(controller) { controller.enqueue(new Uint8Array(0)); } });
  await assert.rejects(readCsvResponse(new Response(fragments, { headers: { 'content-type': 'text/csv' } })), { status: 413 });
});
test('cliente CSV: Bearer/filtros aplicados/sinlimitcursor, texto validado y erroresJSON no exportados', async () => {
  const now = Date.now(), calls = [];
  let failure = false;
  const session = new MemorySession(new ApiClient('https://synthetic.test', async (url, init) => {
    if (url.endsWith('/auth/login')) return new Response(JSON.stringify({ data: { access_token: 'a'.repeat(43), refresh_token: 'r'.repeat(43),
      access_expires_at: new Date(now + 600000).toISOString(), refresh_expires_at: new Date(now + 3600000).toISOString(),
      session_expires_at: new Date(now + 7200000).toISOString() } }));
    calls.push({ url, init });
    return failure ? new Response('{"error":{"code":"EXPORT_TOO_LARGE"}}', { status: 422, headers: { 'content-type': 'application/json' } }) : csvResponse();
  }), () => now);
  await session.login('csv@example.test', 'Contraseña sintética');
  const client = new ReportsClient(session), result = await client.csv(filter);
  assert.equal(result.text, csv); assert.equal(calls[0].init.headers.Accept, 'text/csv');
  assert.equal(calls[0].init.headers.Authorization, `Bearer ${'a'.repeat(43)}`);
  assert.equal(new URL(calls[0].url).searchParams.get('type'), 'expense');
  assert.equal(new URL(calls[0].url).searchParams.has('limit'), false);
  for (const query of [{ limit: '1' }, { cursor: 'opaque' }, { user_id: id }, { timezone: 'UTC' }]) {
    await assert.rejects(session.request('/reports/transactions.csv', 'GET', undefined, { query }), /INVALID_API_QUERY/);
  }
  failure = true; await assert.rejects(client.csv(filter), { status: 422 });
});
function flowFixture(fetchCsv = async () => csvDocument(csv)) {
  const calls = [], session = { active: true, version: 1 };
  const destination = { available: () => true,
    output: async (mode, text) => { calls.push({ mode, text }); return mode === 'save'
      ? { status: 'saved', temporary_cleanup: true } : { status: 'chooser_opened' }; },
    cancel: async () => { calls.push({ cancel: true }); }, clear: async () => {} };
  return { flow: new CsvExportFlow(session, fetchCsv, destination), session, calls, destination };
}
test('flujo requiere acción explícita, filtros inmutables y distingue guardar de abrir selector', async () => {
  let received;
  const f = flowFixture(async input => { received = input; return csvDocument(csv); });
  assert.equal(f.calls.length, 0);
  assert.equal((await f.flow.export('save', filter)).status, 'saved');
  assert.deepEqual(received, filter); assert.equal(Object.isFrozen(received), true);
  assert.equal((await f.flow.export('share', filter)).status, 'chooser_opened');
});
test('flujo: cambio de sesión/fondo/destrucción durante descarga impiden entregar CSV al puente', async () => {
  for (const mode of ['session', 'background', 'destroy']) {
    let release;
    const f = flowFixture(() => new Promise(resolve => { release = resolve; }));
    const pending = f.flow.export('save', filter);
    if (mode === 'session') f.session.version++;
    if (mode === 'background') f.flow.redact();
    if (mode === 'destroy') f.flow.dispose();
    release(csvDocument(csv));
    await assert.rejects(pending);
    assert.equal(f.calls.some(call => call.text), false);
    assert.equal(f.flow.busy, false);
  }
});
test('flujo: no dobles toques/reintento automático; pausa por selector no cancela una elección ya solicitada', async () => {
  let complete;
  const f = flowFixture();
  f.destination.output = async () => new Promise(resolve => { complete = resolve; });
  const pending = f.flow.export('save', filter);
  await new Promise(resolve => setImmediate(resolve));
  await assert.rejects(f.flow.export('save', filter), /CSV_EXPORT_CANCELLED/);
  f.flow.redact(); // ACTION_CREATE_DOCUMENT pausa Activity: no perder el documento propio autorizado.
  complete({ status: 'cancelled', temporary_cleanup: true });
  assert.equal((await pending).status, 'cancelled'); assert.equal(f.flow.busy, false);
});
test('Android: proveedor acotado, permisos temporales de sololectura y SAF sin rutas del JS ni escritura global', () => {
  const load = path => readFileSync(new URL(path, import.meta.url), 'utf8');
  const plugin = load('../android/app/src/main/java/ec/fincontrol/app/CsvExportPlugin.java');
  const files = load('../android/app/src/main/java/ec/fincontrol/app/CsvExportFiles.java');
  const manifest = load('../android/app/src/main/AndroidManifest.xml');
  const paths = load('../android/app/src/main/res/xml/csv_exports_paths.xml');
  const auth = load('../src/app/core/auth.service.ts');
  assert.match(plugin, /ACTION_CREATE_DOCUMENT/); assert.match(plugin, /ACTION_SEND/); assert.match(plugin, /Intent.createChooser/);
  assert.match(plugin, /FLAG_GRANT_READ_URI_PERMISSION/); assert.match(plugin, /revokeUriPermission/);
  assert.match(plugin, /call.getData\(\).remove\("csv"\)/); assert.match(plugin, /temporary_cleanup/);
  assert.match(plugin, /puede quedar|Puede quedar/); assert.match(plugin, /getBridge\(\).execute/);
  assert.match(files, /MAX_FILES = 3/); assert.match(files, /TTL_MS = 10 \* 60 \* 1000L/);
  assert.match(files, /UNOWNED_EXPORT/); assert.match(files, /NOFOLLOW_LINKS/);
  assert.match(manifest, /CsvExportProvider/); assert.match(paths, /path="csv-exports\/"/);
  assert.match(auth, /csvDestination.clear\(\)/);
  assert.doesNotMatch(plugin, /FLAG_GRANT_WRITE_URI_PERMISSION|WRITE_EXTERNAL_STORAGE|MANAGE_EXTERNAL_STORAGE|http:\/\/|https:\/\/|getString\("path"|getString\("filename"/);
  assert.doesNotMatch(paths, /external-path|root-path|path="\."/);
});
test('Excel sintético: flags/hash/PID propio antes de tocar instancia, macros/eventos/cálculo desactivados sin archivos del usuario', () => {
  const script = readFileSync(new URL('../operations/verify-csv-excel.ps1', import.meta.url), 'utf8');
  const prepare = readFileSync(new URL('../operations/prepare-csv-sheet-review.mjs', import.meta.url), 'utf8');
  assert.match(script, /ConfirmSyntheticExcelReview/); assert.match(script, /Get-FileHash/);
  assert.match(script, /REFUSE_EXISTING_EXCEL_INSTANCE/); assert.match(script, /REFUSE_PREEXISTING_WORKBOOKS/);
  assert.ok(script.indexOf('REFUSE_EXISTING_EXCEL_INSTANCE') < script.indexOf('$excel.DisplayAlerts = $false'));
  assert.match(script, /AutomationSecurity = 3/); assert.match(script, /Calculation = -4135/);
  assert.match(script, /HasFormula -eq \$false/); assert.match(script, /settings_restored/);
  assert.match(script, /FileMode\]::CreateNew/); assert.match(prepare, /movementCsvLine/);
  assert.doesNotMatch(script + prepare, /GetActiveObject|SaveAs\(|\.Save\(|Stop-Process|fincontrol_dev|\.env/);
});
