// Socket HTTPS real + BD real read-only + cierre cooperativo del runtime.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { get } from 'node:https';
import { startRuntime } from '../dist/runtime.js';
import { PostgresDatabase } from '../dist/shared/database.js';
import { createOperationalLog } from '../dist/shared/operational-log.js';
import { loadConfig } from '../dist/config.js';
import { restrictPrivateDirectory } from './preparation-support.mjs';

const id = randomUUID();
const directory = resolve(`storage/phase04-lifecycle-${id}`);
const report = { status: 'EN_PROGRESO', real_https: true, real_postgres: true, database_read_only: true,
  database_modified: false, android_modified: false, global_trust_modified: false };
const lines = [];
let runtime, database;
function request(port, ca, path) {
  return new Promise((resolveRequest, reject) => {
    const req = get({ host: '127.0.0.1', port, path, ca, rejectUnauthorized: true, timeout: 5000 }, response => {
      const authorized = response.socket.authorized;
      response.resume(); response.on('end', () => resolveRequest({ status: response.statusCode, authorized }));
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(Error('TIMEOUT')));
  });
}
try {
  assert.equal(process.argv.length, 2);
  const env = parseEnv(readFileSync('.env', 'utf8'));
  const config = loadConfig(env);
  assert.equal(config.database.database, 'fincontrol_dev');
  database = new PostgresDatabase(config.database, { readOnly: true });
  const readOnly = await database.pool.query("SELECT current_setting('transaction_read_only')='on' AS ok");
  assert.equal(readOnly.rows[0]?.ok, true);
  mkdirSync(directory); restrictPrivateDirectory(directory);
  runtime = await startRuntime({ ...config, port: 0 }, createOperationalLog(line => lines.push(line)),
    { database, privateRoot: resolve(directory, 'private-files') });
  const address = runtime.app.server.address();
  assert.equal(typeof address, 'object');
  assert.equal(address.address, '127.0.0.1');
  let collisionDatabaseClosed = false;
  await assert.rejects(startRuntime({ ...config, port: address.port }, createOperationalLog(() => {}), {
    privateRoot: resolve(directory, 'private-files'),
    database: { ready: async () => false, close: () => { collisionDatabaseClosed = true; return Promise.resolve(); } },
  }), error => error.code === 'EADDRINUSE');
  assert.equal(collisionDatabaseClosed, true);
  report.real_bind_failure_closes_database = true;
  report.bind_failure_database_is_explicit_double = true;
  const ca = readFileSync('storage/phase04-prepared/ca.crt');
  for (const [path, status] of [['/v1/health/live', 200], ['/v1/health/ready', 200], ['/v1/me', 401]]) {
    const actual = await request(address.port, ca, path);
    assert.equal(actual.status, status); assert.equal(actual.authorized, true);
  }
  await assert.rejects(request(address.port, undefined, '/v1/health/live'));
  report.untrusted_ca_rejected = true;
  await Promise.all([runtime.close(), runtime.close()]);
  assert.equal(runtime.app.server.listening, false);
  await assert.rejects(request(address.port, ca, '/v1/health/live'), error => error.code === 'ECONNREFUSED');
  assert.equal(lines.filter(line => JSON.parse(line).event === 'api_stopped').length, 1);
  assert.equal(lines.filter(line => JSON.parse(line).event === 'shutdown_started').length, 1);
  assert.doesNotMatch(lines.join(''), /password|DB_|Bearer|SELECT|\/v1\//);
  report.concurrent_close_once_verified = true;
  report.listener_closed_and_connection_refused = true;
  report.logs_allowlist_verified = true;
  report.events = lines.map(line => JSON.parse(line).event);
  const failedStart = spawnSync(process.execPath, ['dist/server.js'], {
    env: { ...process.env, ...env, TLS_CERT_FILE: 'nonexistent-synthetic-cert', DB_PASSWORD: 'sensitive-synthetic' },
    timeout: 15000, encoding: 'utf8', windowsHide: true,
  });
  assert.equal(failedStart.status, 1);
  assert.equal(JSON.parse(failedStart.stdout.trim()).event, 'api_start_failed');
  assert.doesNotMatch(failedStart.stdout + failedStart.stderr, /sensitive-synthetic|Error:|stack/);
  report.cli_startup_failure_sanitized = true;
  report.status = 'EN_REVISION';
} catch {
  report.status = 'BLOQUEADA'; process.exitCode = 1;
} finally {
  if (runtime) await runtime.close().catch(() => { report.close_failed = true; });
  else if (database) await database.close().catch(() => { report.close_failed = true; });
  report.checked_at = new Date().toISOString();
  const name = `phase-04-runtime-lifecycle-${id}.json`;
  writeFileSync(`../docs/test-results/${name}`, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`Runtime: ${report.status}; informe: ${name}. Sin listener persistente ni cambios Android.`);
}
