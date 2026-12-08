// Ensayo DEC-109 separado: preparar/compilar solamente, no ADB ni instalación.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import path from 'node:path';
import { frontendDirectory, toolsDirectory, portableNode, portableNpm,
  verifyPortableNode, mobileEnvironment } from './mobile-toolchain.mjs';

const action = process.argv[2];
if (process.argv.length !== 3 || !['prepare', 'build', 'build-test'].includes(action)) throw Error('EXPLICIT_TRIAL_ACTION_REQUIRED');
verifyPortableNode();
const project = path.join(frontendDirectory, 'experiments/native-ocr-trial');
const output = path.join(toolsDirectory, 'native-ocr-trial');
const owner = path.join(output, '.fincontrol-native-ocr-owner');
if (action === 'prepare') {
  if (existsSync(output)) throw Error('TRIAL_DIRECTORY_ALREADY_EXISTS_INSPECT_FIRST');
  mkdirSync(path.join(output, 'fixtures'), { recursive: true });
  writeFileSync(owner, 'FinControl native OCR isolated trial DEC-109\n', { flag: 'wx' });
  const fixtures = [
    ['WhatsApp Image 2026-12-07 at 19.06.22.jpeg', 'handwritten.jpg', '93b525e2064408fa242998229c3b73807566891ab9b5d9af2b3ba6f3dbcbc7c3'],
    ['FinControl-OCR-VALIDADA-bea8d9f4.jpg', 'printed.jpg', '719650f62a54a8c345f9d6fc3ef2d804165da9648408f2eaee5b5155e3197dfb'],
  ];
  for (const [source, name, expected] of fixtures) {
    const bytes = readFileSync(path.join(frontendDirectory, '../backend/storage/receipt-fixtures', source));
    try {
      if (createHash('sha256').update(bytes).digest('hex') !== expected) throw Error('FIXTURE_HASH_CHANGED');
      writeFileSync(path.join(output, 'fixtures', name), bytes, { flag: 'wx' });
    } finally { bytes.fill(0); }
  }
  const result = spawnSync(portableNode, [portableNpm, 'install', '--ignore-scripts', '--no-audit', '--no-fund'],
    { cwd: project, env: mobileEnvironment(), stdio: 'inherit' });
  if (result.status !== 0) throw Error('ISOLATED_NPM_INSTALL_FAILED');
  const lock = JSON.parse(readFileSync(path.join(project, 'package-lock.json')));
  if (lock.packages['node_modules/@capacitor-mlkit/text-recognition'].integrity
    !== 'sha512-5/XZq6mDoGj6riWSAKrDOD0Kzb78ceJYbeqRZZlzhFcp/nIHfAMVkHlVZKWSRp2+OWGR1HJbrCnOtQUV0oPQlw==') throw Error('PLUGIN_INTEGRITY_MISMATCH');
  console.log('Ensayo privado preparado. No se ejecutó código npm descargado ni ADB.');
} else {
  if (readFileSync(owner, 'utf8') !== 'FinControl native OCR isolated trial DEC-109\n') throw Error('TRIAL_OWNER_MISMATCH');
  const android = path.join(frontendDirectory, 'android');
  if (createHash('sha256').update(readFileSync(path.join(android, 'gradle/wrapper/gradle-wrapper.jar'))).digest('hex')
    !== '3b8a25775a69158b5ad2b1d17a80a88dc7b40a352a73eb27d06c612a7ce68e98') throw Error('WRAPPER_HASH_MISMATCH');
  const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT ?? path.join(homedir(), 'AppData/Local/Android/Sdk');
  const env = { ...mobileEnvironment(), ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk,
    GRADLE_USER_HOME: path.join(toolsDirectory, 'gradle-home'),
    ANDROID_USER_HOME: path.join(toolsDirectory, 'android-user-home') };
  const targets = action === 'build-test' ? ':app:assembleDebugAndroidTest :app:lintDebug'
    : ':app:assembleDebug :app:assembleDebugAndroidTest :app:lintDebug';
  const command = `gradlew.bat --no-daemon --console=plain --project-dir ..\\experiments\\native-ocr-trial ${targets}`;
  const result = spawnSync('cmd.exe', ['/d', '/s', '/c', command], { cwd: android, env, stdio: 'inherit' });
  process.exitCode = result.status ?? 1;
}
