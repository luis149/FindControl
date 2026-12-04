// Puente real, sin red ni almacenamiento web. Cada acción requiere un botón humano.
(() => {
  const element = id => document.getElementById(id);
  const native = (plugin, method, options = {}) => window.Capacitor.nativePromise(plugin, method, options);
  const budget = (method, options) => native('BudgetAlerts', method, options);
  const review = method => native('NotificationReview', method);
  const result = { status: 'PENDIENTE', blocked: false, delivered: false, dedupe: false, cleanup: false };
  const render = () => { element('report').textContent = JSON.stringify(result, null, 2); };
  let eventId;
  const wait = () => new Promise(resolve => window.setTimeout(resolve, 200));
  async function inspectCount(expected) {
    for (let attempt = 0; attempt < 25; attempt++) {
      const data = await review('inspect');
      if (data.active === expected) return data;
      await wait();
    }
    throw Error('El número de avisos activos no coincide. No se declara éxito.');
  }
  function requireCondition(condition, message) { if (!condition) throw Error(message); }
  function action(id, handler) {
    element(id).addEventListener('click', async () => {
      const buttons = [...document.querySelectorAll('button')];
      const enabled = buttons.filter(button => !button.disabled);
      buttons.forEach(button => { button.disabled = true; });
      try { await handler(); }
      catch (error) {
        result.status = 'BLOQUEADA';
        element('state').textContent = error.message || 'Fallo de revisión; envía el resultado al asistente.';
        enabled.forEach(button => { button.disabled = false; });
        element('cleanup').disabled = false;
      }
      render();
    });
  }
  action('prepare', async () => {
    const permission = await budget('request');
    requireCondition(permission.granted, 'Permiso o canal desactivado. Actívalo manualmente en los ajustes de esta app y reintenta el paso 1.');
    result.status = 'EN_PROGRESO';
    element('state').textContent = 'Permiso disponible. Ahora bloquea solo el canal en el paso 2.';
    element('block').disabled = false;
    element('cleanup').disabled = false;
  });
  action('block', async () => {
    await review('settings');
    element('state').textContent = 'Desactiva «Alertas de presupuesto», vuelve y pulsa Comprobar bloqueo.';
    element('verify').disabled = false; element('block').disabled = false; element('cleanup').disabled = false;
  });
  action('verify', async () => {
    const before = await review('inspect');
    requireCondition(before.channelExists && before.channelBlocked, 'El canal no está bloqueado. Desactiva solo «Alertas de presupuesto» y reintenta.');
    requireCondition(before.appEnabled, 'Están desactivadas todas las notificaciones. Actívalas y bloquea solo «Alertas de presupuesto».');
    requireCondition(!(await budget('status')).granted, 'El plugin no detectó el bloqueo del canal.');
    await budget('enable', { enabled: true });
    requireCondition(!(await budget('show', { eventId })).shown, 'El plugin informó entrega con el canal bloqueado.');
    const after = await inspectCount(0);
    requireCondition(!after.reserved, 'El intento bloqueado reservó el evento: no se declara éxito.');
    result.blocked = true; result.status = 'EN_PROGRESO';
    element('state').textContent = 'Bloqueo comprobado: sin aviso y sin consumir el evento. Reactiva el canal en el paso 4.';
    element('restore').disabled = false; element('cleanup').disabled = false;
  });
  action('restore', async () => {
    await review('settings');
    element('state').textContent = 'Reactiva «Alertas de presupuesto», vuelve y pulsa Emitir aviso.';
    element('deliver').disabled = false; element('restore').disabled = false; element('cleanup').disabled = false;
  });
  action('deliver', async () => {
    requireCondition(result.blocked, 'Primero comprueba el bloqueo.');
    requireCondition((await budget('status')).granted, 'El canal o el permiso siguen desactivados. Reactívalos manualmente y reintenta.');
    await budget('enable', { enabled: true });
    requireCondition((await budget('show', { eventId })).shown, 'No se entregó el aviso. Envía este resultado al asistente.');
    const after = await inspectCount(1);
    requireCondition(after.reserved, 'No existe el marcador de entrega.');
    result.delivered = true; result.status = 'EN_PROGRESO';
    element('state').textContent = 'Android registra un aviso activo. Revísalo sin descartarlo; después pulsa el paso 6.';
    element('repeat').disabled = false; element('cleanup').disabled = false;
  });
  action('repeat', async () => {
    requireCondition((await budget('status')).granted, 'El permiso o canal han cambiado. No se puede atribuir la ausencia de aviso al dedupe.');
    await budget('enable', { enabled: true });
    requireCondition(!(await budget('show', { eventId })).shown, 'El mismo evento se volvió a entregar.');
    const after = await inspectCount(1);
    requireCondition(after.reserved, 'Se perdió el marcador de entrega.');
    result.dedupe = true; result.status = 'EN_PROGRESO';
    element('state').textContent = 'Sin duplicación: sigue un solo aviso activo. Pulsa el paso 7 para retirarlo.';
    element('cleanup').disabled = false;
  });
  action('cleanup', async () => {
    await budget('disarm');
    await review('cleanup');
    const after = await inspectCount(0);
    requireCondition(!after.reserved, 'No se pudo retirar el marcador propio.');
    result.cleanup = true;
    result.status = result.blocked && result.delivered && result.dedupe ? 'EN_REVISION' : 'INCOMPLETA';
    element('state').textContent = result.status === 'EN_REVISION'
      ? 'Comprobaciones técnicas correctas. Envía una captura y confirma si viste el aviso. El canal queda según tu ajuste manual.'
      : 'Limpieza completada, pero faltan comprobaciones. Envía este resultado al asistente.';
  });
  (async () => {
    try {
      ({ eventId } = await review('begin'));
      result.eventId = eventId;
      element('state').textContent = 'Lista. Comienza por el paso 1. No cambies ajustes de la app FinControl habitual.';
      element('prepare').disabled = false;
    } catch { element('state').textContent = 'Puente nativo no disponible. No se ha ejecutado la prueba.'; }
    render();
  })();
})();
