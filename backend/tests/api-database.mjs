// Integración de solo lectura: Fastify inject + PostgreSQL real. No HTTPS móvil.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createApp } from '../dist/app.js';
import { PostgresDatabase } from '../dist/shared/database.js';
import { unprotectWindowsPayload } from './windows-test-credentials.mjs';
import { validateTestCredentials } from './migration-runner-support.mjs';

const report = { status: 'EN_PROGRESO', stage: 'preflight', read_only: true, real_postgres: true, http_inject: true, real_https: false };
let app;
let db;
try {
  const credentials = JSON.parse(unprotectWindowsPayload(readFileSync(new URL('../.env.test.dpapi', import.meta.url), 'utf8').trim()));
  assert.ok(validateTestCredentials(credentials));
  db = new PostgresDatabase({
    host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
    user: credentials.application.user, password: credentials.application.password,
  });
  report.stage = 'postgres-readonly';
  const result = await db.pool.query(`
    SELECT current_user = 'fincontrol_test_app' AND current_database() = 'fincontrol_test'
      AND shobj_description(oid, 'pg_database') = $1 AS identity
    FROM pg_database WHERE datname = current_database()
  `, [`FinControl isolated test bootstrap ${credentials.marker}`]);
  assert.equal(result.rows[0]?.identity, true);
  const before = await db.pool.query("SELECT to_regnamespace('fincontrol') IS NULL AS empty");
  assert.equal(before.rows[0]?.empty, true);
  app = await createApp({ database: db, origins: [] });
  assert.equal((await app.inject('/v1/health/live')).statusCode, 200);
  // Base vacía autorizada: NO inventar readiness 200 ni ejecutar migraciones.
  assert.equal((await app.inject('/v1/health/ready')).statusCode, 503);
  assert.equal((await app.inject('/v1/me')).statusCode, 401);
  const after = await db.pool.query("SELECT to_regnamespace('fincontrol') IS NULL AS empty");
  assert.equal(after.rows[0]?.empty, true);
  report.status = 'EN_REVISION';
  report.stage = 'completed';
  report.liveness_status = 200;
  report.readiness_status = 503;
  report.private_status = 401;
  report.schema_still_absent = true;
  credentials.application.password = '';
  credentials.migrator.password = '';
} catch {
  report.status = 'BLOQUEADA';
  report.failure_code = 'READONLY_API_CHECK_FAILED';
  process.exitCode = 1;
} finally {
  if (app) await app.close(); else if (db) await db.close();
  report.checked_at = new Date().toISOString();
  const name = `phase-04-api-readonly-${randomUUID()}.json`;
  writeFileSync(new URL(`../../docs/test-results/${name}`, import.meta.url), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Resultado: ${report.status}; ${name}. Sin migraciones persistentes ni HTTPS móvil verificados.`);
}
