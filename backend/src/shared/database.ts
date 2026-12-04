import pg from 'pg';
import type { DatabaseConfig } from '../config.js';
import type { OperationalLog } from './operational-log.js';

export interface Database {
  ready(): Promise<boolean>;
  close(): Promise<void>;
}
export class PostgresDatabase implements Database {
  readonly pool: pg.Pool;
  constructor(private readonly config: DatabaseConfig, safety: { readOnly?: boolean; log?: OperationalLog } = {}) {
    this.pool = new pg.Pool({
      ...config, max: 10, connectionTimeoutMillis: 3000,
      options: safety.readOnly ? '-c default_transaction_read_only=on' : '',
      idleTimeoutMillis: 10000, statement_timeout: 5000, lock_timeout: 3000,
      application_name: 'fincontrol-api',
    });
    // No propagar errores del socket como excepción sin manejar ni imprimir PII.
    this.pool.on('error', () => { safety.log?.emit('database_unavailable'); });
  }
  async ready(): Promise<boolean> {
    try {
      const result = await this.pool.query<{ ready: boolean }>(`
        SELECT current_database() = $1 AND current_user = $2
          AND current_setting('listen_addresses') = 'localhost'
          AND EXISTS (SELECT FROM pg_roles WHERE rolname = current_user
            AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit))
          AND NOT has_database_privilege(current_database(), 'CREATE')
          AND NOT has_database_privilege(current_database(), 'TEMP')
          AND NOT has_schema_privilege('public', 'CREATE')
          AND CASE WHEN to_regnamespace('fincontrol') IS NULL THEN false ELSE
            has_schema_privilege('fincontrol', 'USAGE')
            AND NOT has_schema_privilege('fincontrol', 'CREATE')
            AND (SELECT count(*) = 15 FROM pg_tables WHERE schemaname = 'fincontrol')
          END AS ready
      `, [this.config.database, this.config.user]);
      return result.rows[0]?.ready === true;
    } catch { return false; }
  }
  async close(): Promise<void> { await this.pool.end(); }
}

// Unidad de trabajo: un único cliente, nunca BEGIN/COMMIT sobre pool.query.
export async function withTransaction<T>(pool: pg.Pool, operation: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  let destroy = false;
  try {
    await client.query('BEGIN');
    const result = await operation(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch { destroy = true; }
    throw error;
  } finally { client.release(destroy); }
}
