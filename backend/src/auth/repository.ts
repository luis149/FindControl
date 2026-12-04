import type pg from 'pg';
import { withTransaction } from '../shared/database.js';
import { ApiError } from '../shared/errors.js';
import { createSessionCredentials, sessionDeadline } from './tokens.js';
import { reconcileBudgetAlerts } from '../modules/planning/alerts.js';

export interface AuthIdentity { userId: string; sessionId: string }
export interface AuthUser { id: string; password_hash: string; status: string }
export interface Profile { id: string; email: string; name: string; timezone: string; currency: string }
export interface SessionInfo { id: string; created_at: Date; absolute_expires_at: Date }
export type Credentials = ReturnType<typeof createSessionCredentials>['response'];
export interface AuthRepository {
  register(email: string, passwordHash: string, name: string): Promise<void>;
  findUser(email: string): Promise<AuthUser | undefined>;
  password(userId: string): Promise<AuthUser | undefined>;
  login(userId: string, expectedHash: string): Promise<Credentials | undefined>;
  refresh(tokenHash: string): Promise<Credentials | undefined>;
  authenticate(tokenHash: string): Promise<AuthIdentity | undefined>;
  revoke(identity: AuthIdentity, sessionId: string): Promise<boolean>;
  revokeAll(identity: AuthIdentity): Promise<void>;
  sessions(identity: AuthIdentity): Promise<SessionInfo[]>;
  reauthenticate(identity: AuthIdentity, expectedHash: string): Promise<boolean>;
  profile(identity: AuthIdentity, patch?: { name?: string; timezone?: string }): Promise<Profile | undefined>;
  createReset(email: string, tokenHash: string): Promise<boolean>;
  invalidateReset(tokenHash: string): Promise<void>;
  consumeReset(tokenHash: string, passwordHash: string): Promise<boolean>;
}

// Orden de locks común: usuario -> sesión -> token. La revocación de refresh
// reutilizado se devuelve como resultado; lanzar dentro de la TX la revertiría.
export class PostgresAuthRepository implements AuthRepository {
  constructor(private readonly pool: pg.Pool) {}

  async register(email: string, passwordHash: string, name: string): Promise<void> {
    await withTransaction(this.pool, async client => {
      const result = await client.query<{ id: string }>(`
        INSERT INTO fincontrol.users(email_normalized, password_hash) VALUES ($1, $2)
        ON CONFLICT (email_normalized) DO NOTHING RETURNING id`, [email, passwordHash]);
      const user = result.rows[0];
      if (!user) return;
      await client.query('INSERT INTO fincontrol.profiles(user_id, name) VALUES ($1, $2)', [user.id, name]);
      await client.query('INSERT INTO fincontrol.preferences(user_id) VALUES ($1)', [user.id]);
    });
  }

  async findUser(email: string): Promise<AuthUser | undefined> {
    const result = await this.pool.query<AuthUser>(
      'SELECT id, password_hash, status FROM fincontrol.users WHERE email_normalized = $1', [email]);
    return result.rows[0];
  }
  async password(userId: string): Promise<AuthUser | undefined> {
    const result = await this.pool.query<AuthUser>(
      'SELECT id, password_hash, status FROM fincontrol.users WHERE id = $1', [userId]);
    return result.rows[0];
  }
  private async lockUser(client: pg.PoolClient, userId: string): Promise<AuthUser | undefined> {
    const result = await client.query<AuthUser>(
      'SELECT id, password_hash, status FROM fincontrol.users WHERE id = $1 FOR UPDATE', [userId]);
    const user = result.rows[0];
    return user?.status === 'active' ? user : undefined;
  }
  private async insertTokens(client: pg.PoolClient, identity: AuthIdentity, absolute: Date): Promise<Credentials | undefined> {
    // Reloj de BD después de adquirir locks; now() sería el inicio de la TX.
    const clock = await client.query<{ now: Date }>('SELECT clock_timestamp() AS now');
    if (absolute.getTime() <= clock.rows[0]!.now.getTime()) return undefined;
    const credentials = createSessionCredentials(absolute, clock.rows[0]!.now);
    await client.query(`INSERT INTO fincontrol.access_tokens(user_id, session_id, token_hash, expires_at)
      VALUES ($1, $2, $3, $4)`, [identity.userId, identity.sessionId, credentials.persistence.accessHash,
      credentials.response.access_expires_at]);
    await client.query(`INSERT INTO fincontrol.refresh_tokens(user_id, session_id, token_hash, expires_at)
      VALUES ($1, $2, $3, $4)`, [identity.userId, identity.sessionId, credentials.persistence.refreshHash,
      credentials.response.refresh_expires_at]);
    return credentials.response;
  }
  async login(userId: string, expectedHash: string): Promise<Credentials | undefined> {
    return withTransaction(this.pool, async client => {
      const user = await this.lockUser(client, userId);
      if (!user || user.password_hash !== expectedHash) return undefined;
      const clock = await client.query<{ now: Date }>('SELECT clock_timestamp() AS now');
      const absolute = sessionDeadline(clock.rows[0]!.now);
      const result = await client.query<{ id: string }>(`
        INSERT INTO fincontrol.sessions(user_id, absolute_expires_at) VALUES ($1, $2) RETURNING id`, [userId, absolute]);
      return this.insertTokens(client, { userId, sessionId: result.rows[0]!.id }, absolute);
    });
  }
  async authenticate(tokenHash: string): Promise<AuthIdentity | undefined> {
    const result = await this.pool.query<AuthIdentity>(`
      SELECT u.id AS "userId", s.id AS "sessionId"
      FROM fincontrol.access_tokens a JOIN fincontrol.sessions s ON s.id = a.session_id AND s.user_id = a.user_id
      JOIN fincontrol.users u ON u.id = s.user_id
      WHERE a.token_hash = $1 AND a.expires_at > clock_timestamp()
        AND s.absolute_expires_at > clock_timestamp() AND s.revoked_at IS NULL AND u.status = 'active'`, [tokenHash]);
    return result.rows[0];
  }
  async refresh(tokenHash: string): Promise<Credentials | undefined> {
    return withTransaction(this.pool, async client => {
      const lookup = await client.query<{ user_id: string; session_id: string }>(
        'SELECT user_id, session_id FROM fincontrol.refresh_tokens WHERE token_hash = $1', [tokenHash]);
      const owner = lookup.rows[0];
      if (!owner || !await this.lockUser(client, owner.user_id)) return undefined;
      const session = await client.query<{ absolute_expires_at: Date }>(`
        SELECT absolute_expires_at FROM fincontrol.sessions
        WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL AND absolute_expires_at > clock_timestamp()
        FOR UPDATE`, [owner.session_id, owner.user_id]);
      if (!session.rows[0]) return undefined;
      const token = await client.query<{ used_at: Date | null; valid: boolean }>(`
        SELECT used_at, expires_at > clock_timestamp() AS valid FROM fincontrol.refresh_tokens
        WHERE token_hash = $1 AND session_id = $2 AND user_id = $3 FOR UPDATE`,
      [tokenHash, owner.session_id, owner.user_id]);
      const generation = token.rows[0];
      if (!generation) return undefined;
      if (generation.used_at !== null) {
        await client.query(`UPDATE fincontrol.sessions SET revoked_at = clock_timestamp(), updated_at = clock_timestamp()
          WHERE id = $1 AND user_id = $2`, [owner.session_id, owner.user_id]);
        return undefined; // COMMIT de revocación, nunca ROLLBACK por lanzar 401.
      }
      if (!generation.valid) return undefined;
      await client.query('UPDATE fincontrol.refresh_tokens SET used_at = clock_timestamp() WHERE token_hash = $1', [tokenHash]);
      return this.insertTokens(client, { userId: owner.user_id, sessionId: owner.session_id }, session.rows[0].absolute_expires_at);
    });
  }
  private async lockIdentity(client: pg.PoolClient, identity: AuthIdentity): Promise<boolean> {
    if (!await this.lockUser(client, identity.userId)) return false;
    const result = await client.query(`SELECT id FROM fincontrol.sessions
      WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL AND absolute_expires_at > clock_timestamp()
      FOR UPDATE`, [identity.sessionId, identity.userId]);
    return result.rowCount === 1;
  }
  async revoke(identity: AuthIdentity, sessionId: string): Promise<boolean> {
    return withTransaction(this.pool, async client => {
      if (!await this.lockIdentity(client, identity)) return false;
      const result = await client.query(`UPDATE fincontrol.sessions
        SET revoked_at = coalesce(revoked_at, clock_timestamp()), updated_at = clock_timestamp()
        WHERE id = $1 AND user_id = $2`, [sessionId, identity.userId]);
      return result.rowCount === 1;
    });
  }
  async revokeAll(identity: AuthIdentity): Promise<void> {
    await withTransaction(this.pool, async client => {
      if (!await this.lockIdentity(client, identity)) return;
      await client.query(`UPDATE fincontrol.sessions SET revoked_at = coalesce(revoked_at, clock_timestamp()),
        updated_at = clock_timestamp() WHERE user_id = $1`, [identity.userId]);
    });
  }
  async sessions(identity: AuthIdentity): Promise<SessionInfo[]> {
    const result = await this.pool.query<SessionInfo>(`
      SELECT s.id, s.created_at, s.absolute_expires_at FROM fincontrol.sessions s
      JOIN fincontrol.users u ON u.id = s.user_id
      WHERE s.user_id = $1 AND s.revoked_at IS NULL AND s.absolute_expires_at > clock_timestamp()
        AND u.status = 'active' ORDER BY s.created_at DESC, s.id DESC`, [identity.userId]);
    return result.rows;
  }
  async reauthenticate(identity: AuthIdentity, expectedHash: string): Promise<boolean> {
    return withTransaction(this.pool, async client => {
      if (!await this.lockIdentity(client, identity)) return false;
      const user = await client.query<{ password_hash: string }>(
        'SELECT password_hash FROM fincontrol.users WHERE id = $1', [identity.userId]);
      if (user.rows[0]?.password_hash !== expectedHash) return false;
      await client.query(`UPDATE fincontrol.sessions SET reauthenticated_at = clock_timestamp(), updated_at = clock_timestamp()
        WHERE id = $1 AND user_id = $2`, [identity.sessionId, identity.userId]);
      return true;
    });
  }
  async profile(identity: AuthIdentity, patch?: { name?: string; timezone?: string }): Promise<Profile | undefined> {
    return withTransaction(this.pool, async client => {
      if (!await this.lockIdentity(client, identity)) return undefined;
      if (patch) {
        if (patch.timezone !== undefined) {
          const zone = await client.query('SELECT name FROM pg_timezone_names WHERE name = $1', [patch.timezone]);
          if (!zone.rowCount) throw new ApiError(422, 'VALIDATION_ERROR', 'Revisa los campos indicados.');
        }
        await client.query(`UPDATE fincontrol.profiles SET name = coalesce($2, name),
          timezone = coalesce($3, timezone), updated_at = clock_timestamp() WHERE user_id = $1`,
        [identity.userId, patch.name ?? null, patch.timezone ?? null]);
        if (patch.timezone !== undefined) await reconcileBudgetAlerts(client, identity.userId, patch.timezone);
      }
      const result = await client.query<Profile>(`
        SELECT u.id, u.email_normalized AS email, p.name, p.timezone, p.currency
        FROM fincontrol.users u JOIN fincontrol.profiles p ON p.user_id = u.id WHERE u.id = $1`, [identity.userId]);
      return result.rows[0];
    });
  }
  async createReset(email: string, tokenHash: string): Promise<boolean> {
    return withTransaction(this.pool, async client => {
      const result = await client.query<{ id: string; status: string }>(
        'SELECT id, status FROM fincontrol.users WHERE email_normalized = $1 FOR UPDATE', [email]);
      const user = result.rows[0];
      if (!user || user.status !== 'active') return false;
      await client.query(`UPDATE fincontrol.password_reset_tokens SET invalidated_at = clock_timestamp()
        WHERE user_id = $1 AND used_at IS NULL AND invalidated_at IS NULL`, [user.id]);
      await client.query(`INSERT INTO fincontrol.password_reset_tokens(user_id, token_hash, expires_at)
        VALUES ($1, $2, clock_timestamp() + interval '15 minutes')`, [user.id, tokenHash]);
      return true;
    });
  }
  async invalidateReset(tokenHash: string): Promise<void> {
    await withTransaction(this.pool, async client => {
      const lookup = await client.query<{ user_id: string }>(
        'SELECT user_id FROM fincontrol.password_reset_tokens WHERE token_hash = $1', [tokenHash]);
      const owner = lookup.rows[0];
      if (!owner || !await this.lockUser(client, owner.user_id)) return;
      await client.query(`UPDATE fincontrol.password_reset_tokens SET invalidated_at = clock_timestamp()
        WHERE token_hash = $1 AND user_id = $2 AND used_at IS NULL AND invalidated_at IS NULL`, [tokenHash, owner.user_id]);
    });
  }
  async consumeReset(tokenHash: string, passwordHash: string): Promise<boolean> {
    return withTransaction(this.pool, async client => {
      const lookup = await client.query<{ user_id: string }>(
        'SELECT user_id FROM fincontrol.password_reset_tokens WHERE token_hash = $1', [tokenHash]);
      const owner = lookup.rows[0];
      if (!owner || !await this.lockUser(client, owner.user_id)) return false;
      const token = await client.query(`SELECT id FROM fincontrol.password_reset_tokens
        WHERE token_hash = $1 AND user_id = $2 AND used_at IS NULL AND invalidated_at IS NULL
          AND expires_at > clock_timestamp() FOR UPDATE`, [tokenHash, owner.user_id]);
      if (!token.rowCount) return false;
      await client.query(`UPDATE fincontrol.password_reset_tokens SET used_at = clock_timestamp()
        WHERE token_hash = $1 AND user_id = $2`, [tokenHash, owner.user_id]);
      await client.query(`UPDATE fincontrol.users SET password_hash = $2, updated_at = clock_timestamp()
        WHERE id = $1`, [owner.user_id, passwordHash]);
      await client.query(`UPDATE fincontrol.sessions SET revoked_at = coalesce(revoked_at, clock_timestamp()),
        updated_at = clock_timestamp() WHERE user_id = $1`, [owner.user_id]);
      return true;
    });
  }
}
