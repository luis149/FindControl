// Recuperación autorizada exclusivamente del intento b51f6746, sin datos de usuario.
// No importar limpiadores anteriores; no aceptar IDs/destinos arbitrarios.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { PG_MIGRATE_LOCK_ID } from 'node-pg-migrate';
import { validateTestCredentials } from '../tests/migration-runner-support.mjs';
import { unprotectWindowsPayload } from '../tests/windows-test-credentials.mjs';

const failedId = 'b51f6746-d8be-4c09-b540-dac3cbe9304e';
const tables = ['access_tokens', 'budgets', 'categories', 'deletion_jobs', 'goal_entries', 'goals',
  'idempotency_operations', 'notifications', 'password_reset_tokens', 'preferences', 'profiles',
  'refresh_tokens', 'sessions', 'transactions', 'users'];
const root = new URL('../../', import.meta.url);
const hash = value => createHash('sha256').update(value).digest('hex');
function check(value, code) { if (!value) throw Error(code); }
function same(actual, expected, code) { check(JSON.stringify(actual) === JSON.stringify(expected), code); }
export function requireEmptyTrialRecovery(args, platform) {
  check(platform === 'win32' && args.length === 1 && args[0] === '--confirm-own-b51f6746-empty-recovery',
    'EXPLICIT_B51F6746_RECOVERY_REQUIRED');
}
export async function recoverEmptyTrial(args = process.argv.slice(2), platform = process.platform) {
  const report = { status: 'EN_PROGRESO', failed_run: failedId, database: 'fincontrol_test',
    development_accessed: false, credentials_modified: false, own_objects_removed: false,
    failure_preserves_state: true, checks: [] };
  let credentials, client, locked = false, transaction = false;
  const done = code => report.checks.push(code);
  async function exclusive() {
    check((await client.query(`SELECT count(*)=0 AS ok FROM pg_stat_activity
      WHERE datname=current_database() AND pid<>pg_backend_pid()`)).rows[0]?.ok, 'OTHER_CONNECTIONS_REFUSE_RECOVERY');
  }
  async function fingerprint() {
    const schema = await client.query(`SELECT n.nspname,c.relname,c.relkind,c.relowner,c.relacl::text,
      CASE WHEN c.relkind='i' THEN pg_get_indexdef(c.oid) ELSE NULL END AS index_definition
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname IN ('public','fincontrol') ORDER BY n.nspname,c.relname`);
    const routines = await client.query(`SELECT pg_get_functiondef(p.oid) AS definition,p.proacl::text
      FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='fincontrol' ORDER BY p.proname`);
    const constraints = await client.query(`SELECT conname,pg_get_constraintdef(oid) AS definition
      FROM pg_constraint WHERE connamespace='fincontrol'::regnamespace ORDER BY conname,conrelid`);
    const contents = [];
    for (const table of [...tables.map(name => `fincontrol.${name}`), 'public.fincontrol_migrations']) {
      const rows = await client.query(`SELECT row_to_json(t)::text AS row FROM ${table} t ORDER BY row_to_json(t)::text LIMIT 101`);
      check(rows.rowCount <= 100, 'UNEXPECTED_VOLUME_REFUSE_RECOVERY');
      contents.push([table, rows.rows]);
    }
    return hash(JSON.stringify([schema.rows, routines.rows, constraints.rows, contents]));
  }
  try {
    requireEmptyTrialRecovery(args, platform);
    const failed = JSON.parse(readFileSync(new URL(`docs/test-results/phase-07-ledger-database-${failedId}.json`, root), 'utf8'));
    check(failed.status === 'BLOQUEADA' && failed.stage === 'migration' && failed.sqlstate === '42501'
      && failed.database === 'fincontrol_test' && failed.migration_committed && !failed.synthetic_data_committed
      && !failed.own_objects_removed, 'FAILED_REPORT_MISMATCH');
    check(hash(readFileSync(new URL('backend/migrations/1795651200000_core.sql', root)))
      === '6717aa31a4e21b92ffec81ca58815e7724b85c595b08e48d1da5dfecefc02f9b', 'UNREVIEWED_MIGRATION');
    credentials = JSON.parse(unprotectWindowsPayload(readFileSync(new URL('backend/.env.test.dpapi', root), 'utf8').trim()));
    check(validateTestCredentials(credentials), 'INVALID_TEST_SCOPE');
    client = new pg.Client({ host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
      user: credentials.migrator.user, password: credentials.migrator.password,
      connectionTimeoutMillis: 5000, statement_timeout: 10000, lock_timeout: 3000,
      application_name: 'fincontrol-phase07-b51f6746-recovery' });
    client.on('error', () => { report.connection_error = true; });
    await client.connect();
    const identity = await client.query(`SELECT current_database()='fincontrol_test' AND current_user='fincontrol_test_migrator'
      AND current_setting('listen_addresses')='localhost'
      AND inet_server_addr() IN ('127.0.0.1'::inet,'::1'::inet)
      AND (SELECT pg_get_userbyid(datdba)=current_user AND shobj_description(oid,'pg_database')=$1
        FROM pg_database WHERE datname=current_database())
      AND (SELECT count(*)=2 FROM pg_roles WHERE rolname IN ('fincontrol_test_migrator','fincontrol_test_app')
        AND shobj_description(oid,'pg_authid')=$1 AND rolcanlogin
        AND NOT(rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit))
      AND (SELECT pg_get_userbyid(nspowner)=current_user FROM pg_namespace WHERE nspname='fincontrol') AS ok`,
    [`FinControl isolated test bootstrap ${credentials.marker}`]);
    check(identity.rows[0]?.ok, 'IDENTITY_OWNER_OR_MARKER_MISMATCH');
    check((await client.query('SELECT pg_try_advisory_lock($1::bigint) AS ok', [String(PG_MIGRATE_LOCK_ID)])).rows[0]?.ok,
      'MIGRATION_ALREADY_RUNNING'); locked = true;
    await exclusive(); done('specific_failed_report_migration_hash_test_identity_and_exclusivity');
    const names = await client.query("SELECT tablename FROM pg_tables WHERE schemaname='fincontrol' ORDER BY tablename");
    same(names.rows.map(row => row.tablename), tables, 'UNEXPECTED_TABLES_REFUSE_RECOVERY');
    const classes = await client.query(`SELECT relkind,count(*)::int AS n FROM pg_class
      WHERE relnamespace='fincontrol'::regnamespace GROUP BY relkind ORDER BY relkind`);
    same(classes.rows, [{ relkind: 'i', n: 42 }, { relkind: 'r', n: 15 }], 'UNEXPECTED_OBJECTS_REFUSE_RECOVERY');
    const unrelated = await client.query(`SELECT
      NOT EXISTS (SELECT FROM pg_namespace WHERE nspname NOT IN ('public','information_schema','fincontrol') AND nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname IN ('fincontrol','public') AND pg_get_userbyid(c.relowner)<>current_user)
      AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname='public' AND c.relname NOT IN ('fincontrol_migrations','fincontrol_migrations_pkey','fincontrol_migrations_id_seq'))
      AND (SELECT count(*)=1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%')
      AND (SELECT count(*)=1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='fincontrol' AND p.proname='protect_global_categories' AND pg_get_userbyid(p.proowner)=current_user)
      AND NOT EXISTS (SELECT FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
        AND t.typrelid=0 AND t.typelem=0) AS ok`);
    check(unrelated.rows[0]?.ok, 'UNRELATED_OBJECTS_REFUSE_RECOVERY');
    // No se adopta un snapshot de datos arbitrarios: cada tabla debe estar vacía
    // excepto las diez semillas globales conocidas y la versión de este intento.
    const before = await fingerprint();
    await client.query('BEGIN'); transaction = true;
    await client.query(`LOCK TABLE ${[...tables.map(name => `fincontrol.${name}`), 'public.fincontrol_migrations'].join(',')} IN ACCESS EXCLUSIVE MODE`);
    check(await fingerprint() === before, 'STATE_CHANGED_REFUSE_RECOVERY');
    await exclusive();
    for (const table of tables) {
      check((await client.query(`SELECT count(*)::int AS n FROM fincontrol.${table}`)).rows[0]?.n === (table === 'categories' ? 10 : 0),
        'UNEXPECTED_ROWS_REFUSE_RECOVERY');
    }
    const seeds = await client.query('SELECT name,type,user_id,active FROM fincontrol.categories ORDER BY type,name');
    const expectedSeeds = [['Alimentación', 'expense'], ['Transporte', 'expense'], ['Educación', 'expense'], ['Entretenimiento', 'expense'],
      ['Salud', 'expense'], ['Vivienda', 'expense'], ['Compras', 'expense'], ['Otros', 'expense'], ['Trabajo', 'income'], ['Otros', 'income']];
    same(seeds.rows.map(row => `${row.type}:${row.name}`).sort(), expectedSeeds.map(([name, type]) => `${type}:${name}`).sort(),
      'UNEXPECTED_SEEDS_REFUSE_RECOVERY');
    check(seeds.rows.every(row => row.user_id === null && row.active === true), 'SEEDS_CHANGED_REFUSE_RECOVERY');
    const versions = await client.query('SELECT name FROM public.fincontrol_migrations ORDER BY id');
    same(versions.rows.map(row => row.name), ['1795651200000_core'], 'UNEXPECTED_VERSION_REFUSE_RECOVERY');
    check(await fingerprint() === before, 'STATE_CHANGED_BEFORE_DROP');
    done('locked_exact_15_tables_42_indexes_ten_global_seeds_zero_user_data_single_version');
    await client.query('DROP SCHEMA fincontrol CASCADE');
    await client.query('DROP TABLE public.fincontrol_migrations');
    await client.query('COMMIT'); transaction = false;
    check((await client.query(`SELECT to_regnamespace('fincontrol') IS NULL
      AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%') AS ok`)).rows[0]?.ok,
    'POST_RECOVERY_NOT_EMPTY');
    report.own_objects_removed = true; report.final_test_empty_verified = true;
    done('only_failed_trial_schema_and_version_removed_test_empty_base_roles_credentials_retained');
    report.status = 'EN_REVISION';
  } catch (error) {
    report.status = 'BLOQUEADA';
    report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'EMPTY_TRIAL_RECOVERY_FAILED';
    if (/^[0-9A-Z]{5}$/.test(error?.code ?? '')) report.sqlstate = error.code;
    process.exitCode = 1;
  } finally {
    if (transaction) await client.query('ROLLBACK').catch(() => { report.rollback_failed = true; });
    if (locked) await client.query('SELECT pg_advisory_unlock($1::bigint)', [String(PG_MIGRATE_LOCK_ID)]).catch(() => { report.unlock_failed = true; });
    if (client) await client.end().catch(() => { report.close_failed = true; });
    if (credentials) { credentials.migrator.password = ''; credentials.application.password = ''; }
    const name = `phase-07-ledger-recovery-${randomUUID()}.json`;
    writeFileSync(new URL(`docs/test-results/${name}`, root), JSON.stringify({ ...report, checked_at: new Date().toISOString() }, null, 2) + '\n', { flag: 'wx' });
    console.log(`Recuperación b51f6746: ${report.status}; informe: ${name}. Sin reintento automático.`);
  }
  return report;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await recoverEmptyTrial();
