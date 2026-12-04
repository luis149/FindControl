// Ensayo dedicado autorizado: SOLO fincontrol_test inicialmente vacío.
// No importa/ejecuta limpiadores heredados. Ante fallo conserva todo y no reintenta.
import { randomUUID, createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import pg from 'pg';
import { runner, PG_MIGRATE_LOCK_ID } from 'node-pg-migrate';
import { PostgresDatabase } from '../dist/shared/database.js';
import { PostgresAuthRepository } from '../dist/auth/repository.js';
import { AuthService } from '../dist/auth/service.js';
import { PostgresLedgerRepository } from '../dist/modules/ledger/repository.js';
import { createApp } from '../dist/app.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';
import { validateTestCredentials, safeRunnerOptions, migrationName } from '../tests/migration-runner-support.mjs';
import { unprotectWindowsPayload } from '../tests/windows-test-credentials.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const digest = value => createHash('sha256').update(value).digest('hex');
const tables = ['access_tokens', 'budgets', 'categories', 'deletion_jobs', 'goal_entries', 'goals',
  'idempotency_operations', 'notifications', 'password_reset_tokens', 'preferences', 'profiles',
  'refresh_tokens', 'sessions', 'transactions', 'users'];
const refs = [...tables.map(table => `fincontrol.${table}`), 'public.fincontrol_migrations'];
const approvedMigrationHash = '6717aa31a4e21b92ffec81ca58815e7724b85c595b08e48d1da5dfecefc02f9b';
export function requireLedgerTrialAuthorization(args, platform) {
  if (platform !== 'win32' || args.length !== 1 || args[0] !== '--confirm-test-ledger-commit-own-cleanup') {
    throw Error('EXPLICIT_TEST_LEDGER_AUTHORIZATION_REQUIRED');
  }
}
function check(condition, code) { if (!condition) throw Error(code); }
function same(a, b, code) { check(JSON.stringify(a) === JSON.stringify(b), code); }

export async function runLedgerTrial(args = process.argv.slice(2), platform = process.platform) {
  const id = randomUUID(), logs = [];
  const report = {
    status: 'EN_PROGRESO', stage: 'preflight', database: 'fincontrol_test',
    real_postgres: true, real_auth_argon2: true, real_financial_repository: true,
    api_transport: 'Fastify inject real; sin socket HTTPS ni Android',
    balance_transport: 'Método interno real del repositorio con identidad autenticada; no endpoint nuevo',
    budget_fixtures: 'SQL parametrizado mediante rol app limitado, solo datos ficticios; no API presupuestos de fase8',
    migration_committed: false, synthetic_data_committed: false, own_objects_removed: false,
    development_accessed: false, owner_account_modified: false, credentials_modified: false,
    failure_preserves_state: true, checks: [],
  };
  let credentials, primary, database, auth, ledger, app, locked = false, inTransaction = false;
  const done = code => report.checks.push(code);
  const password = `Prueba financiera sintética ${id}`;
  const emails = [`ledger-a-${id}@example.test`, `ledger-b-${id}@example.test`];
  const keys = new Set(), categoryIds = new Set(), movementIds = new Set(), budgetIds = new Set();
  const issued = [];
  async function empty() {
    const result = await primary.query(`SELECT to_regnamespace('fincontrol') IS NULL
      AND NOT EXISTS (SELECT FROM pg_namespace WHERE nspname NOT IN ('public','information_schema') AND nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%')
      AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema')
        AND n.nspname NOT LIKE 'pg_toast%' AND n.nspname NOT LIKE 'pg_temp%') AS ok`);
    check(result.rows[0]?.ok, 'TARGET_NOT_EMPTY');
  }
  async function noOtherConnections() {
    const result = await primary.query(`SELECT count(*)=0 AS ok FROM pg_stat_activity
      WHERE datname=current_database() AND pid<>pg_backend_pid()`);
    check(result.rows[0]?.ok, 'OTHER_TEST_CONNECTION_REFUSE_OPERATION');
  }
  async function inventory() {
    const objects = await primary.query(`SELECT n.nspname,c.relname,c.relkind,pg_get_userbyid(c.relowner) AS owner,
      c.relacl::text AS acl FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
      ORDER BY n.nspname,c.relname`);
    const routines = await primary.query(`SELECT n.nspname,p.proname,pg_get_userbyid(p.proowner) AS owner,
      p.proacl::text AS acl,pg_get_functiondef(p.oid) AS definition FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
      ORDER BY n.nspname,p.proname,p.oid::regprocedure::text`);
    const constraints = await primary.query(`SELECT n.nspname,c.conname,pg_get_constraintdef(c.oid) AS definition
      FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace
      WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
      ORDER BY n.nspname,c.conname,c.conrelid::regclass::text`);
    const schemas = await primary.query(`SELECT nspname,pg_get_userbyid(nspowner) AS owner,nspacl::text AS acl
      FROM pg_namespace WHERE nspname NOT IN ('pg_catalog','information_schema') AND nspname NOT LIKE 'pg_%' ORDER BY nspname`);
    const versions = await primary.query('SELECT id,name FROM public.fincontrol_migrations ORDER BY id');
    return digest(JSON.stringify([objects.rows, routines.rows, constraints.rows, schemas.rows, versions.rows]));
  }
  async function tableSnapshot(table, where = '') {
    // table/where son constantes internas, nunca datos de la API.
    const rows = await primary.query(`SELECT row_to_json(t)::text AS row FROM ${table} t ${where} ORDER BY row_to_json(t)::text`);
    check(rows.rowCount <= 100, 'UNEXPECTED_ROW_VOLUME');
    return rows.rows.map(row => row.row);
  }
  async function snapshot() {
    const data = [];
    for (const table of refs) data.push([table, await tableSnapshot(table)]);
    return digest(JSON.stringify(data));
  }
  async function startApp() {
    database = new PostgresDatabase({ host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
      user: credentials.application.user, password: credentials.application.password });
    check(await database.ready(), 'APP_ROLE_NOT_READY');
    auth = await AuthService.create(new PostgresAuthRepository(database.pool));
    ledger = new PostgresLedgerRepository(database.pool);
    app = await createApp({ database, auth, ledger, origins: [], log: createOperationalLog(line => logs.push(line)) });
    await app.ready();
  }
  async function stopApp() {
    await app.close(); app = undefined; database = undefined; auth = undefined; ledger = undefined;
  }
  async function request(method, path, payload, token, key) {
    return app.inject({ method, url: `/v1${path}`, remoteAddress: '192.0.2.71',
      ...(payload === undefined ? {} : { payload }), headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}), ...(key ? { 'idempotency-key': key } : {}),
      } });
  }
  function status(response, expected, code) { check(response.statusCode === expected, code); return response; }
  async function category(token, name, type) {
    const response = status(await request('POST', '/categories', { name, type }, token), 201, 'CATEGORY_CREATE_FAILED');
    const data = response.json().data; categoryIds.add(data.id); return data;
  }
  async function createMovement(token, input, key = randomUUID()) {
    const response = status(await request('POST', '/transactions', input, token, key), 201, 'MOVEMENT_CREATE_FAILED');
    keys.add(key); movementIds.add(response.json().data.id); return response;
  }
  async function balance(token, expected) {
    const identity = await auth.authenticate(`Bearer ${token}`);
    same(await ledger.balance(identity), { ...expected, currency: 'USD' }, 'EXACT_BALANCE_MISMATCH');
  }
  async function ids(table, expected, where = '') {
    const actual = await primary.query(`SELECT id FROM fincontrol.${table} ${where} ORDER BY id`);
    same(actual.rows.map(row => row.id), [...expected].sort(), 'UNEXPECTED_ROWS_REFUSE_CLEANUP');
  }
  try {
    requireLedgerTrialAuthorization(args, platform);
    credentials = JSON.parse(unprotectWindowsPayload(readFileSync(resolve(root, 'backend/.env.test.dpapi'), 'utf8').trim()));
    check(validateTestCredentials(credentials), 'INVALID_TEST_SCOPE');
    same(readdirSync(resolve(root, 'backend/migrations')).sort(), [`${migrationName}.sql`], 'UNREVIEWED_MIGRATIONS');
    check(digest(readFileSync(resolve(root, `backend/migrations/${migrationName}.sql`))) === approvedMigrationHash, 'UNREVIEWED_MIGRATION');
    primary = new pg.Client({ host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
      user: credentials.migrator.user, password: credentials.migrator.password,
      connectionTimeoutMillis: 5000, statement_timeout: 10000, lock_timeout: 3000,
      application_name: 'fincontrol-phase07-ledger-validation' });
    primary.on('error', () => { report.connection_error = true; });
    await primary.connect();
    const marker = `FinControl isolated test bootstrap ${credentials.marker}`;
    const identity = await primary.query(`SELECT current_database()='fincontrol_test' AND current_user='fincontrol_test_migrator'
      AND current_setting('listen_addresses')='localhost'
      AND inet_server_addr() IN ('127.0.0.1'::inet,'::1'::inet)
      AND (SELECT pg_get_userbyid(datdba)=current_user AND shobj_description(oid,'pg_database')=$1 FROM pg_database WHERE datname=current_database())
      AND (SELECT count(*)=2 FROM pg_roles WHERE rolname IN ('fincontrol_test_migrator','fincontrol_test_app')
        AND shobj_description(oid,'pg_authid')=$1 AND rolcanlogin
        AND NOT(rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit)) AS ok`, [marker]);
    check(identity.rows[0]?.ok, 'TEST_IDENTITY_OR_MARKER_MISMATCH');
    const lock = await primary.query('SELECT pg_try_advisory_lock($1::bigint) AS ok', [String(PG_MIGRATE_LOCK_ID)]);
    check(lock.rows[0]?.ok, 'MIGRATION_ALREADY_RUNNING'); locked = true;
    await noOtherConnections(); await empty(); done('preflight_empty_test_identity_markers_loopback_limited_roles');
    report.stage = 'migration';
    await runner({ ...safeRunnerOptions({ dbClient: primary, directory: resolve(root, 'backend/migrations'),
      lockValue: PG_MIGRATE_LOCK_ID, logger: { info() {}, warn() {}, error() {} } }), noLock: true });
    report.migration_committed = true;
    await primary.query('BEGIN'); inTransaction = true;
    await primary.query(readFileSync(resolve(root, 'backend/tests/role-grants.sql'), 'utf8'));
    await primary.query('COMMIT'); inTransaction = false;
    const names = await primary.query("SELECT tablename FROM pg_tables WHERE schemaname='fincontrol' ORDER BY tablename");
    same(names.rows.map(row => row.tablename), tables, 'UNEXPECTED_TABLES');
    const initialInventory = await inventory();
    const seeds = await tableSnapshot('fincontrol.categories', 'WHERE user_id IS NULL');
    check(seeds.length === 10, 'UNEXPECTED_GLOBAL_SEEDS');
    report.initial_inventory_hash = initialInventory;
    report.initial_seed_hash = digest(JSON.stringify(seeds));
    report.stage = 'app-role';
    await startApp();
    const rights = await database.pool.query(`SELECT NOT has_database_privilege(current_user,'fincontrol_dev','CONNECT')
      AND NOT has_database_privilege(current_database(),'CREATE') AND NOT has_database_privilege(current_database(),'TEMP')
      AND NOT pg_has_role(current_user,'fincontrol_test_migrator','MEMBER')
      AND (SELECT NOT has_table_privilege(c.oid,'INSERT,UPDATE,DELETE') FROM pg_class c
        JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname='public' AND c.relname='fincontrol_migrations') AS ok`);
    check(rights.rows[0]?.ok, 'ROLE_ISOLATION_FAILED'); done('migration_grants_app_role_no_dev_ddl_or_version_writes');
    report.stage = 'synthetic-users';
    for (const email of emails) {
      status(await request('POST', '/auth/register', { email, password, name: 'Ensayo ficticio financiero' }), 202, 'REGISTER_FAILED');
      const response = status(await request('POST', '/auth/login', { email, password }), 200, 'LOGIN_FAILED');
      issued.push(response.json().data);
    }
    report.synthetic_data_committed = true;
    const [a, b] = issued.map(pair => pair.access_token);
    const owners = [];
    for (const token of [a, b]) owners.push((await auth.authenticate(`Bearer ${token}`)).userId);
    const authTables = ['users', 'profiles', 'preferences', 'sessions', 'access_tokens', 'refresh_tokens'];
    const authBaseline = [];
    for (const table of authTables) authBaseline.push([table, await tableSnapshot(`fincontrol.${table}`)]);
    const source = await category(a, 'Ensayo origen', 'expense'), target = await category(a, 'Ensayo destino', 'expense');
    const income = await category(a, 'Ensayo ingreso', 'income'), foreign = await category(b, 'Ensayo B', 'expense');
    const body = (type, amount, categoryId, occurred_at = '2026-11-26T09:30:00-05:00', description = '') =>
      ({ type, amount, category_id: categoryId, occurred_at, description });
    await balance(a, { income: '0.00', expense: '0.00', balance: '0.00' }); done('empty_balance_exact_zero');
    await createMovement(a, body('income', '100.10', income.id));
    const expenseInput = body('expense', '20.05', source.id), expenseKey = randomUUID();
    const expense = await createMovement(a, expenseInput, expenseKey), expenseId = expense.json().data.id;
    await balance(a, { income: '100.10', expense: '20.05', balance: '80.05' });
    await createMovement(b, body('expense', '7.00', foreign.id));
    await balance(b, { income: '0.00', expense: '7.00', balance: '-7.00' });
    done('exact_100_10_minus_20_05_and_negative_balance_B_isolated');
    report.stage = 'authorization';
    for (const [method, path, payload] of [
      ['GET', '/categories'], ['POST', '/categories', { name: 'Ajena', type: 'expense' }],
      ['PATCH', `/categories/${source.id}`, { name: 'Ajena' }], ['DELETE', `/categories/${source.id}`],
      ['POST', `/categories/${source.id}/reassign`, { replacement_category_id: target.id, confirm: true }],
      ['GET', '/transactions'], ['POST', '/transactions', expenseInput], ['GET', `/transactions/${expenseId}`],
      ['PATCH', `/transactions/${expenseId}`, { amount: '1.00' }], ['DELETE', `/transactions/${expenseId}`],
    ]) status(await request(method, path, payload, undefined, randomUUID()), 401, 'ANONYMOUS_ALLOWED');
    for (const [method, path, payload] of [
      ['PATCH', `/categories/${source.id}`, { name: 'Ajena' }], ['DELETE', `/categories/${source.id}`],
      ['POST', `/categories/${source.id}/reassign`, { replacement_category_id: foreign.id, confirm: true }],
      ['GET', `/transactions/${expenseId}`], ['PATCH', `/transactions/${expenseId}`, { amount: '1.00' }],
      ['DELETE', `/transactions/${expenseId}`], ['POST', '/transactions', expenseInput],
    ]) status(await request(method, path, payload, b, randomUUID()), 404, 'CROSS_USER_ACCESS_ALLOWED');
    const bCategories = status(await request('GET', '/categories', undefined, b), 200, 'CATEGORY_LIST_FAILED').json().data;
    check(!bCategories.some(row => row.id === source.id || row.id === target.id || row.id === income.id), 'CROSS_CATEGORY_LIST');
    const bMovements = status(await request('GET', '/transactions', undefined, b), 200, 'MOVEMENT_LIST_FAILED').json().data;
    check(bMovements.length === 1 && bMovements[0].category_id === foreign.id, 'CROSS_MOVEMENT_LIST');
    const global = bCategories.find(row => row.is_global && row.type === 'expense');
    check(global, 'GLOBAL_CATEGORY_MISSING');
    status(await request('PATCH', `/categories/${global.id}`, { name: 'No modificar' }, a), 403, 'GLOBAL_MUTATED');
    status(await request('DELETE', `/categories/${global.id}`, undefined, a), 403, 'GLOBAL_DELETED');
    status(await request('DELETE', `/categories/${source.id}`, undefined, a), 409, 'USED_CATEGORY_DELETED');
    done('A_B_anonymous_every_financial_operation_and_global_readonly');
    for (const invalid of [{ amount: '0.00' }, { amount: '-1.00' }, { amount: 1.01 }, { amount: '1.001' },
      { occurred_at: '2026-02-29T00:00:00Z' }, { user_id: owners[1] }, { type: 'income' }]) {
      const response = await request('POST', '/transactions', { ...expenseInput, ...invalid }, a, randomUUID());
      check([400, 422].includes(response.statusCode), 'INVALID_MOVEMENT_ACCEPTED');
    }
    status(await request('POST', '/transactions', expenseInput, a), 400, 'IDEMPOTENCY_KEY_OPTIONAL');
    done('invalid_money_dates_identity_type_and_missing_key_rejected');
    report.stage = 'concurrency-idempotency';
    const concurrentKey = randomUUID(), concurrentInput = body('expense', '1.01', source.id);
    const concurrent = await Promise.all(Array.from({ length: 8 }, () =>
      request('POST', '/transactions', concurrentInput, a, concurrentKey)));
    check(concurrent.every(response => response.statusCode === 201 && response.body === concurrent[0].body), 'CONCURRENT_REPLAY_MISMATCH');
    const concurrentId = concurrent[0].json().data.id; movementIds.add(concurrentId); keys.add(concurrentKey);
    const count = await primary.query('SELECT count(*)::int AS n FROM fincontrol.transactions WHERE id=$1', [concurrentId]);
    check(count.rows[0]?.n === 1, 'CONCURRENT_DUPLICATE_CREATED');
    status(await request('POST', '/transactions', { ...concurrentInput, amount: '1.02' }, a, concurrentKey), 409, 'CONFLICT_PAYLOAD_ACCEPTED');
    const clashKey = randomUUID();
    const clash = await Promise.all(['2.01', '2.02'].map(amount =>
      request('POST', '/transactions', { ...concurrentInput, amount }, a, clashKey)));
    same(clash.map(response => response.statusCode).sort(), [201, 409], 'CONCURRENT_DIFFERENT_BODY_NOT_EXCLUSIVE');
    const clashId = clash.find(response => response.statusCode === 201).json().data.id;
    keys.add(clashKey); movementIds.add(clashId);
    const removeClashKey = randomUUID();
    status(await request('DELETE', `/transactions/${clashId}`, undefined, a, removeClashKey), 204, 'DELETE_CLASH_FAILED');
    keys.add(removeClashKey); movementIds.delete(clashId);
    done('eight_simultaneous_same_key_one_row_and_different_body_concurrent_conflict');
    const patchKey = randomUUID();
    const patches = await Promise.all([1, 2].map(() =>
      request('PATCH', `/transactions/${expenseId}`, { amount: '30.10' }, a, patchKey)));
    check(patches.every(response => response.statusCode === 200 && response.body === patches[0].body), 'PATCH_REPLAY_FAILED'); keys.add(patchKey);
    await balance(a, { income: '100.10', expense: '31.11', balance: '68.99' });
    const deleteKey = randomUUID();
    const deletions = await Promise.all([1, 2].map(() => request('DELETE', `/transactions/${concurrentId}`, undefined, a, deleteKey)));
    check(deletions.every(response => response.statusCode === 204 && response.body === ''), 'DELETE_REPLAY_FAILED');
    keys.add(deleteKey); movementIds.delete(concurrentId);
    status(await request('GET', `/transactions/${concurrentId}`, undefined, a), 404, 'DELETED_MOVEMENT_READABLE');
    same(status(await request('POST', '/transactions', concurrentInput, a, concurrentKey), 201, 'CREATE_REPLAY_AFTER_DELETE_FAILED').json(),
      concurrent[0].json(), 'CREATE_REPLAY_AFTER_DELETE_CHANGED');
    await balance(a, { income: '100.10', expense: '30.10', balance: '70.00' });
    done('concurrent_patch_delete_replay_and_original_create_after_delete_exact_balance');
    report.stage = 'process-recreation';
    await stopApp(); await startApp();
    same(status(await request('POST', '/transactions', expenseInput, a, expenseKey), 201, 'RESTART_REPLAY_FAILED').json(),
      expense.json(), 'RESTART_ORIGINAL_RESPONSE_CHANGED');
    check((await request('GET', `/transactions/${expenseId}`, undefined, a)).json().data.amount === '30.10', 'REPLAY_UNDID_PATCH');
    status(await request('DELETE', `/transactions/${concurrentId}`, undefined, a, deleteKey), 204, 'RESTART_DELETE_REPLAY_FAILED');
    done('new_app_auth_pool_repository_instances_preserve_original_idempotency_without_replaying_mutations');
    report.stage = 'reassignment';
    // Prerrequisito sintético: API presupuestos pertenece a fase8, NO se simula.
    for (const categoryId of [source.id, target.id]) {
      const budgetId = randomUUID(); budgetIds.add(budgetId);
      await database.pool.query(`INSERT INTO fincontrol.budgets(id,user_id,category_id,category_owner_scope,category_type,month,amount)
        VALUES($1,$2,$3,$2,'expense','2026-11-01',100.00)`, [budgetId, owners[0], categoryId]);
    }
    const reassignPath = `/categories/${source.id}/reassign`, reassignBody = { replacement_category_id: target.id, confirm: true };
    const beforeCollision = await snapshot();
    const collision = status(await request('POST', reassignPath, reassignBody, a, randomUUID()), 409, 'BUDGET_COLLISION_NOT_REJECTED');
    check(collision.json().error.code === 'BUDGET_CONFLICT', 'WRONG_BUDGET_CONFLICT');
    check(await snapshot() === beforeCollision, 'FAILED_REASSIGNMENT_CHANGED_DATA');
    done('budget_collision_409_full_database_snapshot_unchanged');
    for (const [replacement_category_id, expected] of [[source.id, 422], [foreign.id, 404], [income.id, 422], [global.id, 403]]) {
      status(await request('POST', reassignPath, { replacement_category_id, confirm: true }, a, randomUUID()), expected, 'INVALID_REASSIGNMENT_ALLOWED');
    }
    status(await request('PATCH', `/categories/${target.id}`, { active: false }, a), 200, 'DEACTIVATE_TARGET_FAILED');
    status(await request('POST', reassignPath, reassignBody, a, randomUUID()), 422, 'INACTIVE_TARGET_ACCEPTED');
    status(await request('PATCH', `/categories/${target.id}`, { active: true }, a), 200, 'ACTIVATE_TARGET_FAILED');
    const targetBudget = [...budgetIds][1];
    await database.pool.query("UPDATE fincontrol.budgets SET month='2027-01-01' WHERE id=$1 AND user_id=$2", [targetBudget, owners[0]]);
    const beforeBudgets = await primary.query("SELECT id,amount::text,to_char(month,'YYYY-MM-DD') AS month FROM fincontrol.budgets ORDER BY id");
    const reassignKey = randomUUID();
    const reassignments = await Promise.all([1, 2].map(() => request('POST', reassignPath, reassignBody, a, reassignKey)));
    check(reassignments.every(response => response.statusCode === 204 && response.body === ''), 'CONCURRENT_REASSIGN_FAILED');
    keys.add(reassignKey); categoryIds.delete(source.id);
    const afterBudgets = await primary.query("SELECT id,amount::text,to_char(month,'YYYY-MM-DD') AS month FROM fincontrol.budgets ORDER BY id");
    same(afterBudgets.rows, beforeBudgets.rows, 'BUDGET_VALUES_CHANGED_BY_REASSIGNMENT');
    const reassigned = await primary.query(`SELECT
      NOT EXISTS (SELECT FROM fincontrol.categories WHERE id=$1)
      AND NOT EXISTS (SELECT FROM fincontrol.transactions WHERE category_id=$1)
      AND (SELECT count(*)=2 FROM fincontrol.budgets WHERE user_id=$2 AND category_id=$3 AND category_owner_scope=$2) AS ok`,
    [source.id, owners[0], target.id]);
    check(reassigned.rows[0]?.ok, 'REASSIGNMENT_NOT_ATOMIC');
    check((await request('GET', `/transactions/${expenseId}`, undefined, a)).json().data.category_id === target.id, 'REASSIGNED_MOVEMENT_NOT_VISIBLE');
    await balance(a, { income: '100.10', expense: '30.10', balance: '70.00' });
    await stopApp(); await startApp();
    status(await request('POST', reassignPath, reassignBody, a, reassignKey), 204, 'REASSIGN_RESTART_REPLAY_FAILED');
    status(await request('POST', '/transactions', expenseInput, a, reassignKey), 409, 'CROSS_ROUTE_KEY_REUSED');
    done('atomic_reassignment_preserves_budget_values_balance_concurrent_replay_and_new_instances');
    report.stage = 'filters-pagination';
    const dates = ['2026-11-01T04:59:59.999999Z', '2026-11-01T05:00:00.000001Z', '2026-12-01T05:00:00.000000Z'];
    const dateIds = [];
    for (const date of dates) dateIds.push((await createMovement(a, body('expense', '0.01', target.id, date, 'literal %_ prueba'))).json().data.id);
    const filtered = status(await request('GET', '/transactions?from=2026-11-01&to=2026-12-01&q=%25_', undefined, a), 200, 'FILTER_QUERY_FAILED').json().data;
    same(filtered.map(row => row.id), [dateIds[1]], 'CIVIL_MONTH_OR_LITERAL_FILTER_MISMATCH');
    check(filtered[0].occurred_at === dates[1], 'MICROSECONDS_LOST');
    const typeFiltered = status(await request('GET', '/transactions?type=income', undefined, a), 200, 'TYPE_FILTER_FAILED').json().data;
    check(typeFiltered.length === 1 && typeFiltered[0].type === 'income', 'TYPE_FILTER_MISMATCH');
    const categoryFiltered = status(await request('GET', `/transactions?category_id=${foreign.id}`, undefined, a), 200, 'CATEGORY_FILTER_FAILED').json().data;
    check(categoryFiltered.length === 0, 'FOREIGN_CATEGORY_FILTER_LEAK');
    const seen = [], cursors = new Set(); let cursor;
    do {
      const page = status(await request('GET', `/transactions?limit=1${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`, undefined, a), 200, 'PAGINATION_FAILED').json();
      seen.push(...page.data.map(row => row.id)); cursor = page.page.next_cursor;
      if (cursor) { check(!cursors.has(cursor) && cursors.size < 20, 'CURSOR_LOOP'); cursors.add(cursor); }
    } while (cursor);
    const aRows = await primary.query('SELECT id FROM fincontrol.transactions WHERE user_id=$1 ORDER BY occurred_at DESC,id DESC', [owners[0]]);
    same(seen, aRows.rows.map(row => row.id), 'PAGINATION_LOST_OR_DUPLICATE_ROWS');
    check(seen.length === 5, 'UNEXPECTED_A_MOVEMENT_COUNT');
    const aCursor = [...cursors][0];
    status(await request('GET', `/transactions?limit=1&cursor=${encodeURIComponent(aCursor)}`, undefined, b), 400, 'CROSS_USER_CURSOR_ACCEPTED');
    status(await request('GET', `/transactions?limit=1&type=expense&cursor=${encodeURIComponent(aCursor)}`, undefined, a), 400, 'CHANGED_FILTER_CURSOR_ACCEPTED');
    status(await request('PATCH', '/me', { timezone: 'UTC' }, a), 200, 'TIMEZONE_UPDATE_FAILED');
    status(await request('GET', `/transactions?limit=1&cursor=${encodeURIComponent(aCursor)}`, undefined, a), 400, 'CHANGED_TIMEZONE_CURSOR_ACCEPTED');
    status(await request('PATCH', '/me', { timezone: 'America/Guayaquil' }, a), 200, 'TIMEZONE_RESTORE_FAILED');
    // updated_at del perfil cambia por este ensayo: se valida contenido esperado abajo.
    await balance(a, { income: '100.10', expense: '30.13', balance: '69.97' });
    await balance(b, { income: '0.00', expense: '7.00', balance: '-7.00' });
    done('civil_timezone_boundaries_microseconds_literal_type_category_filters_and_cursor_scope_pagination');
    report.stage = 'large-exact-totals';
    const large = [];
    for (let n = 0; n < 2; n++) large.push((await createMovement(a, body('income', '999999999999.99', income.id))).json().data.id);
    await balance(a, { income: '2000000000100.08', expense: '30.13', balance: '2000000000069.95' });
    for (const movementId of large) {
      const key = randomUUID(); status(await request('DELETE', `/transactions/${movementId}`, undefined, a, key), 204, 'LARGE_MOVEMENT_DELETE_FAILED');
      keys.add(key); movementIds.delete(movementId);
    }
    await balance(a, { income: '100.10', expense: '30.13', balance: '69.97' });
    done('aggregate_above_per_row_numeric_limit_exact_without_overflow_or_float');
    report.stage = 'cleanup-guards';
    check(!logs.some(line => issued.some(pair => line.includes(pair.access_token) || line.includes(pair.refresh_token))
      || emails.some(email => line.includes(email)) || line.includes(password)), 'LOG_SECRET_FOUND');
    done('operational_logs_no_credentials_tokens_or_emails');
    await ids('users', owners);
    await ids('categories', categoryIds, 'WHERE user_id IS NOT NULL');
    await ids('transactions', movementIds); await ids('budgets', budgetIds);
    const history = await primary.query('SELECT operation_id,user_id FROM fincontrol.idempotency_operations ORDER BY operation_id');
    same(history.rows.map(row => row.operation_id), [...keys].sort(), 'UNEXPECTED_IDEMPOTENCY_KEYS_REFUSE_CLEANUP');
    check(history.rows.every(row => row.user_id === owners[0] || row.user_id === owners[1]), 'UNEXPECTED_HISTORY_OWNER');
    for (const table of ['categories', 'transactions', 'budgets']) {
      const ownership = await primary.query(`SELECT count(*)=0 AS ok FROM fincontrol.${table}
        WHERE user_id IS NOT NULL AND user_id<>ALL($1::uuid[])`, [owners]);
      check(ownership.rows[0]?.ok, 'UNEXPECTED_OWNER_REFUSE_CLEANUP');
    }
    same(await tableSnapshot('fincontrol.categories', 'WHERE user_id IS NULL'), seeds, 'GLOBAL_SEEDS_CHANGED');
    for (const table of ['deletion_jobs', 'goal_entries', 'goals', 'notifications', 'password_reset_tokens']) {
      check((await primary.query(`SELECT count(*)::int AS n FROM fincontrol.${table}`)).rows[0]?.n === 0, 'UNEXPECTED_UNRELATED_DATA');
    }
    for (const [table, baseline] of authBaseline.filter(([table]) => table !== 'profiles')) {
      same(await tableSnapshot(`fincontrol.${table}`), baseline, 'UNEXPECTED_AUTH_DATA_CHANGE');
    }
    const profiles = await primary.query('SELECT user_id,name,timezone,currency FROM fincontrol.profiles ORDER BY user_id');
    check(profiles.rowCount === 2 && profiles.rows.every(row => owners.includes(row.user_id)
      && row.name === 'Ensayo ficticio financiero' && row.timezone === 'America/Guayaquil' && row.currency === 'USD'), 'UNEXPECTED_PROFILE_DATA');
    await stopApp(); await noOtherConnections();
    const finalData = await snapshot();
    check(await inventory() === initialInventory, 'UNEXPECTED_SCHEMA_REFUSE_CLEANUP');
    done('exact_fixture_ids_history_auth_seed_schema_inventory_verified_before_cleanup');
    report.stage = 'authorized-own-cleanup';
    await primary.query('BEGIN'); inTransaction = true;
    await primary.query(`LOCK TABLE ${refs.join(',')} IN ACCESS EXCLUSIVE MODE`);
    check(await inventory() === initialInventory && await snapshot() === finalData, 'STATE_CHANGED_REFUSE_CLEANUP');
    await noOtherConnections();
    const owner = await primary.query(`SELECT current_database()='fincontrol_test' AND current_user='fincontrol_test_migrator'
      AND (SELECT pg_get_userbyid(nspowner)=current_user FROM pg_namespace WHERE nspname='fincontrol')
      AND (SELECT pg_get_userbyid(relowner)=current_user FROM pg_class WHERE oid='public.fincontrol_migrations'::regclass) AS ok`);
    check(owner.rows[0]?.ok, 'OWNER_CHANGED_REFUSE_CLEANUP');
    await primary.query('DROP SCHEMA fincontrol CASCADE');
    await primary.query('DROP TABLE public.fincontrol_migrations');
    await primary.query('COMMIT'); inTransaction = false;
    await empty();
    report.own_objects_removed = true; report.final_test_empty_verified = true;
    done('own_schema_and_version_table_removed_after_locked_snapshot_final_test_empty');
    report.status = 'EN_REVISION'; report.stage = 'completed';
  } catch (error) {
    report.status = 'BLOQUEADA';
    report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'PHASE07_LEDGER_CHECK_FAILED';
    if (/^[0-9A-Z]{5}$/.test(error?.code ?? '')) report.sqlstate = error.code;
    process.exitCode = 1;
  } finally {
    if (inTransaction && primary) await primary.query('ROLLBACK').catch(() => { report.rollback_failed = true; });
    if (app) await app.close().catch(() => { report.close_failed = true; });
    else if (database) await database.close().catch(() => { report.close_failed = true; });
    if (locked) await primary.query('SELECT pg_advisory_unlock($1::bigint)', [String(PG_MIGRATE_LOCK_ID)])
      .catch(() => { report.unlock_failed = true; });
    if (primary) await primary.end().catch(() => { report.close_failed = true; });
    if (credentials?.application) credentials.application.password = '';
    if (credentials?.migrator) credentials.migrator.password = '';
    report.checked_at = new Date().toISOString();
    const name = `phase-07-ledger-database-${id}.json`;
    writeFileSync(resolve(root, `docs/test-results/${name}`), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    console.log(`Ledger: ${report.status}; etapa: ${report.stage}; informe: ${name}. Sin reintento ni limpieza tras fallo.`);
  }
  return report;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await runLedgerTrial();
