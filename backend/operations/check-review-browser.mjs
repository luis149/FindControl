// Solo guía local en perfil Edge temporal. Sin BD/API/SMTP, sin bypass TLS.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';

const root = fileURLToPath(new URL('../../', import.meta.url)), id = randomUUID();
const output = resolve(root, 'docs/reviews');
mkdirSync(output, { recursive: true });
const profile = mkdtempSync('C:/Users/Hp/AppData/Local/Temp/opencode/fincontrol-review-');
const edge = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
  '--headless=new', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
const report = { status: 'EN_PROGRESO', environment: 'Edge headless Windows, file local; NO Android, API, PostgreSQL ni SMTP',
  human_approval: 'PENDIENTE', checks: [], screenshots: [] };
let socket, nextId = 0;
const pending = new Map();
const deadline = setTimeout(() => { edge.kill(); process.exitCode = 1; }, 60000);
try {
  const endpoint = await new Promise((accept, reject) => {
    let text = '';
    edge.once('error', reject); edge.once('exit', () => reject(Error('EDGE_EXITED')));
    edge.stderr.on('data', chunk => {
      text += chunk.toString();
      const match = text.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/[^\s]+)/);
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
    const commandId = ++nextId; pending.set(commandId, { accept, reject });
    socket.send(JSON.stringify({ id: commandId, method, params }));
  });
  const evaluate = async expression => {
    const result = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error('BROWSER_SCRIPT_FAILED');
    return result.result.value;
  };
  const check = async (name, expression) => {
    assert.equal(await evaluate(expression), true, name); report.checks.push(name);
  };
  await command('Page.enable'); await command('Runtime.enable');
  await command('Page.navigate', { url: pathToFileURL(resolve(root, 'backend/tests/manual-review/index.html')).href });
  await evaluate(`new Promise(resolve => { const ready = () => {
    if (document.querySelectorAll('.case').length === 11) resolve(true); else requestAnimationFrame(ready);
  }; ready(); })`);
  await check('Once pasos con propósito, acción, resultado esperado y observado', `document.querySelectorAll('.case').length===11 && [...document.querySelectorAll('.case')].every(c=>c.textContent.includes('Qué revisas:')&&c.textContent.includes('Qué debes hacer:')&&c.textContent.includes('Qué debe ocurrir:')&&c.textContent.includes('todavía no ejecutado'))`);
  await check('Acciones reales desactivadas al abrir guía sin conexión', `[...document.querySelectorAll('.case button')].every(b=>b.disabled)&&document.querySelector('#connection').textContent.includes('SIN CONEXIÓN')`);
  await check('No hay valoraciones humanas ficticias', `document.querySelectorAll('input[value=pending]:checked').length===11&&document.querySelectorAll('input[value=pass]:checked').length===0`);
  await check('Cada paso tiene tres valoraciones y opción no revisado', `[...document.querySelectorAll('.case')].every(c=>c.querySelectorAll('fieldset input').length===4&&c.querySelector('textarea'))`);
  for (const width of [320, 390, 1000]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 500 });
    await check(`Sin desborde horizontal ${width}px`, 'document.documentElement.scrollWidth<=window.innerWidth');
  }
  const image = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const imageName = `phase-05-panel-${id}.png`;
  writeFileSync(resolve(output, imageName), Buffer.from(image.data, 'base64'), { flag: 'wx' });
  report.screenshots.push(imageName);
  // PDF sin marcas ni resultados inventados, antes de pruebas de interacción.
  const pdf = await command('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false });
  const pdfName = `phase-05-guia-${id}.pdf`;
  const bytes = Buffer.from(pdf.data, 'base64');
  assert.equal(bytes.subarray(0, 4).toString(), '%PDF');
  writeFileSync(resolve(output, pdfName), bytes, { flag: 'wx' }); report.printable_pdf = pdfName;
  await check('Botón de impresión disponible', `document.querySelector('#print').textContent.includes('Guardar PDF')`);
  await evaluate(`document.querySelector('#notes-register').value='Mi observación sintética';document.querySelector('#notes-register').dispatchEvent(new Event('input'));document.querySelector('input[name=decision-register][value=pass]').click()`);
  await check('Marca humana y notas se reflejan sin ejecutar acciones', `document.querySelector('#progress').textContent.includes('1 valoraciones humanas')&&document.querySelector('#register .paper-only').textContent==='Mi observación sintética'&&[...document.querySelectorAll('.case button')].every(b=>b.disabled)`);
  await command('Emulation.setEmulatedMedia', { media: 'print' });
  await check('Papel oculta botones y muestra espacio de observaciones', `getComputedStyle(document.querySelector('#register button')).display==='none'&&getComputedStyle(document.querySelector('#register .paper-only')).display==='block'`);
  report.status = 'EN_REVISION';
} catch {
  report.status = 'BLOQUEADA'; process.exitCode = 1;
} finally {
  clearTimeout(deadline);
  if (socket?.readyState === WebSocket.OPEN) socket.close();
  edge.kill();
  report.checked_at = new Date().toISOString();
  const name = `phase-05-review-browser-${id}.json`;
  writeFileSync(resolve(output, name), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Panel/impresión: ${report.status}; informe: docs/reviews/${name}`);
  if (report.printable_pdf) console.log(`Guía PDF: docs/reviews/${report.printable_pdf}`);
}
