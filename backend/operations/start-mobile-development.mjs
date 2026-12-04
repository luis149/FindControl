// Sesión local temporal para cuenta ficticia PERSISTENTE en desarrollo.
// No migra ni elimina usuarios. No usa fincontrol_test ni activa SMTP.
import { loadEnvFile } from 'node:process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, watchFile, unwatchFile } from 'node:fs';
import { X509Certificate } from 'node:crypto';
import { resolve } from 'node:path';
import { loadConfig } from '../dist/config.js';
import { startRuntime } from '../dist/runtime.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-persistent-development-account') throw Error('EXPLICIT_DEVELOPMENT_AUTHORIZATION_REQUIRED');
loadEnvFile('.env');
const config = loadConfig(process.env);
if (config.database.database !== 'fincontrol_dev' || config.database.user !== 'fincontrol_dev_app'
  || config.port !== 3443 || config.recovery) throw Error('UNEXPECTED_MOBILE_DEVELOPMENT_SCOPE');
const cert = new X509Certificate(readFileSync(config.certFile));
if (!cert.checkIP('127.0.0.1') || Date.parse(cert.validTo) <= Date.now()) throw Error('INVALID_LOCAL_TLS');
// Origen exacto del WebView empaquetado; no cambia .env ni habilita comodines.
config.origins = [...new Set([...config.origins, 'https://localhost'])];
const directory = resolve('storage/mobile-development');
mkdirSync(directory, { recursive: true });
const state = resolve(directory, 'active.json');
const stopFile = resolve(directory, 'stop');
if (existsSync(state) || existsSync(stopFile)) throw Error('PREVIOUS_MOBILE_SESSION_REQUIRES_INSPECTION');
const log = createOperationalLog();
const runtime = await startRuntime(config, log);
let closed = false;
const stop = async () => {
  if (closed) return;
  closed = true;
  clearTimeout(deadline);
  unwatchFile(stopFile);
  await runtime.close();
  writeFileSync(state, JSON.stringify({ status: 'stopped', database: 'fincontrol_dev', accounts_deleted: false }) + '\n');
};
const deadline = setTimeout(() => { void stop(); }, 2 * 60 * 60 * 1000);
watchFile(stopFile, { interval: 1000 }, current => { if (current.nlink) void stop(); });
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void stop(); });
writeFileSync(state, JSON.stringify({
  status: 'running', pid: process.pid, database: 'fincontrol_dev',
  origin: 'https://localhost', port: 3443, max_hours: 2, persistent_account: true,
}) + '\n', { flag: 'wx' });
console.log('API HTTPS local preparada para registro manual en desarrollo. Cuenta persistente; sin SMTP ni limpieza de usuarios. Límite de sesión:2h.');
