import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createApp } from '../dist/app.js';
import { registerAuthReview } from '../dist/review/auth-review.js';
import { hashOpaqueToken, createOpaqueToken, createSessionCredentials, sessionDeadline } from '../dist/auth/tokens.js';
import { AuthService } from '../dist/auth/service.js';

// Repositorio y SMTP DOBLES explícitos. No certifican persistencia/SMTP/TLS.
class ReviewRepository {
  users = new Map(); sessions = new Map(); resets = new Map();
  async register(email, password_hash, name) {
    if (!this.users.has(email)) this.users.set(email, { id: email, email, password_hash, name, status: 'active' });
  }
  async findUser(email) { return this.users.get(email); }
  async login(userId, expected) {
    const user = this.users.get(userId);
    if (user.password_hash !== expected) return undefined;
    const credentials = createSessionCredentials(sessionDeadline());
    const id = randomUUID();
    this.sessions.set(id, { id, userId, hash: credentials.persistence.accessHash, created_at: new Date(), absolute_expires_at: sessionDeadline() });
    return credentials.response;
  }
  async authenticate(hash) {
    const session = [...this.sessions.values()].find(item => !item.revoked && item.hash === hash);
    return session ? { userId: session.userId, sessionId: session.id } : undefined;
  }
  async profile(identity, patch) {
    const user = this.users.get(identity.userId); Object.assign(user, patch);
    return { id: user.id, email: user.email, name: user.name, timezone: 'America/Guayaquil', currency: 'USD' };
  }
  async revoke(identity, id) {
    const session = this.sessions.get(id);
    if (!session || session.userId !== identity.userId) return false;
    session.revoked = true; return true;
  }
  async sessionsList(identity) {
    return [...this.sessions.values()].filter(session => !session.revoked && session.userId === identity.userId);
  }
  async createReset(email, hash) {
    const user = this.users.get(email);
    if (!user) return false;
    for (const entry of this.resets.values()) if (entry.email === email) entry.invalidated = true;
    this.resets.set(hash, { email, used: false, invalidated: false }); return true;
  }
  async consumeReset(hash, passwordHash) {
    const reset = this.resets.get(hash);
    if (!reset || reset.used || reset.invalidated) return false;
    reset.used = true; this.users.get(reset.email).password_hash = passwordHash;
    for (const session of this.sessions.values()) if (session.userId === reset.email) session.revoked = true;
    return true;
  }
  async invalidateReset(hash) { this.resets.get(hash).invalidated = true; }
}
const origin = 'https://127.0.0.1:3445';
const root = new URL('./manual-review/', import.meta.url);
const assets = {
  html: readFileSync(new URL('index.html', root)), css: readFileSync(new URL('style.css', root)),
  script: readFileSync(new URL('panel.js', root)), cases: readFileSync(new URL('cases.js', root)),
};
async function fixture(t) {
  const repository = new ReviewRepository();
  const wrapped = {
    register: repository.register.bind(repository), findUser: repository.findUser.bind(repository),
    login: repository.login.bind(repository), authenticate: repository.authenticate.bind(repository),
    profile: repository.profile.bind(repository), revoke: repository.revoke.bind(repository),
    sessions: repository.sessionsList.bind(repository), createReset: repository.createReset.bind(repository),
    consumeReset: repository.consumeReset.bind(repository), invalidateReset: repository.invalidateReset.bind(repository),
  };
  const messages = [];
  const capture = {
    async sendReset(email, token) {
      messages.push({ recipient: email, raw: Buffer.from(`Subject: Test\r\nContent-Transfer-Encoding: base64\r\n\r\n${Buffer.from(`https://127.0.0.1:3445/reset-password#token=${token}`).toString('base64')}`) });
    },
    takeMessages() { return messages.splice(0); },
  };
  const auth = await AuthService.create(wrapped, { mailer: capture });
  const app = await createApp({ database: { ready: async () => true, close: async () => {} }, origins: [], auth });
  const review = registerAuthReview({ app, auth, capture, assets, origin, runId: 'synthetic-review' });
  t.after(() => app.close());
  const headers = { host: '127.0.0.1:3445', origin, 'x-review-key': review.key };
  return { app, review, headers, repository };
}
test('panel de revisión: rutas aisladas, CSP estricta, clave y origen obligatorios', async t => {
  const { app, headers } = await fixture(t);
  const page = await app.inject('/review/');
  assert.equal(page.statusCode, 200);
  assert.match(page.headers['content-security-policy'], /default-src 'none'/);
  assert.doesNotMatch(page.headers['content-security-policy'], /unsafe-inline|unsafe-eval/);
  assert.equal(page.headers['cache-control'], 'no-store');
  for (const wrong of [
    { host: headers.host }, { ...headers, 'x-review-key': 'A'.repeat(43) },
    { ...headers, 'x-review-key': 'é'.repeat(43) }, { ...headers, origin: 'https://attacker.test' },
  ]) {
    const response = await app.inject({ method: 'POST', url: '/review/run', headers: wrong, payload: { id: 'register' } });
    assert.equal(response.statusCode, 403);
  }
  const normal = await createApp({ database: { ready: async () => true, close: async () => {} }, origins: [] });
  t.after(() => normal.close());
  assert.equal((await normal.inject('/review/')).statusCode, 404);
});
test('revisión: once acciones por API/Argon2 real con repositorio y SMTP dobles, sin secretos en resultados', async t => {
  const { app, review, headers, repository } = await fixture(t);
  const ids = ['register', 'wrong-password', 'login', 'anonymous', 'profile', 'isolation', 'logout',
    'request-reset', 'replace-reset', 'confirm-reset', 'reuse-reset'];
  for (const id of ids) {
    const response = await app.inject({ method: 'POST', url: '/review/run', headers, payload: { id } });
    assert.equal(response.statusCode, 200, id);
    assert.equal(response.json().data.outcome.matches, true, id);
    assert.doesNotMatch(response.body, /access_token|refresh_token|password_hash|\$argon2|#token=/);
    assert.equal(response.body.includes(review.key), false);
  }
  assert.equal(repository.users.size, 2);
  const state = await app.inject({ url: '/review/state', headers });
  assert.equal(state.json().data.next, null);
  assert.equal(state.json().data.outcomes.length, 11);
  assert.equal(state.json().data.blocked, false);
  assert.equal(Object.hasOwn(state.json().data, 'human_approval'), false);
});
test('revisión: orden estricto y acciones consumadas no repetidas, campos extra rechazados', async t => {
  const { app, headers } = await fixture(t);
  const post = payload => app.inject({ method: 'POST', url: '/review/run', headers, payload });
  assert.equal((await post({ id: 'login' })).statusCode, 409);
  assert.equal((await post({ id: 'register', user_id: 'injected' })).statusCode, 400);
  assert.equal((await post({ id: 'register' })).statusCode, 200);
  assert.equal((await post({ id: 'register' })).statusCode, 409);
});
test('revisión: un resultado técnico fallido detiene siguientes acciones sin imprimir Error', async t => {
  const { app, headers, repository } = await fixture(t);
  const register = await app.inject({ method: 'POST', url: '/review/run', headers, payload: { id: 'register' } });
  assert.equal(register.statusCode, 200);
  // Simular un hash corrupto en el doble, sin alterar pruebas del servicio real.
  repository.users.get('a-synthetic-review@example.test').password_hash = 'invalid-synthetic';
  await app.inject({ method: 'POST', url: '/review/run', headers, payload: { id: 'wrong-password' } });
  const fail = await app.inject({ method: 'POST', url: '/review/run', headers, payload: { id: 'login' } });
  assert.equal(fail.json().data.outcome.matches, false);
  assert.doesNotMatch(fail.body, /PRIVATE_SYNTHETIC_ERROR|password_hash|argon2/);
  const next = await app.inject({ method: 'POST', url: '/review/run', headers, payload: { id: 'anonymous' } });
  assert.equal(next.statusCode, 409);
});
test('panel local: guía imprimible, valoración humana pendiente y ninguna persistencia de sesión', () => {
  assert.match(assets.html.toString(), /NO ES LA APP ANDROID FINAL/);
  assert.match(assets.css.toString(), /@media print/);
  assert.match(assets.script.toString(), /No revisado/);
  assert.doesNotMatch(assets.script.toString(), /localStorage|sessionStorage|indexedDB|innerHTML/);
  assert.equal((assets.cases.toString().match(/id: '/g) ?? []).length, 11);
  const launcher = readFileSync(new URL('../operations/start-auth-review.mjs', import.meta.url), 'utf8');
  assert.match(launcher, /NEW_REVIEW_AUTHORIZATION_REQUIRED/);
  assert.match(launcher, /failure_preserves_state: true/);
  assert.match(launcher, /final_test_empty/);
  assert.doesNotMatch(launcher, /database: 'fincontrol_dev'|rejectUnauthorized: false|--ignore-certificate/);
  assert.equal(hashOpaqueToken(createOpaqueToken()).length, 64);
});
