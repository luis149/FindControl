// Solo genera archivos nuevos protegidos. NO SQL, listeners, instalación de CA o ADB.
import { randomBytes, randomUUID, X509Certificate } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createScramVerifier } from '../tests/pgadmin-bootstrap.mjs';
import { protectWindowsPayload } from '../tests/windows-test-credentials.mjs';
import {
  assertFreshDirectory, developmentScripts, opensslRun, restrictPrivateDirectory, rootConfig, serverConfig,
} from './preparation-support.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const relative = 'backend/storage/phase04-prepared';
const directory = resolve(root, relative);
const reportPath = resolve(root, `docs/test-results/phase-04-preparation-${randomUUID()}.json`);
const report = {
  status: 'EN_PROGRESO', stage: 'preflight', private_directory: relative,
  sql_executed: false, databases_created: false, persistent_migrations_applied: false,
  existing_test_credentials_modified: false, trust_store_modified: false,
  android_modified: false, listener_started: false,
};
const write = (name, value) => writeFileSync(resolve(directory, name), value, { flag: 'wx', mode: 0o600 });
try {
  const fresh = process.argv.length === 3 && process.argv[2] === '--fresh-installation';
  if (process.platform !== 'win32' || (process.argv.length !== 2 && !fresh)) throw Error('WINDOWS_OR_FRESH_INSTALLATION_FLAG_REQUIRED');
  assertFreshDirectory(directory);
  // Fresh prepara DEV sin necesitar/copiar el DPAPI del equipo original. No ejecuta SQL.
  if (fresh && existsSync(resolve(root, 'backend/.env'))) throw Error('EXISTING_RUNTIME_ENVIRONMENT');
  if (!fresh && !existsSync(resolve(root, 'backend/.env.test.dpapi'))) throw Error('EXISTING_TEST_PREPARATION_REQUIRED');
  if (spawnSync('git', ['check-ignore', '--no-index', '-q', `${relative}/server.key`], { cwd: root }).status !== 0) {
    throw Error('PRIVATE_FILES_NOT_IGNORED');
  }
  const openssl = process.env.FINCONTROL_OPENSSL ?? resolve(process.env.ProgramFiles ?? 'C:/Program Files', 'Git/usr/bin/openssl.exe');
  if (!isAbsolute(openssl) || !existsSync(openssl)) throw Error('OPENSSL_NOT_FOUND');
  const version = opensslRun(openssl, root, ['version']);
  if (!/^OpenSSL 3\.5\./.test(version)) throw Error('UNREVIEWED_OPENSSL_VERSION');
  report.openssl_version = version.trim();
  mkdirSync(directory, { recursive: true });
  restrictPrivateDirectory(directory);
  report.private_acl_verified = true;
  report.stage = 'generate';
  const credentials = {
    mode: 'development_preparation', marker: randomUUID(),
    host: '127.0.0.1', port: 5432, database: 'fincontrol_dev',
    migrator: { user: 'fincontrol_dev_migrator', password: randomBytes(32).toString('hex') },
    application: { user: 'fincontrol_dev_app', password: randomBytes(32).toString('hex') },
  };
  const scripts = developmentScripts({
    marker: credentials.marker,
    migratorVerifier: createScramVerifier(credentials.migrator.password),
    applicationVerifier: createScramVerifier(credentials.application.password),
  });
  write('development.dpapi', protectWindowsPayload(JSON.stringify(credentials)) + '\n');
  ['01-roles.sql', '02-database.sql', '03-permissions.sql'].forEach((name, index) => write(name, scripts[index]));
  // No crear .env operativo mientras base/esquema/permisos no estén verificados.
  credentials.migrator.password = '';
  credentials.application.password = '';
  const passphrase = randomBytes(32).toString('hex');
  write('ca-passphrase.dpapi', protectWindowsPayload(passphrase) + '\n');
  write('ca.cnf', rootConfig);
  write('server.cnf', serverConfig);
  opensslRun(openssl, directory, ['genpkey', '-algorithm', 'RSA', '-pkeyopt', 'rsa_keygen_bits:3072',
    '-aes-256-cbc', '-pass', 'env:FINCONTROL_CA_PASSPHRASE', '-out', 'ca.key'], passphrase);
  opensslRun(openssl, directory, ['req', '-new', '-x509', '-sha256', '-days', '365', '-config', 'ca.cnf',
    '-key', 'ca.key', '-passin', 'env:FINCONTROL_CA_PASSPHRASE', '-out', 'ca.crt'], passphrase);
  opensslRun(openssl, directory, ['genpkey', '-algorithm', 'RSA', '-pkeyopt', 'rsa_keygen_bits:3072', '-out', 'server.key']);
  opensslRun(openssl, directory, ['req', '-new', '-sha256', '-config', 'server.cnf', '-key', 'server.key', '-out', 'server.csr']);
  opensslRun(openssl, directory, ['x509', '-req', '-sha256', '-days', '30', '-in', 'server.csr', '-CA', 'ca.crt',
    '-CAkey', 'ca.key', '-passin', 'env:FINCONTROL_CA_PASSPHRASE', '-CAcreateserial',
    '-extfile', 'server.cnf', '-extensions', 'server_extensions', '-out', 'server.pem'], passphrase);
  opensslRun(openssl, directory, ['verify', '-purpose', 'sslserver', '-CAfile', 'ca.crt', 'server.pem']);
  const ca = new X509Certificate(readFileSync(resolve(directory, 'ca.crt')));
  const server = new X509Certificate(readFileSync(resolve(directory, 'server.pem')));
  if (!ca.ca || server.ca || !server.verify(ca.publicKey) || !server.checkHost('localhost')
      || !server.checkIP('127.0.0.1') || !server.checkIP('::1')) throw Error('TLS_CERTIFICATE_CHECK_FAILED');
  report.ca_sha256 = ca.fingerprint256;
  report.server_sha256 = server.fingerprint256;
  report.server_valid_to = server.validTo;
  report.sql_files_prepared = 3;
  report.credentials_dpapi_protected = true;
  report.ca_private_key_encrypted = true;
  report.server_private_key_acl_protected = true;
  report.certificate_chain_verified = true;
  report.status = 'EN_REVISION';
  report.stage = 'prepared';
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure_code = /^[A-Z_]+$/.test(error?.message ?? '') ? error.message : 'PREPARATION_FAILED';
  process.exitCode = 1;
} finally {
  report.checked_at = new Date().toISOString();
  writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Resultado: ${report.status}; etapa: ${report.stage}.`);
  console.log(`Informe: ${reportPath.slice(root.length + 1)}`);
  console.log('No se ejecutó SQL ni se instaló confianza. Si hay archivos parciales, conservarlos y no regenerar.');
}
