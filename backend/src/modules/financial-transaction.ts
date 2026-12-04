import type pg from 'pg';
import { withTransaction } from '../shared/database.js';
import { ApiError } from '../shared/errors.js';
import { unauthenticated } from '../auth/service.js';
import type { AuthIdentity } from '../auth/repository.js';

/** Orden de bloqueo compartido por todas las escrituras financieras. */
export async function withOwnedTransaction<T>(pool: pg.Pool, identity: AuthIdentity, write: boolean,
  action: (client: pg.PoolClient, zone: string) => Promise<T>): Promise<T> {
  return withTransaction(pool, async client => {
    const user = await client.query(`SELECT id FROM fincontrol.users WHERE id=$1 AND status='active'
      ${write ? 'FOR UPDATE' : 'FOR SHARE'}`, [identity.userId]);
    if (user.rowCount !== 1) throw unauthenticated();
    const session = await client.query(`SELECT id FROM fincontrol.sessions
      WHERE id=$1 AND user_id=$2 AND revoked_at IS NULL AND absolute_expires_at > clock_timestamp()
      ${write ? 'FOR UPDATE' : 'FOR SHARE'}`, [identity.sessionId, identity.userId]);
    if (session.rowCount !== 1) throw unauthenticated();
    const profile = await client.query<{ timezone: string }>('SELECT timezone FROM fincontrol.profiles WHERE user_id=$1', [identity.userId]);
    if (!profile.rows[0]) throw unauthenticated();
    return action(client, profile.rows[0].timezone);
  });
}
export interface FinancialResult<T> { status: 200 | 201 | 204; body: { data: T } | null }
export async function replayResult<T>(client: pg.PoolClient, owner: string, key: string, hash: string): Promise<FinancialResult<T> | undefined> {
  const previous = await client.query<{ request_hash: string; response_status: FinancialResult<T>['status']; response_body: FinancialResult<T>['body'] }>(
    `SELECT request_hash,response_status,response_body FROM fincontrol.idempotency_operations
     WHERE user_id=$1 AND operation_id=$2`, [owner, key]);
  const saved = previous.rows[0];
  if (!saved) return undefined;
  if (saved.request_hash !== hash) throw new ApiError(409, 'IDEMPOTENCY_CONFLICT', 'La clave corresponde a otra operación.');
  return { status: saved.response_status, body: saved.response_body };
}
export async function saveResult<T>(client: pg.PoolClient, owner: string, key: string, hash: string, result: FinancialResult<T>): Promise<void> {
  await client.query(`INSERT INTO fincontrol.idempotency_operations(user_id,operation_id,request_hash,response_status,response_body)
    VALUES($1,$2,$3,$4,$5::jsonb)`, [owner, key, hash, result.status, JSON.stringify(result.body)]);
}
