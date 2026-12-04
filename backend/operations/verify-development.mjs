// Verificación de paso A exclusivamente de lectura. No aplica pasos B/C/D.
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { validateDevelopmentCredentials } from './preparation-support.mjs';
import { unprotectWindowsPayload } from '../tests/windows-test-credentials.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const report = {
  status: 'EN_PROGRESO', stage: 'preflight', database: 'fincontrol_dev',
  read_only: true, admin_connection_attempted: false,
  database_modified: false, migrations_applied: false,
  runtime_env_created: false, trust_installed: false,
};
let credentials;
const clients = [];
try {
  if (process.platform !== 'win32' || process.argv.length !== 2) throw Error('WINDOWS_NO_ARGUMENTS_REQUIRED');
  credentials = JSON.parse(unprotectWindowsPayload(readFileSync(
    resolve(root, 'backend/storage/phase04-prepared/development.dpapi'), 'utf8',
  ).trim()));
  if (!validateDevelopmentCredentials(credentials)) throw Error('INVALID_DEVELOPMENT_SCOPE');
  for (const role of ['migrator', 'application']) {
    report.stage = role;
    const client = new pg.Client({
      host: '127.0.0.1', port: 5432, database: 'fincontrol_dev',
      user: credentials[role].user, password: credentials[role].password,
      options: '-c default_transaction_read_only=on',
      connectionTimeoutMillis: 5000, statement_timeout: 5000, lock_timeout: 3000,
      application_name: 'fincontrol-development-readonly-check',
    });
    client.on('error', () => { report.connection_error = true; });
    clients.push(client);
    await client.connect();
    const guard = await client.query(`
      SELECT current_database() = 'fincontrol_dev' AND current_user = $1
        AND current_setting('transaction_read_only') = 'on'
        AND current_setting('listen_addresses') = 'localhost'
        AND inet_server_addr() IN ('127.0.0.1'::inet, '::1'::inet)
        AND inet_server_port() = 5432
        AND EXISTS (SELECT FROM pg_database
          WHERE datname = current_database() AND datallowconn
            AND pg_get_userbyid(datdba) = 'fincontrol_dev_migrator'
            AND shobj_description(oid, 'pg_database') = $2)
        AND (SELECT count(*) = 2 FROM pg_roles
          WHERE rolname IN ('fincontrol_dev_migrator', 'fincontrol_dev_app')
            AND shobj_description(oid, 'pg_authid') = $2 AND rolcanlogin
            AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit))
        AS ok
    `, [credentials[role].user, `FinControl isolated development bootstrap ${credentials.marker}`]);
    if (!guard.rows[0]?.ok) throw Error('IDENTITY_MARKER_ROLE_OR_READONLY_MISMATCH');
    report[`${role}_authenticated_and_scoped`] = true;
    const empty = await client.query(`
      SELECT to_regnamespace('fincontrol') IS NULL
        AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
            AND n.nspname NOT LIKE 'pg_toast%' AND n.nspname NOT LIKE 'pg_temp%')
        AS empty
    `);
    if (!empty.rows[0]?.empty) throw Error('DEVELOPMENT_NOT_EMPTY');
    if (role === 'application') {
      const permissions = await client.query(`
        SELECT has_database_privilege(current_database(), 'CONNECT')
          AND NOT has_database_privilege(current_database(), 'CREATE')
          AND NOT has_database_privilege(current_database(), 'TEMP')
          AND NOT has_schema_privilege('public', 'CREATE')
          AND NOT pg_has_role(current_user, 'fincontrol_dev_migrator', 'MEMBER') AS limited
      `);
      if (!permissions.rows[0]?.limited) throw Error('APPLICATION_PRIVILEGES_UNSAFE');
      report.application_limited_privileges_verified = true;
    }
  }
  report.empty_database_verified = true;
  report.ownership_and_markers_verified = true;
  report.status = 'EN_REVISION';
  report.stage = 'completed';
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure_code = /^[A-Z_]+$/.test(error?.message ?? '') ? error.message : 'READONLY_VERIFICATION_FAILED';
  process.exitCode = 1;
} finally {
  for (const client of clients) {
    try { await client.end(); } catch { report.client_close_failed = true; }
  }
  if (credentials?.migrator) credentials.migrator.password = '';
  if (credentials?.application) credentials.application.password = '';
  report.checked_at = new Date().toISOString();
  const name = `phase-04-development-verify-${randomUUID()}.json`;
  writeFileSync(resolve(root, `docs/test-results/${name}`), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Verificación: ${report.status}; etapa: ${report.stage}. Informe: ${name}`);
  console.log('Solo lectura; no migraciones, .env ni cambios de confianza.');
}
