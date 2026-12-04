// Preparación local autorizada de fase 2. Sin dependencias ni secretos en argumentos.
import { randomBytes, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { emitKeypressEvents } from 'node:readline';
import { classifyPsqlFailure, isSafePreflightRetry, passwordInputStep } from './test-db-support.mjs';
import { unprotectWindowsPayload } from './windows-test-credentials.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const psql = 'C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe';
const credentialsPath = resolve(root, 'backend/.env.test.dpapi');
const originalReportPath = resolve(root, 'docs/test-results/phase-02-db.json');
const retryPreflight = process.argv.includes('--retry-preflight');
const verifyPgAdmin = process.argv.includes('--verify-pgadmin');
const reportRelativePath = verifyPgAdmin
  ? `docs/test-results/phase-02-db-pgadmin-verify-${randomUUID()}.json`
  : retryPreflight
  ? `docs/test-results/phase-02-db-retry-${randomUUID()}.json`
  : 'docs/test-results/phase-02-db.json';
const reportPath = resolve(root, reportRelativePath);
const database = 'fincontrol_test';
const migrator = 'fincontrol_test_migrator';
const application = 'fincontrol_test_app';
const report = {
  started_at: new Date().toISOString(),
  status: 'EN_PROGRESO',
  database,
  host: '127.0.0.1',
  roles_created: false,
  database_created: false,
  schema_constraints_passed: false,
  rollback_verified: false,
  application_authenticated: false,
  application_ddl_denied: false,
  credentials: 'backend/.env.test.dpapi (Windows DPAPI; sin contraseña administrativa)',
  limitation: 'No prueba API, A/B/anónimo ni runner node-pg-migrate.',
  ...(retryPreflight ? { previous_report: 'docs/test-results/phase-02-db.json' } : {}),
};

function libpqEnvironment(password) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^PG/i.test(key)),
  );
  return {
    ...env,
    PGPASSWORD: password,
    PGCONNECT_TIMEOUT: '5',
    PGCLIENTENCODING: 'UTF8',
  };
}

function query(user, password, target, sql, stage, file) {
  report.stage = stage;
  const args = [
    '-X', '-w', '-q', '-A', '-t', '-h', '127.0.0.1', '-p', '5432',
    '-U', user, '-d', target, '-v', 'ON_ERROR_STOP=1', '-v',
    `VERBOSITY=${stage === 'schema-constraints' ? 'default' : 'sqlstate'}`,
  ];
  if (file) args.push('-f', file);
  const result = spawnSync(psql, args, {
    input: file ? undefined : sql,
    encoding: 'utf8',
    env: libpqEnvironment(password),
    cwd: root,
    timeout: 60_000,
    maxBuffer: 1024 * 1024,
    windowsHide: true,
  });
  if (result.error || result.status !== 0) {
    // Nunca devolver stderr administrativo: podría contener SQL con credenciales.
    const failure = classifyPsqlFailure({
      status: result.status, errorCode: result.error?.code, stderr: result.stderr ?? '',
    });
    report.failure_category = failure.category;
    report.failure_message = failure.message;
    if (stage === 'schema-constraints') {
      report.schema_diagnostic = (result.stderr ?? '').slice(0, 8000);
    }
    const sqlstate = (result.stderr ?? '').match(/\b(?:ERROR|FATAL):\s+([0-9A-Z]{5})\b/)?.[1];
    throw new Error(`${stage}: ${failure.message} (salida ${result.status ?? 'sin código'}${sqlstate ? `; SQLSTATE ${sqlstate}` : ''}). No reintentar sin revisar el informe.`);
  }
  return result;
}

function parseBooleanCheck(result, stage) {
  if (result.stdout.trim() !== 't') {
    throw new Error(`${stage}: comprobación de seguridad rechazada.`);
  }
}

async function readPassword() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error('Se necesita una consola local interactiva; no pasar contraseñas por argumentos ni chat.');
  }
  return new Promise((accept, reject) => {
    let password = '';
    emitKeypressEvents(process.stdin);
    process.stdout.write('Contraseña de PostgreSQL (postgres), oculta y solo local: ');
    process.stdin.setRawMode(true);
    process.stdin.resume();
    function finish(error) {
      process.stdin.off('keypress', onKey);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write('\n');
      if (error) reject(error);
      else accept(password);
      password = '';
    }
    function onKey(text, key = {}) {
      const next = passwordInputStep(password, text, key);
      password = next.password;
      if (next.action === 'cancel') {
        finish(new Error('Cancelado localmente; no repetir automáticamente.'));
      } else if (next.action === 'submit') {
        finish(password.length ? undefined : new Error('Contraseña vacía; operación cancelada.'));
      }
    }
    process.stdin.on('keypress', onKey);
  });
}

function saveEncryptedCredentials(credentials) {
  // DPAPI CurrentUser: texto plano solo por stdin de proceso local, nunca argumentos.
  const result = spawnSync('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-Command',
    '$value = [Console]::In.ReadToEnd(); ConvertTo-SecureString -String $value -AsPlainText -Force | ConvertFrom-SecureString',
  ], {
    input: JSON.stringify(credentials),
    encoding: 'utf8',
    windowsHide: true,
    timeout: 15_000,
    maxBuffer: 64 * 1024,
  });
  const encrypted = result.stdout?.trim();
  if (result.error || result.status !== 0 || !encrypted || !/^[0-9a-f]+$/i.test(encrypted)) {
    throw new Error('No se pudo proteger configuración con Windows DPAPI; no se crean roles.');
  }
  writeFileSync(credentialsPath, `${encrypted}\n`, { encoding: 'utf8', flag: 'wx' });
}

async function main() {
  if (process.argv.slice(2).some((arg) => !['--retry-preflight', '--verify-pgadmin'].includes(arg))
      || (retryPreflight && verifyPgAdmin)) {
    throw new Error('Argumento no permitido; nunca pasar credenciales por línea de comandos.');
  }
  if (process.platform !== 'win32' || !existsSync(psql)) {
    throw new Error('Este procedimiento requiere Windows y el psql local verificado.');
  }
  if (verifyPgAdmin) {
    verifyPgAdminPreparation();
    return;
  }
  if (existsSync(credentialsPath) || existsSync(reportPath)) {
    throw new Error('Ya existe configuración o informe de un intento. Revisar estado antes de repetir; no se sobrescribe nada.');
  }
  if (retryPreflight) {
    const previous = JSON.parse(readFileSync(originalReportPath, 'utf8'));
    if (!isSafePreflightRetry(previous)) {
      throw new Error('El informe anterior no acredita un fallo previo sin efectos. Inspeccionar manualmente, sin reintentar.');
    }
    console.log('Reintento solicitado por el propietario: informe anterior conservado sin cambios.');
  }
  const ignored = spawnSync('git', ['check-ignore', '--no-index', '-q', 'backend/.env.test.dpapi'], {
    cwd: root, windowsHide: true,
  });
  if (ignored.error || ignored.status !== 0) {
    throw new Error('La configuración cifrada debe estar excluida de Git antes de continuar.');
  }
  console.log('FinControl — preparación autorizada de fincontrol_test.');
  console.log('No se cambia autenticación/firewall ni se toca otra base.');
  console.log('La base/roles quedarán preparados; tablas/datos del ensayo se revierten.');
  let adminPassword = await readPassword();
  try {
    parseBooleanCheck(query('postgres', adminPassword, 'postgres', `
      SELECT current_database() = 'postgres'
        AND current_user = 'postgres'
        AND current_setting('listen_addresses') = 'localhost'
        AND (SELECT rolsuper OR (rolcreatedb AND rolcreaterole)
             FROM pg_roles WHERE rolname = current_user)
        AND NOT EXISTS (SELECT FROM pg_database WHERE datname = '${database}')
        AND NOT EXISTS (SELECT FROM pg_roles WHERE rolname IN ('${migrator}', '${application}'));
    `, 'preflight'), 'preflight');

    const migratorPassword = randomBytes(32).toString('hex');
    const applicationPassword = randomBytes(32).toString('hex');
    saveEncryptedCredentials({
      host: '127.0.0.1', port: 5432, database,
      migrator: { user: migrator, password: migratorPassword },
      application: { user: application, password: applicationPassword },
    });

    query('postgres', adminPassword, 'postgres', `
      BEGIN;
      SET LOCAL password_encryption = 'scram-sha-256';
      CREATE ROLE ${migrator} LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '${migratorPassword}';
      CREATE ROLE ${application} LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '${applicationPassword}';
      COMMIT;
    `, 'create-test-roles');
    report.roles_created = true;
    query('postgres', adminPassword, 'postgres', `
      CREATE DATABASE ${database} OWNER ${migrator} TEMPLATE template0 ENCODING 'UTF8';
    `, 'create-test-database');
    report.database_created = true;
    query('postgres', adminPassword, 'postgres', `
      BEGIN;
      REVOKE ALL ON DATABASE ${database} FROM PUBLIC;
      GRANT CONNECT ON DATABASE ${database} TO ${migrator}, ${application};
      COMMENT ON DATABASE ${database} IS 'FinControl: isolated synthetic tests; provision authorized 2026-11-27';
      COMMIT;
    `, 'restrict-test-database');
    adminPassword = '';
    rehearse(migratorPassword, applicationPassword);
  } finally {
    adminPassword = '';
  }
}

function verifyPgAdminPreparation() {
  if (!existsSync(credentialsPath) || existsSync(reportPath)) {
    throw new Error('Falta configuracion local o ya existe informe; no se crea ni sobrescribe nada.');
  }
  let credentials;
  try {
    credentials = JSON.parse(unprotectWindowsPayload(readFileSync(credentialsPath, 'utf8').trim()));
  } catch {
    throw new Error('No se pudo recuperar configuracion cifrada con este usuario Windows.');
  }
  if (credentials?.mode !== 'pgadmin_bootstrap'
      || credentials.host !== '127.0.0.1' || credentials.port !== 5432
      || credentials.database !== database
      || credentials.migrator?.user !== migrator || credentials.application?.user !== application
      || !/^[0-9a-f]{64}$/.test(credentials.migrator?.password)
      || !/^[0-9a-f]{64}$/.test(credentials.application?.password)
      || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(credentials.marker)) {
    throw new Error('Configuracion no corresponde al bootstrap autorizado; detenerse.');
  }
  report.provisioning_mode = 'pgadmin';
  const marker = `FinControl isolated test bootstrap ${credentials.marker}`;
  parseBooleanCheck(query(migrator, credentials.migrator.password, database, `
    SELECT EXISTS (
      SELECT FROM pg_database d JOIN pg_roles r ON r.oid = d.datdba
      WHERE d.datname = current_database() AND d.datname = '${database}'
        AND r.rolname = current_user AND current_user = '${migrator}' AND d.datallowconn
        AND shobj_description(d.oid, 'pg_database') = '${marker}'
    ) AND (SELECT count(*) FROM pg_roles
      WHERE rolname IN ('${migrator}', '${application}')
        AND shobj_description(oid, 'pg_authid') = '${marker}'
        AND rolcanlogin AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit)
    ) = 2;
  `, 'verify-pgadmin-marker'), 'verify-pgadmin-marker');
  // Existencia acreditada, no acciones administrativas realizadas por este modo.
  report.database_created = true;
  report.roles_created = true;
  report.pgadmin_preparation_verified = true;
  try {
    rehearse(credentials.migrator.password, credentials.application.password);
  } finally {
    credentials.migrator.password = '';
    credentials.application.password = '';
  }
}

function rehearse(migratorPassword, applicationPassword) {
  parseBooleanCheck(query(migrator, migratorPassword, database, `
    SELECT current_database() = '${database}' AND current_user = '${migrator}'
      AND (SELECT pg_get_userbyid(datdba) = current_user FROM pg_database WHERE datname = current_database())
      AND NOT (SELECT rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls OR rolreplication
               FROM pg_roles WHERE rolname = current_user)
      AND NOT EXISTS (
        SELECT FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname NOT IN ('pg_catalog', 'information_schema') AND n.nspname NOT LIKE 'pg_toast%'
          AND n.nspname NOT LIKE 'pg_temp%'
      );
  `, 'verify-empty-limited-target'), 'verify-empty-limited-target');
  query(migrator, migratorPassword, database,
    'REVOKE ALL ON SCHEMA public FROM PUBLIC;', 'restrict-public-schema');
  const assertions = query(migrator, migratorPassword, database, undefined, 'schema-constraints',
    resolve(root, 'backend/tests/schema-constraints.sql'));
  if (!/Restricciones verificadas: 17\b/.test(assertions.stderr)) {
    throw new Error('El ensayo no informó las 17 comprobaciones esperadas; revisar, no certificar éxito.');
  }
  report.schema_constraints_passed = true;
  report.constraint_checks = 17;
  parseBooleanCheck(query(migrator, migratorPassword, database, `
    SELECT NOT EXISTS (SELECT FROM pg_namespace WHERE nspname = 'fincontrol')
      AND NOT EXISTS (
        SELECT FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname NOT IN ('pg_catalog', 'information_schema') AND n.nspname NOT LIKE 'pg_toast%'
          AND n.nspname NOT LIKE 'pg_temp%'
      );
  `, 'verify-rollback-new-connection'), 'verify-rollback-new-connection');
  report.rollback_verified = true;
  parseBooleanCheck(query(application, applicationPassword, database, `
    SELECT current_database() = '${database}' AND current_user = '${application}'
      AND NOT (SELECT rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls OR rolreplication
               FROM pg_roles WHERE rolname = current_user)
      AND NOT has_database_privilege(current_database(), 'CREATE')
      AND NOT has_database_privilege(current_database(), 'TEMP')
      AND NOT has_schema_privilege('public', 'CREATE')
      AND NOT pg_has_role(current_user, '${migrator}', 'MEMBER');
    DO $$
    BEGIN
      BEGIN
        EXECUTE 'CREATE SCHEMA fincontrol_forbidden_probe';
        RAISE EXCEPTION 'application role unexpectedly created schema';
      EXCEPTION WHEN insufficient_privilege THEN NULL;
      END;
    END;
    $$;
  `, 'verify-application-auth-and-ddl'), 'verify-application-auth-and-ddl');
  report.application_authenticated = true;
  report.application_ddl_denied = true;
  report.status = 'EN_REVISION';
  report.stage = 'completed';
  console.log('Correcto: 17 comprobaciones SQL, ROLLBACK verificado y rol de aplicación sin DDL.');
}

const mayWriteReport = !existsSync(reportPath);
try {
  await main();
} catch (error) {
  report.status = 'BLOQUEADA';
  report.error = error instanceof Error ? error.message : 'Error no identificado.';
  console.error(report.error);
  process.exitCode = 1;
} finally {
  if (mayWriteReport) {
    report.finished_at = new Date().toISOString();
    mkdirSync(dirname(reportPath), { recursive: true });
    writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
    console.log(`Informe sin secretos: ${reportRelativePath}`);
  }
}
