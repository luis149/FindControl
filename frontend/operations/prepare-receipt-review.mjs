// Solo assets locales compilados. Sin API, cámara, red, SQL ni dispositivo.
import { readFileSync, writeFileSync, mkdirSync, existsSync, lstatSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { receiptReviewChecks } from './receipt-review-contract.mjs';

const root = new URL('../.tools/receipt-review-assets/', import.meta.url);
const marker = 'FinControl receipt review assets v1\n';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
if (process.argv.length !== 2) throw Error('NO_ARGUMENTS_ALLOWED');
if (existsSync(root)) {
  if (lstatSync(root).isSymbolicLink() || !lstatSync(root).isDirectory()
    || lstatSync(new URL('.owner', root)).isSymbolicLink()
    || readFileSync(new URL('.owner', root), 'utf8') !== marker) throw Error('UNOWNED_RECEIPT_ASSETS');
} else {
  mkdirSync(root);
  writeFileSync(new URL('.owner', root), marker, { flag: 'wx' });
}
function directory(relative) {
  const target = new URL(relative, root);
  if (existsSync(target)) {
    if (lstatSync(target).isSymbolicLink() || !lstatSync(target).isDirectory()) throw Error('UNSAFE_ASSET_DIRECTORY');
  } else mkdirSync(target);
}
function write(relative, bytes) {
  const target = new URL(relative, root);
  if (existsSync(target) && (lstatSync(target).isSymbolicLink() || !lstatSync(target).isFile())) throw Error('UNSAFE_ASSET_FILE');
  writeFileSync(target, bytes);
}
directory('receipt-review/'); directory('receipt-review/core/');
const modules = ['receipt-review.js', 'ledger.js', 'planning.js', 'api-client.js', 'api-failure.js', 'csv-export.js'];
const manifest = { format: 'FINCONTROL_RECEIPT_ASSETS_V1', synthetic_only: true, ocr_engine: false,
  checks: receiptReviewChecks, files: {}, sources: {} };
for (const name of modules) {
  const bytes = readFileSync(new URL(`../dist/tests/${name}`, import.meta.url));
  // Grafo cerrado: impedir motores/plugins/dependencias añadidos sin revisión.
  const source = bytes.toString('utf8');
  for (const match of source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g))
    if (!modules.some(module => match[1] === `./${module}`)) throw Error('UNREVIEWED_RECEIPT_IMPORT');
  const relative = `receipt-review/core/${name}`;
  write(relative, bytes); manifest.files[relative] = hash(bytes);
  manifest.sources[name.replace(/\.js$/, '.ts')] = hash(readFileSync(new URL(`../src/app/core/${name.replace(/\.js$/, '.ts')}`, import.meta.url)));
}
const contract = `export const CHECKS = Object.freeze(${JSON.stringify(receiptReviewChecks)});\n`;
write('receipt-review/contract.js', contract);
manifest.files['receipt-review/contract.js'] = hash(contract);
for (const name of ['index.html', 'checks.js', 'review.css'])
  manifest.files[`receipt-review/${name}`] = hash(readFileSync(new URL(`../android/app/src/receiptReview/assets/receipt-review/${name}`, import.meta.url)));
const allowed = new Set(modules);
if (readdirSync(new URL('receipt-review/core/', root)).some(name => !allowed.has(name))) throw Error('UNEXPECTED_GENERATED_MODULE');
write('receipt-review/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log('Assets de prueba local preparados: seis módulos reales, once checks, sin motor ni dispositivo.');
