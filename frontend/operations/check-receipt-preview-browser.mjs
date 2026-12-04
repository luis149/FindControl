// Regresión DOM/CSP real con Edge/Chrome aislado. No abre Angular, cuentas o API.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

if (process.platform !== 'win32' || process.argv.length !== 3 || process.argv[2] !== '--confirm-isolated-synthetic-preview') {
  throw Error('WINDOWS_EXPLICIT_SYNTHETIC_BROWSER_CHECK_REQUIRED');
}
const frontend = fileURLToPath(new URL('../', import.meta.url));
const candidates = [
  join(process.env['ProgramFiles(x86)'] ?? 'C:/Program Files (x86)', 'Microsoft/Edge/Application/msedge.exe'),
  join(process.env['ProgramFiles'] ?? 'C:/Program Files', 'Google/Chrome/Application/chrome.exe'),
];
const browser = candidates.find(path => existsSync(path));
if (!browser) throw Error('LOCAL_BROWSER_UNAVAILABLE_NO_INSTALL');
const index = readFileSync(join(frontend, 'www/index.html'), 'utf8');
const policy = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(index)?.[1];
assert.ok(policy && /img-src [^;]*blob:/.test(policy), 'BUILT_CSP_MUST_ALLOW_LOCAL_BLOB_IMAGES');
const baseline = policy.replace(/img-src ([^;]+)/, (_match, values) => `img-src ${values.split(/\s+/).filter(value => value !== 'blob:').join(' ')}`);
assert.notEqual(baseline, policy);
const fixture = readFileSync(join(frontend, 'tests/fixtures/receipt-camera-synthetic.png'));
assert.equal(createHash('sha256').update(fixture).digest('hex'), '1735402b3c8c3eaa104f61a904ec817d712794b1762fc6dc9e39731eec52392a');
if (!process.env['LOCALAPPDATA']) throw Error('LOCAL_TEMP_DIRECTORY_REQUIRED');
// Evitar MAX_PATH de caches internas de Edge en el workspace Windows largo.
// Solo directorio nuevo bajo el temporal aprobado; no perfil del usuario.
const id = randomUUID(), root = join(process.env['LOCALAPPDATA'], 'Temp/opencode', `fc-preview-${id}`);
mkdirSync(root, { recursive: true });
const report = {
  id, status: 'EN_PROGRESO', real_desktop_browser: true, android_tested: false,
  angular_rendered: false, fixture_synthetic: true, existing_user_profile_used: false,
  api_or_account_used: false, csp_disabled: false, cases: [],
  fixture_mime: 'image/png', canvas_normalization_checked: false,
};
try {
  for (const name of ['baseline', 'fixed', 'revoked']) {
    const directory = join(root, name);
    mkdirSync(directory);
    const script = `
      document.body.dataset.violation = 'none';
      document.body.dataset.phase = 'image';
      document.addEventListener('securitypolicyviolation', event => {
        if (event.effectiveDirective === 'img-src') document.body.dataset.violation = 'img-src';
      });
      (() => {
        let url;
        try {
          const raw = Uint8Array.from(atob('${fixture.toString('base64')}'), c => c.charCodeAt(0));
          // Aislar img/CSP: blob PNG válido creado sin tareas asíncronas de canvas.
          // dump-dom puede terminar antes de toBlob aunque ese encoder funcione.
          const blob = new Blob([raw], {type:'image/png'});
          raw.fill(0); url = URL.createObjectURL(blob);
          const image = new Image();
          image.alt = 'Comprobante ficticio de regresion';
          image.onload = () => {
            document.body.dataset.result = 'load';
            document.body.dataset.width = String(image.naturalWidth);
            document.body.dataset.height = String(image.naturalHeight);
            URL.revokeObjectURL(url);
          };
          image.onerror = () => { document.body.dataset.result = 'error'; URL.revokeObjectURL(url); };
          if ('${name}' === 'revoked') URL.revokeObjectURL(url);
          image.src = url; document.body.appendChild(image);
        } catch {
          if (url) URL.revokeObjectURL(url);
          document.body.dataset.result = 'harness_error';
        }
      })();
    `;
    writeFileSync(join(directory, 'check.js'), script, { flag: 'wx' });
    writeFileSync(join(directory, 'index.html'),
      `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${name === 'baseline' ? baseline : policy}"></head><body><script src="check.js"></script></body></html>`,
      { flag: 'wx' });
    const result = spawnSync(browser, [
      '--headless=new', '--no-first-run', '--no-default-browser-check',
      '--disable-background-networking', '--disable-component-update', '--disable-extensions', '--disable-sync',
      `--user-data-dir=${join(directory, 'profile')}`, '--dump-dom', '--virtual-time-budget=10000',
      pathToFileURL(join(directory, 'index.html')).href,
    ], { encoding: 'utf8', timeout: 45000, maxBuffer: 2 * 1024 * 1024, windowsHide: true, shell: false });
    writeFileSync(join(directory, 'dom.html'), result.stdout ?? '', { flag: 'wx' });
    writeFileSync(join(directory, 'browser.log'), result.stderr ?? '', { flag: 'wx' });
    assert.equal(result.error, undefined, 'ISOLATED_BROWSER_PROCESS_FAILED');
    assert.equal(result.status, 0, 'ISOLATED_BROWSER_PROCESS_FAILED');
    const body = /<body\b([^>]*)>/.exec(result.stdout)?.[1] ?? '';
    const attribute = key => new RegExp(`data-${key}="([^"]*)"`).exec(body)?.[1];
    const data = { name, phase: attribute('phase'), result: attribute('result'), violation: attribute('violation'),
      width: Number(attribute('width') ?? 0), height: Number(attribute('height') ?? 0) };
    report.cases.push(data);
    if (name === 'baseline') {
      assert.equal(data.result, 'error', 'OLD_CSP_MUST_REPRODUCE_IMAGE_FAILURE');
      assert.equal(data.violation, 'img-src', 'OLD_CSP_MUST_BLOCK_BLOB_IMAGE');
    } else if (name === 'fixed') {
      assert.equal(data.result, 'load', 'FIXED_CSP_MUST_RENDER_IMAGE');
      assert.equal(data.violation, 'none');
      assert.equal(data.width, 720); assert.equal(data.height, 960);
    } else {
      assert.equal(data.result, 'error', 'REVOKED_IMAGE_MUST_FAIL');
      assert.equal(data.violation, 'none');
    }
  }
  report.status = 'EN_REVISION';
} catch {
  report.status = 'BLOQUEADA'; process.exitCode = 1;
} finally {
  const path = resolve(frontend, `../docs/test-results/phase-10-preview-browser-${id}.json`);
  writeFileSync(path, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ report: path, status: report.status, cases: report.cases,
    limitation: 'Navegador desktop real; no Android ni UAT Angular. Perfil aislado conservado.' }));
}
