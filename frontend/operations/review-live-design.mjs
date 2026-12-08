// Angular real y selector real con datos ficticios. Servidor efímero SOLO de assets.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontend = fileURLToPath(new URL('../', import.meta.url));
const root = resolve(frontend, '.tools/design-review');
const output = resolve(frontend, '../docs/design/mascot-review');
mkdirSync(output, { recursive: true });
const profile = mkdtempSync('C:/Users/Hp/AppData/Local/Temp/opencode/fc-mascot-');
const id = profile.split(/[\\/]/).at(-1);
const report = { id, status: 'EN_PROGRESO', real_angular: true, real_choice_component: true,
  real_reporting_component: true, financial_api_doubled: true,
  android: false, account_used: false, financial_api_started: false, checks: [], screenshots: [] };
// No proxy a la API, listado de directorios, escritura o lectura fuera del build.
const server = createServer((request, response) => {
  try {
    if (request.method !== 'GET') { response.writeHead(405).end(); return; }
    const name = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const path = resolve(root, name === '/' ? 'index.html' : `.${name}`);
    if (!path.startsWith(root + sep) || !['.html', '.js', '.css', '.webp', '.svg'].includes(extname(path))) {
      response.writeHead(404).end(); return;
    }
    const content = readFileSync(path);
    response.setHeader('Content-Type', { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[extname(path)]);
    response.setHeader('Cache-Control', 'no-store'); response.end(content);
  } catch { response.writeHead(404).end(); }
});
await new Promise((accept, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', accept); });
const address = server.address();
if (!address || typeof address === 'string') throw Error('PREVIEW_SERVER_FAILED');
const browser = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
  '--headless=new', '--no-first-run', '--no-default-browser-check',
  '--disable-background-networking', '--disable-component-update', '--disable-extensions', '--disable-sync',
  '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
const pending = new Map();
let socket, evaluate, nextId = 0;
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
  evaluate = async expression => {
    const result = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? 'ANGULAR_PREVIEW_SCRIPT_FAILED');
    return result.result.value;
  };
  const settle = () => evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
  const check = async (name, expression) => {
    assert.equal(await evaluate(expression), true, name); report.checks.push(name);
  };
  const key = async (name, code) => {
    await command('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code: name, windowsVirtualKeyCode: code });
    await command('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code: name, windowsVirtualKeyCode: code });
    await settle();
  };
  const capture = async name => {
    const image = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const path = resolve(output, `${id}-${name}.png`);
    writeFileSync(path, Buffer.from(image.data, 'base64'), { flag: 'wx' }); report.screenshots.push(path);
  };
  await command('Page.enable');
  await command('Page.navigate', { url: `http://127.0.0.1:${address.port}/` });
  await evaluate(`new Promise(resolve=>{const ready=()=>window.__designReview&&document.querySelector('.balance')?resolve(true):requestAnimationFrame(ready);ready();})`);
  await evaluate(`Promise.all([...document.images].map(img=>img.complete?Promise.resolve(img.naturalWidth>0):new Promise((resolve,reject)=>{img.onload=()=>resolve(true);img.onerror=()=>reject(Error('PUBLIC_ASSET_FAILED'));})))`);
  await check('Logo F, cartera y mascota locales se decodifican', `[...document.images].length===3&&[...document.images].every(img=>img.naturalWidth>0)`);
  await check('ReportingComponent real inicia con saldo oculto', `!!document.querySelector('app-reporting .balance')&&document.querySelector('.balance-amount').textContent.includes('••••••')`);
  await evaluate(`document.querySelector('[aria-label="Mostrar saldo"]').click();true`); await settle();
  await check('Botón muestra solo saldo de fixture, sin red financiera', `document.querySelector('.balance-amount').textContent.includes('485.50')`);
  await check('Categoría líder del gráfico viene del fixture', `document.querySelector('.donut-label').textContent.includes('43%')&&document.querySelector('.donut-label').textContent.includes('Alimentación')`);
  await evaluate(`window.dispatchEvent(new Event('fincontrol:background'));true`); await settle();
  await check('Reporting real borra saldo y saludo al fondo', `!document.querySelector('.balance')&&!document.querySelector('.greeting').textContent.includes('Alex')`);
  await evaluate(`window.dispatchEvent(new Event('fincontrol:foreground'));true`); await settle();
  await check('Reporting real restaura fixture con saldo oculto', `document.querySelector('.balance-amount').textContent.includes('••••••')`);
  await evaluate(`document.querySelector('[aria-label="Mostrar saldo"]').click();true`); await settle();
  await check('Tema oscuro y fondo negro azulado aplicados', `getComputedStyle(document.documentElement).colorScheme==='dark'&&getComputedStyle(document.body).backgroundColor==='rgb(12, 15, 25)'`);
  for (const screen of ['home', 'assistant', 'form', 'signup']) {
    await evaluate(`window.__designReview.screen.set('${screen}');true`); await settle();
    for (const width of [320, 390, 768]) {
      await command('Emulation.setDeviceMetricsOverride', { width, height: screen === 'home' ? 1200 : 1000, deviceScaleFactor: 1, mobile: false });
      await check(`${screen}: sin desborde ${width}px`, 'document.documentElement.scrollWidth<=innerWidth');
      if (screen !== 'assistant') assert.equal(await evaluate(`document.querySelectorAll('.tabs [aria-current="page"]').length`), 1);
      if (width === 390) await capture(screen);
    }
    await evaluate(`document.body.style.zoom='2';true`);
    await check(`${screen}: zoom200% sin desborde`, 'document.documentElement.scrollWidth<=innerWidth');
    await evaluate(`document.body.style.zoom='1';true`);
    if (screen === 'assistant') {
      await check('Mascota representa al asistente sin habilitar Gemini ni inventar nombre', `!!document.querySelector('app-assistant app-mascot img')&&document.querySelector('app-assistant').textContent.includes('pendiente de configuración')&&document.querySelector('app-assistant button[type="submit"]').disabled&&!document.querySelector('app-assistant').textContent.toLowerCase().includes('pelusa')`);
    }
  }
  await command('Emulation.setDeviceMetricsOverride', { width: 390, height: 1000, deviceScaleFactor: 1, mobile: false });
  await evaluate(`window.__designReview.screen.set('form');true`); await settle();
  await check('Required bloquea el formulario vacío', 'document.querySelector("#demo-save").disabled');
  await evaluate(`document.querySelector('#demo-category').click();true`); await settle();
  await check('Diálogo modal real, no select nativo', `document.querySelectorAll('dialog:modal').length===1&&document.querySelectorAll('select').length===0`);
  await check('Selector conserva superficie oscura y texto claro', `getComputedStyle(document.querySelector('dialog:modal')).backgroundColor==='rgb(23, 27, 43)'&&getComputedStyle(document.querySelector('dialog:modal')).color==='rgb(243, 244, 255)'`);
  await check('Etiqueta visible apunta al botón real', `document.querySelector('label[for="demo-category"]').control===document.querySelector('#demo-category')`);
  await evaluate(`document.querySelector('dialog:modal [role="option"]:disabled').click();true`); await settle();
  await check('Opción deshabilitada no cambia ni cierra selección', `window.__designReview.category===''&&document.querySelectorAll('dialog:modal').length===1`);
  await capture('selector');
  await key('ArrowDown', 40);
  await check('Flecha mueve foco sin confirmar', `window.__designReview.category===''&&document.activeElement.textContent.includes('Compras')`);
  await key('Enter', 13);
  await check('Enter confirma sin enviar formulario', `window.__designReview.category==='shopping'&&window.__designReview.submits===0&&document.querySelectorAll('dialog:modal').length===0`);
  await check('Cierre devuelve foco al disparador', `document.activeElement.id==='demo-category'`);
  await evaluate(`document.querySelector('#demo-category').click();true`); await settle();
  await key(' ', 32);
  await check('Espacio sobre la misma opción no emite cambio duplicado', `window.__designReview.category==='shopping'&&window.__designReview.changes===1&&!document.querySelector('dialog:modal')`);
  await evaluate(`document.querySelector('#demo-amount').value='20.05';document.querySelector('#demo-amount').dispatchEvent(new Event('input',{bubbles:true}));true`); await settle();
  await check('NgModel y required habilitan solo con datos', `!document.querySelector('#demo-save').disabled&&window.__designReview.amount==='20.05'`);
  await evaluate(`document.querySelector('#demo-category').click();true`); await settle();
  await key('Escape', 27);
  await check('Escape cancela sin modificar selección', `window.__designReview.category==='shopping'&&window.__designReview.changes===1&&!document.querySelector('dialog:modal')`);
  await evaluate(`document.querySelector('#demo-category').click();true`); await settle();
  await command('Input.dispatchMouseEvent', { type: 'mousePressed', x: 2, y: 2, button: 'left', clickCount: 1 });
  await command('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 2, y: 2, button: 'left', clickCount: 1 });
  await settle();
  await check('Fondo difuminado permite cancelar sin mutación', `!document.querySelector('dialog:modal')&&window.__designReview.category==='shopping'`);
  await evaluate(`document.querySelector('#demo-category').click();true`); await settle();
  await evaluate(`window.dispatchEvent(new Event('fincontrol:background'));true`); await settle();
  await check('Fondo cierra panel sin cambiar datos', `!document.querySelector('dialog:modal')&&window.__designReview.category==='shopping'`);
  await evaluate(`document.querySelector('#demo-category').click();true`); await settle();
  await evaluate(`window.__designReview.blocked.set(true);true`); await settle();
  await check('Fieldset deshabilitado cierra y bloquea selector', `!document.querySelector('dialog:modal')&&document.querySelector('#demo-category').matches(':disabled')`);
  await evaluate(`window.__designReview.blocked.set(false);true`); await settle();
  await evaluate(`document.querySelector('#demo-category').click();true`); await settle();
  await evaluate(`window.__designReview.showCategory.set(false);true`); await settle();
  await check('Destruir control retira diálogo sin residuos', `!document.querySelector('#demo-category')&&!document.querySelector('dialog:modal')`);
  await check('Selector no ejecutó envío automático', 'window.__designReview.submits===0');
  report.status = 'EN_REVISION';
} catch (error) {
  report.status = 'BLOQUEADA'; report.failure = error.message; process.exitCode = 1;
  if (evaluate) report.synthetic_probe = await evaluate(`({
    category:window.__designReview?.category,changes:window.__designReview?.changes,submits:window.__designReview?.submits,
    dialogs:document.querySelectorAll('dialog:modal').length,activeTag:document.activeElement?.tagName,
    activeId:document.activeElement?.id,activeText:document.activeElement?.textContent?.trim().slice(0,80),
    state:document.querySelector('#form-state')?.textContent
  })`).catch(() => ({ unavailable: true }));
} finally {
  clearTimeout(deadline);
  if (socket?.readyState === WebSocket.OPEN) socket.close();
  browser.kill();
  await new Promise(accept => server.close(accept));
  report.asset_server_closed = true;
  writeFileSync(resolve(output, `${id}.json`), JSON.stringify(report, null, 2), { flag: 'wx' });
  console.log(JSON.stringify(report, null, 2));
}
