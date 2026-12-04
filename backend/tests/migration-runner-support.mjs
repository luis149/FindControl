// Guardias del ensayo; no son un ejecutor de migraciones para producción.
export const migrationName = '1795651200000_core';

export function validateTestCredentials(value) {
  return value?.mode === 'pgadmin_bootstrap'
    && value.host === '127.0.0.1' && value.port === 5432
    && value.database === 'fincontrol_test'
    && value.migrator?.user === 'fincontrol_test_migrator'
    && value.application?.user === 'fincontrol_test_app'
    && /^[0-9a-f]{64}$/.test(value.migrator?.password)
    && /^[0-9a-f]{64}$/.test(value.application?.password)
    && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value.marker);
}

export function fixtureSql(source) {
  const blocks = source.match(/DO \$\$[\s\S]*?\$\$;/g);
  if (blocks?.length !== 2 || !blocks[0].includes('Restricciones verificadas: %')) {
    throw new Error('FIXTURE_STRUCTURE_CHANGED');
  }
  return blocks[0];
}

export function safeRunnerOptions({ dbClient, directory, logger, lockValue }) {
  return {
    dbClient, dir: directory,
    direction: 'up', migrationsTable: 'fincontrol_migrations',
    schema: 'public', migrationsSchema: 'public',
    createSchema: false, createMigrationsSchema: false,
    checkOrder: true, singleTransaction: true,
    noLock: false, fake: false, dryRun: false,
    advisoryLockMode: 'fail', lockValue,
    logger, verbose: false,
  };
}

// El runner real emite BEGIN/COMMIT. En este ensayo, esos límites se convierten
// en SAVEPOINT/RELEASE dentro de una transacción externa que SOLO se revierte.
// Todas las consultas y resultados proceden de PostgreSQL; no hay respuestas simuladas.
export function rollbackOnlyClient(client, counters) {
  let active = false;
  return {
    async query(input, values) {
      const text = typeof input === 'string' ? input : input?.text;
      if (typeof text !== 'string') throw new Error('UNSUPPORTED_QUERY');
      const controls = text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ').trim();
      const command = controls.replace(/;$/, '').toUpperCase();
      const hasValues = (values?.length ?? 0) > 0 || (input?.values?.length ?? 0) > 0;
      if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(command) && hasValues) {
        throw new Error('TRANSACTION_PARAMETERS_FORBIDDEN');
      }
      if (command === 'BEGIN') {
        if (active) throw new Error('NESTED_RUNNER_BOUNDARY');
        const result = await client.query('SAVEPOINT fincontrol_runner_boundary');
        active = true;
        counters.savepoints += 1;
        return result;
      }
      if (command === 'COMMIT') {
        if (!active) throw new Error('NO_RUNNER_BOUNDARY');
        const result = await client.query('RELEASE SAVEPOINT fincontrol_runner_boundary');
        active = false;
        counters.releases += 1;
        return result;
      }
      if (command === 'ROLLBACK') {
        if (!active) throw new Error('NO_RUNNER_BOUNDARY');
        await client.query('ROLLBACK TO SAVEPOINT fincontrol_runner_boundary');
        const result = await client.query('RELEASE SAVEPOINT fincontrol_runner_boundary');
        active = false;
        counters.rollbacks += 1;
        return result;
      }
      if (/^\s*(?:BEGIN|START\s+TRANSACTION|COMMIT|END|ROLLBACK|ABORT|SAVEPOINT|RELEASE|PREPARE\s+TRANSACTION)\b/i.test(controls)
          || /\b(?:COMMIT|ROLLBACK|SAVEPOINT|RELEASE|PREPARE\s+TRANSACTION)\b/i.test(controls)) {
        throw new Error('UNSUPPORTED_TRANSACTION_BOUNDARY');
      }
      return client.query(input, values);
    },
  };
}
