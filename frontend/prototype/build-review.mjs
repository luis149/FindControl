// Empaqueta únicamente el prototipo sintético para revisión manual local.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const hash = (text) => createHash('sha256').update(text).digest('base64');
export function buildReview() {
  const css = ['tokens.css', 'prototype.css'].map(read).join('\n');
  const script = ['validation.js', 'secondary.js', 'prototype.js'].map(read).join('\n');
  assert.ok(!/<\/script/i.test(script) && !/<\/style/i.test(css));
  const policy = `default-src 'none'; script-src 'sha256-${hash(script)}'; style-src 'sha256-${hash(css)}'; img-src data:; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'`;
  const html = read('index.html')
    .replace(/  <link rel="stylesheet" href="(?:tokens|prototype)\.css">\r?\n/g, '')
    .replace(/  <script src="(?:validation|secondary|prototype)\.js" defer><\/script>\r?\n/g, '')
    .replace(/(<meta http-equiv="Content-Security-Policy" content=")[^"]*(")/, `$1${policy}$2`)
    .replace('</head>', `<style>${css}</style>\n</head>`)
    .replace('src="logo.svg"', `src="data:image/svg+xml;base64,${Buffer.from(read('logo.svg')).toString('base64')}"`)
    .replace('</body>', `<script>${script}</script>\n</body>`);
  assert.ok(!/<script src=|<link rel="stylesheet"/.test(html));
  return html;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const directory = resolve(root, 'docs/design/mobile-review');
  mkdirSync(directory, { recursive: true });
  writeFileSync(resolve(directory, 'fincontrol-review.html'), buildReview());
  console.log('Generado docs/design/mobile-review/fincontrol-review.html. Solo revisión; no APK ni app offline.');
}
