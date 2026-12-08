// Vista cromática sintética con CSS vigente. No API, cuentas, Angular ni Android.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { reviewBrandImage } from './review-brand.mjs';

const frontend = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(frontend, '../docs/design/palette-review');
mkdirSync(output, { recursive: true });
const profile = mkdtempSync('C:/Users/Hp/AppData/Local/Temp/opencode/fc-palette-');
const name = profile.split(/[\\/]/).at(-1);
const global = readFileSync(resolve(frontend, 'src/styles.css'), 'utf8').replace(/^@import .*;$/gm, '');
const reporting = readFileSync(resolve(frontend, 'src/app/features/reporting.component.css'), 'utf8');
const assistant = readFileSync(resolve(frontend, 'src/app/features/assistant.component.css'), 'utf8');
const brand = reviewBrandImage();
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>FinControl · Revisión de colores</title>
<style>${global}\n${reporting}\n${assistant}
/* Solo encuadre de la lámina; los componentes conservan su CSS real. */
/* Equivalente a la fuente base del import Ionic omitido en esta lámina offline. */
body{font-family:var(--ion-font-family)}
.preview-header{padding:16px;background:var(--fc-surface)}
.preview-note{padding:12px 16px;margin:0;background:var(--fc-selected);color:var(--fc-accent);font-size:13px}
.preview-header .brand{color:var(--fc-text)}
.tabs{position:sticky;bottom:0}.reporting{padding-bottom:16px}
</style></head><body>
<header class="preview-header"><div class="brand">${brand}<div><strong>FinControl</strong><small>Tu dinero, en buenas manos</small></div></div></header>
<p class="preview-note">Vista de colores · datos ficticios · no es una sesión de la app</p>
<main class="workspace"><section class="reporting">
<div class="greeting"><div><p class="eyebrow">TU ESPACIO PERSONAL</p><h1>Inicio</h1></div></div>
<section class="balance"><div class="balance-title"><h2>Saldo disponible</h2><button type="button" aria-label="Ocultar saldo de ejemplo">◉</button></div><p class="balance-amount">$ 485.50</p><p>USD · Ejemplo sin conexión</p></section>
<div class="totals"><section class="card"><h2>Ingresos del mes</h2><strong class="income">+ $ 850.00</strong></section><section class="card"><h2>Gastos del mes</h2><strong class="expense">− $ 364.50</strong></section></div>
<section class="card"><h2>Resumen mensual</h2><div class="distribution"><div class="donut" role="img" aria-label="Gráfico ficticio de distribución" style="background:conic-gradient(#b58af6 0% 45%,#93c5fd 45% 75%,#fcd38a 75% 100%)"></div><ul class="legend"><li><i class="swatch" style="background:#b58af6"></i>Alimentación · 45%</li><li><i class="swatch" style="background:#93c5fd"></i>Transporte · 30%</li><li><i class="swatch" style="background:#fcd38a"></i>Otros · 25%</li></ul></div></section>
<section class="card"><h2>Consultar asistente IA</h2><p class="hint">Orientación educativa. No ejecuta operaciones.</p><button class="primary" type="button">Consultar asistente IA</button></section>
<section class="card"><label for="month">Mes de consulta</label><input id="month" type="month" value="2026-12"><p class="hint">Texto secundario y campos con contraste revisado.</p></section>
<p id="report-error" role="alert">Ejemplo de error: no hay conexión con el servidor.</p>
</section></main>
<nav class="tabs" aria-label="Navegación principal de ejemplo"><button aria-current="page"><span>⌂</span>Inicio</button><button><span>≡</span>Movimientos</button><button><span>▤</span>Presupuestos</button><button><span>⚑</span>Metas</button><button><span>♙</span>Perfil</button></nav>
</body></html>`;
const htmlPath = resolve(output, `${name}.html`);
writeFileSync(htmlPath, html, { flag: 'wx' });
const browser = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
  '--headless=new', '--no-first-run', '--no-default-browser-check',
  '--disable-background-networking', '--disable-component-update', '--disable-extensions', '--disable-sync',
  '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
const report = { status: 'EN_PROGRESO', angular: false, android: false, synthetic_only: true,
  api_used: false, checks: [], html: htmlPath, screenshots: [] };
const pending = new Map();
let socket, nextId = 0;
const deadline = setTimeout(() => { browser.kill(); }, 60000);
try {
  const endpoint = await new Promise((accept, reject) => {
    let buffer = '';
    browser.once('error', reject);
    browser.once('exit', () => reject(Error('BROWSER_EXITED')));
    browser.stderr.on('data', chunk => {
      buffer += chunk.toString();
      const match = buffer.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/[^\s]+)/);
      if (match) accept(match[1]);
    });
  });
  const targets = await (await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
  socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
  await new Promise((accept, reject) => { socket.onopen = accept; socket.onerror = reject; });
  socket.onmessage = event => {
    const message = JSON.parse(event.data), task = pending.get(message.id);
    if (!task) return;
    pending.delete(message.id);
    if (message.error) task.reject(Error('BROWSER_COMMAND_FAILED')); else task.accept(message.result);
  };
  const command = (method, params = {}) => new Promise((accept, reject) => {
    const id = ++nextId; pending.set(id, { accept, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    assert.equal(result.exceptionDetails, undefined);
    return result.result.value;
  };
  await command('Page.enable');
  await command('Page.navigate', { url: pathToFileURL(htmlPath).href });
  await evaluate(`new Promise(resolve => {const ready=()=>document.querySelector('.balance')?resolve(true):requestAnimationFrame(ready);ready();})`);
  for (const width of [320, 390, 720]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `OVERFLOW_${width}`);
    assert.equal(await evaluate(`getComputedStyle(document.body).backgroundColor`), 'rgb(12, 15, 25)');
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('.hint')).color`), 'rgb(183, 189, 211)');
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('.income')).color`), 'rgb(110, 231, 183)');
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('.expense')).color`), 'rgb(253, 164, 175)');
    report.checks.push(`Sin desborde y colores calculados correctos a${width}px`);
    if (width === 390) {
      const image = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      const path = resolve(output, `${name}-${width}.png`);
      writeFileSync(path, Buffer.from(image.data, 'base64'), { flag: 'wx' });
      report.screenshots.push(path);
    }
  }
  // :focus-visible depende de la modalidad. Simular teclado, no un foco de ratón.
  await evaluate(`document.querySelector('.primary').focus();true`);
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  assert.equal(await evaluate(`document.activeElement.id`), 'month');
  assert.equal(await evaluate(`getComputedStyle(document.activeElement).outlineStyle`), 'solid');
  report.checks.push('Foco visible al navegar por teclado al campo de mes');
  report.status = 'EN_REVISION';
} catch (error) {
  report.status = 'BLOQUEADA'; report.failure = error.message; process.exitCode = 1;
} finally {
  clearTimeout(deadline);
  if (socket?.readyState === WebSocket.OPEN) socket.close();
  browser.kill();
  writeFileSync(resolve(output, `${name}.json`), JSON.stringify(report, null, 2), { flag: 'wx' });
  console.log(JSON.stringify(report, null, 2));
}
