// Ensayo dedicado real. Fallo conserva SQL; no recupera/reintenta ni toca desarrollo.
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ReportsTrialScope, tables, check, same, digest } from './reports-trial-scope.mjs';
import { PostgresDatabase } from '../dist/shared/database.js';
import { PostgresAuthRepository } from '../dist/auth/repository.js';
import { AuthService } from '../dist/auth/service.js';
import { PostgresLedgerRepository } from '../dist/modules/ledger/repository.js';
import { PostgresPlanningRepository } from '../dist/modules/planning/repository.js';
import { PostgresReportsRepository } from '../dist/modules/reports/repository.js';
import { operationFingerprint } from '../dist/modules/ledger/operation-fingerprint.js';
import { createApp } from '../dist/app.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';

export function requireReportsTrialAuthorization(args, platform) {
  if (platform !== 'win32' || args.length !== 1 || args[0] !== '--confirm-test-reports-commit-own-cleanup') {
    throw Error('EXPLICIT_PHASE09_REPORTS_AUTHORIZATION_REQUIRED');
  }
}
/** Lectura de nuestro CSV entrecomillado, no ejecuta fórmulas ni abre una hoja real. */
export function parseQuotedCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted;
    } else if (!quoted && char === ',') { row.push(cell); cell = ''; }
    else if (!quoted && char === '\r' && text[i + 1] === '\n') {
      row.push(cell); rows.push(row); row = []; cell = ''; i++;
    } else cell += char;
  }
  check(!quoted && !cell && row.length === 0, 'CSV_MALFORMED');
  check(rows.every(item => item.length === 7), 'CSV_COLUMN_COUNT');
  return rows;
}
export function verifyBulkRows(actual, expected) {
  check(expected.length > 0 && expected.length <= 5001, 'INVALID_BULK_EXPECTATION');
  same([...actual].sort(), [...expected].sort(), 'BULK_FIXTURE_CHANGED_REFUSE_DELETE');
}
const cents = text => BigInt(text.replace('.', ''));
export async function runReportsTrial(args = process.argv.slice(2), platform = process.platform) {
  const id = randomUUID(), issued = [], owners = [], logs = [], history = new Map(), categories = new Map(), movements = new Map();
  const report = { id, phase: 9, decision: 'DEC-063', status: 'EN_PROGRESO', stage: 'preflight',
    database: 'fincontrol_test', api_transport: 'Fastify inject real; sin socket HTTPS ni Android',
    real_postgres: true, real_auth_argon2: true, real_reports_repository: true,
    failure_preserves_state: true, migration_committed: false, synthetic_data_committed: false,
    own_objects_removed: false, final_test_empty_verified: false, development_accessed: false,
    owner_account_modified: false, credentials_modified: false, mobile_tests_deferred: true,
    checks: [], bulk_batches: [] };
  const scope = new ReportsTrialScope(report);
  const password = `Ensayo reportes ficticios ${id}`, emails = ['a', 'b'].map(s => `reports-${s}-${id}@example.test`);
  let app, database, auth, baseline, goal;
  const done = code => { report.checks.push(code); console.log(`Reports check: ${code}`); };
  function status(response, expected, code = 'HTTP_STATUS_MISMATCH') {
    if (response.statusCode !== expected) {
      report.expected_http_status = expected; report.actual_http_status = response.statusCode;
      try { report.last_public_error = response.json().error?.code; } catch { /* Nunca almacenar cuerpo CSV/PII. */ }
      throw Error(code);
    }
    return response;
  }
  async function startApp() {
    database = new PostgresDatabase(scope.appConfig());
    check(await database.ready(), 'APP_ROLE_NOT_READY');
    auth = await AuthService.create(new PostgresAuthRepository(database.pool));
    app = await createApp({ database, auth, origins: [], ledger: new PostgresLedgerRepository(database.pool),
      planning: new PostgresPlanningRepository(database.pool), reports: new PostgresReportsRepository(database.pool),
      log: createOperationalLog(line => logs.push(line)) });
    await app.ready();
  }
  async function stopApp() { await app.close(); app = undefined; database = undefined; auth = undefined; }
  async function request(method, path, payload, token, key) {
    const response = await app.inject({ method, url: `/v1${path}`, remoteAddress: '192.0.2.91',
      ...(payload === undefined ? {} : { payload }), headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}), ...(key ? { 'idempotency-key': key } : {}) } });
    if (key && response.statusCode >= 200 && response.statusCode < 300) {
      const owner = owners[issued.findIndex(pair => pair.access_token === token)];
      check(owner, 'UNTRACKED_SUCCESSFUL_IDENTITY');
      const value = { user_id: owner, operation_id: key, request_hash: operationFingerprint(method, `/v1${path}`, payload ?? null),
        response_status: response.statusCode, response_body: response.statusCode === 204 ? null : response.json() };
      const scoped = `${owner}:${key}`;
      if (history.has(scoped)) same(value, history.get(scoped), 'REPLAY_CHANGED_RESULT'); else history.set(scoped, value);
    }
    return response;
  }
  const get = async (path, token) => status(await request('GET', path, undefined, token), 200).json().data;
  const write = async (method, path, payload, token, expected = 200) =>
    status(await request(method, path, payload, token, randomUUID()), expected);
  async function category(name, type, token) {
    const value = status(await request('POST', '/categories', { name, type }, token), 201).json().data;
    categories.set(value.id, { ...value, user_id: owners[issued.findIndex(pair => pair.access_token === token)] });
    return value;
  }
  async function movement(cat, type, amount, occurred_at, token, description = 'Ensayo reportes sintético') {
    const value = (await write('POST', '/transactions', { category_id: cat.id, type, amount, occurred_at, description }, token, 201)).json().data;
    movements.set(value.id, token); return value;
  }
  const dashboard = token => get('/dashboard?month=2026-12', token);
  const summary = (token, extra = '') => get(`/reports/summary?from=2026-12-01&to=2027-01-01${extra}`, token);
  function verifyDashboard(value) {
    const totals = value.totals;
    check(cents(totals.net) === cents(totals.income) - cents(totals.expense), 'DASHBOARD_NET_NOT_EXACT');
    check(value.balance.scope === 'all_time', 'HISTORICAL_SCOPE_MISSING');
    check(value.expense_distribution.reduce((sum, item) => sum + cents(item.amount), 0n) === cents(totals.expense),
      'DISTRIBUTION_NOT_RECONCILED');
    same(value.trend.at(-1), { month: '2026-12', ...totals }, 'TREND_NOT_SAME_SNAPSHOT');
    check(value.recent_transactions.length <= 5, 'RECENT_LIMIT_FAILED');
  }
  async function insertBulk(cat, token, count, at, description) {
    const owner = owners[issued.findIndex(pair => pair.access_token === token)];
    const metadata = { category_id: cat.id, user_id: owner, count, occurred_at: at,
      description_hash: digest(description), removed_count: 0 };
    report.bulk_batches.push(metadata);
    // Preparación SQL explícita de volumen con rolapp limitado, NO escritura API simulada.
    const result = await database.pool.query(`INSERT INTO fincontrol.transactions AS t
      (user_id,category_id,category_owner_scope,type,amount,occurred_at,description)
      SELECT $1,$2,$1,'expense',0.01,$3::timestamptz,$4 FROM generate_series(1,$5::integer)
      RETURNING row_to_json(t)::text AS row`, [owner, cat.id, at, description, count]);
    check(result.rowCount === count, 'BULK_INSERT_COUNT_MISMATCH');
    const rows = result.rows.map(item => item.row);
    metadata.id_hash = digest(JSON.stringify(rows.map(text => JSON.parse(text).id).sort()));
    return { rows, metadata };
  }
  async function removeBulk(batch, selected = batch.rows) {
    const known = new Set(batch.rows), selection = new Set(selected);
    check(selected.length > 0 && selection.size === selected.length && selected.every(row => known.has(row)), 'UNTRACKED_BULK_DELETE');
    const ids = selected.map(text => JSON.parse(text).id), client = await database.pool.connect();
    let destroy = false;
    try {
      await client.query('BEGIN');
      const current = await client.query(`SELECT row_to_json(t)::text AS row FROM fincontrol.transactions t
        WHERE id=ANY($1::uuid[]) AND user_id=$2 AND category_id=$3 FOR UPDATE`,
      [ids, batch.metadata.user_id, batch.metadata.category_id]);
      verifyBulkRows(current.rows.map(item => item.row), selected);
      const removed = await client.query(`DELETE FROM fincontrol.transactions
        WHERE id=ANY($1::uuid[]) AND user_id=$2 AND category_id=$3 RETURNING id`,
      [ids, batch.metadata.user_id, batch.metadata.category_id]);
      same(removed.rows.map(item => item.id).sort(), [...ids].sort(), 'BULK_DELETE_COUNT_MISMATCH');
      await client.query('COMMIT');
      batch.rows = batch.rows.filter(text => !selection.has(text));
      batch.metadata.removed_count += selected.length;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => { destroy = true; }); throw error;
    } finally { client.release(destroy); }
  }
  async function validateFixtures() {
    for (const [table, expected] of baseline) same(await scope.rows(`fincontrol.${table}`), expected, 'AUTH_BASELINE_CHANGED_REFUSE_CLEANUP');
    const profiles = (await scope.client.query('SELECT user_id,name,timezone,currency FROM fincontrol.profiles ORDER BY user_id')).rows;
    check(profiles.length === 2 && profiles.every(row => owners.includes(row.user_id) && row.name === 'Ensayo reportes'
      && row.timezone === 'America/Guayaquil' && row.currency === 'USD'), 'PROFILE_CHANGED_REFUSE_CLEANUP');
    const privateCategories = (await scope.rows('fincontrol.categories', 'WHERE user_id IS NOT NULL')).map(text => JSON.parse(text));
    same(privateCategories.map(row => row.id).sort(), [...categories.keys()].sort(), 'CATEGORY_IDS_CHANGED_REFUSE_CLEANUP');
    for (const row of privateCategories) {
      const expected = categories.get(row.id);
      check(row.user_id === expected.user_id && row.name === expected.name && row.type === expected.type
        && row.active === true && row.owner_scope === row.user_id, 'CATEGORY_CHANGED_REFUSE_CLEANUP');
    }
    for (const table of ['transactions', 'budgets', 'goals', 'goal_entries', 'notifications', 'deletion_jobs', 'password_reset_tokens']) {
      check((await scope.rows(`fincontrol.${table}`)).length === 0, 'FINANCIAL_ROWS_REMAIN_REFUSE_CLEANUP');
    }
    const operations = await scope.client.query(`SELECT user_id,operation_id,request_hash,response_status,response_body
      FROM fincontrol.idempotency_operations ORDER BY user_id,operation_id`);
    same(operations.rows, [...history.values()].sort((a, b) => a.user_id.localeCompare(b.user_id) || a.operation_id.localeCompare(b.operation_id)),
      'HISTORY_CHANGED_REFUSE_CLEANUP');
    check(tables.length === 15 && report.bulk_batches.every(batch => batch.removed_count === batch.count), 'UNREVIEWED_TABLE_OR_BULK_SCOPE');
  }
  try {
    requireReportsTrialAuthorization(args, platform);
    await scope.open(); done('empty_test_identity_hashes_roles_exclusive');
    report.stage = 'migration'; await scope.migrate(); await startApp();
    check((await database.pool.query(`SELECT NOT has_database_privilege(current_user,'fincontrol_dev','CONNECT')
      AND NOT pg_has_role(current_user,'fincontrol_test_migrator','MEMBER')
      AND (SELECT NOT has_table_privilege(c.oid,'INSERT,UPDATE,DELETE') FROM pg_class c
        JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname='fincontrol_migrations') AS ok`))
      .rows[0]?.ok, 'ROLE_ISOLATION_FAILED');
    done('migration_grants_limited_app_no_dev_or_version_write');
    report.stage = 'synthetic-users';
    for (const email of emails) {
      status(await request('POST', '/auth/register', { email, password, name: 'Ensayo reportes' }), 202);
      issued.push(status(await request('POST', '/auth/login', { email, password }), 200).json().data);
      owners.push((await auth.authenticate(`Bearer ${issued.at(-1).access_token}`)).userId);
      report.synthetic_data_committed = true;
    }
    baseline = new Map();
    for (const table of ['users', 'preferences', 'sessions', 'access_tokens', 'refresh_tokens']) baseline.set(table, await scope.rows(`fincontrol.${table}`));
    const [a, b] = issued.map(pair => pair.access_token);
    report.synthetic_owner_ids = owners; // UUID ficticios para eventual recuperación acotada.
    const income = await category('Ingresos ficticios', 'income', a);
    const expense = await category('=SUM(A1:A2)', 'expense', a);
    const foreign = await category('Gastos B ficticios', 'expense', b);
    report.stage = 'empty-and-authorization';
    const empty = await dashboard(a); verifyDashboard(empty);
    check(empty.balance.amount === '0.00' && empty.trend.length === 6 && empty.trend.every(item => item.net === '0.00'), 'EMPTY_DASHBOARD_INVALID');
    for (const path of ['/dashboard?month=invalid', '/reports/summary', '/reports/transactions.csv']) {
      status(await request('GET', path), 401, 'ANONYMOUS_ALLOWED');
    }
    for (const path of ['/dashboard?month=2026-12&user_id=x', '/reports/summary?from=2026-02-30&to=2026-03-01',
      '/reports/transactions.csv?cursor=x']) {
      check([400, 422].includes((await request('GET', path, undefined, a)).statusCode), 'INVALID_FILTER_ACCEPTED');
    }
    done('empty_zero_trend_anonymous_allowlists_invalid_filters');
    report.stage = 'exact-financial-periods';
    const at = '2026-12-15T12:00:00-05:00';
    const earned = await movement(income, 'income', '100.10', at, a);
    const spent = await movement(expense, 'expense', '20.05', at, a, ' \t=SUM(A1:A2),"factura"\r\nsegunda línea %_');
    await movement(expense, 'expense', '1.00', '2026-11-15T12:00:00-05:00', a);
    await movement(expense, 'expense', '2.00', '2027-01-02T12:00:00-05:00', a);
    await movement(expense, 'expense', '0.01', '2026-12-01T04:59:59.999999Z', a);
    await movement(expense, 'expense', '0.02', '2026-12-01T05:00:00.000000Z', a);
    await movement(expense, 'expense', '0.03', '2027-01-01T05:00:00.000000Z', a);
    await movement(foreign, 'expense', '7.00', at, b);
    const initial = await dashboard(a); verifyDashboard(initial);
    same(initial.totals, { income: '100.10', expense: '20.07', net: '80.03', currency: 'USD' }, 'MONTH_TOTALS_MISMATCH');
    check(initial.balance.amount === '76.99' && initial.recent_transactions.length === 3, 'HISTORICAL_OR_RECENT_MISMATCH');
    same(initial.trend.at(-2), { month: '2026-11', income: '0.00', expense: '1.01', net: '-1.01', currency: 'USD' }, 'NOVEMBER_TREND_MISMATCH');
    same((await summary(a)).totals, initial.totals, 'SUMMARY_DASHBOARD_NOT_RECONCILED');
    check((await dashboard(b)).balance.amount === '-7.00' && (await summary(b)).totals.expense === '7.00', 'B_TOTALS_LEAK');
    check((await summary(a, `&category_id=${foreign.id}`)).totals.net === '0.00', 'FOREIGN_CATEGORY_FILTER_LEAK');
    check((await summary(a, '&type=income')).expense_distribution.length === 0, 'INCOME_FILTER_DISTRIBUTION');
    done('real_exact_historical_month_distribution_trend_boundaries_microseconds_A_B');
    report.stage = 'csv-content';
    const csv = status(await request('GET', '/reports/transactions.csv?from=2026-12-01&to=2027-01-01', undefined, a), 200);
    check(csv.headers['content-type'].startsWith('text/csv') && csv.headers['cache-control'] === 'no-store'
      && csv.headers['x-content-type-options'] === 'nosniff' && csv.headers['content-disposition'].startsWith('attachment;'), 'CSV_HEADERS_UNSAFE');
    const parsed = parseQuotedCsv(csv.body);
    check(parsed.length === 4 && parsed.slice(1).every(item => movements.get(item[0]) === a), 'CSV_ROWS_OR_OWNER_MISMATCH');
    const attacked = parsed.find(item => item[0] === spent.id);
    check(attacked[3] === "'=SUM(A1:A2)" && attacked[4].startsWith("' \t=SUM") && attacked[4].includes('"factura"\r\n'),
      'CSV_FORMULA_OR_ESCAPING_FAILED');
    const searched = parseQuotedCsv(status(await request('GET', '/reports/transactions.csv?q=%25_', undefined, a), 200).body);
    check(searched.length === 2 && searched[1][0] === spent.id, 'CSV_LITERAL_SEARCH_NOT_EXACT');
    const bCsv = parseQuotedCsv(status(await request('GET', '/reports/transactions.csv', undefined, b), 200).body);
    check(bCsv.length === 2 && bCsv[1][5] === '7.00', 'CSV_B_LEAK');
    done('csv_real_query_headers_owner_literal_search_formula_quote_CRLF');
    report.stage = 'edit-delete-concurrent-read';
    await write('PATCH', `/transactions/${spent.id}`, { amount: '30.10' }, a);
    check((await dashboard(a)).totals.net === '69.98', 'EDIT_NOT_RECONCILED');
    await write('DELETE', `/transactions/${spent.id}`, undefined, a, 204); movements.delete(spent.id);
    check((await summary(a)).totals.net === '100.08', 'DELETE_NOT_RECONCILED');
    const results = await Promise.all([write('PATCH', `/transactions/${earned.id}`, { amount: '200.10' }, a),
      ...Array.from({ length: 4 }, () => dashboard(a))]);
    for (const value of results.slice(1)) {
      verifyDashboard(value); check(['100.10', '200.10'].includes(value.totals.income), 'CONCURRENT_UNEXPECTED_INCOME');
    }
    check((await dashboard(a)).totals.net === '200.08', 'CONCURRENT_FINAL_MISMATCH');
    done('edit_delete_reconciled_concurrent_reads_consistent_statements');
    report.stage = 'zones-and-DST';
    const bProfile = (await scope.client.query('SELECT row_to_json(t)::text AS row FROM fincontrol.profiles t WHERE user_id=$1', [owners[1]])).rows;
    status(await request('PATCH', '/me', { timezone: 'UTC' }, a), 200);
    check((await summary(a)).totals.expense === '0.03', 'UTC_MONTH_BOUNDARY_FAILED');
    status(await request('PATCH', '/me', { timezone: 'America/New_York' }, a), 200);
    for (const [instant, amount] of [['2026-03-08T04:59:59.999999Z', '0.11'], ['2026-03-08T05:00:00Z', '0.12'],
      ['2026-03-08T07:00:00Z', '0.13'], ['2026-03-09T04:00:00Z', '0.14']]) {
      await movement(expense, 'expense', amount, instant, a);
    }
    const dst = await get('/reports/summary?from=2026-03-08&to=2026-03-09', a);
    check(dst.totals.expense === '0.25' && dst.period.timezone === 'America/New_York', 'DST_23_HOUR_CIVIL_DAY_FAILED');
    status(await request('PATCH', '/me', { timezone: 'America/Guayaquil' }, a), 200);
    same((await scope.client.query('SELECT row_to_json(t)::text AS row FROM fincontrol.profiles t WHERE user_id=$1', [owners[1]])).rows,
      bProfile, 'PROFILE_B_CHANGED');
    done('profile_zone_UTC_boundaries_DST_23_hour_day_B_unchanged');
    report.stage = 'virtual-goals';
    const beforeGoal = (await dashboard(a)).balance;
    goal = (await write('POST', '/goals', { name: 'Meta ficticia', target_amount: '200.00', target_date: '2027-06-30' }, a, 201)).json().data;
    await write('POST', `/goals/${goal.id}/entries`, { type: 'contribution', amount: '250.00', occurred_at: at }, a, 201);
    same((await dashboard(a)).balance, beforeGoal, 'VIRTUAL_GOALS_CHANGED_BALANCE');
    await write('DELETE', `/goals/${goal.id}`, undefined, a, 204); goal = undefined;
    done('virtual_goal_250_over_200_does_not_change_balance');
    report.stage = 'csv-row-and-byte-caps';
    const capCategory = await category(`Volumen filas ${id}`, 'expense', a);
    const rowsBatch = await insertBulk(capCategory, a, 5001, '2030-01-15T12:00:00Z', `Límite filas ficticio ${id}`);
    const oversized = status(await request('GET', '/reports/transactions.csv?from=2030-01-01&to=2030-02-01', undefined, a), 422);
    check(oversized.json().error.code === 'EXPORT_TOO_LARGE' && !oversized.headers['content-disposition'], 'ROW_CAP_PARTIAL_EXPORT');
    await removeBulk(rowsBatch, rowsBatch.rows.slice(0, 1));
    const exact = status(await request('GET', '/reports/transactions.csv?from=2030-01-01&to=2030-02-01', undefined, a), 200);
    const exactRows = parseQuotedCsv(exact.body);
    check(exactRows.length === 5001, 'EXACT_5000_EXPORT_TRUNCATED');
    same(exactRows.slice(1).map(item => item[0]).sort(), rowsBatch.rows.map(text => JSON.parse(text).id).sort(),
      'EXACT_5000_EXPORT_IDS_MISMATCH');
    await removeBulk(rowsBatch);
    const byteCategory = await category(`Volumen bytes ${id}`, 'expense', a);
    const bytesBatch = await insertBulk(byteCategory, a, 1500, '2031-01-15T12:00:00Z', '🌿'.repeat(1000));
    const byteLimit = status(await request('GET', '/reports/transactions.csv?from=2031-01-01&to=2031-02-01', undefined, a), 422);
    check(byteLimit.json().error.code === 'EXPORT_TOO_LARGE' && !byteLimit.headers['content-disposition'], 'BYTE_CAP_PARTIAL_EXPORT');
    await removeBulk(bytesBatch);
    done('real_CSV_5001_rejected_5000_complete_5MiB_UTF8_rejected_own_bulk_removed');
    report.stage = 'new-instances';
    const beforeRestart = await dashboard(a);
    await stopApp(); await startApp();
    same(await dashboard(a), beforeRestart, 'NEW_INSTANCE_CHANGED_REPORT');
    done('new_app_pool_repository_instances_preserve_report_not_process_restart');
    report.stage = 'financial-cleanup-via-api';
    for (const [resourceId, token] of movements) await write('DELETE', `/transactions/${resourceId}`, undefined, token, 204);
    movements.clear();
    check((await dashboard(a)).balance.amount === '0.00' && (await dashboard(b)).balance.amount === '0.00', 'FINAL_BALANCE_NOT_ZERO');
    check(!logs.some(line => issued.some(pair => line.includes(pair.access_token) || line.includes(pair.refresh_token))
      || emails.some(email => line.includes(email)) || line.includes(password)), 'LOG_SECRET_FOUND');
    report.successful_idempotent_operations = history.size;
    await stopApp(); await validateFixtures();
    done('exact_auth_categories_history_financial_empty_logs_verified');
    report.stage = 'authorized-own-cleanup'; await scope.removeOwn(validateFixtures);
    done('own_schema_version_removed_locked_snapshot_test_empty_verified');
    report.stage = 'completed'; report.status = 'EN_REVISION';
  } catch (error) {
    report.status = 'BLOQUEADA';
    report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'PHASE09_REPORTS_CHECK_FAILED';
    if (/^[0-9A-Z]{5}$/.test(error?.code ?? '')) report.sqlstate = error.code;
    process.exitCode = 1;
  } finally {
    if (app) await app.close().catch(() => { report.app_close_failed = true; });
    else if (database) await database.close().catch(() => { report.app_close_failed = true; });
    await scope.close();
    report.checked_at = new Date().toISOString();
    const name = `phase-09-reports-database-${id}.json`;
    writeFileSync(new URL(`../../docs/test-results/${name}`, import.meta.url), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    console.log(`Reports: ${report.status}; etapa: ${report.stage}; checks: ${report.checks.length}; informe: ${name}.`);
  }
  return report;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await runReportsTrial();
