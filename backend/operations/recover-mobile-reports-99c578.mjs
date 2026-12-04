// DEC-070: recuperación exclusiva del ensayo fallido99c578, no utilidad genérica.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { ReportsTrialScope, tables, check, same, digest } from './reports-trial-scope.mjs';
import { operationFingerprint } from '../dist/modules/ledger/operation-fingerprint.js';

const root = new URL('../../', import.meta.url);
export const failedId = '99c578d9-e30b-4f39-8720-5c83054733f6';
const failedHash = '24146eccde6e860ce8914e26bc7efd6d022b10d7b5ab829b9433328d69630d4f';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const counts = { users: 2, profiles: 2, preferences: 2, sessions: 3, access_tokens: 3, refresh_tokens: 3,
  categories: 10, transactions: 4, idempotency_operations: 4 };
export function require99c578Recovery(args, platform) {
  check(platform === 'win32' && args.length === 1 && args[0] === '--confirm-own-99c578-reports-recovery',
    'EXPLICIT_99C578_RECOVERY_REQUIRED');
}
export function verify99c578Report(bytes) {
  check(digest(bytes) === failedHash, 'ORIGINAL_REPORT_HASH_MISMATCH');
  const failed = JSON.parse(bytes);
  check(failed.id === failedId && failed.status === 'BLOQUEADA' && failed.stage === 'android'
    && failed.database === 'fincontrol_test' && failed.migration_committed && !failed.own_objects_removed
    && failed.failure_code === 'PHYSICAL_REPORTS_TEST_FAILED' && failed.phone_real_login_verified
    && failed.android_diagnostic.length === 1 && failed.android_diagnostic[0] === 'REPORTS_NATIVE_CSV_NOT_CREATED'
    && failed.api_closed && failed.reverse_removed && failed.private_synthetic_fixtures_removed,
  'FAILED_REPORT_MISMATCH');
  return failed;
}
/** Valida datos ficticios exactos, no adopta un snapshot arbitrario como autorización. */
export function verify99c578Fixtures(state, checkedAt) {
  for (const table of tables)
    check(Array.isArray(state[table]) && state[table].length === (counts[table] ?? 0), 'UNEXPECTED_COUNTS_REFUSE_RECOVERY');
  const users = [...state.users].sort((a, b) => a.email_normalized.localeCompare(b.email_normalized));
  same(users.map(row => row.email_normalized),
    ['a', 'b'].map(letter => `mobile-reports-${letter}-${failedId}@example.test`), 'UNEXPECTED_USERS_REFUSE_RECOVERY');
  check(users.every(row => uuid.test(row.id) && row.status === 'active')
    && users[0].id !== users[1].id, 'UNEXPECTED_USER_ID_OR_STATUS');
  const owners = users.map(row => row.id), end = Date.parse(checkedAt);
  check(Number.isFinite(end), 'INVALID_FAILED_CHECK_TIME');
  for (const table of tables) {
    for (const row of state[table]) {
      if (table === 'categories') { check(row.user_id === null, 'FOREIGN_CATEGORY_REFUSE_RECOVERY'); continue; }
      if (table !== 'users') check(owners.includes(row.user_id), 'FOREIGN_OWNER_REFUSE_RECOVERY');
      const created = Date.parse(row.created_at);
      check(Number.isFinite(created) && created <= end && created >= end - 120000,
        'FOREIGN_CREATION_TIME_REFUSE_RECOVERY');
      if ('updated_at' in row) check(row.updated_at === row.created_at, 'MODIFIED_ROW_REFUSE_RECOVERY');
    }
  }
  for (const user of owners) {
    const profile = state.profiles.filter(row => row.user_id === user);
    const prefs = state.preferences.filter(row => row.user_id === user);
    check(profile.length === 1 && profile[0].name === 'Ensayo reportes HTTPS'
      && profile[0].timezone === 'America/Guayaquil' && profile[0].currency === 'USD', 'UNEXPECTED_PROFILE');
    check(prefs.length === 1 && prefs[0].notification_enabled === true
      && prefs[0].ai_consent === false && prefs[0].receipt_consent === false, 'UNEXPECTED_PREFERENCES');
  }
  const sessions = state.sessions;
  check(sessions.filter(row => row.user_id === owners[0]).length === 2
    && sessions.filter(row => row.user_id === owners[1]).length === 1
    && new Set(sessions.map(row => row.id)).size === 3, 'UNEXPECTED_SESSIONS');
  check(sessions.every(row => uuid.test(row.id) && row.revoked_at === null && row.reauthenticated_at === null),
    'UNEXPECTED_SESSION_STATE');
  const tokenHashes = new Set();
  for (const table of ['access_tokens', 'refresh_tokens']) {
    for (const session of sessions) {
      const tokens = state[table].filter(row => row.session_id === session.id && row.user_id === session.user_id);
      check(tokens.length === 1 && /^[0-9a-f]{64}$/.test(tokens[0].token_hash)
        && !tokenHashes.has(tokens[0].token_hash)
        && Date.parse(tokens[0].expires_at) > Date.parse(tokens[0].created_at)
        && Date.parse(tokens[0].expires_at) <= Date.parse(session.absolute_expires_at)
        && (table !== 'refresh_tokens' || tokens[0].used_at === null), 'UNEXPECTED_TOKENS');
      tokenHashes.add(tokens[0].token_hash);
    }
  }
  const category = (name, type) => {
    const matches = state.categories.filter(row => row.name === name && row.type === type);
    check(matches.length === 1 && uuid.test(matches[0].id), 'EXPECTED_CATEGORY_MISSING');
    return matches[0].id;
  };
  const income = category('Trabajo', 'income'), expense = category('Educación', 'expense');
  const expected = [
    [owners[0], income, 'income', '50.00', '2026-11-01T15:00:00.123456Z', 'Histórico ficticio'],
    [owners[0], income, 'income', '100.10', '2026-12-01T15:00:00.123456Z', 'Ingreso ficticio'],
    [owners[0], expense, 'expense', '20.05', '2026-12-02T15:00:00.123456Z', '=1+1, "ficticio"\r\nEducación 🌿'],
    [owners[1], income, 'income', '999.00', '2026-12-01T15:00:00.123456Z', 'Exclusivo usuario B ficticio'],
  ];
  const actual = state.transactions.map(row => [row.user_id, row.category_id, row.type, row.amount, row.occurred_at, row.description]);
  same(actual.map(JSON.stringify).sort(), expected.map(JSON.stringify).sort(), 'UNEXPECTED_MOVEMENTS_REFUSE_RECOVERY');
  check(state.transactions.every(row => uuid.test(row.id) && row.category_owner_scope === '00000000-0000-0000-0000-000000000000')
    && new Set(state.transactions.map(row => row.id)).size === 4, 'UNEXPECTED_MOVEMENT_IDS_OR_SCOPE');
  const historyIds = new Set(), operationIds = new Set();
  for (const saved of state.idempotency_operations) {
    const row = state.transactions.find(item => item.id === saved.response_body?.data?.id && item.user_id === saved.user_id);
    check(row && saved.response_status === 201 && uuid.test(saved.operation_id)
      && !historyIds.has(row.id) && !operationIds.has(saved.operation_id), 'UNEXPECTED_HISTORY_REFUSE_RECOVERY');
    const input = { category_id: row.category_id, type: row.type, amount: row.amount,
      occurred_at: row.occurred_at, description: row.description };
    check(saved.request_hash === operationFingerprint('POST', '/v1/transactions', input), 'UNEXPECTED_REQUEST_HASH');
    same(saved.response_body, { data: { id: row.id, ...input, created_at: row.created_at, updated_at: row.updated_at } },
      'UNEXPECTED_HISTORY_BODY');
    historyIds.add(row.id); operationIds.add(saved.operation_id);
  }
}
async function loadFixtures(scope) {
  const state = {};
  for (const table of tables) state[table] = (await scope.rows(`fincontrol.${table}`)).map(row => JSON.parse(row));
  // Montos como texto y microsegundos exactos, sin cálculos/conversión float.
  state.transactions = (await scope.client.query(`SELECT id,user_id,category_id,category_owner_scope,type,amount::text,
    to_char(occurred_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS occurred_at,description,
    to_char(created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at,
    to_char(updated_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at
    FROM fincontrol.transactions ORDER BY id LIMIT 101`)).rows;
  return state;
}
export async function recover99c578(args = process.argv.slice(2), platform = process.platform) {
  const report = { status: 'EN_PROGRESO', failed_run: failedId, database: 'fincontrol_test', decision: 'DEC-070',
    development_accessed: false, owner_account_modified: false, own_objects_removed: false, failure_preserves_state: true };
  const scope = new ReportsTrialScope(report);
  try {
    require99c578Recovery(args, platform);
    const failed = verify99c578Report(readFileSync(new URL(`docs/test-results/phase-09-mobile-reports-network-${failedId}.json`, root)));
    await scope.connect(); await scope.exclusive();
    scope.initialInventory = failed.initial_inventory_hash;
    check(await scope.inventory() === scope.initialInventory, 'FAILED_SCHEMA_HASH_MISMATCH');
    scope.seeds = await scope.rows('fincontrol.categories', 'WHERE user_id IS NULL');
    check(digest(JSON.stringify(scope.seeds)) === failed.initial_seed_hash, 'FAILED_SEED_HASH_MISMATCH');
    async function validate() { verify99c578Fixtures(await loadFixtures(scope), failed.checked_at); }
    await validate();
    report.validated_fixture_hash = await scope.snapshot();
    await scope.removeOwn(async () => {
      check(await scope.snapshot() === report.validated_fixture_hash, 'VALIDATED_STATE_CHANGED_REFUSE_RECOVERY');
      await validate();
    });
    report.status = 'EN_REVISION';
  } catch (error) {
    report.status = 'BLOQUEADA';
    report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'REPORTS_RECOVERY_FAILED';
    process.exitCode = 1;
  } finally {
    await scope.close();
    const name = `phase-09-mobile-reports-recovery-${randomUUID()}.json`;
    writeFileSync(new URL(`docs/test-results/${name}`, root), JSON.stringify({ ...report, checked_at: new Date().toISOString() }, null, 2) + '\n', { flag: 'wx' });
    console.log(`Recuperación99c578: ${report.status}; informe ${name}. Sin reintento automático.`);
  }
  return report;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await recover99c578();
