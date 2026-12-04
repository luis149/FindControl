// HTML solo debug, sin login, red, almacenamiento web ni datos del propietario.
(() => {
  const state = document.getElementById('state'), request = document.getElementById('request');
  window.__nativeAlertReview = { ready: true, waiting: false, permissionResult: null };
  request.addEventListener('click', async () => {
    request.disabled = true;
    try {
      const result = await window.Capacitor.nativePromise('BudgetAlerts', 'request', {});
      window.__nativeAlertReview.permissionResult = result.granted ? 'granted' : 'denied';
      state.textContent = result.granted ? 'Permiso concedido. Comprobando avisos ficticios…' : 'Permiso no concedido. No se enviarán avisos.';
    } catch {
      window.__nativeAlertReview.permissionResult = 'failed';
      state.textContent = 'No se pudo completar la solicitud. No cambies ajustes: informa al asistente.';
    }
  });
  window.__nativeAlertWait = () => {
    window.__nativeAlertReview.waiting = true;
    state.textContent = 'Comprobación inicial terminada. Pulsa Solicitar permiso a Android y responde al diálogo.';
    request.disabled = false;
  };
  window.__nativeAlertFinish = () => { state.textContent = 'Ensayo terminado. La pantalla se cerrará; los avisos ficticios se retirarán.'; };
})();
