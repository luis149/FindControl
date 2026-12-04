// Pruebas del prototipo en Edge real; no instala paquetes ni inicia API.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { secondaryBrowserChecks } from './secondary-browser-check.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const evidence = resolve(root, 'docs/design/browser-evidence');
mkdirSync(evidence, { recursive: true });
const profile = mkdtempSync(resolve(process.env.LOCALAPPDATA ? 'C:/Users/Hp/AppData/Local/Temp/opencode' : tmpdir(), 'fincontrol-ux-'));
const edge = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
  '--headless=new', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
const results = [];
let socket;
let nextId = 0;
const pending = new Map();
const report = { environment: 'Edge headless Windows; viewport móvil simulado, NO Android', checks: results, screenshots: [], status: 'EN_PROGRESO' };
const deadline = setTimeout(() => { edge.kill(); process.exitCode = 1; }, 60000);
try {
  const endpoint = await new Promise((accept, reject) => {
    let output = '';
    edge.once('error', reject);
    edge.once('exit', () => reject(new Error('EDGE_EXITED_EARLY')));
    edge.stderr.on('data', (chunk) => {
      output += chunk.toString();
      const match = output.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/[^\s]+)/);
      if (match) accept(match[1]);
    });
  });
  const port = new URL(endpoint).port;
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(targets.find((item) => item.type === 'page').webSocketDebuggerUrl);
  await new Promise((accept, reject) => { socket.onopen = accept; socket.onerror = reject; });
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { accept, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message)); else accept(message.result);
    }
  };
  const command = (method, params = {}) => new Promise((accept, reject) => {
    const id = ++nextId;
    pending.set(id, { accept, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const output = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (output.exceptionDetails) throw new Error(output.exceptionDetails.text);
    return output.result.value;
  };
  const check = async (name, expression) => {
    assert.equal(await evaluate(expression), true, name);
    results.push({ name, passed: true });
  };
  await command('Page.enable');
  await command('Runtime.enable');
  await command('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await command('Page.navigate', { url: pathToFileURL(resolve(root, 'frontend/prototype/index.html')).href });
  await evaluate(`new Promise(resolve => {
    const ready = () => {
      if (document.querySelector('nav button')) resolve(true);
      else requestAnimationFrame(ready);
    }; ready();
  })`);
  await check('Cinco destinos y datos ficticios explícitos', `document.querySelectorAll('nav button').length === 5 && document.body.textContent.includes('Datos ficticios')`);
  await check('Saldo exacto de muestra', `document.querySelector('.amount').textContent === '$ 485.50'`);
  await evaluate(`document.querySelector('#hide-balance').click()`);
  await check('Privacidad visual del resumen', `!document.querySelector('main').textContent.includes('$') && document.querySelector('#hide-balance').getAttribute('aria-pressed') === 'true'`);
  await evaluate(`document.querySelector('#hide-balance').click()`);
  for (const page of ['Inicio', 'Movimientos', 'Presupuestos', 'Metas', 'Perfil']) {
    await evaluate(`navigate(${JSON.stringify(page)})`);
    await check(`Navegación y foco: ${page}`, `document.querySelector('h1').textContent === ${JSON.stringify(page)} && document.activeElement === document.querySelector('h1') && document.querySelectorAll('nav [aria-current="page"]').length === 1`);
    const capture = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const name = `${['Inicio', 'Movimientos', 'Presupuestos', 'Metas', 'Perfil'].indexOf(page) + 1}-${page.toLowerCase()}-390.png`;
    writeFileSync(resolve(evidence, name), Buffer.from(capture.data, 'base64'));
    report.screenshots.push(name);
    for (const state of ['loading', 'empty', 'error', 'offline']) {
      await evaluate(`document.querySelector('#demo-state').value = '${state}'; document.querySelector('#demo-state').dispatchEvent(new Event('change'))`);
      await check(`${page}: estado ${state}`, `!!document.querySelector('.state h2') && document.querySelector('main').getAttribute('aria-busy') === '${state === 'loading'}'`);
      await evaluate(`document.querySelector('#retry').click()`);
      await check(`${page}: reintento ${state}`, `!document.querySelector('.state') && document.querySelector('#demo-state').value === 'ready'`);
    }
  }
  await evaluate(`navigate('Movimientos'); document.querySelector('[data-filter="income"]').click()`);
  await check('Filtro de ingresos', `document.querySelectorAll('#movement-list .movement').length === 1 && document.querySelector('#movement-list').textContent.includes('Salario')`);
  await evaluate(`document.querySelector('#search').value = '<img src=x>'; document.querySelector('#search').dispatchEvent(new Event('input', {bubbles:true}))`);
  await check('Búsqueda sin HTML inyectado', `document.querySelectorAll('#movement-list img').length === 0 && document.querySelector('#movement-list').textContent.includes('No hay coincidencias')`);
  await evaluate(`document.querySelector('[data-dialog="movement"]').click(); document.querySelector('#description').value = 'Ejemplo'; document.querySelector('#amount').value = '0'; document.querySelector('#editor-form').requestSubmit()`);
  await check('Monto cero rechazado en movimiento', `document.querySelector('#amount').getAttribute('aria-invalid') === 'true' && document.querySelector('#form-feedback').textContent.includes('positivo')`);
  await evaluate(`document.querySelector('#amount').value = '20.05'; document.querySelector('#editor-form').requestSubmit()`);
  await check('Confirmación no afirma guardado real', `document.querySelector('#form-feedback').textContent.includes('No se guardó')`);
  await evaluate(`new Promise(resolve => {
    document.querySelector('dialog').addEventListener('close', () => resolve(true), {once: true});
    document.querySelector('[data-close]').click();
  })`);
  await check('Cierre devuelve foco y limpia campos', `!document.querySelector('dialog').open && !document.querySelector('#password') && document.activeElement.dataset.dialog === 'movement'`);
  await evaluate(`navigate('Presupuestos'); document.querySelector('[data-dialog="budget"]').click(); document.querySelector('#amount').value = '0.00'; document.querySelector('#editor-form').requestSubmit()`);
  await check('Presupuesto cero admitido', `document.querySelector('#form-feedback').textContent.includes('No se guardó')`);
  await evaluate(`new Promise(resolve => {
    document.querySelector('dialog').addEventListener('close', () => { navigate('Metas'); resolve(true); }, {once: true});
    document.querySelector('[data-close]').click();
  })`);
  await check('Sobreaporte visible sin barra mayor al máximo', `document.querySelector('main').textContent.includes('125%') && [...document.querySelectorAll('progress')].every(p => p.value <= p.max)`);
  for (const width of [320, 390, 440]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true });
    for (const page of ['Inicio', 'Movimientos', 'Presupuestos', 'Metas', 'Perfil']) {
      await evaluate(`navigate('${page}')`);
      await check(`Sin desborde horizontal: ${page} ${width}px`, `document.documentElement.scrollWidth <= window.innerWidth`);
    }
  }
  await secondaryBrowserChecks({
    evaluate, check, command,
    capture: async (name) => {
      const image = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      writeFileSync(resolve(evidence, name), Buffer.from(image.data, 'base64'));
      report.screenshots.push(name);
    },
  });
  await command('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await command('Page.navigate', { url: pathToFileURL(resolve(root, 'docs/design/mobile-review/fincontrol-review.html')).href });
  await evaluate(`new Promise(resolve => {
    const ready = () => {
      if (document.URL.includes('fincontrol-review.html') && document.querySelector('nav button')) resolve(true);
      else requestAnimationFrame(ready);
    }; ready();
  })`);
  await check('Archivo móvil: scripts permitidos por CSP y cinco pestañas', `document.querySelectorAll('nav button').length === 5 && document.querySelector('meta[http-equiv="Content-Security-Policy"]').content.includes('sha256-')`);
  await evaluate(`navigate('Perfil'); document.querySelector('[data-dialog="categories"]').click()`);
  await check('Archivo móvil: pantallas secundarias navegables', `document.querySelector('#editor').open && document.querySelector('#dialog-fields').textContent.includes('Globales')`);
  report.status = 'EN_REVISION';
  report.browser = (await command('Browser.getVersion')).product;
  console.log(`OK: ${results.length} comprobaciones en Edge; ${report.screenshots.length} capturas. NO Android/E2E/API.`);
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure = error.message;
  process.exitCode = 1;
  console.error(error.message);
} finally {
  clearTimeout(deadline);
  socket?.close();
  edge.kill();
  report.checked_at = new Date().toISOString();
  writeFileSync(resolve(evidence, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
  if (report.status === 'BLOQUEADA') writeFileSync(resolve(evidence, `report-failure-${randomUUID()}.json`), `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' });
}
