import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';

export const bootstrapPaths = [
  'backend/.env.pgadmin-01-roles.sql',
  'backend/.env.pgadmin-02-database.sql',
  'backend/.env.pgadmin-03-permissions.sql',
];

// Solo claves hexadecimales aleatorias generadas localmente: no requiere SASLprep.
export function createScramVerifier(password, salt = randomBytes(16)) {
  if (!/^[0-9a-f]{64}$/.test(password) || !Buffer.isBuffer(salt) || salt.length < 16) {
    throw new Error('Se requiere contraseña aleatoria hexadecimal de 32 bytes y salt de al menos 16 bytes.');
  }
  const salted = pbkdf2Sync(password, salt, 4096, 32, 'sha256');
  const client = createHmac('sha256', salted).update('Client Key').digest();
  const stored = createHash('sha256').update(client).digest('base64');
  const server = createHmac('sha256', salted).update('Server Key').digest('base64');
  salted.fill(0);
  client.fill(0);
  return `SCRAM-SHA-256$4096:${salt.toString('base64')}$${stored}:${server}`;
}

export function buildPgAdminScripts({ marker, migratorVerifier, applicationVerifier }) {
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(marker)) {
    throw new Error('Marcador de preparación inválido.');
  }
  const verifierPattern = /^SCRAM-SHA-256\$4096:[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$/;
  if (![migratorVerifier, applicationVerifier].every((value) => verifierPattern.test(value))) {
    throw new Error('Verificador SCRAM inválido; no se genera SQL.');
  }
  const comment = `FinControl isolated test bootstrap ${marker}`;
  const adminGuard = `
  IF current_database() <> 'postgres' OR current_user <> 'postgres'
     OR current_setting('listen_addresses') <> 'localhost'
     OR inet_server_port() IS DISTINCT FROM 5432
     OR inet_server_addr() IS NULL
     OR inet_server_addr() NOT IN ('127.0.0.1'::inet, '::1'::inet) THEN
    RAISE EXCEPTION 'Usar la sesion administrativa postgres/base postgres en loopback:5432.';
  END IF;`;
  const roles = `-- PASO 1. Abrir en pgAdmin conectado a postgres. Ejecutar archivo completo.
-- Contiene verificadores sensibles: no compartir contenido ni capturas.
BEGIN;
DO $guard$
BEGIN
${adminGuard}
  IF EXISTS (SELECT FROM pg_database WHERE datname = 'fincontrol_test')
     OR EXISTS (SELECT FROM pg_roles WHERE rolname IN ('fincontrol_test_migrator', 'fincontrol_test_app')) THEN
    RAISE EXCEPTION 'Destino o roles ya existen; detenerse sin sobrescribir.';
  END IF;
END;
$guard$;
CREATE ROLE fincontrol_test_migrator LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '${migratorVerifier}';
CREATE ROLE fincontrol_test_app LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '${applicationVerifier}';
COMMENT ON ROLE fincontrol_test_migrator IS '${comment}';
COMMENT ON ROLE fincontrol_test_app IS '${comment}';
COMMIT;
`;
  const database = `-- PASO 2. Mantener conexion a postgres y Auto commit activado.
-- Ejecutar SOLO este archivo, separado del paso 1. No envolver en BEGIN.
-- Si la base ya existe, CREATE falla sin reemplazarla.
CREATE DATABASE fincontrol_test WITH OWNER = fincontrol_test_migrator TEMPLATE = template0 ENCODING = 'UTF8' CONNECTION LIMIT = 10 ALLOW_CONNECTIONS = false;
`;
  const permissions = `-- PASO 3. Mantener conexion administrativa a postgres; NO cambiar a fincontrol_test.
-- Verifica marcas propias antes de habilitar conexiones a la nueva base.
BEGIN;
DO $guard$
BEGIN
${adminGuard}
  IF (SELECT count(*) FROM pg_roles
      WHERE rolname IN ('fincontrol_test_migrator', 'fincontrol_test_app')
        AND shobj_description(oid, 'pg_authid') = '${comment}'
        AND rolcanlogin AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit)) <> 2
     OR NOT EXISTS (
       SELECT FROM pg_database d JOIN pg_roles r ON r.oid = d.datdba
       WHERE d.datname = 'fincontrol_test' AND r.rolname = 'fincontrol_test_migrator'
         AND NOT d.datallowconn
     ) THEN
    RAISE EXCEPTION 'No se acredita preparacion propia con pasos 1 y 2; detenerse.';
  END IF;
END;
$guard$;
REVOKE ALL ON DATABASE fincontrol_test FROM PUBLIC;
GRANT CONNECT ON DATABASE fincontrol_test TO fincontrol_test_migrator, fincontrol_test_app;
COMMENT ON DATABASE fincontrol_test IS '${comment}';
ALTER DATABASE fincontrol_test ALLOW_CONNECTIONS true;
COMMIT;
`;
  return [roles, database, permissions];
}
