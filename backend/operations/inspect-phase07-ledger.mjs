// Diagnóstico SOLO lectura del ensayo fallido; sin migración, grants ni limpieza.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { validateTestCredentials } from '../tests/migration-runner-support.mjs';
import { unprotectWindowsPayload } from '../tests/windows-test-credentials.mjs';

const report = { mode: 'read_only', database: 'fincontrol_test', checks: [] };
let credentials;
try {
  credentials = JSON.parse(unprotectWindowsPayload(readFileSync(new URL('../.env.test.dpapi', import.meta.url), 'utf8').trim()));
  if (!validateTestCredentials(credentials)) throw Error('INVALID_TEST_SCOPE');
  for (const role of ['migrator', 'application']) {
    const client = new pg.Client({ host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
      user: credentials[role].user, password: credentials[role].password,
      options: '-c default_transaction_read_only=on', connectionTimeoutMillis: 5000, statement_timeout: 5000,
      application_name: 'fincontrol-phase07-readonly-inspection' });
    client.on('error', () => { report.connection_error = true; });
    try {
      await client.connect();
      const identity = await client.query(`SELECT current_database()='fincontrol_test' AS correct_database,
        current_setting('transaction_read_only')='on' AS read_only,
        NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit) AS limited
        FROM pg_roles WHERE rolname=current_user`);
      report.checks.push({ role, code: 'identity', ...identity.rows[0] });
      if (!identity.rows[0]?.correct_database || !identity.rows[0]?.read_only || !identity.rows[0]?.limited) throw Error('INSPECTION_SCOPE_INVALID');
      for (const [code, sql] of [
        ['public_schema_usage', "SELECT has_schema_privilege('public','USAGE') AS allowed"],
        ['version_privilege_by_name', "SELECT has_table_privilege('public.fincontrol_migrations','INSERT,UPDATE,DELETE') AS allowed"],
        ['version_privilege_by_oid', `SELECT has_table_privilege(c.oid,'INSERT,UPDATE,DELETE') AS allowed FROM pg_class c
          JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname='fincontrol_migrations'`],
        ['app_schema_usage', "SELECT has_schema_privilege('fincontrol','USAGE') AS allowed"],
      ]) {
        try { report.checks.push({ role, code, result: (await client.query(sql)).rows }); }
        catch (error) { report.checks.push({ role, code, sqlstate: error.code }); }
      }
      if (role === 'migrator') {
        report.tables = (await client.query(`SELECT tablename,tableowner FROM pg_tables WHERE schemaname='fincontrol' ORDER BY tablename`)).rows;
        report.counts = {};
        for (const { tablename } of report.tables) {
          if (!/^[a-z_]+$/.test(tablename)) throw Error('INVALID_TABLE_NAME');
          report.counts[tablename] = (await client.query(`SELECT count(*)::int AS n FROM fincontrol.${tablename}`)).rows[0].n;
        }
        report.migrations = (await client.query('SELECT name FROM public.fincontrol_migrations ORDER BY id')).rows;
      }
    } finally { await client.end(); }
  }
  report.status = 'EN_REVISION';
} catch (error) {
  report.status = 'BLOQUEADA';
  report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'READ_ONLY_INSPECTION_FAILED';
  process.exitCode = 1;
} finally {
  if (credentials) { credentials.migrator.password = ''; credentials.application.password = ''; }
  const name = `phase-07-ledger-inspection-${randomUUID()}.json`;
  writeFileSync(fileURLToPath(new URL(`../../docs/test-results/${name}`, import.meta.url)),
    JSON.stringify({ ...report, checked_at: new Date().toISOString() }, null, 2) + '\n', { flag: 'wx' });
  console.log(`Inspección solo lectura: ${report.status}; informe: ${name}.`);
}
