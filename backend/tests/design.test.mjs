import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classifyPsqlFailure, isSafePreflightRetry, passwordInputStep } from './test-db-support.mjs';
import { bootstrapPaths, buildPgAdminScripts, createScramVerifier } from './pgadmin-bootstrap.mjs';
import { protectWindowsPayload, unprotectWindowsPayload } from './windows-test-credentials.mjs';

const migration = readFileSync(
  new URL('../migrations/1795651200000_core.sql', import.meta.url),
  'utf8',
);
const schemaTest = readFileSync(new URL('./schema-constraints.sql', import.meta.url), 'utf8');
const provisioner = readFileSync(new URL('./provision-test-db.mjs', import.meta.url), 'utf8');

test('la migración inicial es aditiva y no crea roles ni bases', () => {
  const sql = migration.replace(/--[^\n]*/g, '');
  assert.doesNotMatch(sql, /\b(?:DROP|TRUNCATE|DELETE)\s+(?:TABLE|SCHEMA|DATABASE|FROM)\b/i);
  assert.doesNotMatch(sql, /\bCREATE\s+(?:DATABASE|ROLE|USER)\b/i);
  assert.match(sql, /CREATE SCHEMA fincontrol;/);
  const tables = [...sql.matchAll(/CREATE TABLE fincontrol\.(\w+)/g)].map((match) => match[1]);
  assert.deepEqual(tables.sort(), [
    'users', 'profiles', 'preferences', 'sessions', 'access_tokens',
    'refresh_tokens', 'password_reset_tokens', 'categories', 'transactions',
    'budgets', 'goals', 'goal_entries', 'notifications', 'idempotency_operations',
    'deletion_jobs',
  ].sort());
});

test('propiedad y tipo de categorías se refuerzan mediante FK compuesta', () => {
  assert.match(migration, /FOREIGN KEY \(category_id, category_owner_scope, type\)/);
  assert.match(migration, /CHECK \(category_owner_scope IN \(user_id,/);
  assert.match(migration, /REFERENCES fincontrol\.categories\(id, owner_scope, type\) MATCH FULL/);
  assert.match(migration, /FOREIGN KEY \(goal_id, user_id\)/);
  assert.match(migration, /FOREIGN KEY \(budget_id, user_id, period\)/);
});

test('presupuestos generales y por categoría tienen unicidad independiente', () => {
  assert.match(migration, /ON fincontrol\.budgets\(user_id, month\) WHERE category_id IS NULL/);
  assert.match(migration, /ON fincontrol\.budgets\(user_id, category_id, month\) WHERE category_id IS NOT NULL/);
  assert.match(migration, /UNIQUE \(budget_id, period, event_type\)/);
  assert.match(migration, /zero_exceeded/);
});

test('precisión y fechas no usan float ni una fecha de creación como operación', () => {
  assert.doesNotMatch(migration, /\b(?:float|double precision|real)\b/i);
  assert.match(migration, /amount numeric\(14,2\) NOT NULL CHECK \(amount >= 0/);
  assert.match(migration, /target_amount numeric\(14,2\) NOT NULL CHECK \(target_amount > 0/);
  assert.equal([...migration.matchAll(/occurred_at timestamptz NOT NULL/g)].length, 2);
  assert.doesNotMatch(migration, /occurred_at timestamptz NOT NULL DEFAULT/);
});

test('ensayo SQL limita destino y revierte sin confirmar cambios', () => {
  assert.match(schemaTest, /current_database\(\) = 'fincontrol_test'/);
  assert.match(schemaTest, /rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls/);
  assert.match(schemaTest, /\\set ON_ERROR_STOP on/);
  assert.match(schemaTest, /BEGIN;/);
  assert.match(schemaTest, /ROLLBACK;/);
  assert.doesNotMatch(schemaTest, /\bCOMMIT\s*;/);
});

test('fixture de alerta ajena no colisiona con el duplicado ya probado', () => {
  assert.match(schemaTest, /VALUES \(user_a, budget_a, '2026-11-01', 'zero_exceeded'\)/);
  assert.match(schemaTest, /VALUES \(user_b, budget_a, '2026-11-01', 'threshold_80'\)/);
  assert.doesNotMatch(schemaTest, /VALUES \(user_b, budget_a, '2026-11-01', 'zero_exceeded'\)/);
});

test('preparación exige destino nuevo y no sobrescribe configuración ni crea superusuarios', () => {
  assert.match(provisioner, /NOT EXISTS \(SELECT FROM pg_database WHERE datname/);
  assert.match(provisioner, /NOT EXISTS \(SELECT FROM pg_roles WHERE rolname IN/);
  assert.match(provisioner, /LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS/);
  assert.match(provisioner, /ConvertFrom-SecureString/);
  assert.match(provisioner, /flag: 'wx'/);
  assert.match(provisioner, /PGPASSWORD: password/);
  assert.doesNotMatch(provisioner, /['"]--password[= ]|ExecutionPolicy|pg_hba\.conf/);
});

test('reintento solo admite informe previo de preflight sin efectos', () => {
  const previous = {
    status: 'BLOQUEADA', stage: 'preflight', database: 'fincontrol_test', host: '127.0.0.1',
    finished_at: '2026-11-27T05:11:44.935Z',
    roles_created: false, database_created: false, schema_constraints_passed: false,
    rollback_verified: false, application_authenticated: false, application_ddl_denied: false,
  };
  assert.equal(isSafePreflightRetry(previous), true);
  for (const changes of [
    { roles_created: true }, { database_created: true }, { stage: 'create-test-roles' },
    { host: '192.0.2.1' }, { status: 'EN_REVISION' }, { finished_at: undefined },
    { schema_constraints_passed: undefined },
  ]) assert.equal(isSafePreflightRetry({ ...previous, ...changes }), false);
  assert.equal(isSafePreflightRetry(null), false);
});

test('lector oculto conserva espacios, Unicode y símbolos AltGr', () => {
  assert.equal(passwordInputStep(' a', '@', { ctrl: true, meta: true }).password, ' a@');
  assert.equal(passwordInputStep('', 'ñü$ € ').password, 'ñü$ € ');
  assert.equal(passwordInputStep('a🔒', undefined, { name: 'backspace' }).password, 'a');
  assert.equal(passwordInputStep('a', '\u0016', { ctrl: true, name: 'v' }).password, 'a');
  assert.equal(passwordInputStep('a', 'texto\npegado').password, 'a');
  assert.equal(passwordInputStep('a', '\r', { name: 'return' }).action, 'submit');
  assert.equal(passwordInputStep('a', '\u0003', { ctrl: true, name: 'c' }).action, 'cancel');
});

test('diagnóstico distingue autenticación y conectividad sin devolver entrada sensible', () => {
  assert.equal(classifyPsqlFailure({ status: 2, stderr: 'password authentication failed' }).category, 'authentication_rejected');
  assert.equal(classifyPsqlFailure({ status: 2, stderr: 'FATAL: 28P01' }).category, 'authentication_rejected');
  assert.equal(classifyPsqlFailure({ status: 2, stderr: 'fe_sendauth: no password supplied' }).category, 'password_missing');
  assert.equal(classifyPsqlFailure({ status: 2, stderr: 'connection refused' }).category, 'connection_refused');
  assert.equal(classifyPsqlFailure({ errorCode: 'ETIMEDOUT' }).category, 'process_timeout');
  const failure = classifyPsqlFailure({ status: 2, stderr: 'synthetic-secret-never-log' });
  assert.equal(failure.category, 'connection_failed');
  assert.doesNotMatch(JSON.stringify(failure), /synthetic-secret-never-log/);
});

test('verificadores SCRAM solo aceptan claves aleatorias hex y varian con salt', () => {
  const password = 'ab'.repeat(32); // Fixture sintético público, no una credencial real.
  const verifier = createScramVerifier(password, Buffer.alloc(16, 1));
  assert.match(verifier, /^SCRAM-SHA-256\$4096:[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$/);
  assert.equal(verifier, createScramVerifier(password, Buffer.alloc(16, 1)));
  assert.notEqual(verifier, createScramVerifier(password, Buffer.alloc(16, 2)));
  assert.equal(verifier.includes(password), false);
  assert.throws(() => createScramVerifier('contraseña-administrativa'));
  assert.throws(() => createScramVerifier(password, Buffer.alloc(8)));
});

test('SQL para pgAdmin separa CREATE DATABASE y no reemplaza roles o bases', () => {
  const inputs = {
    marker: '10000000-0000-4000-8000-000000000001',
    migratorVerifier: createScramVerifier('ab'.repeat(32), Buffer.alloc(16, 1)),
    applicationVerifier: createScramVerifier('cd'.repeat(32), Buffer.alloc(16, 2)),
  };
  const scripts = buildPgAdminScripts(inputs);
  assert.equal(scripts.length, 3);
  const sql = scripts.map((value) => value.replace(/--[^\n]*/g, ''));
  assert.match(sql[0], /IF EXISTS \(SELECT FROM pg_database/);
  assert.match(sql[0], /CREATE ROLE fincontrol_test_migrator LOGIN NOINHERIT NOSUPERUSER/);
  assert.match(sql[0], /CREATE ROLE fincontrol_test_app LOGIN NOINHERIT NOSUPERUSER/);
  assert.equal(sql[1].split(';').filter((statement) => statement.trim()).length, 1);
  assert.doesNotMatch(sql[1], /\b(?:BEGIN|COMMIT)\b/);
  assert.match(sql[1], /ALLOW_CONNECTIONS = false/);
  assert.match(sql[2], /shobj_description/);
  assert.match(sql[2], /REVOKE ALL ON DATABASE fincontrol_test FROM PUBLIC/);
  assert.match(sql[2], /ALTER DATABASE fincontrol_test ALLOW_CONNECTIONS true/);
  for (const value of sql) {
    assert.doesNotMatch(value, /\b(?:DROP|TRUNCATE|ALTER ROLE|CREATE OR REPLACE)\b/);
    assert.equal(value.includes('ab'.repeat(32)), false);
    assert.equal(value.includes('cd'.repeat(32)), false);
  }
  assert.ok(bootstrapPaths.every((value) => value.startsWith('backend/.env.pgadmin-')));
  assert.throws(() => buildPgAdminScripts({ ...inputs, marker: "'; DROP DATABASE postgres; --" }));
  assert.throws(() => buildPgAdminScripts({ ...inputs, migratorVerifier: "'invalid" }));
});

test('DPAPI protege y recupera un fixture sin usar contraseñas reales', { skip: process.platform !== 'win32' }, () => {
  const fixture = '{"fixture":"synthetic-not-a-real-secret","port":5432}';
  const encrypted = protectWindowsPayload(fixture);
  assert.match(encrypted, /^[0-9a-f]+$/i);
  assert.equal(encrypted.includes('synthetic-not-a-real-secret'), false);
  assert.equal(unprotectWindowsPayload(encrypted), fixture);
});
