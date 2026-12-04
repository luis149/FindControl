import type pg from 'pg';
import { withOwnedTransaction, replayResult, saveResult } from '../financial-transaction.js';
import { reconcileBudgetAlerts } from '../planning/alerts.js';
import { ApiError } from '../../shared/errors.js';
import type { AuthIdentity } from '../../auth/repository.js';
import type { Category, CategoryFilter, LedgerBalance, LedgerRepository, Movement, MovementFilter, Page, WriteResult } from './contracts.js';
import type { MovementType, NewMovement } from './values.js';
import { pageCursor, readCursor } from './pagination.js';

const categoryColumns = 'id, name, type, active, user_id IS NULL AS is_global';
const movementColumns = `id, type, amount::text AS amount, category_id,
  to_char(occurred_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS occurred_at,
  description,
  to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at,
  to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at`;
function missing(): never { throw new ApiError(404, 'NOT_FOUND', 'Recurso no disponible.'); }
function conflict(code: string): never { throw new ApiError(409, code, 'No se pudo completar la operación por el estado del recurso.'); }
function invalid(): never { throw new ApiError(422, 'VALIDATION_ERROR', 'Revisa los campos indicados.'); }
function translate(error: unknown): never {
  if (error instanceof ApiError) throw error;
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
  if (code === '23505') conflict('DUPLICATE_RESOURCE');
  if (code === '23503') conflict('CATEGORY_IN_USE');
  throw error; // Handler global no revela SQL ni valores.
}
export class PostgresLedgerRepository implements LedgerRepository {
  constructor(private readonly pool: pg.Pool) {}
  private async owned<T>(identity: AuthIdentity, write: boolean, action: (client: pg.PoolClient, zone: string) => Promise<T>): Promise<T> {
    try {
      return await withOwnedTransaction(this.pool, identity, write, action);
    } catch (error) { return translate(error); }
  }
  async categories(identity: AuthIdentity, filter: CategoryFilter): Promise<Page<Category>> {
    return this.owned(identity, false, async client => {
      const scope = `categories:${identity.userId}`;
      const cursor = readCursor(filter.cursor, scope, filter);
      const result = await client.query<Category>(`SELECT ${categoryColumns} FROM fincontrol.categories
        WHERE (user_id IS NULL OR user_id=$1) AND ($2::text IS NULL OR type=$2)
          AND ($3::boolean IS NULL OR active=$3) AND ($4::uuid IS NULL OR id>$4)
        ORDER BY id ASC LIMIT $5`, [identity.userId, filter.type ?? null, filter.active ?? null, cursor?.id ?? null, filter.limit + 1]);
      const data = result.rows.slice(0, filter.limit);
      return { data, page: { next_cursor: result.rows.length > filter.limit
        ? pageCursor(scope, filter, { id: data.at(-1)!.id }) : null } };
    });
  }
  async createCategory(identity: AuthIdentity, input: { name: string; type: MovementType }): Promise<Category> {
    return this.owned(identity, true, async client => {
      const result = await client.query<Category>(`INSERT INTO fincontrol.categories(user_id,name,type)
        VALUES($1,$2,$3) RETURNING ${categoryColumns}`, [identity.userId, input.name, input.type]);
      return result.rows[0]!;
    });
  }
  private async ownCategory(client: pg.PoolClient, owner: string, id: string): Promise<Category> {
    const result = await client.query<Category>(`SELECT ${categoryColumns} FROM fincontrol.categories
      WHERE id=$1 AND (user_id=$2 OR user_id IS NULL) FOR UPDATE`, [id, owner]);
    const category = result.rows[0];
    if (!category) missing();
    if (category.is_global) throw new ApiError(403, 'READ_ONLY_RESOURCE', 'El recurso es de solo lectura.');
    return category;
  }
  async updateCategory(identity: AuthIdentity, id: string, patch: { name?: string; active?: boolean }): Promise<Category> {
    return this.owned(identity, true, async client => {
      await this.ownCategory(client, identity.userId, id);
      const result = await client.query<Category>(`UPDATE fincontrol.categories
        SET name=coalesce($3,name),active=coalesce($4,active),updated_at=clock_timestamp()
        WHERE id=$1 AND user_id=$2 RETURNING ${categoryColumns}`,
      [id, identity.userId, patch.name ?? null, patch.active ?? null]);
      return result.rows[0]!;
    });
  }
  async deleteCategory(identity: AuthIdentity, id: string): Promise<void> {
    return this.owned(identity, true, async client => {
      await this.ownCategory(client, identity.userId, id);
      // FK de movimientos/presupuestos impide borrar una categoría usada, incluso ante carrera.
      await client.query('DELETE FROM fincontrol.categories WHERE id=$1 AND user_id=$2', [id, identity.userId]);
    });
  }
  private async replay(client: pg.PoolClient, owner: string, key: string, hash: string): Promise<WriteResult | undefined> {
    return replayResult<Movement>(client, owner, key, hash);
  }
  private async saveResult(client: pg.PoolClient, owner: string, key: string, hash: string, result: WriteResult): Promise<void> {
    await saveResult(client, owner, key, hash, result);
  }
  async reassignCategory(identity: AuthIdentity, key: string, hash: string, id: string, replacementId: string): Promise<void> {
    return this.owned(identity, true, async (client, zone) => {
      // Replay antes de buscar la categoría ya borrada; mismo espacio de claves
      // que movimientos, ligado por la huella a método/ruta/cuerpo.
      if (await this.replay(client, identity.userId, key, hash)) return;
      if (id === replacementId) invalid();
      const source = await this.ownCategory(client, identity.userId, id);
      const target = await this.ownCategory(client, identity.userId, replacementId);
      if (source.type !== target.type || !target.active) invalid();
      const collisions = await client.query(`SELECT source.id FROM fincontrol.budgets source
        JOIN fincontrol.budgets target ON target.user_id=source.user_id AND target.month=source.month
        WHERE source.user_id=$1 AND source.category_id=$2 AND target.category_id=$3 LIMIT 1`,
      [identity.userId, id, replacementId]);
      if (collisions.rowCount) conflict('BUDGET_CONFLICT');
      await client.query(`UPDATE fincontrol.transactions SET category_id=$3,category_owner_scope=$1,updated_at=clock_timestamp()
        WHERE user_id=$1 AND category_id=$2`, [identity.userId, id, replacementId]);
      // Conserva IDs/importes/meses y referencias de notificaciones al presupuesto.
      await client.query(`UPDATE fincontrol.budgets SET category_id=$3,category_owner_scope=$1,updated_at=clock_timestamp()
        WHERE user_id=$1 AND category_id=$2`, [identity.userId, id, replacementId]);
      await client.query('DELETE FROM fincontrol.categories WHERE id=$1 AND user_id=$2', [id, identity.userId]);
      await reconcileBudgetAlerts(client, identity.userId, zone);
      await this.saveResult(client, identity.userId, key, hash, { status: 204, body: null });
    });
  }
  async balance(identity: AuthIdentity): Promise<LedgerBalance> {
    return this.owned(identity, false, async client => {
      // Un único snapshot SQL; SUM numeric sin float ni saldo redundante.
      // Histórico completo: no sumar solo la página visible ni aportes virtuales.
      const result = await client.query<Omit<LedgerBalance, 'currency'>>(`SELECT income::text,expense::text,(income-expense)::text AS balance
        FROM (SELECT coalesce(sum(amount) FILTER (WHERE type='income'),0.00::numeric) AS income,
          coalesce(sum(amount) FILTER (WHERE type='expense'),0.00::numeric) AS expense
          FROM fincontrol.transactions WHERE user_id=$1) totals`, [identity.userId]);
      return { ...result.rows[0]!, currency: 'USD' };
    });
  }
  async movements(identity: AuthIdentity, filter: MovementFilter): Promise<Page<Movement>> {
    return this.owned(identity, false, async (client, zone) => {
      const scope = `transactions:${identity.userId}:${zone}`;
      const cursor = readCursor(filter.cursor, scope, filter, true);
      const result = await client.query<Movement>(`SELECT ${movementColumns} FROM fincontrol.transactions
        WHERE user_id=$1 AND ($2::date IS NULL OR occurred_at>=($2::date::timestamp AT TIME ZONE $3))
          AND ($4::date IS NULL OR occurred_at<($4::date::timestamp AT TIME ZONE $3))
          AND ($5::text IS NULL OR type=$5) AND ($6::uuid IS NULL OR category_id=$6)
          AND ($7::text IS NULL OR strpos(lower(description),lower($7))>0)
          AND ($8::timestamptz IS NULL OR (occurred_at,id)<($8::timestamptz,$9::uuid))
        ORDER BY occurred_at DESC,id DESC LIMIT $10`,
      [identity.userId, filter.from ?? null, zone, filter.to ?? null, filter.type ?? null, filter.category_id ?? null,
        filter.q ?? null, cursor?.occurred_at ?? null, cursor?.id ?? null, filter.limit + 1]);
      const data = result.rows.slice(0, filter.limit);
      const last = data.at(-1);
      return { data, page: { next_cursor: result.rows.length > filter.limit && last
        ? pageCursor(scope, filter, { id: last.id, occurred_at: last.occurred_at }) : null } };
    });
  }
  private async getMovement(client: pg.PoolClient, owner: string, id: string, lock = false): Promise<Movement> {
    const result = await client.query<Movement>(`SELECT ${movementColumns} FROM fincontrol.transactions
      WHERE id=$1 AND user_id=$2 ${lock ? 'FOR UPDATE' : ''}`, [id, owner]);
    return result.rows[0] ?? missing();
  }
  async movement(identity: AuthIdentity, id: string): Promise<Movement> {
    return this.owned(identity, false, client => this.getMovement(client, identity.userId, id));
  }
  private async compatibleCategory(client: pg.PoolClient, owner: string, id: string, type: MovementType,
    requireActive: boolean): Promise<string> {
    const result = await client.query<{ owner_scope: string; type: MovementType; active: boolean }>(`
      SELECT owner_scope,type,active FROM fincontrol.categories WHERE id=$1 AND (user_id=$2 OR user_id IS NULL) FOR SHARE`, [id, owner]);
    const category = result.rows[0];
    if (!category) missing(); // Ajena/inexistente indistinguibles.
    if (category.type !== type || requireActive && !category.active) invalid();
    return category.owner_scope;
  }
  async writeMovement(identity: AuthIdentity, key: string, hash: string,
    operation: { method: 'POST'; input: NewMovement } | { method: 'PATCH'; id: string; patch: Partial<NewMovement> }
      | { method: 'DELETE'; id: string }): Promise<WriteResult> {
    return this.owned(identity, true, async (client, zone) => {
      const saved = await this.replay(client, identity.userId, key, hash);
      if (saved) return saved;
      let result: WriteResult;
      if (operation.method === 'DELETE') {
        await this.getMovement(client, identity.userId, operation.id, true);
        await client.query('DELETE FROM fincontrol.transactions WHERE id=$1 AND user_id=$2', [operation.id, identity.userId]);
        result = { status: 204, body: null };
      } else {
        const old = operation.method === 'PATCH' ? await this.getMovement(client, identity.userId, operation.id, true) : undefined;
        const input = operation.method === 'POST' ? operation.input : { ...old!, ...operation.patch };
        const changedCategory = !old || old.category_id !== input.category_id || old.type !== input.type;
        const scope = await this.compatibleCategory(client, identity.userId, input.category_id, input.type, changedCategory);
        if (operation.method === 'POST') {
          const row = await client.query<Movement>(`INSERT INTO fincontrol.transactions
            (user_id,type,amount,category_id,category_owner_scope,occurred_at,description)
            VALUES($1,$2,$3::numeric,$4,$5,$6::timestamptz,$7) RETURNING ${movementColumns}`,
          [identity.userId, input.type, input.amount, input.category_id, scope, input.occurred_at, input.description]);
          result = { status: 201, body: { data: row.rows[0]! } };
        } else {
          const row = await client.query<Movement>(`UPDATE fincontrol.transactions SET type=$3,amount=$4::numeric,
            category_id=$5,category_owner_scope=$6,occurred_at=$7::timestamptz,description=$8,updated_at=clock_timestamp()
            WHERE id=$1 AND user_id=$2 RETURNING ${movementColumns}`, [operation.id, identity.userId,
            input.type, input.amount, input.category_id, scope, input.occurred_at, input.description]);
          result = { status: 200, body: { data: row.rows[0]! } };
        }
      }
      await reconcileBudgetAlerts(client, identity.userId, zone);
      await this.saveResult(client, identity.userId, key, hash, result);
      return result;
    });
  }
}
