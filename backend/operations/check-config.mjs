// Valida el entorno y TLS sin conectar BD, escuchar puertos ni imprimir secretos.
import { readFileSync } from 'node:fs';
import { X509Certificate, createPrivateKey, createPublicKey, timingSafeEqual } from 'node:crypto';
import { loadConfig } from '../dist/config.js';
import { fileURLToPath } from 'node:url';

export function checkConfiguration(env, read = readFileSync, now = Date.now()) {
  const config = loadConfig(env);
  const certificate = new X509Certificate(read(config.certFile));
  const privateKey = createPrivateKey(read(config.keyFile));
  const expected = certificate.publicKey.export({ type: 'spki', format: 'der' });
  const actual = createPublicKey(privateKey).export({ type: 'spki', format: 'der' });
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) throw Error('TLS_KEY_MISMATCH');
  if (now < Date.parse(certificate.validFrom) || now >= Date.parse(certificate.validTo)) throw Error('TLS_CERTIFICATE_EXPIRED_OR_NOT_YET_VALID');
  if (certificate.ca || !certificate.checkIP('127.0.0.1')) throw Error('TLS_LOOPBACK_CERTIFICATE_REQUIRED');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
 try {
  if (process.argv.length !== 2) throw Error('NO_ARGUMENTS_ALLOWED');
  checkConfiguration(process.env);
  console.log('Configuración y certificado/clave locales válidos. No se probó conexión, permisos ni esquema PostgreSQL, cadena de confianza o Android.');
 } catch (error) {
  const allowed = new Set(['INVALID_ENVIRONMENT', 'INVALID_DATABASE_CONFIGURATION', 'INVALID_API_PORT',
    'HTTPS_CONFIGURATION_REQUIRED', 'INVALID_CORS_ORIGIN', 'INVALID_RECOVERY_MODE', 'LOCAL_RECOVERY_CONFIGURATION_REQUIRED',
    'INVALID_RECOVERY_ORIGIN', 'TLS_KEY_MISMATCH', 'TLS_CERTIFICATE_EXPIRED_OR_NOT_YET_VALID', 'TLS_LOOPBACK_CERTIFICATE_REQUIRED']);
  console.error(allowed.has(error?.message) ? error.message : 'CONFIG_OR_TLS_FILES_INVALID');
  process.exitCode = 1;
 }
}
