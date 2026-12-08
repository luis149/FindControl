// Solo dos APK con IDs propios. No reemplaza, borra ni abre FinControl.
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { homedir } from 'node:os';
import path from 'node:path';
import { frontendDirectory, toolsDirectory } from './mobile-toolchain.mjs';

if (process.argv.slice(2).join(' ') !== '--confirm-isolated-android-test') throw Error('EXPLICIT_ANDROID_TRIAL_AUTHORIZATION_REQUIRED');
const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT ?? path.join(homedir(), 'AppData/Local/Android/Sdk');
const adb = path.join(sdk, 'platform-tools/adb.exe');
const id = randomUUID(), output = path.join(toolsDirectory, 'native-ocr-trial');
if (readFileSync(path.join(output, '.fincontrol-native-ocr-owner'), 'utf8') !== 'FinControl native OCR isolated trial DEC-109\n') throw Error('INVALID_TRIAL_OWNER');
const exec = (command, args, timeout = 30000) => {
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true, timeout });
  if (result.status !== 0) throw Error('ANDROID_TRIAL_COMMAND_FAILED');
  return result.stdout;
};
const devices = exec(adb, ['devices']).split(/\r?\n/).filter(line => /\tdevice$/.test(line));
if (devices.length !== 1) throw Error('EXACTLY_ONE_AUTHORIZED_USB_DEVICE_REQUIRED');
const serial = devices[0].split('\t')[0];
const device = (args, timeout) => exec(adb, ['-s', serial, ...args], timeout);
const artifactInspection = JSON.parse(exec(process.execPath,
  [path.join(frontendDirectory, 'operations/inspect-native-ocr-trial.mjs'), '--inspect-isolated-apks'], 60000));
for (const item of artifactInspection.apks) {
  const installed = device(['shell', 'pm', 'list', 'packages', item.packageId])
    .split(/\r?\n/).includes(`package:${item.packageId}`);
  if (installed) throw Error('ISOLATED_PACKAGE_ALREADY_EXISTS_DO_NOT_OVERWRITE');
}
const mainApk = () => {
  const paths = device(['shell', 'pm', 'list', 'packages', '-f', 'ec.fincontrol.app'])
    .split(/\r?\n/).filter(line => line.endsWith('=ec.fincontrol.app'));
  if (!paths.length) return null;
  if (paths.length !== 1) throw Error('UNEXPECTED_MAIN_APP_PACKAGE');
  const file = paths[0].slice('package:'.length, -'=ec.fincontrol.app'.length);
  return device(['shell', 'toybox', 'sha256sum', file]).trim().split(/\s+/)[0];
};
const before = mainApk();
writeFileSync(path.join(output, 'device-attempt.json'), JSON.stringify({ id, status: 'reserved',
  packages: artifactInspection.apks.map(item => item.packageId) }) + '\n', { flag: 'wx' });
let result;
try {
  for (const item of artifactInspection.apks) {
    const response = device(['install', '--no-streaming', path.join(frontendDirectory, item.relativePath)], 120000);
    if (!/\bSuccess\b/.test(response)) throw Error('ISOLATED_APK_INSTALL_FAILED');
  }
  const stdout = device(['shell', 'am', 'instrument', '-w', '-r',
    '-e', 'class', 'ec.fincontrol.ocrtrial.NativeOcrTest',
    'ec.fincontrol.ocrtrial.test/androidx.test.runner.AndroidJUnitRunner'], 180000);
  const line = stdout.split(/\r?\n/).find(value => value.startsWith('INSTRUMENTATION_STATUS: fincontrol_mlkit_report='));
  const metrics = line ? JSON.parse(line.slice('INSTRUMENTATION_STATUS: fincontrol_mlkit_report='.length)) : null;
  const passed = /\bOK \(1 test\)/.test(stdout) && !/FAILURES!!!|INSTRUMENTATION_FAILED/.test(stdout);
  result = { id, decision: 'DEC-109', status: passed ? 'passed' : 'failed', realAndroidRun: true,
    metrics, artifacts: artifactInspection.apks, mainApkUnchanged: mainApk() === before,
    rawTextSaved: false, financialApiUsed: false, galleryOpened: false, cameraOpened: false };
  writeFileSync(path.join(frontendDirectory, `../docs/test-results/phase-10-native-ocr-android-${id}.txt`),
    stdout, { flag: 'wx' });
} catch {
  result = { id, decision: 'DEC-109', status: 'blocked-or-failed', mainApkUnchanged: mainApk() === before,
    rawTextSaved: false, financialApiUsed: false };
}
writeFileSync(path.join(frontendDirectory, `../docs/test-results/phase-10-native-ocr-android-${id}.json`),
  JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(result));
if (result.status !== 'passed' || !result.mainApkUnchanged) process.exitCode = 1;
