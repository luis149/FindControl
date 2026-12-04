// Solo genera archivos locales; no conecta a PostgreSQL ni solicita claves administrativas.
import { randomBytes, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bootstrapPaths, buildPgAdminScripts, createScramVerifier } from './pgadmin-bootstrap.mjs';
import { protectWindowsPayload } from './windows-test-credentials.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const credentialsRelative = 'backend/.env.test.dpapi';
const reportRelative = 'docs/test-results/phase-02-pgadmin-preparation.json';
const allPaths = [credentialsRelative, ...bootstrapPaths, reportRelative];

function prepare() {
  if (process.platform !== 'win32' || process.argv.length !== 2) {
    throw new Error('Ejecutar en Windows sin argumentos ni credenciales.');
  }
  for (const relative of allPaths) {
    if (existsSync(resolve(root, relative))) throw new Error('Hay archivos previos de preparacion; detenerse sin sobrescribir.');
  }
  for (const relative of [credentialsRelative, ...bootstrapPaths]) {
    const result = spawnSync('git', ['check-ignore', '--no-index', '-q', relative], {
      cwd: root, windowsHide: true,
    });
    if (result.error || result.status !== 0) throw new Error('Archivos sensibles no excluidos de Git; detenerse.');
  }
  const marker = randomUUID();
  const migratorPassword = randomBytes(32).toString('hex');
  const applicationPassword = randomBytes(32).toString('hex');
  const scripts = buildPgAdminScripts({
    marker,
    migratorVerifier: createScramVerifier(migratorPassword),
    applicationVerifier: createScramVerifier(applicationPassword),
  });
  const credentials = {
    mode: 'pgadmin_bootstrap', marker,
    host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
    migrator: { user: 'fincontrol_test_migrator', password: migratorPassword },
    application: { user: 'fincontrol_test_app', password: applicationPassword },
  };
  // Si hay fallo parcial, conservar archivos y detenerse. Nunca regenerar contraseñas.
  const encrypted = protectWindowsPayload(JSON.stringify(credentials));
  writeFileSync(resolve(root, credentialsRelative), `${encrypted}\n`, { encoding: 'utf8', flag: 'wx' });
  scripts.forEach((sql, index) => {
    writeFileSync(resolve(root, bootstrapPaths[index]), sql, { encoding: 'utf8', flag: 'wx' });
  });
  const report = {
    prepared_at: new Date().toISOString(), status: 'EN_PROGRESO',
    database: 'fincontrol_test', host: '127.0.0.1',
    scripts_prepared: true, administrative_connection_attempted: false,
    database_creation_verified: false, roles_creation_verified: false,
    schema_constraints_passed: false, rollback_verified: false,
    credentials_protected: true, awaiting: 'Ejecucion manual de pasos 1, 2 y 3 en pgAdmin.',
    scripts: bootstrapPaths,
  };
  mkdirSync(dirname(resolve(root, reportRelative)), { recursive: true });
  writeFileSync(resolve(root, reportRelative), `${JSON.stringify(report, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
  console.log('Preparados 3 archivos SQL locales ignorados por Git; claves de prueba cifradas con Windows DPAPI.');
  for (const relative of bootstrapPaths) console.log(relative);
  console.log('No se conecto a PostgreSQL ni se crearon base o roles. No compartir contenido de los archivos SQL.');
}

try {
  prepare();
} catch {
  // No emitir detalles de excepciones que puedan incluir contenido privado.
  console.error('Preparacion local detenida. No sobrescribir ni reintentar sin revisar presencia de archivos y permisos.');
  process.exitCode = 1;
}
