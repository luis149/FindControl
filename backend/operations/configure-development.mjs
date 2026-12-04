// PREPARADO para después de migración/grants aprobados. No se ejecuta al preparar.
import { openSync, closeSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { randomUUID, X509Certificate } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PostgresDatabase } from '../dist/shared/database.js';
import { unprotectWindowsPayload } from '../tests/windows-test-credentials.mjs';
import { restrictPrivateFile, validateDevelopmentCredentials } from './preparation-support.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const target = resolve(root, 'backend/.env');
const report = { status: 'EN_PROGRESO', runtime_env_created: false, database_modified: false, listener_started: false, trust_installed: false };
let descriptor;
let database;
let credentials;
try {
  if (process.platform !== 'win32' || process.argv.length !== 3 || process.argv[2] !== '--confirm-local-environment') throw Error('EXPLICIT_CONFIGURATION_REQUIRED');
  if (existsSync(target)) throw Error('EXISTING_ENVIRONMENT_NOT_OVERWRITTEN');
  if (spawnSync('git', ['check-ignore', '--no-index', '-q', 'backend/.env'], { cwd: root }).status !== 0) throw Error('ENVIRONMENT_NOT_IGNORED');
  credentials = JSON.parse(unprotectWindowsPayload(readFileSync(resolve(root, 'backend/storage/phase04-prepared/development.dpapi'), 'utf8').trim()));
  if (!validateDevelopmentCredentials(credentials)) throw Error('INVALID_DEVELOPMENT_SCOPE');
  const certificate = new X509Certificate(readFileSync(resolve(root, 'backend/storage/phase04-prepared/server.pem')));
  if (!certificate.checkHost('localhost') || Date.parse(certificate.validTo) <= Date.now()) throw Error('TLS_CERTIFICATE_NOT_CURRENT');
  database = new PostgresDatabase({
    host: '127.0.0.1', port: 5432, database: 'fincontrol_dev',
    user: credentials.application.user, password: credentials.application.password,
  });
  if (!await database.ready()) throw Error('DEVELOPMENT_NOT_READY');
  // El descriptor conserva el archivo propio; se restringe ACL ANTES de escribir secreto.
  descriptor = openSync(target, 'wx', 0o600);
  restrictPrivateFile(target);
  writeFileSync(descriptor, `NODE_ENV=development
API_PORT=3443
TLS_CERT_FILE=./storage/phase04-prepared/server.pem
TLS_KEY_FILE=./storage/phase04-prepared/server.key
CORS_ORIGINS=
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=fincontrol_dev
DB_USER=fincontrol_dev_app
DB_PASSWORD=${credentials.application.password}
`);
  report.runtime_env_created = true;
  report.private_file_acl_verified = true;
  report.status = 'EN_REVISION';
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure_code = /^[A-Z_]+$/.test(error?.message ?? '') ? error.message : 'CONFIGURATION_FAILED';
  process.exitCode = 1;
} finally {
  if (descriptor !== undefined) closeSync(descriptor);
  if (database) await database.close();
  if (credentials?.application) credentials.application.password = '';
  if (credentials?.migrator) credentials.migrator.password = '';
  report.checked_at = new Date().toISOString();
  const name = `phase-04-development-config-${randomUUID()}.json`;
  writeFileSync(resolve(root, `docs/test-results/${name}`), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Configuración: ${report.status}. Informe sin secretos: ${name}`);
  console.log('No se inició API ni se instaló confianza. No mostrar ni compartir .env.');
}
