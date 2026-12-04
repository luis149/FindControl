// Autorización DEC047, exclusiva del intento 5435fa39. No recuperación genérica.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { MobileLedgerScope, trialTables, check, same, digest } from './mobile-ledger-scope.mjs';

const root = new URL('../../', import.meta.url), failedId = '5435fa39-8f22-4190-af62-bb807e6dda0c';
export function require5435Recovery(args, platform) {
  check(platform === 'win32' && args.length === 1 && args[0] === '--confirm-own-5435-mobile-recovery', 'EXPLICIT_5435_RECOVERY_REQUIRED');
}
export async function recover5435(args = process.argv.slice(2), platform = process.platform) {
  const report = { status: 'EN_PROGRESO', failed_run: failedId, database: 'fincontrol_test', decision: 'DEC-047',
    development_accessed: false, owner_account_modified: false, own_objects_removed: false, failure_preserves_state: true };
  const scope = new MobileLedgerScope(report);
  try {
    require5435Recovery(args, platform);
    const failed = JSON.parse(readFileSync(new URL(`docs/test-results/phase-07-mobile-network-${failedId}.json`, root), 'utf8'));
    check(failed.status === 'BLOQUEADA' && failed.stage === 'android-financial-ui' && failed.database === 'fincontrol_test'
      && failed.migration_committed && failed.synthetic_users_committed && !failed.own_objects_removed
      && failed.real_response_destroyed_after_commit && failed.failure_code === 'PHYSICAL_FINANCIAL_TEST_FAILED'
      && failed.android_diagnostic.includes('LEDGER_NET_EXPECTATION_lost_response')
      && /^[0-9a-f]{64}$/.test(failed.initial_inventory_hash) && /^[0-9a-f]{64}$/.test(failed.initial_seed_hash),
    'FAILED_REPORT_MISMATCH');
    await scope.connect(); await scope.exclusive();
    scope.initialInventory = failed.initial_inventory_hash;
    check(await scope.inventory() === scope.initialInventory, 'FAILED_SCHEMA_HASH_MISMATCH');
    scope.seeds = await scope.rows('fincontrol.categories', 'WHERE user_id IS NULL');
    check(digest(JSON.stringify(scope.seeds)) === failed.initial_seed_hash, 'FAILED_SEED_HASH_MISMATCH');
    async function validate() {
      const expected = { users: 2, profiles: 2, preferences: 2, sessions: 3, access_tokens: 3, refresh_tokens: 3,
        categories: 10, transactions: 3, idempotency_operations: 3 };
      for (const table of trialTables) {
        check((await scope.client.query(`SELECT count(*)::int AS n FROM fincontrol.${table}`)).rows[0]?.n === (expected[table] ?? 0),
          'UNEXPECTED_COUNTS_REFUSE_RECOVERY');
      }
      const users = (await scope.client.query('SELECT id,email_normalized,status FROM fincontrol.users ORDER BY email_normalized')).rows;
      same(users.map(row => row.email_normalized), [`network-a-${failedId}@example.test`, `network-b-${failedId}@example.test`],
        'UNEXPECTED_USERS_REFUSE_RECOVERY');
      check(users.every(row => row.status === 'active'), 'UNEXPECTED_USER_STATUS');
      const owners = users.map(row => row.id);
      for (const table of ['profiles', 'preferences', 'sessions', 'access_tokens', 'refresh_tokens', 'transactions', 'idempotency_operations']) {
        check((await scope.client.query(`SELECT count(*)=0 AS ok FROM fincontrol.${table} WHERE user_id<>ALL($1::uuid[])`,
          [owners])).rows[0]?.ok, 'UNEXPECTED_OWNER_REFUSE_RECOVERY');
      }
      const rows = (await scope.client.query(`SELECT id,user_id,type,amount::text,description,
        to_char(occurred_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS occurred_at
        FROM fincontrol.transactions ORDER BY description`)).rows;
      same(rows.map(row => [row.user_id, row.type, row.amount, row.description, row.occurred_at]), [
        [owners[0], 'expense', '20.05', 'Comida ensayo real', '2026-11-26T14:30:00.000000Z'],
        [owners[1], 'expense', '7.00', 'Gasto privado ensayo B', '2026-11-26T14:30:00.000000Z'],
        [owners[0], 'income', '100.10', 'Ingreso ensayo real', '2026-11-26T14:30:00.000000Z'],
      ], 'UNEXPECTED_FINANCIAL_FIXTURE_REFUSE_RECOVERY');
      const history = (await scope.client.query('SELECT user_id,request_hash,response_status,response_body FROM fincontrol.idempotency_operations')).rows;
      check(history.every(saved => saved.response_status === 201 && /^[0-9a-f]{64}$/.test(saved.request_hash)
        && rows.some(row => row.id === saved.response_body?.data?.id && row.user_id === saved.user_id
          && row.amount === saved.response_body.data.amount && row.description === saved.response_body.data.description)),
      'UNEXPECTED_HISTORY_REFUSE_RECOVERY');
      const profiles = (await scope.client.query('SELECT name,timezone,currency FROM fincontrol.profiles ORDER BY name')).rows;
      same(profiles, [{ name: 'Ensayo red A', timezone: 'America/Guayaquil', currency: 'USD' },
        { name: 'Ensayo red B', timezone: 'America/Guayaquil', currency: 'USD' }], 'UNEXPECTED_PROFILES');
    }
    await scope.removeOwn(validate);
    report.status = 'EN_REVISION';
  } catch (error) {
    report.status = 'BLOQUEADA';
    report.failure_code = /^[A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'MOBILE_RECOVERY_FAILED';
    process.exitCode = 1;
  } finally {
    await scope.close();
    const name = `phase-07-mobile-network-recovery-${randomUUID()}.json`;
    writeFileSync(new URL(`docs/test-results/${name}`, root), JSON.stringify({ ...report, checked_at: new Date().toISOString() }, null, 2) + '\n', { flag: 'wx' });
    console.log(`Recuperación 5435fa39: ${report.status}; informe: ${name}. Sin reintento automático.`);
  }
  return report;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await recover5435();
