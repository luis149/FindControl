// DEC-094: ensayo NUEVO HTTPS/auth/PG/OCR reales. No Android ni finanzas.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID, randomBytes, X509Certificate, createPrivateKey, createPublicKey } from 'node:crypto';
import { request } from 'node:https';
import { freemem } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createApp } from '../dist/app.js';
import { PostgresDatabase } from '../dist/shared/database.js';
import { PostgresAuthRepository } from '../dist/auth/repository.js';
import { AuthService } from '../dist/auth/service.js';
import { createLocalReceiptOcr } from '../dist/modules/receipts/local-engine.js';
import { ReportsTrialScope, tables, check, same, digest } from './reports-trial-scope.mjs';

export function requireReceiptHttpsAuthorization(args, platform) {
  check(platform === 'win32' && args.length === 1
    && args[0] === '--confirm-test-receipt-https-own-cleanup', 'EXPLICIT_RECEIPT_HTTPS_AUTHORIZATION_REQUIRED');
}
export function validateReceiptFixtureRows(rows, ids, emails, tokenHashes) {
  same(rows.users.map(row => row.email_normalized).sort(), [...emails].sort(), 'FOREIGN_USER_REFUSE_CLEANUP');
  same(rows.users.map(row => row.id).sort(), [...ids].sort(), 'FOREIGN_ID_REFUSE_CLEANUP');
  const expected = { users: 2, profiles: 2, preferences: 2, sessions: 2,
    access_tokens: 2, refresh_tokens: 2, categories: 10 };
  for (const table of tables) {
    check(Array.isArray(rows[table]) && rows[table].length === (expected[table] ?? 0), 'UNEXPECTED_FIXTURE_COUNT_REFUSE_CLEANUP');
    if (table !== 'users') check(rows[table].every(row => ids.includes(row.user_id)
      || table === 'categories' && row.user_id === null), 'FOREIGN_OWNER_REFUSE_CLEANUP');
  }
  check(rows.sessions.every(row => row.revoked_at !== null), 'UNREVOKED_SESSION_REFUSE_CLEANUP');
  same([...rows.access_tokens, ...rows.refresh_tokens].map(row => row.token_hash).sort(),
    [...tokenHashes].sort(), 'FOREIGN_TOKEN_REFUSE_CLEANUP');
}
export async function runReceiptHttps(args = process.argv.slice(2), platform = process.platform) {
  // Guardar antes de claves/TLS/DPAPI/SQL/listener. Importar no ejecuta el ensayo.
  requireReceiptHttpsAuthorization(args, platform);
  const id = randomUUID(), root = new URL('../../', import.meta.url);
  let password = randomBytes(32).toString('base64url');
  const emails = ['a', 'b'].map(letter => `receipt-https-${letter}-${id}@example.test`);
  const report = { id, decision: 'DEC-094', status: 'running', stage: 'preflight',
    database: 'fincontrol_test', realHttps: true, realAuthentication: true, realDatabase: true,
    realOcrEngine: true, syntheticOnly: true, android: false, financialWrites: false,
    developmentAccessed: false, ownerAccountModified: false, failurePreservesState: true,
    checks: [], migration_committed: false, own_objects_removed: false };
  const scope = new ReportsTrialScope(report), images = [], ids = [], tokenHashes = [];
  let app, database, engine, ca, port, snapshot, appClosed = false;
  const done = name => report.checks.push(name);
  async function http(method, endpoint, body, token, servername = 'localhost') {
    return new Promise((resolve_, reject) => {
      const req = request({ hostname: '127.0.0.1', servername, port, method, path: `/v1${endpoint}`,
        ca, rejectUnauthorized: true, minVersion: 'TLSv1.2', agent: false,
        headers: { origin: 'https://localhost', ...(body === undefined ? {} : { 'content-type': 'application/json' }),
          ...(token ? { authorization: `Bearer ${token}` } : {}) } }, res => {
        const chunks = []; let received = 0;
        res.on('data', part => { received += part.length; if (received > 32768) req.destroy(); else chunks.push(part); });
        res.on('aborted', () => reject(Error('HTTPS_INTERRUPTED')));
        res.on('error', () => reject(Error('HTTPS_INTERRUPTED')));
        res.on('end', () => {
          try {
            const text = Buffer.concat(chunks).toString('utf8');
            resolve_({ status: res.statusCode, body: text ? JSON.parse(text) : null, text, headers: res.headers });
          } catch { reject(Error('INVALID_HTTPS_RESPONSE')); }
        });
      });
      const timer = setTimeout(() => req.destroy(), 30000);
      req.on('socket', socket => socket.once('secureConnect', () => {
        if (!socket.authorized || !['TLSv1.2', 'TLSv1.3'].includes(socket.getProtocol())) req.destroy();
      }));
      req.once('close', () => clearTimeout(timer));
      req.on('error', () => reject(Error('HTTPS_REQUEST_FAILED')));
      req.end(body === undefined ? undefined : JSON.stringify(body));
    });
  }
  async function validateFixtures() {
    check(snapshot && await scope.snapshot() === snapshot, 'FIXTURES_CHANGED_REFUSE_CLEANUP');
    const rows = {};
    for (const table of tables) rows[table] = (await scope.rows(`fincontrol.${table}`)).map(text => JSON.parse(text));
    validateReceiptFixtureRows(rows, ids, emails, tokenHashes);
  }
  try {
    check(freemem() >= 768 * 1024 * 1024, 'INSUFFICIENT_LOCAL_MEMORY');
    ca = readFileSync(new URL('backend/storage/phase04-prepared/ca.crt', root));
    const tls = { cert: readFileSync(new URL('backend/storage/phase04-prepared/server.pem', root)),
      key: readFileSync(new URL('backend/storage/phase04-prepared/server.key', root)) };
    const certificate = new X509Certificate(tls.cert), authority = new X509Certificate(ca), now = Date.now();
    check(authority.ca && !certificate.ca && certificate.verify(authority.publicKey)
      && certificate.checkIP('127.0.0.1') && certificate.checkHost('localhost')
      && now >= Date.parse(certificate.validFrom) && now < Date.parse(certificate.validTo)
      && now >= Date.parse(authority.validFrom) && now < Date.parse(authority.validTo), 'TLS_PREFLIGHT_FAILED');
    same(certificate.publicKey.export({ type: 'spki', format: 'der' }),
      createPublicKey(createPrivateKey(tls.key)).export({ type: 'spki', format: 'der' }), 'TLS_KEY_MISMATCH');
    engine = await createLocalReceiptOcr();
    const expectedCandidates = ['ALFA', 'BETA'].map((name, index) => ({
      merchant: `TIENDA ${name}`, date: '2026-12-04',
      total: index === 0 ? '20.05' : '30.10', currency: 'USD', category: null,
    }));
    for (const { merchant, total } of expectedCandidates) {
      images.push(await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="650"><rect width="100%" height="100%" fill="white"/><g font-family="Arial" font-size="44"><text x="60" y="100">FACTURA FICTICIA</text><text x="60" y="200">COMERCIO: ${merchant}</text><text x="60" y="300">FECHA: 2026-12-04</text><text x="60" y="400">TOTAL: USD ${total}</text></g></svg>`)).jpeg().toBuffer());
    }
    // Validar fixture OCR ANTES de crear esquema/usuarios: un error de lectura
    // del documento sintético no debe dejar SQL preparado innecesariamente.
    for (const [index, image] of images.entries()) {
      same((await engine.extract(image, AbortSignal.timeout(20000))).candidates,
        expectedCandidates[index], 'SYNTHETIC_OCR_FIXTURE_MISMATCH');
    }
    report.inputHashes = images.map(digest); done('local_models_TLS_key_and_synthetic_images_verified');
    await scope.open(); done('empty_test_scope_limited_roles_markers_and_exclusivity');
    report.stage = 'migration'; await scope.migrate();
    database = new PostgresDatabase(scope.appConfig());
    check(await database.ready(), 'APP_ROLE_NOT_READY');
    check((await database.pool.query(`SELECT NOT has_database_privilege(current_user,'fincontrol_dev','CONNECT')
      AND NOT pg_has_role(current_user,'fincontrol_test_migrator','MEMBER') AS ok`)).rows[0]?.ok, 'APP_ROLE_ISOLATION_FAILED');
    const auth = await AuthService.create(new PostgresAuthRepository(database.pool));
    app = await createApp({ database, auth, receiptOcr: engine, origins: ['https://localhost'] }, tls);
    report.stage = 'https';
    await app.listen({ host: '127.0.0.1', port: 0 }); // No usa/reemplaza API3443 ni ADB.
    port = app.server.address().port;
    check((await http('GET', '/health/ready')).status === 200, 'HTTPS_NOT_READY');
    let wrongHostRejected = false;
    try { await http('GET', '/health/live', undefined, undefined, 'wrong-host.invalid'); }
    catch { wrongHostRejected = true; }
    check(wrongHostRejected, 'WRONG_TLS_HOST_ACCEPTED'); done('real_TLS_validated_and_wrong_hostname_rejected');
    const payload = index => ({ consent: true, mime: 'image/jpeg', data: images[index].toString('base64') });
    check((await http('POST', '/receipts/extract', payload(0))).status === 401, 'ANONYMOUS_ACCEPTED');
    done('anonymous_denied_before_OCR');
    const pairs = [];
    for (const email of emails) {
      check((await http('POST', '/auth/register', { email, password, name: 'Ensayo OCR ficticio' })).status === 202, 'REGISTER_FAILED');
      const login = await http('POST', '/auth/login', { email, password });
      check(login.status === 200, 'LOGIN_FAILED'); pairs.push(login.body.data);
      const profile = await http('GET', '/me', undefined, login.body.data.access_token);
      check(profile.status === 200 && profile.body.data.email === email, 'PROFILE_MISMATCH');
      ids.push(profile.body.data.id);
      tokenHashes.push(digest(login.body.data.access_token), digest(login.body.data.refresh_token));
    }
    check(ids[0] !== ids[1], 'IDENTITIES_NOT_DISTINCT'); done('real_registration_Argon2_login_and_distinct_profiles');
    const [a, b] = pairs.map(pair => pair.access_token);
    check((await http('GET', '/receipts/ocr', undefined, a)).body.data.available === true, 'OCR_NOT_AVAILABLE');
    check((await http('POST', '/receipts/extract', { ...payload(0), consent: false }, a)).status === 400, 'CONSENT_NOT_ENFORCED');
    check((await http('POST', '/receipts/extract', { ...payload(0), user_id: ids[1] }, a)).status === 400, 'EXTERNAL_OWNER_ACCEPTED');
    done('explicit_consent_and_external_owner_rejected');
    for (const [index, token] of [a, b].entries()) {
      report.stage = index === 0 ? 'ocr_a' : 'ocr_b';
      const response = await http('POST', '/receipts/extract', payload(index), token);
      report.lastOcrHttpStatus = response.status;
      check(response.status === 200 && response.body.data.saved === false, 'OCR_FAILED_OR_SAVED');
      same(response.body.data.candidates, expectedCandidates[index], 'OCR_CANDIDATES_MISMATCH');
      check(response.headers['cache-control'] === 'no-store'
        && response.headers['access-control-allow-origin'] === 'https://localhost'
        && !/raw_text|sampledRssBytes|sessionId|userId/.test(response.text), 'PRIVATE_RESPONSE_LEAK');
      done(`real_OCR_${index === 0 ? 'A' : 'B'}_distinct_result_no_save`);
    }
    report.stage = 'https';
    check((await http('POST', '/receipts/extract', { ...payload(0), data: 'bm90LWltYWdl' }, a)).status === 422, 'INVALID_IMAGE_ACCEPTED');
    done('invalid_image_rejected');
    check((await http('POST', '/auth/logout', undefined, a)).status === 204, 'LOGOUT_A_FAILED');
    check((await http('POST', '/receipts/extract', payload(0), a)).status === 401, 'REVOKED_A_ACCEPTED');
    check((await http('GET', '/receipts/ocr', undefined, b)).status === 200, 'A_LOGOUT_AFFECTED_B');
    check((await http('POST', '/auth/logout', undefined, b)).status === 204, 'LOGOUT_B_FAILED');
    check((await http('GET', '/receipts/ocr', undefined, b)).status === 401, 'REVOKED_B_ACCEPTED');
    done('real_session_revocation_and_other_user_unaffected');
    report.stage = 'cleanup';
    await app.close(); appClosed = true;
    snapshot = await scope.snapshot(); await validateFixtures();
    done('zero_financial_rows_exact_auth_fixtures_and_tokens');
    await scope.removeOwn(validateFixtures); done('verified_own_cleanup_and_final_empty_database');
    report.status = 'completed'; report.stage = 'finished';
  } catch (error) {
    report.status = 'failed'; report.failure = `RECEIPT_HTTPS_FAILED_AT_${report.stage.toUpperCase()}`;
    const safeCodes = ['SYNTHETIC_OCR_FIXTURE_MISMATCH', 'OCR_CANDIDATES_MISMATCH', 'OCR_FAILED_OR_SAVED',
      'PRIVATE_RESPONSE_LEAK', 'HTTPS_REQUEST_FAILED', 'TARGET_NOT_EMPTY', 'INSUFFICIENT_LOCAL_MEMORY'];
    if (safeCodes.includes(error?.message)) report.diagnostic = error.message;
    process.exitCode = 1; // Preservar SQL para diagnóstico; no limpieza en catch/finally.
  } finally {
    for (const image of images) image.fill(0);
    password = '';
    if (app && !appClosed) await app.close().catch(() => { report.appCloseFailed = true; });
    if (!app) { await engine?.close(); await database?.close(); }
    await scope.close();
    writeFileSync(new URL(`../../docs/test-results/phase-10-receipt-https-${id}.json`, import.meta.url),
      JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    console.log(JSON.stringify({ id, status: report.status, stage: report.stage, checks: report.checks.length }));
  }
  return report;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await runReceiptHttps();
