import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Allowlist explícita: nunca volcar process.env ni leer backend/.env.
export function parsePublicConfig(text) {
  let base;
  let seen = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const match = /^API_BASE_URL=(.+)$/.exec(line);
    if (!match || seen) throw Error('Solo se admite API_BASE_URL una vez; no agregues secretos al frontend.');
    base = match[1].trim();
    seen = true;
  }
  if (!seen) throw Error('API_BASE_URL_REQUIRED: configura frontend/.env desde .env.example.');
  let url;
  try { url = new URL(base); }
  catch { throw Error('API_BASE_URL inválida; no se imprime su contenido.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/'
    || !/^([a-z0-9.-]+|\[[0-9a-f:]+\])$/i.test(url.hostname)) {
    throw Error('API_BASE_URL debe ser un origen HTTPS sin credenciales, ruta, query ni fragmento.');
  }
  return { apiBaseUrl: url.origin };
}
export function generatePublicConfig() {
  const envFile = new URL('../.env', import.meta.url);
  let text = '';
  try { text = readFileSync(envFile, 'utf8'); }
  catch (error) {
    if (error.code === 'ENOENT') throw Error('FRONTEND_ENV_REQUIRED: configura frontend/.env desde .env.example.');
    throw error;
  }
  const config = parsePublicConfig(text);
  writeFileSync(new URL('../src/public-config.generated.ts', import.meta.url),
    '// Generado: solo configuración pública. No editar.\nexport const publicConfig = ' + JSON.stringify(config) + ' as const;\n');
  const template = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  if (template.split('__API_ORIGIN__').length !== 2) throw Error('INVALID_CSP_TEMPLATE');
  writeFileSync(new URL('../src/index.html', import.meta.url), template.replace('__API_ORIGIN__', config.apiBaseUrl));
  console.log('Configuración pública generada; no se lee configuración del backend.');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) generatePublicConfig();
