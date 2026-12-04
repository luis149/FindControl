import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  fixtureSql, rollbackOnlyClient, safeRunnerOptions, validateTestCredentials,
} from './migration-runner-support.mjs';

test('credenciales del ensayo solo admiten destino y roles limitados conocidos', () => {
  const fixture = {
    mode: 'pgadmin_bootstrap', host: '127.0.0.1', port: 5432, database: 'fincontrol_test',
    marker: '10000000-0000-4000-8000-000000000001',
    migrator: { user: 'fincontrol_test_migrator', password: 'ab'.repeat(32) },
    application: { user: 'fincontrol_test_app', password: 'cd'.repeat(32) },
  };
  assert.equal(validateTestCredentials(fixture), true);
  for (const changes of [
    { host: 'example.test' }, { database: 'fincontrol_dev' }, { port: 5433 },
    { migrator: { ...fixture.migrator, user: 'postgres' } }, { marker: "'SQL" },
  ]) assert.equal(validateTestCredentials({ ...fixture, ...changes }), false);
  assert.equal(validateTestCredentials(null), false);
});

test('opciones solo habilitan up real, orden y bloqueo sin creación implícita', () => {
  const options = safeRunnerOptions({ dbClient: {}, directory: 'fixed', logger: {}, lockValue: 1 });
  assert.equal(options.direction, 'up');
  assert.equal(options.noLock, false);
  assert.equal(options.fake, false);
  assert.equal(options.dryRun, false);
  assert.equal(options.checkOrder, true);
  assert.equal(options.createSchema, false);
  assert.equal(options.createMigrationsSchema, false);
});

test('adaptador no confirma transacción externa y pasa consultas sin simular resultados', async () => {
  const executed = [];
  const realResult = { rows: [{ fixture: true }] };
  const client = { query: async (...args) => { executed.push(args); return realResult; } };
  const counters = { savepoints: 0, releases: 0, rollbacks: 0 };
  const adapter = rollbackOnlyClient(client, counters);
  await adapter.query('BEGIN');
  assert.equal(await adapter.query('SELECT $1', [1]), realResult);
  await adapter.query('COMMIT');
  await adapter.query('BEGIN');
  await adapter.query('ROLLBACK');
  assert.deepEqual(executed.map(([sql]) => sql), [
    'SAVEPOINT fincontrol_runner_boundary', 'SELECT $1',
    'RELEASE SAVEPOINT fincontrol_runner_boundary',
    'SAVEPOINT fincontrol_runner_boundary',
    'ROLLBACK TO SAVEPOINT fincontrol_runner_boundary',
    'RELEASE SAVEPOINT fincontrol_runner_boundary',
  ]);
  assert.deepEqual(counters, { savepoints: 2, releases: 1, rollbacks: 1 });
  await assert.rejects(adapter.query('COMMIT'), /NO_RUNNER_BOUNDARY/);
  await assert.rejects(adapter.query('COMMIT; SELECT 1'), /UNSUPPORTED_TRANSACTION_BOUNDARY/);
  await assert.rejects(adapter.query('SELECT 1; COMMIT;'), /UNSUPPORTED_TRANSACTION_BOUNDARY/);
  await assert.rejects(adapter.query('-- comment\nCOMMIT; SELECT 1'), /UNSUPPORTED_TRANSACTION_BOUNDARY/);
  await assert.rejects(adapter.query('/* comment */ COMMIT; SELECT 1'), /UNSUPPORTED_TRANSACTION_BOUNDARY/);
  await assert.rejects(adapter.query('BEGIN ISOLATION LEVEL SERIALIZABLE'), /UNSUPPORTED_TRANSACTION_BOUNDARY/);
  await assert.rejects(adapter.query('BEGIN', [1]), /TRANSACTION_PARAMETERS_FORBIDDEN/);
});

test('fixture reutiliza bloque real de restricciones sin ejecutar comandos psql', () => {
  const source = readFileSync(new URL('./schema-constraints.sql', import.meta.url), 'utf8');
  const sql = fixtureSql(source);
  assert.match(sql, /^DO \$\$/);
  assert.match(sql, /Restricciones verificadas/);
  assert.doesNotMatch(sql, /\\ir|\\gset|\bCOMMIT\s*;/);
  assert.throws(() => fixtureSql('SELECT 1'), /FIXTURE_STRUCTURE_CHANGED/);
});
