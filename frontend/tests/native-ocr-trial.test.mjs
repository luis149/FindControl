import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const project = new URL('../experiments/native-ocr-trial/', import.meta.url);
const text = name => readFileSync(new URL(name, project), 'utf8');

test('ensayo nativo usa identificador propio y plugin fijado, sin modificar dependencias habituales', () => {
  const config = JSON.parse(text('package.json'));
  assert.equal(config.private, true);
  assert.equal(config.dependencies['@capacitor-mlkit/text-recognition'], '8.2.2');
  assert.equal(config.dependencies['@capacitor/core'], '9.0.0');
  const app = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(app.dependencies['@capacitor-mlkit/text-recognition'], undefined);
  assert.match(text('app/build.gradle'), /applicationId 'ec\.fincontrol\.ocrtrial'/);
  assert.doesNotMatch(text('app/build.gradle'), /applicationId ['"]ec\.fincontrol\.app['"]/);
});
test('manifiesto de ensayo retira INTERNET y no solicita cámara/galería/almacenamiento', () => {
  const manifest = text('app/src/main/AndroidManifest.xml');
  assert.match(manifest, /android\.permission\.INTERNET" tools:node="remove"/);
  assert.doesNotMatch(manifest, /android\.permission\.(?:CAMERA|READ_MEDIA_IMAGES|READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE)/);
  assert.match(manifest, /android:allowBackup="false"/);
});
test('fotos ficticias solo pertenecen a assets del APK de tests, no al APK principal del ensayo', () => {
  assert.match(text('app/build.gradle'), /androidTest\.assets\.srcDir/);
  assert.doesNotMatch(text('app/build.gradle'), /main\.assets\.srcDir|receipt-fixtures/);
  const preparation = readFileSync(new URL('../operations/native-ocr-trial.mjs', import.meta.url), 'utf8');
  assert.match(preparation, /FIXTURE_HASH_CHANGED/);
  assert.match(preparation, /PLUGIN_INTEGRITY_MISMATCH/);
  assert.match(preparation, /--ignore-scripts/);
  assert.doesNotMatch(preparation, /adb\.exe|install-multiple|uninstall|pm clear/);
});
test('compilación de ensayo conserva SDK/AGP del proyecto sin downgrade o forzar peers', () => {
  assert.match(text('build.gradle'), /gradle:9\.4\.1/);
  assert.match(text('build.gradle'), /apply from: '\.\.\/\.\.\/android\/variables.gradle'/);
  assert.match(text('gradle.properties'), /android\.builder\.sdkDownload=false/);
  const preparation = readFileSync(new URL('../operations/native-ocr-trial.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(preparation, /legacy-peer-deps|--force/);
});
test('prueba Android no guarda texto OCR ni usa cuentas; verifica hash, controles y limpieza propia', () => {
  const source = text('app/src/androidTest/java/ec/fincontrol/ocrtrial/NativeOcrTest.java');
  assert.match(source, /PHOTO_HASH/);
  assert.match(source, /PRINT_HASH/);
  assert.match(source, /rawTextSaved", false/);
  assert.match(source, /financialApiUsed", false/);
  assert.match(source, /LEGIBLE_PHOTO_NOT_RECOGNIZED/);
  assert.match(source, /OWNED_FIXTURE_CLEANUP_FAILED/);
  assert.doesNotMatch(source, /put\("text"|println\(text\)|openCamera|ACTION_GET_CONTENT/);
});
test('runner Android rechaza paquetes existentes y reserva intento; no borra ni reemplaza apps', () => {
  const runner = readFileSync(new URL('../operations/run-native-ocr-trial.mjs', import.meta.url), 'utf8');
  assert.match(runner, /ISOLATED_PACKAGE_ALREADY_EXISTS_DO_NOT_OVERWRITE/);
  assert.match(runner, /device-attempt\.json/);
  assert.match(runner, /flag: 'wx'/);
  assert.match(runner, /device\(\['install', '--no-streaming', path\.join/);
  assert.match(runner, /mainApkUnchanged: mainApk\(\) === before/);
  assert.doesNotMatch(runner, /uninstall|pm clear|shell', 'rm/);
});
