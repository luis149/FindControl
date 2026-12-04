import test from 'node:test';
import assert from 'node:assert/strict';
import { checkConfiguration } from '../operations/check-config.mjs';
import { loadConfig } from '../dist/config.js';
import { readFileSync } from 'node:fs';

const env = {
  NODE_ENV: 'test', DB_HOST: '127.0.0.1', DB_PORT: '5432', DB_NAME: 'fincontrol_test',
  DB_USER: 'fincontrol_test_app', DB_PASSWORD: 'synthetic-only',
  TLS_CERT_FILE: 'synthetic-cert', TLS_KEY_FILE: 'synthetic-key',
};
test('configuración incompleta falla antes de leer claves o conectar servicios', () => {
  for (const change of [{ DB_PASSWORD: '' }, { TLS_KEY_FILE: '' }, { DB_HOST: 'remote.example.test' }, { NODE_ENV: 'production' }]) {
    let read = false;
    assert.throws(() => checkConfiguration({ ...env, ...change }, () => { read = true; throw Error('UNEXPECTED_READ'); }));
    assert.equal(read, false);
  }
});
test('plantilla backend no habilita recuperación externa ni permite arrancar sin contraseña propia', () => {
  const text = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
  const template = Object.fromEntries(text.split(/\r?\n/).filter(line => line && !line.startsWith('#')).map(line => {
    const index = line.indexOf('='); return [line.slice(0, index), line.slice(index + 1)];
  }));
  assert.equal(template.DB_PASSWORD, '');
  assert.equal(template.RECOVERY_MODE, 'disabled');
  assert.throws(() => loadConfig(template), /INVALID_DATABASE_CONFIGURATION/);
  assert.equal(loadConfig({ ...template, DB_PASSWORD: 'synthetic-only' }).database.user, 'fincontrol_dev_app');
});
test('instalación nueva tiene preparación explícita sin depender del DPAPI original y conserva guardias', () => {
  const script = readFileSync(new URL('../operations/prepare-local.mjs', import.meta.url), 'utf8');
  assert.match(script, /--fresh-installation/);
  assert.match(script, /if \(!fresh && !existsSync/);
  assert.match(script, /if \(fresh && existsSync/);
  assert.match(script, /assertFreshDirectory\(directory\)/);
  assert.match(script, /FINCONTROL_OPENSSL/);
  assert.doesNotMatch(script, /new pg\.|\.connect\(|rejectUnauthorized|NODE_TLS_REJECT_UNAUTHORIZED/);
  const attributes = readFileSync(new URL('../../.gitattributes', import.meta.url), 'utf8');
  assert.match(attributes, /\*\.sql text eol=lf/);
});
