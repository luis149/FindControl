// Inspecciona solo lo versionado/candidato a Git; no lee .env ignorados ni imprime valores.
import { spawnSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const textExtensions = /\.(?:[cm]?[jt]s|tsx|json|md|ya?ml|html|css|scss|xml|properties|gradle|sql|ps1|cmd|bat|sh|txt|example)$/i;
export function privatePath(path) {
  const name = path.split('/').at(-1);
  return (/^\.env(?:\.|$)/.test(name) && !/^\.env(?:\.[\w-]+)*\.example$/.test(name))
    || /\.(?:pem|key|p12|pfx|jks|keystore|dpapi|dump|backup|apk|aab|mobileprovision)$/i.test(name)
    || /^(?:local|keystore|key)\.properties$|^google-services\.json$/.test(name)
    || /^(?:backend\/(?:storage|uploads)\/|backups\/|frontend\/(?:\.tools|www|dist)\/|\.local\/)/.test(path);
}
export function inspectText(text) {
  const problems = [];
  if (/-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/.test(text)) problems.push('PRIVATE_KEY_MATERIAL');
  if (/\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?):\/\/[^/\s:@]+:[^@\s/]+@/i.test(text)) problems.push('DATABASE_URL_WITH_PASSWORD');
  if (/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|AKIA[A-Z0-9]{16})\b/.test(text)) problems.push('PROVIDER_CREDENTIAL');
  return problems;
}
function git(root, args) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw Error('GIT_INSPECTION_FAILED');
  return result.stdout;
}
export function inspectRepository(root) {
  const paths = [...new Set(git(root, ['ls-files', '--cached', '--others', '--exclude-standard', '-z']).split('\0').filter(Boolean))];
  const issues = [];
  for (const path of paths) {
    if (privatePath(path)) { issues.push({ path, code: 'PRIVATE_FILE_CANDIDATE' }); continue; }
    const location = new URL(path, root);
    let stat;
    try { stat = lstatSync(location); }
    catch { issues.push({ path, code: 'CANDIDATE_NOT_READABLE' }); continue; }
    if (stat.isSymbolicLink()) { issues.push({ path, code: 'SYMLINK_REQUIRES_REVIEW' }); continue; }
    if (!stat.isFile()) { issues.push({ path, code: 'NON_FILE_REQUIRES_REVIEW' }); continue; }
    if (!textExtensions.test(path) && !/^\.[^/]+$/.test(path)) continue;
    if (stat.size > 5 * 1024 * 1024) { issues.push({ path, code: 'TEXT_TOO_LARGE_REQUIRES_REVIEW' }); continue; }
    for (const code of inspectText(readFileSync(location, 'utf8'))) issues.push({ path, code });
  }
  // Una .gitignore no protege secretos que ya están en staging o versionados.
  const staged = git(root, ['diff', '--cached', '--no-ext-diff', '--no-textconv', '--unified=0']);
  for (const code of inspectText(staged)) issues.push({ path: '[staging]', code });
  const probes = ['backend/.env', 'backend/.env.test.dpapi', 'frontend/.env', 'private.key',
    'frontend/android/local.properties', 'frontend/.tools/android-debug.keystore'];
  const ignored = spawnSync('git', ['check-ignore', '--no-index', '--stdin'], {
    cwd: root, encoding: 'utf8', input: probes.join('\n') + '\n',
  });
  if (ignored.error || ![0, 1].includes(ignored.status)) throw Error('GIT_IGNORE_INSPECTION_FAILED');
  const matches = new Set(ignored.stdout.trim().split(/\r?\n/));
  for (const path of probes) if (!matches.has(path)) issues.push({ path, code: 'IGNORE_RULE_MISSING' });
  return { candidates: paths.length, issues };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 2) throw Error('NO_ARGUMENTS_ALLOWED');
  try {
    const result = inspectRepository(new URL('../', import.meta.url));
    console.log(`Revisión Git: ${result.candidates} candidatos; ${result.issues.length} hallazgos.`);
    for (const issue of result.issues) console.log(`${issue.code}: ${JSON.stringify(issue.path)}`);
    console.log('No revisa todo el historial ni garantiza ausencia de secretos. Revisar también diff y archivos binarios.');
    if (result.issues.length) process.exitCode = 1;
  } catch {
    console.error('REPOSITORY_CHECK_FAILED: no se confirmó la revisión; no publicar.');
    process.exitCode = 1;
  }
}
