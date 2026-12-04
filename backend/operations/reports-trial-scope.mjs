// Alcance NUEVO de fase9; no ejecuta ensayos ni recuperadores consumados de7/8.
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import pg from 'pg';
import { runner, PG_MIGRATE_LOCK_ID } from 'node-pg-migrate';
import { validateTestCredentials, safeRunnerOptions, migrationName } from '../tests/migration-runner-support.mjs';
import { unprotectWindowsPayload } from '../tests/windows-test-credentials.mjs';

export const tables = ['access_tokens', 'budgets', 'categories', 'deletion_jobs', 'goal_entries', 'goals',
  'idempotency_operations', 'notifications', 'password_reset_tokens', 'preferences', 'profiles',
  'refresh_tokens', 'sessions', 'transactions', 'users'];
const refs = [...tables.map(name => `fincontrol.${name}`), 'public.fincontrol_migrations'];
const root = new URL('../../', import.meta.url);
export const digest = value => createHash('sha256').update(value).digest('hex');
export function check(value, code) { if (!value) throw Error(code); }
export function same(actual, expected, code) { check(isDeepStrictEqual(actual, expected), code); }
export class ReportsTrialScope {
  constructor(report) { this.report = report; }
  async open() {
    await this.connect();
    await this.exclusive(); await this.empty();
  }
  // Conexión con identidad/roles/hash/lock; recuperar un ensayo exige guardias propias.
  async connect() {
    this.credentials = JSON.parse(unprotectWindowsPayload(readFileSync(new URL('backend/.env.test.dpapi', root), 'utf8').trim()));
    check(validateTestCredentials(this.credentials), 'INVALID_TEST_SCOPE');
    same(readdirSync(new URL('backend/migrations/', root)).sort(), [`${migrationName}.sql`], 'UNREVIEWED_MIGRATIONS');
    check(digest(readFileSync(new URL(`backend/migrations/${migrationName}.sql`, root)))
      === '6717aa31a4e21b92ffec81ca58815e7724b85c595b08e48d1da5dfecefc02f9b', 'UNREVIEWED_MIGRATION');
    check(digest(readFileSync(new URL('backend/tests/role-grants.sql', root)))
      === 'c4d5342f4230da123a97f5ea838d703326b0db673ed39ac9a42c528565964639', 'UNREVIEWED_GRANTS');
    this.client = new pg.Client({ ...this.appConfig(), user: this.credentials.migrator.user,
      password: this.credentials.migrator.password, connectionTimeoutMillis: 5000, statement_timeout: 10000,
      lock_timeout: 3000, application_name: 'fincontrol-phase09-reports-scope' });
    this.client.on('error', () => { this.report.connection_error = true; });
    await this.client.connect();
    check((await this.client.query(`SELECT current_database()='fincontrol_test' AND current_user='fincontrol_test_migrator'
      AND current_setting('listen_addresses')='localhost' AND inet_server_addr() IN ('127.0.0.1'::inet,'::1'::inet)
      AND (SELECT pg_get_userbyid(datdba)=current_user AND shobj_description(oid,'pg_database')=$1 FROM pg_database WHERE datname=current_database())
      AND (SELECT count(*)=2 FROM pg_roles WHERE rolname IN ('fincontrol_test_migrator','fincontrol_test_app')
        AND shobj_description(oid,'pg_authid')=$1 AND rolcanlogin
        AND NOT(rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit)) AS ok`,
    [`FinControl isolated test bootstrap ${this.credentials.marker}`])).rows[0]?.ok, 'TEST_IDENTITY_MARKERS_OR_ROLES_MISMATCH');
    check((await this.client.query('SELECT pg_try_advisory_lock($1::bigint) AS ok', [String(PG_MIGRATE_LOCK_ID)])).rows[0]?.ok,
      'MIGRATION_ALREADY_RUNNING');
    this.locked = true;
  }
  appConfig() { return { host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
    user: this.credentials.application.user, password: this.credentials.application.password }; }
  async exclusive() {
    check((await this.client.query(`SELECT count(*)=0 AS ok FROM pg_stat_activity
      WHERE datname=current_database() AND pid<>pg_backend_pid()`)).rows[0]?.ok, 'OTHER_TEST_CONNECTION_REFUSE_OPERATION');
  }
  async empty() {
    check((await this.client.query(`SELECT to_regnamespace('fincontrol') IS NULL
      AND NOT EXISTS (SELECT FROM pg_namespace WHERE nspname NOT IN ('public','information_schema') AND nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%') AS ok`)).rows[0]?.ok,
    'TARGET_NOT_EMPTY');
  }
  async migrate() {
    await runner({ ...safeRunnerOptions({ dbClient: this.client,
      directory: fileURLToPath(new URL('backend/migrations/', root)), lockValue: PG_MIGRATE_LOCK_ID,
      logger: { info() {}, warn() {}, error() {} } }), noLock: true });
    this.report.migration_committed = true;
    await this.client.query('BEGIN'); this.transaction = true;
    await this.client.query(readFileSync(new URL('backend/tests/role-grants.sql', root), 'utf8'));
    await this.client.query('COMMIT'); this.transaction = false;
    same((await this.client.query("SELECT tablename FROM pg_tables WHERE schemaname='fincontrol' ORDER BY tablename"))
      .rows.map(row => row.tablename), tables, 'UNEXPECTED_TABLES');
    this.initialInventory = await this.inventory();
    this.seeds = await this.rows('fincontrol.categories', 'WHERE user_id IS NULL');
    check(this.seeds.length === 10, 'UNEXPECTED_SEEDS');
    this.report.initial_inventory_hash = this.initialInventory;
    this.report.initial_seed_hash = digest(JSON.stringify(this.seeds));
  }
  async rows(table, where = '') {
    check(refs.includes(table), 'INVALID_INTERNAL_TABLE');
    const result = await this.client.query(`SELECT row_to_json(t)::text AS row FROM ${table} t ${where}
      ORDER BY row_to_json(t)::text LIMIT 101`);
    check(result.rowCount <= 100, 'UNEXPECTED_ROW_VOLUME');
    return result.rows.map(row => row.row);
  }
  async snapshot() {
    const rows = [];
    for (const table of refs) rows.push([table, await this.rows(table)]);
    return digest(JSON.stringify(rows));
  }
  async inventory() {
    const objects = await this.client.query(`SELECT n.nspname,c.relname,c.relkind,c.relowner,c.relacl::text,
      CASE WHEN c.relkind='i' THEN pg_get_indexdef(c.oid) END AS index_definition
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%' ORDER BY n.nspname,c.relname`);
    const routines = await this.client.query(`SELECT n.nspname,p.proname,p.proowner,p.proacl::text,pg_get_functiondef(p.oid)
      FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%' ORDER BY n.nspname,p.proname,p.oid`);
    const constraints = await this.client.query(`SELECT conname,pg_get_constraintdef(oid) FROM pg_constraint
      WHERE connamespace='fincontrol'::regnamespace ORDER BY conname,conrelid`);
    const types = await this.client.query(`SELECT n.nspname,t.typname,t.typtype,t.typowner,t.typbasetype,t.typelem
      FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace
      WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%' ORDER BY n.nspname,t.typname`);
    const schemas = await this.client.query(`SELECT nspname,nspowner,nspacl::text FROM pg_namespace
      WHERE nspname NOT IN ('pg_catalog','information_schema') AND nspname NOT LIKE 'pg_%' ORDER BY nspname`);
    return digest(JSON.stringify([objects.rows, routines.rows, constraints.rows, types.rows, schemas.rows,
      await this.rows('public.fincontrol_migrations')]));
  }
  async removeOwn(validateFixtures) {
    await this.exclusive(); await validateFixtures();
    same(await this.rows('fincontrol.categories', 'WHERE user_id IS NULL'), this.seeds, 'SEEDS_CHANGED_REFUSE_CLEANUP');
    check(await this.inventory() === this.initialInventory, 'SCHEMA_CHANGED_REFUSE_CLEANUP');
    const snapshot = await this.snapshot();
    await this.client.query('BEGIN'); this.transaction = true;
    await this.client.query(`LOCK TABLE ${refs.join(',')} IN ACCESS EXCLUSIVE MODE`);
    await this.exclusive();
    check(await this.snapshot() === snapshot && await this.inventory() === this.initialInventory, 'STATE_CHANGED_REFUSE_CLEANUP');
    await validateFixtures();
    check((await this.client.query(`SELECT current_database()='fincontrol_test' AND current_user='fincontrol_test_migrator'
      AND (SELECT pg_get_userbyid(nspowner)=current_user FROM pg_namespace WHERE nspname='fincontrol')
      AND (SELECT pg_get_userbyid(relowner)=current_user FROM pg_class WHERE oid='public.fincontrol_migrations'::regclass) AS ok`))
      .rows[0]?.ok, 'OWNER_CHANGED_REFUSE_CLEANUP');
    await this.client.query('DROP SCHEMA fincontrol CASCADE');
    await this.client.query('DROP TABLE public.fincontrol_migrations');
    await this.client.query('COMMIT'); this.transaction = false;
    await this.empty();
    this.report.own_objects_removed = true; this.report.final_test_empty_verified = true;
  }
  async close() {
    if (this.transaction) await this.client.query('ROLLBACK').catch(() => { this.report.rollback_failed = true; });
    if (this.locked) await this.client.query('SELECT pg_advisory_unlock($1::bigint)', [String(PG_MIGRATE_LOCK_ID)])
      .catch(() => { this.report.unlock_failed = true; });
    if (this.client) await this.client.end().catch(() => { this.report.scope_close_failed = true; });
    if (this.credentials) { this.credentials.migrator.password = ''; this.credentials.application.password = ''; }
  }
}
