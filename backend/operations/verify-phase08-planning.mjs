// Una ejecución dedicada; fallo conserva SQL y no reintenta/limpia automáticamente.
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PlanningTrialScope, tables, check, same } from './planning-trial-scope.mjs';
import { PostgresDatabase } from '../dist/shared/database.js';
import { PostgresAuthRepository } from '../dist/auth/repository.js';
import { AuthService } from '../dist/auth/service.js';
import { PostgresLedgerRepository } from '../dist/modules/ledger/repository.js';
import { PostgresPlanningRepository } from '../dist/modules/planning/repository.js';
import { operationFingerprint } from '../dist/modules/ledger/operation-fingerprint.js';
import { createApp } from '../dist/app.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';

export function requirePlanningTrialAuthorization(args, platform) {
  if (platform !== 'win32' || args.length !== 1 || args[0] !== '--confirm-test-planning-commit-own-cleanup') {
    throw Error('EXPLICIT_PHASE08_PLANNING_AUTHORIZATION_REQUIRED');
  }
}
export async function runPlanningTrial(args = process.argv.slice(2), platform = process.platform) {
  const id = randomUUID(), logs = [], issued = [], owners = [], history = new Map();
  const report = { id, phase: 8, decision: 'DEC-053', status: 'EN_PROGRESO', stage: 'preflight',
    database: 'fincontrol_test', api_transport: 'Fastify inject real; sin socket HTTPS ni Android',
    real_postgres: true, real_auth_argon2: true, real_planning_repository: true,
    failure_preserves_state: true, migration_committed: false, synthetic_data_committed: false,
    own_objects_removed: false, final_test_empty_verified: false, development_accessed: false,
    owner_account_modified: false, credentials_modified: false, checks: [] };
  const scope = new PlanningTrialScope(report), categories = new Map(), budgets = new Map(), goals = new Map(), movements = new Map();
  const password = `Ensayo planificación ficticia ${id}`, emails = ['a', 'b'].map(s => `planning-${s}-${id}@example.test`);
  let database, auth, ledger, app;
  const done = code => report.checks.push(code);
  function status(response, expected, code = 'HTTP_STATUS_MISMATCH') {
    if (response.statusCode !== expected) {
      report.expected_http_status = expected; report.actual_http_status = response.statusCode;
      throw Error(code);
    }
    return response;
  }
  async function startApp() {
    database = new PostgresDatabase(scope.appConfig());
    check(await database.ready(), 'APP_ROLE_NOT_READY');
    auth = await AuthService.create(new PostgresAuthRepository(database.pool));
    ledger = new PostgresLedgerRepository(database.pool);
    app = await createApp({ database, auth, ledger, planning: new PostgresPlanningRepository(database.pool),
      origins: [], log: createOperationalLog(line => logs.push(line)) });
    await app.ready();
  }
  async function stopApp() { await app.close(); app = undefined; database = undefined; auth = undefined; ledger = undefined; }
  async function request(method, path, payload, token, key) {
    const response = await app.inject({ method, url: `/v1${path}`, remoteAddress: '192.0.2.81',
      ...(payload === undefined ? {} : { payload }), headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}), ...(key ? { 'idempotency-key': key } : {}) } });
    if (key && response.statusCode >= 200 && response.statusCode < 300) {
      const owner = owners[issued.findIndex(pair => pair.access_token === token)];
      check(owner, 'UNTRACKED_SUCCESSFUL_IDENTITY');
      const value = { user_id: owner, operation_id: key, request_hash: operationFingerprint(method, `/v1${path}`, payload ?? null),
        response_status: response.statusCode, response_body: response.statusCode === 204 ? null : response.json() };
      const scoped = `${owner}:${key}`;
      if (history.has(scoped)) same(value, history.get(scoped), 'REPLAY_CHANGED_RESULT');
      else history.set(scoped, value);
    }
    return response;
  }
  const get = async (path, token) => status(await request('GET', path, undefined, token), 200).json();
  const write = async (method, path, payload, token, expected = 200, key = randomUUID()) =>
    status(await request(method, path, payload, token, key), expected);
  async function create(store, path, body, token) {
    const response = path === '/categories' ? status(await request('POST', path, body, token), 201)
      : await write('POST', path, body, token, 201);
    const row = response.json().data;
    store.set(row.id, token); return row;
  }
  async function budgetState(budget, token, spent) {
    check((await get(`/budgets/${budget.id}`, token)).data.spent === spent, 'BUDGET_SPENT_MISMATCH');
  }
  const at = '2026-12-15T09:30:00-05:00';
  const movement = (category, amount, occurred_at = at) =>
    ({ type: 'expense', amount, category_id: category.id, occurred_at, description: 'Ensayo sintético' });
  const entry = (amount, type = 'contribution') => ({ amount, type, occurred_at: at });
  const budgetBody = (month, amount, category_id = null) => ({ month, amount, category_id });
  const goalBody = { name: 'Estudios ficticios', target_amount: '200.00', target_date: '2027-06-30' };
  async function alerts(token, budget) {
    return (await get('/notifications?limit=100', token)).data.filter(row => row.budget_id === budget.id);
  }
  async function paginate(path, token) {
    const rows = [], cursors = new Set(); let cursor;
    do {
      const page = await get(`${path}${path.includes('?') ? '&' : '?'}limit=1${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`, token);
      rows.push(...page.data); cursor = page.page.next_cursor;
      if (cursor) { check(!cursors.has(cursor) && cursors.size < 30, 'PAGINATION_LOOP'); cursors.add(cursor); }
    } while (cursor);
    check(new Set(rows.map(row => row.id)).size === rows.length, 'PAGINATION_DUPLICATES');
    return rows;
  }
  let baseline, categoryBaseline;
  async function validateFixtures() {
    for (const [table, rows] of baseline) {
      if (table === 'profiles') continue;
      same(await scope.rows(`fincontrol.${table}`), rows, 'AUTH_BASELINE_CHANGED_REFUSE_CLEANUP');
    }
    const profiles = await scope.client.query('SELECT user_id,name,timezone,currency FROM fincontrol.profiles ORDER BY user_id');
    check(profiles.rowCount === 2 && profiles.rows.every(row => owners.includes(row.user_id)
      && row.name === 'Ensayo planificación' && row.timezone === 'America/Guayaquil' && row.currency === 'USD'), 'PROFILE_CHANGED_REFUSE_CLEANUP');
    same(await scope.rows('fincontrol.categories', 'WHERE user_id IS NOT NULL'), categoryBaseline, 'CATEGORY_CHANGED_REFUSE_CLEANUP');
    for (const table of ['transactions', 'budgets', 'goals', 'goal_entries', 'notifications', 'deletion_jobs', 'password_reset_tokens']) {
      check((await scope.rows(`fincontrol.${table}`)).length === 0, 'FINANCIAL_ROWS_REMAIN_REFUSE_CLEANUP');
    }
    const operations = await scope.client.query(`SELECT user_id,operation_id,request_hash,response_status,response_body
      FROM fincontrol.idempotency_operations ORDER BY user_id,operation_id`);
    same(operations.rows, [...history.values()].sort((a, b) => a.user_id.localeCompare(b.user_id) || a.operation_id.localeCompare(b.operation_id)),
      'HISTORY_CHANGED_REFUSE_CLEANUP');
    // Todas las15 tablas cubiertas por baseline, categorías, financieros e historial.
    check(tables.length === 15, 'UNREVIEWED_TABLE_SCOPE');
  }
  try {
    requirePlanningTrialAuthorization(args, platform);
    await scope.open(); done('empty_test_identity_markers_limited_roles_exclusive');
    report.stage = 'migration'; await scope.migrate();
    await startApp();
    check((await database.pool.query(`SELECT NOT has_database_privilege(current_user,'fincontrol_dev','CONNECT')
      AND NOT pg_has_role(current_user,'fincontrol_test_migrator','MEMBER')
      AND (SELECT NOT has_table_privilege(c.oid,'INSERT,UPDATE,DELETE') FROM pg_class c
        JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname='fincontrol_migrations') AS ok`))
      .rows[0]?.ok, 'ROLE_ISOLATION_FAILED');
    done('migration_grants_app_no_dev_migrator_or_version_write');
    report.stage = 'synthetic-users';
    for (const email of emails) {
      status(await request('POST', '/auth/register', { email, password, name: 'Ensayo planificación' }), 202);
      issued.push(status(await request('POST', '/auth/login', { email, password }), 200).json().data);
      owners.push((await auth.authenticate(`Bearer ${issued.at(-1).access_token}`)).userId);
      report.synthetic_data_committed = true;
    }
    baseline = new Map();
    for (const table of ['users', 'profiles', 'preferences', 'sessions', 'access_tokens', 'refresh_tokens']) {
      baseline.set(table, await scope.rows(`fincontrol.${table}`));
    }
    const [a, b] = issued.map(pair => pair.access_token);
    const source = await create(categories, '/categories', { name: 'Origen ficticio', type: 'expense' }, a);
    const target = await create(categories, '/categories', { name: 'Destino ficticio', type: 'expense' }, a);
    const foreign = await create(categories, '/categories', { name: 'Categoría B', type: 'expense' }, b);
    // Categorías no exigen clave; sus cuerpos no pertenecen al namespace financiero.
    categoryBaseline = await scope.rows('fincontrol.categories', 'WHERE user_id IS NOT NULL');
    report.stage = 'budgets';
    const general = await create(budgets, '/budgets', budgetBody('2026-12', '100.00'), a);
    const scoped = await create(budgets, '/budgets', budgetBody('2026-12', '100.00', source.id), a);
    const targetBudget = await create(budgets, '/budgets', budgetBody('2026-12', '100.00', target.id), a);
    const zero = await create(budgets, '/budgets', budgetBody('2027-01', '0.00', source.id), a);
    const foreignBudget = await create(budgets, '/budgets', budgetBody('2026-12', '100.00'), b);
    const goal = await create(goals, '/goals', goalBody, a);
    const foreignGoal = await create(goals, '/goals', goalBody, b);
    const initialBalance = await ledger.balance(await auth.authenticate(`Bearer ${a}`));
    same(initialBalance, { income: '0.00', expense: '0.00', balance: '0.00', currency: 'USD' }, 'BUDGET_CHANGED_BALANCE');
    report.stage = 'authorization';
    for (const [method, path, payload] of [
      ['GET', '/budgets'], ['POST', '/budgets', {}], ['GET', `/budgets/${general.id}`], ['PATCH', `/budgets/${general.id}`, {}],
      ['DELETE', `/budgets/${general.id}`], ['GET', '/goals'], ['POST', '/goals', {}], ['GET', `/goals/${goal.id}`],
      ['PATCH', `/goals/${goal.id}`, {}], ['DELETE', `/goals/${goal.id}`], ['GET', `/goals/${goal.id}/entries`],
      ['POST', `/goals/${goal.id}/entries`, {}], ['GET', '/notifications'], ['PATCH', `/notifications/${randomUUID()}`, {}],
    ]) status(await request(method, path, payload, undefined, randomUUID()), 401, 'ANONYMOUS_ALLOWED');
    for (const [method, path, payload] of [
      ['GET', `/budgets/${general.id}`], ['PATCH', `/budgets/${general.id}`, { amount: '1.00' }], ['DELETE', `/budgets/${general.id}`],
      ['GET', `/goals/${goal.id}`], ['PATCH', `/goals/${goal.id}`, { name: 'Ajena' }], ['DELETE', `/goals/${goal.id}`],
      ['GET', `/goals/${goal.id}/entries`], ['POST', `/goals/${goal.id}/entries`, entry('1.00')],
      ['POST', '/budgets', budgetBody('2027-02', '1.00', source.id)],
    ]) status(await request(method, path, payload, b, randomUUID()), 404, 'CROSS_USER_ALLOWED');
    same((await get('/budgets?month=2026-12', b)).data.map(row => row.id), [foreignBudget.id], 'B_LIST_LEAK');
    same((await get('/goals', b)).data.map(row => row.id), [foreignGoal.id], 'B_GOAL_LIST_LEAK');
    for (const body of [{ ...goalBody, user_id: owners[1] }, { ...goalBody, target_amount: 1 }, { ...goalBody, target_amount: '0.00' }]) {
      check([400, 422].includes((await request('POST', '/goals', body, a, randomUUID())).statusCode), 'INVALID_GOAL_ACCEPTED');
    }
    status(await request('POST', '/budgets', budgetBody('2027-02', '1.00'), a), 400);
    done('fourteen_anonymous_operations_A_B_ownership_FK_lists_allowlist');
    report.stage = 'thresholds';
    const expense = await create(movements, '/transactions', movement(source, '79.99'), a);
    await budgetState(general, a, '79.99'); check((await alerts(a, general)).length === 0, 'EARLY_80_ALERT');
    await write('PATCH', `/transactions/${expense.id}`, { amount: '80.00' }, a);
    const firstAlert = (await alerts(a, general))[0];
    check(firstAlert?.event_type === 'threshold_80', 'MISSING_80_ALERT');
    status(await request('PATCH', `/notifications/${firstAlert.id}`, { read: true }, b), 404);
    const read = status(await request('PATCH', `/notifications/${firstAlert.id}`, { read: true }, a), 200).json().data;
    same(status(await request('PATCH', `/notifications/${firstAlert.id}`, { read: true }, a), 200).json().data, read, 'READ_DATE_CHANGED');
    await write('PATCH', `/transactions/${expense.id}`, { amount: '100.00' }, a);
    const crossed = await alerts(a, general);
    same(crossed.map(row => row.event_type).sort(), ['threshold_100', 'threshold_80'], 'MISSING_THRESHOLDS');
    await write('PATCH', `/transactions/${expense.id}`, { amount: '79.99' }, a);
    check((await alerts(a, general)).every(row => row.resolved_at !== null), 'CORRECTION_NOT_RESOLVED');
    await write('PATCH', `/transactions/${expense.id}`, { amount: '100.00' }, a);
    const recross = await alerts(a, general);
    same(recross.map(({ id, read_at, created_at }) => ({ id, read_at, created_at })),
      crossed.map(({ id, read_at, created_at }) => ({ id, read_at, created_at })), 'RECROSS_DUPLICATED_HISTORY');
    check(recross.every(row => row.resolved_at === null), 'RECROSS_NOT_REOPENED');
    await write('PATCH', `/budgets/${general.id}`, { amount: '0.00' }, a);
    check((await get(`/budgets/${general.id}`, a)).data.percentage === null, 'ZERO_PERCENT_INVALID');
    check((await alerts(a, general)).filter(row => !row.resolved_at).every(row => row.event_type === 'zero_exceeded'), 'ZERO_WRONG_EVENT');
    await write('PATCH', `/budgets/${general.id}`, { amount: '100.00' }, a);
    check((await alerts(a, general)).filter(row => !row.resolved_at).length === 2, 'POSITIVE_RESTORE_FAILED');
    done('79_99_80_100_exact_alerts_read_resolve_recross_same_identity_zero_transition');
    report.stage = 'reassignment-dates-zone';
    const collisionSnapshot = await scope.snapshot(), reassign = `/categories/${source.id}/reassign`;
    status(await request('POST', reassign, { replacement_category_id: target.id, confirm: true }, a, randomUUID()), 409);
    check(await scope.snapshot() === collisionSnapshot, 'REASSIGN_COLLISION_CHANGED_SNAPSHOT');
    await write('DELETE', `/budgets/${targetBudget.id}`, undefined, a, 204); budgets.delete(targetBudget.id);
    const reassignKey = randomUUID();
    await write('POST', reassign, { replacement_category_id: target.id, confirm: true }, a, 204, reassignKey);
    categories.delete(source.id);
    const moved = (await get(`/budgets/${scoped.id}`, a)).data;
    check(moved.category_id === target.id && moved.spent === '100.00', 'REASSIGN_BUDGET_CHANGED');
    await write('PATCH', `/transactions/${expense.id}`, { occurred_at: '2027-01-15T00:00:00-05:00' }, a);
    await budgetState(general, a, '0.00'); await budgetState(zero, a, '100.00');
    check((await alerts(a, zero)).length === 1 && (await alerts(a, zero))[0].event_type === 'zero_exceeded', 'ZERO_FIRST_SPEND_NOT_UNIQUE');
    await write('PATCH', `/transactions/${expense.id}`, { occurred_at: at }, a);
    check((await alerts(a, zero))[0].resolved_at !== null, 'ZERO_CORRECTION_NOT_RESOLVED');
    const march = await create(budgets, '/budgets', budgetBody('2027-03', '100.00'), a);
    const edge = await create(movements, '/transactions', movement(target, '100.00', '2027-03-01T04:59:59.999999Z'), a);
    await budgetState(march, a, '0.00');
    const bSnapshot = await scope.client.query('SELECT row_to_json(t)::text AS row FROM fincontrol.profiles t WHERE user_id=$1', [owners[1]]);
    status(await request('PATCH', '/me', { timezone: 'UTC' }, a), 200);
    await budgetState(march, a, '100.00'); check((await alerts(a, march)).length === 2, 'ZONE_NOT_RECONCILED');
    status(await request('PATCH', '/me', { timezone: 'America/Guayaquil' }, a), 200);
    await budgetState(march, a, '0.00'); check((await alerts(a, march)).every(row => row.resolved_at), 'ZONE_RESTORE_FAILED');
    same((await scope.client.query('SELECT row_to_json(t)::text AS row FROM fincontrol.profiles t WHERE user_id=$1', [owners[1]])).rows,
      bSnapshot.rows, 'ZONE_CHANGED_B');
    done('reassign_collision_snapshot_atomic_move_zero_periods_civil_microseconds_timezone');
    report.stage = 'concurrency';
    const concurrentBudgetBody = budgetBody('2027-02', '100.00'), unique = await Promise.all(Array.from({ length: 4 }, () =>
      request('POST', '/budgets', concurrentBudgetBody, a, randomUUID())));
    same(unique.map(row => row.statusCode).sort(), [201, 409, 409, 409], 'CONCURRENT_BUDGET_DUPLICATE');
    budgets.set(unique.find(row => row.statusCode === 201).json().data.id, a);
    const contributionPath = `/goals/${goal.id}/entries`, sameKey = randomUUID();
    const contributions = await Promise.all(Array.from({ length: 4 }, () => request('POST', contributionPath, entry('50.00'), a, sameKey)));
    check(contributions.every(row => row.statusCode === 201 && row.body === contributions[0].body), 'ENTRY_CONCURRENT_REPLAY_FAILED');
    const original = contributions[0].json();
    check(original.data.accumulated === '50.00', 'ENTRY_DUPLICATED');
    await write('POST', contributionPath, entry('200.00'), a, 201);
    check((await get(`/goals/${goal.id}`, a)).data.percentage === '125.00', 'OVERCONTRIBUTION_REJECTED');
    const beforeVirtual = await ledger.balance(await auth.authenticate(`Bearer ${a}`));
    const withdrawals = await Promise.all(Array.from({ length: 2 }, () => request('POST', contributionPath, entry('200.00', 'withdrawal'), a, randomUUID())));
    same(withdrawals.map(row => row.statusCode).sort(), [201, 409], 'CONCURRENT_WITHDRAWAL_OVERDREW');
    check((await get(`/goals/${goal.id}`, a)).data.accumulated === '50.00', 'WITHDRAWAL_TOTAL_INVALID');
    await write('POST', contributionPath, entry('20.00', 'withdrawal'), a, 201);
    check((await get(`/goals/${goal.id}`, a)).data.accumulated === '30.00', 'WITHDRAWAL_NOT_EXACT');
    const rejectedSnapshot = await scope.snapshot();
    status(await request('POST', contributionPath, entry('30.01', 'withdrawal'), a, randomUUID()), 409);
    check(await scope.snapshot() === rejectedSnapshot, 'REJECTED_WITHDRAWAL_MUTATED');
    same(await ledger.balance(await auth.authenticate(`Bearer ${a}`)), beforeVirtual, 'GOALS_CHANGED_FINANCIAL_BALANCE');
    await write('PATCH', `/goals/${goal.id}`, { status: 'archived' }, a);
    for (const type of ['contribution', 'withdrawal']) {
      const response = status(await request('POST', contributionPath, entry('1.00', type), a, randomUUID()), 409);
      check(response.json().error.code === 'GOAL_ARCHIVED', 'ARCHIVED_ENTRY_ACCEPTED');
    }
    same((await write('POST', contributionPath, entry('50.00'), a, 201, sameKey)).json(), original, 'ARCHIVED_REPLAY_CHANGED');
    await write('PATCH', `/goals/${goal.id}`, { status: 'active' }, a);
    await write('POST', contributionPath, entry('30.00', 'withdrawal'), a, 201);
    done('concurrent_budget_uniqueness_entry_replay_125percent_withdrawal_atomic_archive_no_balance_effect');
    report.stage = 'rollback';
    const beforeFailure = await scope.snapshot();
    let injected = false;
    const failingPool = { connect: async () => {
      const client = await database.pool.connect();
      return { query: async (text, params) => {
        const result = await client.query(text, params);
        if (text.startsWith('INSERT INTO fincontrol.idempotency_operations')) { injected = true; throw Error('SYNTHETIC_BEFORE_COMMIT_FAILURE'); }
        return result;
      }, release: destroy => client.release(destroy) };
    } };
    const failureInput = movement(target, '0.01');
    try {
      await new PostgresLedgerRepository(failingPool).writeMovement(await auth.authenticate(`Bearer ${a}`), randomUUID(), 'f'.repeat(64),
        { method: 'POST', input: failureInput });
      throw Error('FAILURE_NOT_INJECTED');
    } catch (error) { check(error.message === 'SYNTHETIC_BEFORE_COMMIT_FAILURE' && injected, 'WRONG_INJECTED_FAILURE'); }
    check(await scope.snapshot() === beforeFailure, 'REAL_TRANSACTION_ROLLBACK_FAILED');
    done('real_sql_movement_alert_history_rollback_after_injected_failure_before_commit');
    report.stage = 'pagination-persistence';
    for (const [path, expected] of [
      ['/budgets?month=2026-12', [general.id, scoped.id]], ['/goals', [goal.id]],
    ]) same((await paginate(path, a)).map(row => row.id).sort(), expected.sort(), 'PAGINATION_LOST_ROWS');
    const entryIds = (await get(contributionPath, a)).data.map(row => row.id);
    same((await paginate(contributionPath, a)).map(row => row.id), entryIds, 'ENTRY_PAGINATION_LOST_ROWS');
    const notificationIds = (await get('/notifications?limit=100', a)).data.map(row => row.id);
    same((await paginate('/notifications', a)).map(row => row.id), notificationIds, 'NOTIFICATION_PAGINATION_LOST_ROWS');
    const page = await get('/budgets?month=2026-12&limit=1', a);
    for (const [token, month] of [[b, '2026-12'], [a, '2027-01']]) {
      status(await request('GET', `/budgets?month=${month}&limit=1&cursor=${encodeURIComponent(page.page.next_cursor)}`, undefined, token), 400);
    }
    await stopApp(); await startApp();
    same((await write('POST', contributionPath, entry('50.00'), a, 201, sameKey)).json(), original, 'NEW_INSTANCE_REPLAY_CHANGED');
    status(await request('POST', '/goals', goalBody, a, sameKey), 409);
    await write('POST', reassign, { replacement_category_id: target.id, confirm: true }, a, 204, reassignKey);
    done('pagination_scoped_cursors_new_instances_shared_namespace_original_replay');
    report.stage = 'financial-cleanup-via-api';
    await write('DELETE', `/goals/${goal.id}`, undefined, a, 204); goals.delete(goal.id);
    same((await write('POST', contributionPath, entry('50.00'), a, 201, sameKey)).json(), original, 'DELETED_GOAL_REPLAY_RECREATED');
    for (const [resource, store] of [['goals', goals], ['budgets', budgets], ['transactions', movements]]) {
      for (const [resourceId, token] of store) await write('DELETE', `/${resource}/${resourceId}`, undefined, token, 204);
      store.clear();
    }
    same(await ledger.balance(await auth.authenticate(`Bearer ${a}`)), initialBalance, 'FINAL_BALANCE_NOT_ZERO');
    // Origen se eliminó por reasignación; ninguna otra categoría cambió.
    categoryBaseline = categoryBaseline.filter(text => JSON.parse(text).id !== source.id);
    check(!logs.some(line => issued.some(pair => line.includes(pair.access_token) || line.includes(pair.refresh_token))
      || emails.some(email => line.includes(email)) || line.includes(password)), 'LOG_SECRET_FOUND');
    report.successful_idempotent_operations = history.size;
    await stopApp();
    await validateFixtures();
    done('exact_auth_category_history_fixtures_financial_empty_logs_verified');
    report.stage = 'authorized-own-cleanup';
    await scope.removeOwn(validateFixtures);
    done('own_objects_removed_after_locked_snapshot_final_test_empty');
    report.stage = 'completed'; report.status = 'EN_REVISION';
  } catch (error) {
    report.status = 'BLOQUEADA';
    report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'PHASE08_PLANNING_CHECK_FAILED';
    if (/^[0-9A-Z]{5}$/.test(error?.code ?? '')) report.sqlstate = error.code;
    process.exitCode = 1;
  } finally {
    if (app) await app.close().catch(() => { report.app_close_failed = true; });
    else if (database) await database.close().catch(() => { report.app_close_failed = true; });
    await scope.close();
    report.checked_at = new Date().toISOString();
    const name = `phase-08-planning-database-${id}.json`;
    writeFileSync(new URL(`../../docs/test-results/${name}`, import.meta.url), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    console.log(`Planning: ${report.status}; etapa: ${report.stage}; checks: ${report.checks.length}; informe: ${name}.`);
  }
  return report;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await runPlanningTrial();
