import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import path from 'node:path';
import { frontendDirectory, toolsDirectory, mobileEnvironment, verifyPortableNode } from './mobile-toolchain.mjs';

const targets = { version: '--version', assemble: ':app:assembleDebug', unit: ':app:testDebugUnitTest', 'instrumentation-apk': ':app:assembleDebugAndroidTest',
  'notification-review': ':app:assembleNotificationReview :app:lintNotificationReview',
  'reports-review': ':app:assembleReportsReview :app:lintReportsReview',
  'receipt-review': ':app:assembleReceiptReview :app:lintReceiptReview',
  'reports-review-recheck': ':app:assembleReportsReview :app:lintAnalyzeReportsReview --rerun :app:lintReportReportsReview --rerun :app:lintReportsReview --rerun',
  'lint-diagnose': ':app:lintDebug --stacktrace',
  verify: ':app:assembleDebug :app:testDebugUnitTest :app:assembleDebugAndroidTest :app:lintDebug' };
const target = targets[process.argv[2]];
if (!target || process.argv.length !== 3 || process.platform !== 'win32') throw Error('Uso: android-gradle.mjs version|assemble|unit|instrumentation-apk|verify|notification-review (Windows). Sin instalación ni ejecución en teléfono.');
verifyPortableNode();
const android = path.join(frontendDirectory, 'android');
const wrapper = readFileSync(path.join(android, 'gradle/wrapper/gradle-wrapper.jar'));
if (createHash('sha256').update(wrapper).digest('hex') !== '3b8a25775a69158b5ad2b1d17a80a88dc7b40a352a73eb27d06c612a7ce68e98') throw Error('GRADLE_WRAPPER_HASH_MISMATCH');
const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT ?? path.join(homedir(), 'AppData/Local/Android/Sdk');
if (!existsSync(path.join(sdk, 'platform-tools/adb.exe'))) throw Error('ANDROID_SDK_MISSING: no se instala implícitamente.');
const gradleHome = path.join(toolsDirectory, 'gradle-home');
const androidUserHome = path.join(toolsDirectory, 'android-user-home');
mkdirSync(androidUserHome, { recursive: true });
const child = spawn('cmd.exe', ['/d', '/s', '/c', `gradlew.bat --no-daemon --console=plain ${target}`], {
  cwd: android, stdio: 'inherit', shell: false,
  env: { ...mobileEnvironment(), ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk, GRADLE_USER_HOME: gradleHome, ANDROID_USER_HOME: androidUserHome },
});
child.on('error', () => { console.error('No se pudo iniciar Gradle.'); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
