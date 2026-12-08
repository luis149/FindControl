// Inspección local de artefactos; no teléfono, red, instalación ni credenciales.
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { homedir } from 'node:os';
import path from 'node:path';
import { frontendDirectory, toolsDirectory } from './mobile-toolchain.mjs';

if (process.argv.slice(2).join(' ') !== '--inspect-isolated-apks') throw Error('EXPLICIT_ARTIFACT_INSPECTION_REQUIRED');
const root = path.join(toolsDirectory, 'native-ocr-trial');
if (readFileSync(path.join(root, '.fincontrol-native-ocr-owner'), 'utf8') !== 'FinControl native OCR isolated trial DEC-109\n') throw Error('INVALID_TRIAL_OWNER');
const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT ?? path.join(homedir(), 'AppData/Local/Android/Sdk');
const tools = path.join(sdk, 'build-tools/36.0.0');
const id = randomUUID(), apks = [];
const run = (command, args) => {
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true });
  if (result.status !== 0) throw Error('ARTIFACT_INSPECTION_FAILED');
  return result.stdout;
};
for (const [name, relative, expected] of [
  ['app', 'build/app/outputs/apk/debug/app-debug.apk', 'ec.fincontrol.ocrtrial'],
  ['instrumentation', 'build/app/outputs/apk/androidTest/debug/app-debug-androidTest.apk', 'ec.fincontrol.ocrtrial.test'],
]) {
  const file = path.join(root, relative);
  const badging = run(path.join(tools, 'aapt.exe'), ['dump', 'badging', file]);
  const packageId = /^package: name='([^']+)'/m.exec(badging)?.[1];
  if (packageId !== expected) throw Error('APK_PACKAGE_ID_MISMATCH');
  const permissions = [...badging.matchAll(/^uses-permission(?:-sdk-\d+)?: name='([^']+)'/gm)].map(match => match[1]);
  const forbidden = ['INTERNET', 'CAMERA', 'RECORD_AUDIO', 'READ_MEDIA_IMAGES', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE'];
  if (permissions.some(permission => forbidden.some(value => permission === `android.permission.${value}`))) throw Error('FORBIDDEN_TRIAL_PERMISSION');
  const files = run(path.join(tools, 'aapt.exe'), ['list', file]).split(/\r?\n/);
  if (name === 'app' && files.some(item => /(?:handwritten|printed)\.jpg$/.test(item))) throw Error('PRIVATE_FIXTURE_IN_MAIN_APK');
  if (name === 'instrumentation' && !['assets/handwritten.jpg', 'assets/printed.jpg'].every(value => files.includes(value))) throw Error('TEST_FIXTURE_MISSING');
  const signature = run('java', ['-jar', path.join(tools, 'lib/apksigner.jar'), 'verify', '--print-certs', file]);
  const signerSha256 = /Signer #1 certificate SHA-256 digest: ([a-f0-9]+)/i.exec(signature)?.[1];
  if (!signerSha256) throw Error('APK_SIGNATURE_UNVERIFIED');
  apks.push({ name, packageId, relativePath: `.tools/native-ocr-trial/${relative}`,
    bytes: statSync(file).size, sha256: createHash('sha256').update(readFileSync(file)).digest('hex'),
    signerSha256, permissions });
}
if (apks[0].signerSha256 !== apks[1].signerSha256) throw Error('APK_SIGNATURES_DIFFER');
const lint = readFileSync(path.join(root, 'build/app/reports/lint-results-debug.xml'), 'utf8');
const lintErrors = (lint.match(/severity="(?:Error|Fatal)"/g) ?? []).length;
const lintWarnings = (lint.match(/severity="Warning"/g) ?? []).length;
if (lintErrors) throw Error('TRIAL_LINT_ERRORS');
const report = { id, decision: 'DEC-109', apks, lintErrors, lintWarnings,
  realAndroidRun: false, accountAccessed: false, installed: false, rawTextSaved: false };
writeFileSync(path.join(frontendDirectory, `../docs/test-results/phase-10-native-ocr-artifacts-${id}.json`),
  JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(report));
