// Funciones puras del preparador local; no abren conexiones ni leen secretos.
export function isSafePreflightRetry(previous) {
  const untouched = [
    'roles_created', 'database_created', 'schema_constraints_passed',
    'rollback_verified', 'application_authenticated', 'application_ddl_denied',
  ];
  return previous?.status === 'BLOQUEADA'
    && previous.stage === 'preflight'
    && previous.database === 'fincontrol_test'
    && previous.host === '127.0.0.1'
    && Number.isFinite(Date.parse(previous.finished_at))
    && untouched.every((field) => previous[field] === false);
}

export function passwordInputStep(password, text, key = {}) {
  if (key.ctrl && key.name === 'c') return { action: 'cancel', password: '' };
  if (key.name === 'return' || key.name === 'enter') return { action: 'submit', password };
  if (key.name === 'backspace') {
    return { action: 'continue', password: Array.from(password).slice(0, -1).join('') };
  }
  // AltGr puede marcar Ctrl/Meta aun cuando entrega un carácter imprimible.
  // No recortar, normalizar ni omitir silenciosamente símbolos de contraseñas.
  if (text && !/[\r\n\x00-\x1f\x7f]/u.test(text)) {
    return { action: 'continue', password: password + text };
  }
  return { action: 'continue', password };
}

export function classifyPsqlFailure({ status, errorCode, stderr = '' }) {
  if (errorCode === 'ETIMEDOUT') {
    return { category: 'process_timeout', message: 'La operación excedió el tiempo máximo.' };
  }
  if (/no password supplied|no se (?:ha )?proporcion(?:ado|.?) (?:una )?contrase.a/i.test(stderr)) {
    return { category: 'password_missing', message: 'El cliente no recibió una contraseña.' };
  }
  if (/28P01|password authentication failed|autenti(?:caci|ficaci).*?(?:password|contrase.a)|(?:password|contrase.a).*?(?:incorrect|fall|inv.lid|failed)/i.test(stderr)) {
    return { category: 'authentication_rejected', message: 'PostgreSQL rechazó la autenticación. Revisar la contraseña del usuario postgres, no la contraseña maestra de pgAdmin.' };
  }
  if (/connection refused|conexi.n rehusada|rechaz.*conexi.n|actively refused/i.test(stderr)) {
    return { category: 'connection_refused', message: 'No se pudo conectar al servicio local.' };
  }
  if (/timeout expired|timed out|tiempo.*(?:agot|espera)/i.test(stderr)) {
    return { category: 'connection_timeout', message: 'El servicio no respondió dentro del tiempo de conexión.' };
  }
  if (/does not exist.*database|database.*does not exist|no existe.*base de datos|base de datos.*no existe/i.test(stderr)) {
    return { category: 'database_missing', message: 'La base de conexión indicada no existe.' };
  }
  return status === 2
    ? { category: 'connection_failed', message: 'La conexión no pudo establecerse; causa específica no clasificada.' }
    : { category: 'sql_or_process_failure', message: 'La operación SQL o el proceso no pudo completarse.' };
}
