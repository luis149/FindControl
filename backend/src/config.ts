export interface DatabaseConfig {
  host: '127.0.0.1';
  port: 5432;
  database: 'fincontrol_dev' | 'fincontrol_test';
  user: 'fincontrol_dev_app' | 'fincontrol_test_app';
  password: string;
}
export interface AppConfig {
  port: number;
  certFile: string;
  keyFile: string;
  origins: string[];
  database: DatabaseConfig;
  recovery?: { caFile: string; origin: string };
}
export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const test = env['NODE_ENV'] === 'test';
  if (!['development', 'test'].includes(env['NODE_ENV'] ?? '')) throw new Error('INVALID_ENVIRONMENT');
  const database = test ? 'fincontrol_test' : 'fincontrol_dev';
  const user = test ? 'fincontrol_test_app' : 'fincontrol_dev_app';
  if (env['DB_HOST'] !== '127.0.0.1' || env['DB_PORT'] !== '5432'
      || env['DB_NAME'] !== database || env['DB_USER'] !== user || !env['DB_PASSWORD']) {
    throw new Error('INVALID_DATABASE_CONFIGURATION');
  }
  const portText = env['API_PORT'] ?? '3443';
  const port = Number(portText);
  if (!/^\d+$/.test(portText) || !Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('INVALID_API_PORT');
  const certFile = env['TLS_CERT_FILE'];
  const keyFile = env['TLS_KEY_FILE'];
  if (!certFile || !keyFile) throw new Error('HTTPS_CONFIGURATION_REQUIRED');
  const origins = (env['CORS_ORIGINS'] ?? '').split(',').map(value => value.trim()).filter(Boolean);
  for (const origin of origins) {
    try {
      const parsed = new URL(origin);
      if (parsed.protocol !== 'https:' || parsed.origin !== origin || parsed.username || parsed.password) throw new Error();
    } catch { throw new Error('INVALID_CORS_ORIGIN'); }
  }
  const mode = env['RECOVERY_MODE'] ?? 'disabled';
  if (!['disabled', 'local-test'].includes(mode)) throw Error('INVALID_RECOVERY_MODE');
  let recovery: AppConfig['recovery'];
  if (mode === 'local-test') {
    const caFile = env['RECOVERY_CA_FILE'], origin = env['RECOVERY_ORIGIN'];
    if (!caFile || !origin) throw Error('LOCAL_RECOVERY_CONFIGURATION_REQUIRED');
    try {
      const parsed = new URL(origin);
      if (parsed.protocol !== 'https:' || !['127.0.0.1', 'localhost'].includes(parsed.hostname)
        || parsed.origin !== origin || parsed.username || parsed.password) throw Error();
    } catch { throw Error('INVALID_RECOVERY_ORIGIN'); }
    recovery = { caFile, origin };
  }
  return { port, certFile, keyFile, origins, database: { host: '127.0.0.1', port: 5432, database, user, password: env['DB_PASSWORD'] },
    ...(recovery ? { recovery } : {}) };
}
