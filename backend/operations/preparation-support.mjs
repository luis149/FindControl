// Preparación local, sin conexiones SQL ni cambios de confianza.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { buildPgAdminScripts } from '../tests/pgadmin-bootstrap.mjs';

export function developmentScripts(values) {
  // Adaptación fija de la plantilla ya probada: ningún identificador libre.
  return buildPgAdminScripts(values).map(sql => sql
    .replaceAll('fincontrol_test', 'fincontrol_dev')
    .replaceAll('FinControl isolated test bootstrap', 'FinControl isolated development bootstrap'));
}
export function assertFreshDirectory(directory) {
  if (existsSync(directory)) throw new Error('PREPARATION_ALREADY_EXISTS');
}
export function validateDevelopmentCredentials(value) {
  return value?.mode === 'development_preparation'
    && value.host === '127.0.0.1' && value.port === 5432
    && value.database === 'fincontrol_dev'
    && value.migrator?.user === 'fincontrol_dev_migrator'
    && value.application?.user === 'fincontrol_dev_app'
    && /^[0-9a-f]{64}$/.test(value.migrator?.password)
    && /^[0-9a-f]{64}$/.test(value.application?.password)
    && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value.marker);
}
export const developmentGrants = `
REVOKE ALL ON SCHEMA fincontrol FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA fincontrol FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA fincontrol FROM PUBLIC;
GRANT USAGE ON SCHEMA fincontrol TO fincontrol_dev_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA fincontrol TO fincontrol_dev_app;
GRANT EXECUTE ON FUNCTION fincontrol.protect_global_categories() TO fincontrol_dev_app;
REVOKE ALL ON TABLE public.fincontrol_migrations FROM fincontrol_dev_app;
`;
export function restrictPrivateDirectory(directory) {
  const script = `
    $ErrorActionPreference = 'Stop'
    $sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
    $acl = New-Object System.Security.AccessControl.DirectorySecurity
    $acl.SetAccessRuleProtection($true, $false)
    $rule = New-Object System.Security.AccessControl.FileSystemAccessRule($sid, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
    $acl.AddAccessRule($rule)
    Set-Acl -LiteralPath $env:FINCONTROL_PRIVATE_DIRECTORY -AclObject $acl
    $actual = Get-Acl -LiteralPath $env:FINCONTROL_PRIVATE_DIRECTORY
    if (-not $actual.AreAccessRulesProtected) { exit 2 }
    foreach ($entry in $actual.Access) {
      if ($entry.IdentityReference.Translate([System.Security.Principal.SecurityIdentifier]).Value -ne $sid.Value) { exit 3 }
    }
  `;
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
    env: { ...process.env, FINCONTROL_PRIVATE_DIRECTORY: directory },
    encoding: 'utf8', windowsHide: true, timeout: 15000,
  });
  if (result.error || result.status !== 0) throw new Error('PRIVATE_DIRECTORY_ACL_FAILED');
}
export function restrictPrivateFile(file) {
  const script = `
    $ErrorActionPreference = 'Stop'
    $sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
    $acl = New-Object System.Security.AccessControl.FileSecurity
    $acl.SetAccessRuleProtection($true, $false)
    $rule = New-Object System.Security.AccessControl.FileSystemAccessRule($sid, 'FullControl', 'Allow')
    $acl.AddAccessRule($rule)
    Set-Acl -LiteralPath $env:FINCONTROL_PRIVATE_FILE -AclObject $acl
    $actual = Get-Acl -LiteralPath $env:FINCONTROL_PRIVATE_FILE
    if (-not $actual.AreAccessRulesProtected) { exit 2 }
    foreach ($entry in $actual.Access) {
      if ($entry.IdentityReference.Translate([System.Security.Principal.SecurityIdentifier]).Value -ne $sid.Value) { exit 3 }
    }
  `;
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
    env: { ...process.env, FINCONTROL_PRIVATE_FILE: file },
    encoding: 'utf8', windowsHide: true, timeout: 15000,
  });
  if (result.error || result.status !== 0) throw new Error('PRIVATE_FILE_ACL_FAILED');
}
export const rootConfig = `[req]
prompt = no
distinguished_name = subject
x509_extensions = ca_extensions
[subject]
CN = FinControl Local Development CA
[ca_extensions]
basicConstraints = critical,CA:true,pathlen:0
keyUsage = critical,keyCertSign,cRLSign
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid:always
nameConstraints = critical,@constraints
[constraints]
permitted;DNS.1 = localhost
permitted;IP.1 = 127.0.0.1/255.255.255.255
permitted;IP.2 = ::1/ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff
`;
export const serverConfig = `[req]
prompt = no
distinguished_name = subject
req_extensions = server_extensions
[subject]
CN = localhost
[server_extensions]
basicConstraints = critical,CA:false
keyUsage = critical,digitalSignature,keyEncipherment
extendedKeyUsage = serverAuth
subjectAltName = @hosts
subjectKeyIdentifier = hash
[hosts]
DNS.1 = localhost
IP.1 = 127.0.0.1
IP.2 = ::1
`;
export function opensslRun(executable, directory, args, passphrase) {
  const result = spawnSync(executable, args, {
    cwd: directory, windowsHide: true, encoding: 'utf8', timeout: 60000,
    env: { ...process.env, FINCONTROL_CA_PASSPHRASE: passphrase ?? '' },
  });
  if (result.error || result.status !== 0) throw new Error('OPENSSL_OPERATION_FAILED');
  return result.stdout;
}
