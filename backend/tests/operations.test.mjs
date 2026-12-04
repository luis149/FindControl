import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { developmentScripts, assertFreshDirectory, rootConfig, serverConfig, validateDevelopmentCredentials, developmentGrants } from '../operations/preparation-support.mjs';
import { createHash } from 'node:crypto';
import { createScramVerifier } from './pgadmin-bootstrap.mjs';

test('plantilla desarrollo adapta identificadores fijos sin tocar destino test', () => {
  const scripts = developmentScripts({
    marker: '10000000-0000-4000-8000-000000000001',
    migratorVerifier: createScramVerifier('ab'.repeat(32)),
    applicationVerifier: createScramVerifier('cd'.repeat(32)),
  });
  const all = scripts.join('\n');
  assert.doesNotMatch(all, /fincontrol_test|\bDROP\b|ALTER ROLE|TRUNCATE/i);
  assert.match(all, /fincontrol_dev_migrator LOGIN NOINHERIT NOSUPERUSER NOCREATEDB/);
  assert.match(all, /FinControl isolated development bootstrap/);
  assert.match(scripts[0], /Destino o roles ya existen/);
  assert.match(scripts[1], /CREATE DATABASE fincontrol_dev/);
  assert.doesNotMatch(scripts[1].replace(/--[^\n]*/g, ''), /\bBEGIN\b/);
  assert.match(scripts[2], /REVOKE ALL ON DATABASE fincontrol_dev FROM PUBLIC/);
});
test('preparación existente nunca se sobrescribe', () => {
  const parent = process.platform === 'win32' ? 'C:/Users/Hp/AppData/Local/Temp/opencode' : tmpdir();
  const directory = mkdtempSync(resolve(parent, 'fincontrol-preparation-test-'));
  assert.throws(() => assertFreshDirectory(directory), /PREPARATION_ALREADY_EXISTS/);
  assert.doesNotThrow(() => assertFreshDirectory(resolve(directory, 'absent')));
});
test('CA limitada y certificado solo para servidor loopback', () => {
  assert.match(rootConfig, /CA:true,pathlen:0/);
  assert.match(rootConfig, /nameConstraints = critical/);
  assert.match(rootConfig, /permitted;DNS.1 = localhost/);
  assert.match(rootConfig, /127\.0\.0\.1\/255\.255\.255\.255/);
  assert.match(serverConfig, /CA:false/);
  assert.match(serverConfig, /extendedKeyUsage = serverAuth/);
  assert.match(serverConfig, /DNS.1 = localhost/);
  assert.match(serverConfig, /IP.2 = ::1/);
});
test('preparador no conecta PostgreSQL ni modifica confianza, usa clave CA cifrada', () => {
  const source = readFileSync(new URL('../operations/prepare-local.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /from 'pg'|Import-Certificate|certutil|adb|\.query\(/);
  assert.match(source, /'-aes-256-cbc'/);
  assert.match(source, /env:FINCONTROL_CA_PASSPHRASE/);
  assert.match(source, /restrictPrivateDirectory/);
  assert.match(source, /flag: 'wx'/);
});
test('ejecutor preparado solo acepta ámbito desarrollo conocido y nunca rol administrativo', () => {
  const value = {
    mode: 'development_preparation', marker: '10000000-0000-4000-8000-000000000001',
    host: '127.0.0.1', port: 5432, database: 'fincontrol_dev',
    migrator: { user: 'fincontrol_dev_migrator', password: 'ab'.repeat(32) },
    application: { user: 'fincontrol_dev_app', password: 'cd'.repeat(32) },
  };
  assert.equal(validateDevelopmentCredentials(value), true);
  for (const changes of [
    { database: 'fincontrol_test' }, { host: 'example.test' },
    { migrator: { ...value.migrator, user: 'postgres' } }, { marker: "'SQL" },
  ]) assert.equal(validateDevelopmentCredentials({ ...value, ...changes }), false);
  assert.equal(validateDevelopmentCredentials(null), false);
});
test('grants preparados no conceden DDL/tabla de versiones y migración exige revisión exacta', () => {
  assert.match(developmentGrants, /GRANT SELECT, INSERT, UPDATE, DELETE/);
  assert.match(developmentGrants, /REVOKE ALL ON TABLE public.fincontrol_migrations/);
  assert.doesNotMatch(developmentGrants, /GRANT.*(?:CREATE|TRUNCATE|TRIGGER|REFERENCES)/);
  const migration = readFileSync(new URL('../migrations/1795651200000_core.sql', import.meta.url));
  assert.equal(createHash('sha256').update(migration).digest('hex'), '6717aa31a4e21b92ffec81ca58815e7724b85c595b08e48d1da5dfecefc02f9b');
  const executor = readFileSync(new URL('../operations/apply-development.mjs', import.meta.url), 'utf8');
  assert.match(executor, /--confirm-persistent-development/);
  assert.match(executor, /TARGET_NOT_OWN_EMPTY_DEVELOPMENT_DATABASE/);
});
test('configurador preparado exige disponibilidad y ACL antes de escribir credenciales', () => {
  const source = readFileSync(new URL('../operations/configure-development.mjs', import.meta.url), 'utf8');
  assert.match(source, /--confirm-local-environment/);
  assert.match(source, /EXISTING_ENVIRONMENT_NOT_OVERWRITTEN/);
  assert.match(source, /openSync\(target, 'wx'/);
  assert.ok(source.indexOf('if (!await database.ready())') < source.indexOf("descriptor = openSync"));
  assert.ok(source.indexOf('restrictPrivateFile(target)') < source.indexOf('writeFileSync(descriptor'));
});
test('verificador desarrollo fuerza sesiones de lectura y no importa ejecutores de cambios', () => {
  const source = readFileSync(new URL('../operations/verify-development.mjs', import.meta.url), 'utf8');
  assert.match(source, /default_transaction_read_only=on/);
  assert.match(source, /current_setting\('transaction_read_only'\) = 'on'/);
  assert.match(source, /APPLICATION_PRIVILEGES_UNSAFE/);
  assert.doesNotMatch(source, /import.*apply-development|import.*configure-development|from 'node-pg-migrate'/);
});
test('comprobación del esquema no vuelve a ejecutar migrador ni configura runtime', () => {
  const source = readFileSync(new URL('../operations/verify-development-schema.mjs', import.meta.url), 'utf8');
  assert.match(source, /default_transaction_read_only=on/);
  assert.match(source, /readOnly: true/);
  assert.match(source, /effective_grants_verified/);
  assert.doesNotMatch(source, /from 'node-pg-migrate'|import.*apply-development|import.*configure-development/);
});
test('ensayo persistente exige permiso específico, test vacío, hash y guardias antes de DROP', () => {
  const source = readFileSync(new URL('../operations/verify-phase04-database.mjs', import.meta.url), 'utf8');
  assert.match(source, /--confirm-test-migrate-backup-restore-cleanup/);
  assert.match(source, /validateTestCredentials/);
  assert.match(source, /await empty\(\); report.initially_empty_verified/);
  assert.match(source, /UNEXPECTED_ROWS_REFUSE_CLEANUP/);
  assert.match(source, /UNEXPECTED_OBJECTS_REFUSE_CLEANUP/);
  assert.match(source, /ACCESS EXCLUSIVE MODE/);
  assert.match(source, /failure_preserves_state: true/);
  assert.doesNotMatch(source, /user: 'postgres'|DROP DATABASE|ALTER ROLE|DROP ROLE/);
  assert.ok(source.indexOf('UNEXPECTED_ROWS_REFUSE_CLEANUP') < source.indexOf("await primary.query('DROP SCHEMA"));
});
