// Edge aislado: estilos y vectores vigentes, sin cuenta/API/Angular/Android.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { designHtml, views } from './design-review-fixtures.mjs';

const frontend = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(frontend, '../docs/design/layout-review');
mkdirSync(output, { recursive: true });
const profile = mkdtempSync('C:/Users/Hp/AppData/Local/Temp/opencode/fc-design-');
const id = profile.split(/[\\/]/).at(-1);
const report = { id, status: 'EN_PROGRESO', angular: false, android: false, account_used: false,
  providers_enabled: false, checks: [], screenshots: [], pages: [] };
const browser = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
  '--headless=new', '--no-first-run', '--no-default-browser-check',
  '--disable-background-networking', '--disable-component-update', '--disable-extensions', '--disable-sync',
  '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
const pending = new Map();
let socket, nextId = 0;
const deadline = setTimeout(() => browser.kill(), 90000);
try {
  const endpoint = await new Promise((accept, reject) => {
    let buffer = '';
    browser.once('error', reject); browser.once('exit', () => reject(Error('BROWSER_EXITED')));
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
  for (const view of views) {
    const html = resolve(output, `${id}-${view.name}.html`);
    writeFileSync(html, designHtml(view), { flag: 'wx' }); report.pages.push(html);
    await command('Page.navigate', { url: pathToFileURL(html).href });
    await evaluate(`new Promise(resolve=>{const ready=()=>document.querySelector('.tabs')?resolve(true):requestAnimationFrame(ready);ready();})`);
    for (const width of [320, 390, 768]) {
      await command('Emulation.setDeviceMetricsOverride', { width, height: 1080, deviceScaleFactor: 1, mobile: false });
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'), true, `${view.name}_OVERFLOW_${width}`);
      assert.equal(await evaluate(`document.querySelectorAll('.tabs button').length`), 5);
      assert.equal(await evaluate(`[...document.querySelectorAll('.tabs button')].every(b=>b.getBoundingClientRect().height>=48)`), true);
      assert.equal(await evaluate(`document.querySelectorAll('.tabs svg').length`), 5);
      report.checks.push(`${view.name}: ${width}px sin desborde, 5 destinos SVG y tacto>=48px`);
      if (width === 390) {
        const image = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
        const path = resolve(output, `${id}-${view.name}-390.png`);
        writeFileSync(path, Buffer.from(image.data, 'base64'), { flag: 'wx' }); report.screenshots.push(path);
      }
    }
    // Zoom de navegador 200% a768 equivale aproximadamente a384 CSSpx útiles.
    await evaluate(`document.body.style.zoom='2';true`);
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'), true, `${view.name}_ZOOM_OVERFLOW`);
    await evaluate(`document.body.style.zoom='1';document.querySelector('.tabs button').focus();true`);
    await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    assert.equal(await evaluate(`getComputedStyle(document.activeElement).outlineStyle`), 'solid');
    report.checks.push(`${view.name}: zoom200% sin desborde y foco por teclado`);
  }
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('button')).transitionDuration`), '0s');
  report.checks.push('Movimiento reducido respeta preferencias del sistema');
  report.status = 'EN_REVISION';
} catch (error) {
  report.status = 'BLOQUEADA'; report.failure = error.message; process.exitCode = 1;
} finally {
  clearTimeout(deadline);
  if (socket?.readyState === WebSocket.OPEN) socket.close();
  browser.kill();
  writeFileSync(resolve(output, `${id}.json`), JSON.stringify(report, null, 2), { flag: 'wx' });
  console.log(JSON.stringify(report, null, 2));
}
