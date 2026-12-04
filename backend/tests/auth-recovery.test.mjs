import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createApp } from '../dist/app.js';
import { AuthService } from '../dist/auth/service.js';
import { Argon2Passwords } from '../dist/auth/passwords.js';
import { PasswordRecovery } from '../dist/auth/recovery.js';
import { AuthLimits } from '../dist/auth/limits.js';
import { resetLink, isTestEmail, captureLimits } from '../dist/auth/local-mail.js';
import { createOpaqueToken, hashOpaqueToken } from '../dist/auth/tokens.js';
import { PostgresAuthRepository } from '../dist/auth/repository.js';
import { loadConfig } from '../dist/config.js';
import { RecoveryFixture } from './recovery-fixture.mjs';

const password = 'Contraseña nueva sintética 🔒';
async function fixture(t) {
  const repository = new RecoveryFixture();
  const mails = [];
  const auth = await AuthService.create(repository, { mailer: {
    async sendReset(email, token) { mails.push({ email, token }); },
  } });
  const app = await createApp({ auth, origins: [], database: { ready: async () => true, close: async () => {} } });
  t.after(() => app.close());
  const post = (path, payload, ip = '192.0.2.1') => app.inject({
    method: 'POST', url: `/v1/auth/password-reset/${path}`, payload, remoteAddress: ip,
  });
  return { repository, mails, auth, app, post };
}
test('resetHTTP: 202 conocido/desconocido uniforme, cuota por identificador invisible y10/IP/h', async t => {
  const { auth, repository, mails, post } = await fixture(t);
  const known = await post('request', { email: ' PERSONA@example.test ' });
  const unknown = await post('request', { email: 'unknown@example.test' });
  assert.equal(known.statusCode, 202);
  assert.deepEqual(known.json(), unknown.json());
  assert.equal(known.headers['cache-control'], 'no-store');
  await auth.recoveryIdle();
  assert.equal(mails.length, 1);
  assert.equal(repository.calls, 2);
  for (let index = 0; index < 4; index++) {
    assert.equal((await post('request', { email: repository.email }, `192.0.2.${index + 2}`)).statusCode, 202);
    await auth.recoveryIdle();
  }
  assert.equal(mails.length, 3);
  for (let index = 0; index < 9; index++) {
    assert.equal((await post('request', { email: 'unknown@example.test' }, '192.0.2.99')).statusCode, 202);
  }
  const last = await post('request', { email: 'unknown@example.test' }, '192.0.2.99');
  assert.equal(last.statusCode, 202);
  const limited = await post('request', { email: 'unknown@example.test' }, '192.0.2.99');
  assert.equal(limited.statusCode, 429);
  assert.ok(limited.headers['retry-after']);
});
test('resetHTTP: nueva solicitud invalida anterior, cambio único y Argon2 real (repositorio doble)', async t => {
  const { repository, mails, auth, post } = await fixture(t);
  await post('request', { email: repository.email }); await auth.recoveryIdle();
  const old = mails[0].token;
  await post('request', { email: repository.email }); await auth.recoveryIdle();
  const current = mails[1].token;
  assert.equal((await post('confirm', { token: old, new_password: password })).statusCode, 422);
  const concurrent = await Promise.all([1, 2].map(() => post('confirm', { token: current, new_password: password })));
  assert.deepEqual(concurrent.map(response => response.statusCode).sort(), [204, 422]);
  assert.equal(repository.revoked, true); // Efecto en doble, no certificación de BD.
  assert.equal(await new Argon2Passwords().verify(password, repository.passwordHash), true);
  assert.doesNotMatch(JSON.stringify(concurrent.map(response => response.body)), /argon2|token|example\.test/);
});
test('resetHTTP: expirado/inválido/inactivo fallan igual, campos desconocidos y .test requeridos', async t => {
  const { repository, mails, auth, post } = await fixture(t);
  await post('request', { email: repository.email }); await auth.recoveryIdle();
  repository.resets.get(hashOpaqueToken(mails[0].token)).expires = 0;
  const expired = await post('confirm', { token: mails[0].token, new_password: password });
  const invalid = await post('confirm', { token: createOpaqueToken(), new_password: password });
  assert.equal(expired.statusCode, 422);
  assert.deepEqual(expired.json().error, invalid.json().error);
  assert.equal((await post('confirm', { token: mails[0].token, new_password: password, user_id: 'injected' })).statusCode, 400);
  assert.equal((await post('request', { email: 'persona@example.com' })).statusCode, 422);
  assert.equal((await post('request', { email: 'persona@example.test', token: 'extra' })).statusCode, 400);
  repository.active = false;
  await post('request', { email: repository.email }); await auth.recoveryIdle();
  assert.equal(mails.length, 1);
});
test('cola reset: respuesta no espera SMTP, saturación acotada y fallo invalida token sin filtrar Error', async () => {
  const repository = new RecoveryFixture();
  let finish;
  const delivery = new Promise((_, reject) => { finish = () => reject(Error('SYNTHETIC_PRIVATE_ERROR')); });
  let failures = 0;
  const recovery = new PasswordRecovery(repository, new Argon2Passwords(), {
    sendReset: () => delivery,
  }, new AuthLimits(), () => { failures++; });
  recovery.request(repository.email);
  await new Promise(resolve => setImmediate(resolve));
  for (let index = 0; index < 32; index++) recovery.request(`unknown${index}@example.test`);
  assert.throws(() => recovery.request('overflow@example.test'), { statusCode: 503 });
  finish();
  await recovery.idle();
  assert.equal(failures, 1);
  assert.equal([...repository.resets.values()][0].invalidated, true);
  await recovery.close();
  assert.throws(() => recovery.request(repository.email), { statusCode: 503 });
});
test('correo local: política .test, origen HTTPS loopback y token solo en fragmento', () => {
  for (const email of ['a@example.com', 'a@example.test.attacker.com', 'a@example.test\r\nBcc: x@example.test', 'a@@example.test']) {
    assert.equal(isTestEmail(email), false);
  }
  assert.equal(isTestEmail('a@example.test'), true);
  const token = createOpaqueToken();
  const url = new URL(resetLink('https://127.0.0.1:3443', token));
  assert.equal(url.pathname, '/reset-password');
  assert.equal(url.search, '');
  assert.equal(url.hash, `#token=${token}`);
  for (const origin of ['http://127.0.0.1:3443', 'https://evil.test', 'https://localhost/extra', 'https://u:p@localhost']) {
    assert.throws(() => resetLink(origin, token));
  }
  assert.equal(captureLimits.messageBytes, 16384);
  assert.equal(captureLimits.messages, 20);
});
test('config SMTP: opt-in estricto, sin proveedor remoto ni origen arbitrario', () => {
  const env = {
    NODE_ENV: 'test', DB_HOST: '127.0.0.1', DB_PORT: '5432',
    DB_NAME: 'fincontrol_test', DB_USER: 'fincontrol_test_app', DB_PASSWORD: 'synthetic',
    TLS_CERT_FILE: 'synthetic.pem', TLS_KEY_FILE: 'synthetic.key',
  };
  assert.equal(loadConfig(env).recovery, undefined);
  const configured = { ...env, RECOVERY_MODE: 'local-test', RECOVERY_CA_FILE: 'synthetic-ca.crt', RECOVERY_ORIGIN: 'https://localhost:3443' };
  assert.equal(loadConfig(configured).recovery.origin, 'https://localhost:3443');
  for (const change of [{ RECOVERY_MODE: 'external' }, { RECOVERY_CA_FILE: '' }, { RECOVERY_ORIGIN: 'https://evil.test' }]) {
    assert.throws(() => loadConfig({ ...configured, ...change }));
  }
});
function sqlDouble(steps) {
  const commands = [];
  const client = {
    async query(sql, values) {
      const text = sql.replace(/\s+/g, ' ').trim(); commands.push({ text, values });
      if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(text)) return { rows: [], rowCount: 0 };
      const step = steps.shift(); assert.ok(step); assert.match(text, step.match);
      if (step.fail) throw Error('SYNTHETIC_FAILURE');
      return { rows: step.rows ?? [], rowCount: step.rows?.length ?? 1 };
    },
    release() {},
  };
  return { repository: new PostgresAuthRepository({ connect: async () => client }), commands };
}
test('SQL doble: crear reset invalida anteriores bajo lock de usuario antes de insertar hash15min', async () => {
  const { repository, commands } = sqlDouble([
    { match: /email_normalized = \$1 FOR UPDATE/, rows: [{ id: 'A', status: 'active' }] },
    { match: /SET invalidated_at.*used_at IS NULL AND invalidated_at IS NULL/ },
    { match: /INSERT INTO fincontrol.password_reset_tokens.*interval '15 minutes'/ },
  ]);
  assert.equal(await repository.createReset('a@example.test', 'synthetic-hash'), true);
  assert.deepEqual(commands[3].values, ['A', 'synthetic-hash']);
  assert.equal(commands.at(-1).text, 'COMMIT');
});
test('SQL doble: consumir reset cambia hash y revoca todas sesiones atómicamente; fallo hace rollback', async () => {
  const prefix = [
    { match: /SELECT user_id/, rows: [{ user_id: 'A' }] },
    { match: /FROM fincontrol.users.*FOR UPDATE/, rows: [{ id: 'A', status: 'active' }] },
    { match: /used_at IS NULL AND invalidated_at IS NULL AND expires_at > clock_timestamp\(\) FOR UPDATE/, rows: [{ id: 'R' }] },
    { match: /SET used_at/ },
    { match: /UPDATE fincontrol.users SET password_hash/ },
  ];
  const success = sqlDouble([...prefix, { match: /UPDATE fincontrol.sessions.*WHERE user_id = \$1/ }]);
  assert.equal(await success.repository.consumeReset('hash', 'new-password-hash'), true);
  assert.equal(success.commands.at(-1).text, 'COMMIT');
  const failure = sqlDouble([...prefix, { match: /UPDATE fincontrol.sessions/, fail: true }]);
  await assert.rejects(failure.repository.consumeReset('hash', 'new-password-hash'), /SYNTHETIC_FAILURE/);
  assert.equal(failure.commands.at(-1).text, 'ROLLBACK');
});
test('capturador SMTP no tiene URL/archivo/relay ni bypass TLS, script real no consulta BD', () => {
  const source = readFileSync(new URL('../src/auth/local-mail.ts', import.meta.url), 'utf8');
  assert.match(source, /rejectUnauthorized: true/);
  assert.match(source, /disableReverseLookup: true/);
  assert.match(source, /disableFileAccess: true, disableUrlAccess: true/);
  assert.doesNotMatch(source, /rejectUnauthorized: false|ignoreTLS: true|createTestAccount/);
  const operation = readFileSync(new URL('../operations/verify-local-recovery.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(operation, /PostgresAuthRepository|PostgresDatabase|\.env\.test\.dpapi/);
});
test('fixture de caducidad reset conserva15min y cierre detiene worker antes que pool', async () => {
  const runner = readFileSync(new URL('../operations/verify-phase05-auth.mjs', import.meta.url), 'utf8');
  assert.match(runner, /UPDATE fincontrol\.password_reset_tokens SET created_at=clock_timestamp\(\)-interval '16 minutes',\s+expires_at=clock_timestamp\(\)-interval '1 minute'/);
  const order = [];
  const app = await createApp({
    origins: [], database: { ready: async () => true, close: async () => { order.push('database'); } },
    // Doble explícito solo para comprobar orden de cierre; ninguna petición auth.
    auth: { close: async () => { order.push('recovery'); } },
  });
  await app.ready(); await app.close();
  assert.deepEqual(order, ['recovery', 'database']);
});
