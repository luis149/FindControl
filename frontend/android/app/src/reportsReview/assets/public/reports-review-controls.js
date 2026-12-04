// QA de DOM Angular real + plugin CSV real. Activación y selectores requieren al humano.
(() => {
  const probe = window.__reportsProbe;
  const requiredInitialChecks = ['dashboard_totals_and_historical_balance', 'empty_month', 'applied_filter_summary',
    'network_error_and_retry', 'csv_uses_applied_not_edited_filter', 'native_save_cancel_and_cleanup',
    'native_save_bytes_and_cleanup', 'native_chooser_opened_only'];
  const native = (method, options = {}) => window.Capacitor.nativePromise('ReportsReview', method, options);
  const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
  const require = (value, code) => { if (!value) throw Error(code); };
  const until = async predicate => {
    await wait(100); // Permitir render Angular antes de consultar DOM del estado anterior.
    for (let n = 0; n < 100; n++) { if (predicate()) return; await wait(100); }
    throw Error('DOM_EXPECTATION_TIMEOUT');
  };
  const input = (id, value) => {
    const field = document.getElementById(id); require(field, 'FIELD_REQUIRED'); field.value = value;
    field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  };
  const click = text => {
    const button = [...document.querySelectorAll('app-shell button')].find(button => button.textContent.trim() === text);
    require(button && !button.disabled, 'BUTTON_REQUIRED'); button.click();
  };
  const text = () => document.querySelector('app-reporting')?.textContent || '';
  const ready = () => !!document.querySelector('app-reporting .totals') && !text().includes('Cargando tus estadísticas');
  let panel, toggle, status, id, started = false, busy = false, continuation = false;
  const checkpoint = async () => native('record', { state: probe.state, checks: probe.checks });
  async function capture(name) {
    panel.hidden = true;
    toggle.hidden = true;
    document.querySelector('ion-content')?.scrollToTop(0);
    await wait(300);
    try { await native('capture', { name }); } finally { panel.hidden = false; toggle.hidden = false; }
  }
  async function automatic() {
    require(!started, 'ALREADY_STARTED'); started = true;
    ({ id } = await native('begin'));
    probe.id = id; probe.state = 'EN_PROGRESO';
    await until(() => !!document.getElementById('email'));
    input('email', 'reports@example.test'); input('password', 'Contraseña ficticia de revisión');
    document.querySelector('app-access form').requestSubmit();
    await until(() => !!document.getElementById('dashboard-month') && ready());
    input('dashboard-month', '2026-12'); click('Actualizar');
    await until(ready);
    require(text().includes('100.10') && text().includes('20.05') && text().includes('80.05'), 'TOTALS_MISMATCH');
    require(document.querySelector('.balance-amount').textContent.includes('••••••'), 'BALANCE_NOT_HIDDEN');
    click('Mostrar saldo'); await until(() => document.querySelector('.balance-amount').textContent.includes('130.05'));
    probe.checks.dashboard_totals_and_historical_balance = true;
    await capture('dashboard');
    input('dashboard-month', '2026-11'); click('Actualizar'); await until(ready);
    require(text().includes('No hay gastos para este periodo') && text().includes('Aún no tienes movimientos'), 'EMPTY_STATE_MISMATCH');
    probe.checks.empty_month = true; await capture('empty');
    click('Consultar reportes');
    await until(() => !!document.getElementById('report-type') && ready());
    input('report-from', '2026-12-01'); input('report-to', '2027-01-01');
    input('report-type', 'expense'); click('Consultar reporte'); await until(ready);
    require(text().includes('-20.05'), 'FILTER_TOTAL_MISMATCH');
    probe.checks.applied_filter_summary = true;
    probe.failRead = true; click('Consultar reporte');
    await until(() => !!document.getElementById('report-error'));
    click('Reintentar'); await until(ready);
    probe.checks.network_error_and_retry = true;
    require([...document.querySelectorAll('app-reporting button')].some(button => button.textContent.trim() === 'Guardar CSV…' && !button.disabled), 'NATIVE_CSV_NOT_AVAILABLE');
    await capture('summary');
    // Cambio SIN consultar: el CSV debe seguir exportando gastos, no este ingreso sin aplicar.
    input('report-type', 'income');
    await checkpoint();
    status.textContent = `Automático correcto. ID ${id}. Ahora pulsa Guardar CSV… en Reportes y CANCELA el selector Android. Luego pulsa «Comprobar cancelación» aquí. No uses cuentas/apps externas; para guardar elige Descargas local y nombre fincontrol-prueba-${id}.csv.`;
  }
  function requireAppliedCsv() {
    require(probe.csvQueries.at(-1)?.type === 'expense', 'UNAPPLIED_FILTER_EXPORTED');
    probe.checks.csv_uses_applied_not_edited_filter = true;
  }
  function exportMessage() { return document.querySelector('.export-panel [role="status"]')?.textContent || ''; }
  async function cancelled() {
    require(exportMessage().includes('Exportación cancelada'), 'CANCEL_NOT_CONFIRMED');
    requireAppliedCsv();
    require((await native('inspect')).temporary_files === 0, 'CANCEL_CACHE_NOT_EMPTY');
    probe.checks.native_save_cancel_and_cleanup = true; await checkpoint();
    status.textContent = 'Cancelación y filtro aplicado comprobados. Ahora pulsa Guardar CSV… y guarda en Descargas LOCAL con el nombre único indicado arriba. Vuelve y pulsa «Comprobar guardado».';
  }
  async function saved() {
    require(exportMessage().includes('CSV escrito'), 'SAVE_NOT_CONFIRMED');
    const inspection = await native('inspect', { expectedCsv: probe.lastCsv });
    require(inspection.saved_document_matches && inspection.temporary_files === 0, 'SAVED_BYTES_OR_CLEANUP_MISMATCH');
    probe.checks.native_save_bytes_and_cleanup = true; await checkpoint();
    status.textContent = 'Archivo elegido leído y comparado byte por byte: correcto. Pulsa Compartir CSV… para abrir el selector Android, vuelve SIN enviar a terceros y pulsa «Comprobar selector».';
  }
  async function shared() {
    require(exportMessage().includes('Se abrió el selector de Android'), 'CHOOSER_NOT_CONFIRMED');
    require((await native('inspect')).temporary_files > 0, 'SHARED_CACHE_MISSING');
    probe.checks.native_chooser_opened_only = true; await checkpoint();
    status.textContent = 'Selector abierto, NO se afirma envío. Ahora pulsa Retirar copias temporales y luego «Comprobar retirada».';
  }
  async function cleaned() {
    require((await native('inspect')).temporary_files === 0, 'CACHE_NOT_EMPTY');
    probe.checks.manual_temporary_cleanup = true; await checkpoint();
    status.textContent = 'Copias temporales retiradas. Para verificar cierre: ve a Perfil y pulsa Cerrar sesión; después pulsa «Finalizar revisión». El CSV guardado en Descargas no se elimina automáticamente.';
  }
  async function resume() {
    require(!started, 'REVIEW_ALREADY_STARTED');
    const saved = await native('resume', { confirmed: true });
    require(saved.source_evidence === 'result.json' && requiredInitialChecks.every(key => saved.checks?.[key] === true), 'SAVED_EVIDENCE_INCOMPLETE');
    started = true; continuation = true; id = saved.id; probe.id = id;
    probe.checks = { ...saved.checks }; probe.state = 'EN_PROGRESO';
    require((await native('inspect')).temporary_files === 0, 'CACHE_NOT_EMPTY');
    probe.checks.temporary_cache_empty_on_resume = true;
    await checkpoint();
    status.textContent = `Retomadas ocho comprobaciones HISTÓRICAS del informe ${id}, sin repetir exportaciones. Temporales actuales vacíos. Pulsa Finalizar revisión: se comprobará una sesión FICTICIA nueva de inicio/cierre. El original no se modifica.`;
  }
  async function verifyFreshSyntheticLogout() {
    await until(() => !!document.getElementById('email'));
    const loginBefore = probe.loginCount, logoutBefore = probe.logoutCount;
    input('email', 'reports@example.test'); input('password', 'Contraseña ficticia de revisión');
    document.querySelector('app-access form').requestSubmit();
    await until(() => !!document.querySelector('app-shell') && ready());
    require(probe.loginCount === loginBefore + 1, 'SYNTHETIC_LOGIN_NOT_OBSERVED');
    const profile = [...document.querySelectorAll('.tabs button')].find(button => button.textContent.includes('Perfil'));
    require(profile, 'PROFILE_TAB_REQUIRED'); profile.click();
    await until(() => [...document.querySelectorAll('app-shell button')].some(button => button.textContent.trim() === 'Cerrar sesión'));
    click('Cerrar sesión');
    await until(() => !!document.getElementById('email') && !document.querySelector('app-shell:not(.ion-page-hidden)'));
    require(probe.logoutCount === logoutBefore + 1, 'SYNTHETIC_LOGOUT_NOT_OBSERVED');
    probe.checks.continuation_fresh_login_logout = true;
  }
  async function finished() {
    const missing = requiredInitialChecks.filter(key => probe.checks[key] !== true);
    require(missing.length === 0, 'REQUIRED_STEPS_INCOMPLETE_' + missing.join('_'));
    require(continuation ? probe.checks.temporary_cache_empty_on_resume === true : probe.checks.manual_temporary_cleanup === true,
      'TEMPORARY_CLEANUP_CHECK_REQUIRED');
    if (continuation) await verifyFreshSyntheticLogout();
    require(!!document.getElementById('email') && (await native('inspect')).temporary_files === 0, 'LOGOUT_NOT_CONFIRMED');
    probe.checks.logout_and_cache_empty = true; probe.state = 'EN_REVISION'; await checkpoint();
    status.textContent = `Revisión técnica completada. ID ${id}. Confirma al asistente cómo viste Inicio/Reportes. La copia de Descargas queda bajo tu control. API/SQL real, entrega a receptor, TTL10min y Excel NO acreditados por esta prueba.`;
  }
  document.addEventListener('DOMContentLoaded', () => {
    panel = document.createElement('aside');
    panel.id = 'reports-review-controls';
    panel.style.cssText = 'position:fixed;z-index:99999;bottom:76px;left:8px;right:8px;max-height:35vh;overflow:auto;background:#fff;border:3px solid #166534;padding:8px;font:14px sans-serif;color:#0f172a';
    toggle = document.createElement('button'); toggle.textContent = 'Mostrar / ocultar guía';
    toggle.style.cssText = 'position:fixed;z-index:100000;top:8px;right:8px;min-height:48px;background:white;color:#064e3b;border:2px solid #166534';
    toggle.addEventListener('click', () => { panel.hidden = !panel.hidden; });
    const title = document.createElement('strong'); title.textContent = 'PRUEBA AISLADA · datos ficticios · sin API/SQL real'; panel.append(title);
    status = document.createElement('p'); status.setAttribute('role', 'status'); status.textContent = 'Pulsa Iniciar revisión. No abre tu cuenta habitual ni envía datos a la red.'; panel.append(status);
    for (const [label, handler] of [['Iniciar revisión', automatic], ['Retomar revisión guardada', resume], ['Comprobar cancelación', cancelled],
      ['Comprobar guardado', saved], ['Comprobar selector', shared], ['Comprobar retirada', cleaned], ['Finalizar revisión', finished]]) {
      const button = document.createElement('button'); button.textContent = label;
      button.style.cssText = 'min-height:48px;margin:4px;border:1px solid #166534;background:white;color:#064e3b';
      button.addEventListener('click', async () => {
        if (busy) { status.textContent = 'Hay una comprobación en curso; espera a que termine.'; return; }
        busy = true;
        button.disabled = true;
        try { await handler(); }
        catch (error) {
          probe.state = 'BLOQUEADA'; status.textContent = `No se declara éxito: ${error.message}. Informa al asistente; no repitas exportaciones sin revisar.`;
          if (id) await checkpoint().catch(() => {});
        } finally { busy = false; button.disabled = false; }
      });
      panel.append(button);
    }
    document.body.append(panel);
    document.body.append(toggle);
  });
})();
