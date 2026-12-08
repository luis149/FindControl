// DEC-095: recuperación única del fallo conocido, nunca destino arbitrario.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ReportsTrialScope, tables, check, same, digest } from './reports-trial-scope.mjs';

export const receiptRecoveryId = 'a6c5b2a2-1201-486e-b6d4-a440b01340b0';
const expectedSnapshot = '76f508a852e6695a92ab2fc7708ac131a79cda49cdb0a10ba1d77dd1e75addc0';
const expectedInventory = '51864d32145f0b2505c329d99b689eae279f235c8cb9f7c97c2e60cc642dd92e';
const expectedSeeds = 'd86ea4490f0139aa226f56548822c5dee3b0accab813142f2a042b3bcd096414';
export function requireReceiptRecoveryAuthorization(args, platform) {
  check(platform === 'win32' && args.length === 1
    && args[0] === '--confirm-recover-receipt-a6c5b2a2-own-test-cleanup', 'EXPLICIT_RECEIPT_RECOVERY_REQUIRED');
}
export function validateReceiptRecoveryRows(rows) {
  const emails = ['a', 'b'].map(letter => `receipt-https-${letter}-${receiptRecoveryId}@example.test`);
  same(rows.users.map(row => row.email_normalized).sort(), emails, 'FOREIGN_USERS_REFUSE_RECOVERY');
  const ids = rows.users.map(row => row.id);
  check(new Set(ids).size === 2 && rows.users.every(row => row.status === 'active'), 'INVALID_USERS_REFUSE_RECOVERY');
  const counts = { users: 2, profiles: 2, preferences: 2, sessions: 2,
    access_tokens: 2, refresh_tokens: 2, categories: 10 };
  for (const table of tables) {
    check(rows[table]?.length === (counts[table] ?? 0), 'UNEXPECTED_ROWS_REFUSE_RECOVERY');
    if (table !== 'users') check(rows[table].every(row => ids.includes(row.user_id)
      || table === 'categories' && row.user_id === null), 'FOREIGN_OWNER_REFUSE_RECOVERY');
  }
  // Solo el snapshot autorizado contiene estas dos sesiones sin revocar.
  check(rows.sessions.every(row => row.revoked_at === null), 'CHANGED_SESSIONS_REFUSE_RECOVERY');
}
export async function recoverReceipt(args = process.argv.slice(2), platform = process.platform) {
  requireReceiptRecoveryAuthorization(args, platform);
  const id = randomUUID();
  const report = { id, decision: 'DEC-095', recoveredTrial: receiptRecoveryId, status: 'running',
    database: 'fincontrol_test', developmentAccessed: false, migration_committed: false,
    own_objects_removed: false, failurePreservesState: true };
  const scope = new ReportsTrialScope(report);
  try {
    const original = JSON.parse(readFileSync(new URL(`../../docs/test-results/phase-10-receipt-https-${receiptRecoveryId}.json`, import.meta.url), 'utf8'));
    const diagnostic = JSON.parse(readFileSync(new URL(`../../docs/test-results/phase-10-receipt-https-${receiptRecoveryId}-diagnostic.json`, import.meta.url), 'utf8'));
    check(original.id === receiptRecoveryId && original.status === 'failed'
      && original.migration_committed === true && original.own_objects_removed === false
      && original.initial_inventory_hash === expectedInventory && original.initial_seed_hash === expectedSeeds,
    'INVALID_ORIGINAL_REPORT');
    check(diagnostic.id === receiptRecoveryId && diagnostic.status === 'completed'
      && diagnostic.readOnly === true && diagnostic.changesApplied === false
      && diagnostic.snapshotHash === expectedSnapshot && diagnostic.originalInventoryAndSeedsMatch === true
      && diagnostic.syntheticUsersAndOwnersMatch === true, 'INVALID_DIAGNOSTIC_REPORT');
    // connect NO migra/limpia: valida identidad/roles/hash y adquiere lock.
    await scope.connect(); await scope.exclusive();
    scope.initialInventory = expectedInventory;
    scope.seeds = await scope.rows('fincontrol.categories', 'WHERE user_id IS NULL');
    check(digest(JSON.stringify(scope.seeds)) === expectedSeeds, 'SEEDS_CHANGED_REFUSE_RECOVERY');
    const validate = async () => {
      check(await scope.snapshot() === expectedSnapshot && await scope.inventory() === expectedInventory,
        'SNAPSHOT_OR_INVENTORY_CHANGED_REFUSE_RECOVERY');
      const rows = {};
      for (const table of tables) rows[table] = (await scope.rows(`fincontrol.${table}`)).map(text => JSON.parse(text));
      validateReceiptRecoveryRows(rows);
    };
    await validate();
    await scope.removeOwn(validate); // Revalida bajo locks/propiedad antes de DROP.
    report.status = 'completed';
  } catch {
    report.status = 'failed'; report.failure = 'RECEIPT_RECOVERY_REFUSED_OR_FAILED';
    process.exitCode = 1; // No adoptar snapshot nuevo ni repetir escritura incierta.
  } finally {
    await scope.close();
    writeFileSync(new URL(`../../docs/test-results/phase-10-receipt-recovery-${id}.json`, import.meta.url),
      JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    console.log(JSON.stringify({ id, status: report.status, ownObjectsRemoved: report.own_objects_removed,
      finalTestEmpty: report.final_test_empty_verified === true }));
  }
  return report;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await recoverReceipt();
