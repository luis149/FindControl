(() => {
  'use strict';
  const cases = globalThis.finControlReviewCases;
  const status = document.getElementById('connection');
  const container = document.getElementById('cases');
  const progress = document.getElementById('progress');
  const connect = document.getElementById('connect');
  const outcomes = new Map();
  let next = null, busy = false, connected = false;
  let reviewKey = new URLSearchParams(location.hash.slice(1)).get('review');
  // No compartir ni imprimir fragmentos de acceso. Mantener clave solo en memoria.
  if (reviewKey) history.replaceState(null, '', location.pathname);
  const cards = new Map();
  function paragraph(className, value) {
    const element = document.createElement('p'); element.className = className; element.textContent = value; return element;
  }
  function update() {
    let decisions = 0;
    const humanFailure = !!container.querySelector('input[value="fail"]:checked');
    for (const item of cases) {
      const card = cards.get(item.id), result = outcomes.get(item.id);
      card.button.disabled = !connected || busy || humanFailure || next !== item.id;
      card.result.textContent = result ? `Resultado observado: ${result.observed}${result.http.length ? ` (Respuestas del servidor: ${result.http.join(', ')}.)` : ''}` : 'Resultado observado: todavía no ejecutado.';
      if (card.section.querySelector('input:checked:not([value="pending"])')) decisions++;
    }
    progress.textContent = `${outcomes.size} pasos ejecutados · ${decisions} valoraciones humanas. Las valoraciones no aprueban automáticamente la fase.`;
  }
  async function api(path, body) {
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(path, {
        method: body ? 'POST' : 'GET', credentials: 'omit', cache: 'no-store', signal: controller.signal,
        headers: { 'X-Review-Key': reviewKey, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!response.ok) throw Error('REVIEW_REQUEST_FAILED');
      return await response.json();
    } finally { clearTimeout(timeout); }
  }
  async function execute(id) {
    if (!connected || busy || next !== id) return;
    busy = true; status.textContent = 'Ejecutando una acción real en el entorno de pruebas. Espera el resultado…'; update();
    try {
      const response = await api('/review/run', { id });
      outcomes.set(id, response.data.outcome); next = response.data.next;
      status.textContent = response.data.outcome.matches
        ? (next ? 'Resultado técnico recibido. Revisa lo observado y marca tu valoración antes de continuar.' : 'Recorrido terminado. Revisa tus marcas y guarda/imprime la hoja. La aprobación humana de fase sigue pendiente.')
        : 'DETENIDO: un resultado no coincidió. Anota el paso y avisa al operador; no repitas acciones.';
    } catch {
      connected = false; next = null;
      status.textContent = 'No se pudo confirmar el resultado. La acción podría haberse realizado. No la repitas: anota el paso y pide revisión al operador.';
    } finally { busy = false; update(); }
  }
  for (const item of cases) {
    const section = document.createElement('article'); section.className = 'case'; section.id = item.id;
    const heading = document.createElement('h2'); heading.textContent = item.title; section.append(heading);
    section.append(paragraph('', `Qué revisas: ${item.purpose}`), paragraph('', `Qué debes hacer: ${item.action}`),
      paragraph('expected', `Qué debe ocurrir: ${item.expected}`));
    const button = document.createElement('button'); button.type = 'button'; button.textContent = item.button; button.disabled = true;
    button.addEventListener('click', () => execute(item.id));
    const result = paragraph('observed', 'Resultado observado: todavía no ejecutado.');
    result.setAttribute('aria-live', 'polite');
    const fieldset = document.createElement('fieldset'), legend = document.createElement('legend');
    legend.textContent = 'Tu valoración (la marcas tú)'; fieldset.append(legend);
    for (const [value, text] of [['pending', 'No revisado'], ['pass', 'Correcto'], ['fail', 'Hay un fallo'], ['blocked', 'No pude revisar']]) {
      const label = document.createElement('label'), input = document.createElement('input');
      input.type = 'radio'; input.name = `decision-${item.id}`; input.value = value; input.checked = value === 'pending';
      input.addEventListener('change', update); label.append(input, document.createTextNode(text)); fieldset.append(label);
    }
    const label = document.createElement('label'); label.htmlFor = `notes-${item.id}`; label.textContent = 'Qué observaste / qué no coincide (sin contraseñas ni datos personales)';
    const notes = document.createElement('textarea'); notes.id = label.htmlFor; notes.rows = 2; notes.maxLength = 700;
    const paper = paragraph('paper-only', 'Observaciones: __________________________________________________');
    notes.addEventListener('input', () => { paper.textContent = notes.value || 'Observaciones: __________________________________________________'; });
    section.append(button, result, fieldset, label, notes, paper); container.append(section);
    cards.set(item.id, { section, button, result });
  }
  const general = document.getElementById('general'), paper = paragraph('paper-only', 'Observaciones generales: _____________________________________________');
  general.after(paper);
  general.addEventListener('input', () => { paper.textContent = general.value || 'Observaciones generales: _____________________________________________'; });
  document.getElementById('print').addEventListener('click', () => window.print());
  if (location.protocol === 'https:' && location.pathname === '/review/' && /^[A-Za-z0-9_-]{43}$/.test(reviewKey || '')) {
    connect.hidden = false;
    connect.addEventListener('click', async () => {
      connect.disabled = true;
      try {
        const response = await api('/review/state');
        if (response.data.blocked) throw Error('REVIEW_BLOCKED');
        connected = true; next = response.data.next;
        for (const outcome of response.data.outcomes) outcomes.set(outcome.id, outcome);
        document.getElementById('run-label').textContent = `Ensayo: ${response.data.runId}. Revisión humana pendiente. Marcas y notas solo en esta pestaña; imprime antes de cerrar.`;
        status.textContent = 'DEMO CONECTADA A API REAL · cuentas ficticias · PostgreSQL de pruebas y SMTP local. Sigue el orden indicado.';
      } catch { status.textContent = 'No se pudo activar la revisión. No ignores advertencias TLS ni repitas escrituras; avisa al operador.'; }
      update();
    }, { once: true });
  }
  update();
})();
