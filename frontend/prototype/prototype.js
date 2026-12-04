// Prototipo desechable de fase 3; no es el frontend Angular de fase 6.
// Datos sintéticos constantes: no red, almacenamiento ni credenciales.
'use strict';
const pages = ['Inicio', 'Movimientos', 'Presupuestos', 'Metas', 'Perfil'];
const paths = [
  'M3 10 12 3l9 7M5 9v12h5v-7h4v7h5V9',
  'M4 6h16M4 12h16M4 18h16M6 4v4M18 10v4',
  'M5 4h14v17H5zM8 2v4M16 2v4M8 10h8M8 14h5',
  'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 12l9-9M16 3h5v5',
  'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 8 0 0 1 16 0v2Z',
];
const fixtures = [
  { name: 'Supermercado', category: 'Alimentación', time: '10:24', amount: '42.30', type: 'expense', day: 'Hoy, 27 nov 2026', icon: 'A' },
  { name: 'Salario', category: 'Trabajo', time: '08:15', amount: '850.00', type: 'income', day: 'Hoy, 27 nov 2026', icon: '↑' },
  { name: 'Gasolina', category: 'Transporte', time: '17:32', amount: '25.00', type: 'expense', day: 'Ayer, 26 nov 2026', icon: 'T' },
  { name: 'Restaurante', category: 'Alimentación', time: '13:20', amount: '18.50', type: 'expense', day: 'Ayer, 26 nov 2026', icon: 'A' },
];
const main = document.querySelector('main');
const dialog = document.querySelector('#editor');
let currentPage = 'Inicio';
let currentState = 'ready';
let filter = 'all';
let search = '';
let balanceHidden = false;
let dialogKind = '';
let returnFocus = null;
let activeMovement = fixtures[0];
let availableAmount = '250.00';
let dirty = false;
let pendingExit = null;
const discard = document.querySelector('#discard');

function announce(message) { document.querySelector('#announcement').textContent = message; }
function movements(items) {
  return items.map((item) => `<div class="movement">
    <span class="badge ${item.type}">${item.icon}</span>
    <button type="button" data-dialog="edit" data-fixture="${fixtures.indexOf(item)}" aria-label="Ver o editar ${item.name} de ejemplo"><strong>${item.name}</strong><small>${item.category}</small></button>
    <div class="money ${item.type}">${item.type === 'income' ? '+' : '−'} $ ${item.amount}<small>${item.time}</small></div>
  </div>`).join('');
}
function home() {
  return `<div class="stack">
    <section class="card balance" aria-label="Saldo general de ejemplo"><div class="row"><span>Saldo disponible</span><button type="button" id="hide-balance" aria-pressed="${balanceHidden}" aria-label="${balanceHidden ? 'Mostrar' : 'Ocultar'} importes">${balanceHidden ? 'Mostrar' : 'Ocultar'}</button></div>
      <p class="amount">${balanceHidden ? '••••••' : '$ 485.50'}</p><p>Saldo general · USD</p></section>
    <div class="pair"><section class="card income-card"><h2 class="income">↑ Ingresos</h2><p class="metric income">${balanceHidden ? '••••' : '$ 850.00'}</p><small>Noviembre 2026</small></section>
    <section class="card expense-card"><h2 class="expense">↓ Gastos</h2><p class="metric expense">${balanceHidden ? '••••' : '$ 364.50'}</p><small>Noviembre 2026</small></section></div>
    <section class="card"><h2 class="section-title">Resumen mensual</h2><div class="chart"><div class="donut" aria-hidden="true"></div><ul class="legend" aria-label="Distribución ficticia de gastos"><li>Vivienda <b>32%</b></li><li>Alimentación <b>24%</b></li><li>Transporte <b>16%</b></li><li>Ocio <b>10%</b></li><li>Otros <b>18%</b></li></ul></div></section>
    <section class="card"><div class="row"><h2>Últimos movimientos</h2><button type="button" data-page="Movimientos">Ver todos</button></div>${balanceHidden ? '<p>Importes ocultos en Inicio.</p>' : movements(fixtures.slice(0, 3))}<small>Muestra parcial; el resumen incluye otros movimientos ficticios.</small></section>
    <section class="card"><h2>Tendencia de ingresos</h2><div class="trend" aria-hidden="true"><span></span><span></span><span></span><span></span></div><p class="muted">${balanceHidden ? 'Importes de tendencia ocultos.' : 'Ago $435 · Sep $670 · Oct $580 · Nov $850'}</p></section>
    <div class="pair"><button type="button" data-page="Metas">Ver mis metas</button><button type="button" data-dialog="ai">Asistente IA</button></div>
  </div>`;
}
function movementPage() {
  return `<label for="search">Buscar movimientos</label><input id="search" type="search" placeholder="Descripción o categoría" autocomplete="off">
    <div class="filters" aria-label="Tipo de movimiento">${[['all', 'Todos'], ['income', 'Ingresos'], ['expense', 'Gastos']].map(([value, label]) => `<button type="button" data-filter="${value}" aria-pressed="${filter === value}">${label}</button>`).join('')}</div>
    <button type="button" data-dialog="filters">Fecha y categoría</button><div id="movement-list"></div>
    <button type="button" class="primary add" data-dialog="movement">+ Añadir movimiento</button>`;
}
function updateMovementList() {
  const items = fixtures.filter((item) => (filter === 'all' || filter === item.type)
    && `${item.name} ${item.category}`.toLocaleLowerCase('es').includes(search.toLocaleLowerCase('es')));
  let day = '';
  document.querySelector('#movement-list').innerHTML = items.map((item) => {
    const title = item.day !== day ? `<h2 class="group-title">${item.day}</h2>` : '';
    day = item.day;
    return `${title}${movements([item])}`;
  }).join('') || '<p class="card">No hay coincidencias en la muestra. Cambia los filtros.</p>';
}
function budgets() {
  return `<div class="stack"><div class="row"><button type="button" data-dialog="month" aria-label="Mes anterior de ejemplo">‹</button><h2>Noviembre 2026</h2><button type="button" data-dialog="month" aria-label="Mes siguiente de ejemplo">›</button></div>
    <section class="card"><h2>Gasto total del mes</h2><p class="metric">$ 364.50</p><p class="muted">de $ 600.00 · 61%</p><progress max="60000" value="36450" aria-label="Consumo del presupuesto general: 61%"></progress></section>
    <h2>Categorías</h2>
    ${[['Alimentación', '142.30', '200.00', '71', ''], ['Transporte', '58.20', '100.00', '58', ''], ['Vivienda', '120.00', '150.00', '80', 'warning']].map(([name, spent, limit, percent, style]) => `<section class="card budget-card ${style}"><h3>${name}</h3><p>$ ${spent} / $ ${limit} · ${percent}%</p><progress max="100" value="${percent}" aria-label="${name}: ${percent}% consumido"></progress>${style ? '<p class="expense">Aviso: alcanzaste el 80% del límite.</p>' : ''}</section>`).join('')}
    <section class="card budget-card warning"><h3>Compras · Límite $ 0.00</h3><p>Gasto $ 0.01 · Límite cero excedido</p><small>Sin porcentaje: tu intención era no gastar.</small></section>
    <section class="card budget-card"><h3>Caso independiente · Límite alcanzado</h3><p>$ 100.00 / $ 100.00 · 100%</p><progress max="100" value="100" aria-label="Ejemplo independiente: 100% consumido"></progress><p class="expense">Aviso: alcanzaste el 100% del límite.</p><small>No incluido en los totales de Inicio.</small></section>
    <section class="card budget-card"><h3>Caso independiente · Sin gasto permitido</h3><p>Límite $ 0.00 · Gasto $ 0.00</p><small>Sin porcentaje ni alerta mientras no haya gasto.</small></section>
    <button type="button" class="primary" data-dialog="budget">Crear presupuesto</button></div>`;
}
function goals() {
  return `<div class="stack"><section class="card"><h2>Ahorro virtual total</h2><p class="metric income">$ 320.00</p><p>de $ 1800.00 · 18% (redondeado)</p><progress max="180000" value="32000" aria-label="Progreso conjunto de las dos metas principales: aproximadamente 18%"></progress><p class="muted">No cambia tu saldo financiero.</p></section><h2>Mis metas</h2>
    ${[['Viaje a la playa', '250.00', '800.00', '31', '28 feb 2027'], ['Laptop nueva', '70.00', '1000.00', '7', '31 may 2027'], ['Ejemplo de sobreaporte', '250.00', '200.00', '125', 'Meta independiente de demostración']].map(([name, saved, target, percent, date], index) => `<section class="card"><h3>${name}</h3><p>$ ${saved} / $ ${target} · ${percent}%</p><progress max="100" value="${Math.min(Number(percent), 100)}" aria-label="${name}: ${percent}% del objetivo"></progress><small>${date}</small>${index === 2 ? '<p class="notice">Caso separado: no incluido en el total de $320.00. El sobreaporte está permitido.</p>' : ''}<div class="actions"><button type="button" data-dialog="contribution">Aportar</button><button type="button" data-dialog="withdrawal" data-available="${saved}">Retirar</button></div></section>`).join('')}
    <button type="button" class="primary" data-dialog="goal">Crear meta</button></div>`;
}
function profile() {
  return `<div class="stack"><section class="card"><h2>Hola, Alex</h2><p>Perfil de demostración</p><small>USD · America/Guayaquil</small></section>
    <section class="card"><h2>Tu espacio</h2>${[
      ['profile', 'Datos y preferencias', 'Nombre, zona horaria y notificaciones'],
      ['categories', 'Categorías', 'Globales de solo lectura y personalizadas'],
      ['reports', 'Reportes y CSV', 'Diseño previsto · fase 9'],
      ['privacy', 'Privacidad y datos', 'Exportación y eliminación · fase 12'],
      ['ai', 'Asistente IA', 'Desactivado · fase 11 condicionada'],
      ['receipt', 'Facturas', 'OCR desactivado · fase 10 condicionada'],
      ['future', 'Cuentas, deudas y calendario', 'Planificado · fase 16A'],
      ['recurring', 'Gastos recurrentes', 'Planificado · fase 16A'],
      ['future', 'Tema oscuro, biometría y PDF', 'Planificado · fase 16B'],
      ['projection', 'Proyección de saldo', 'Planificado · fase 16B'],
      ['offline-design', 'Modo offline', 'No disponible · fase 16C'],
    ].map(([kind, label, note]) => `<button type="button" class="list-button" data-dialog="${kind}"><span>${label}<small>${note}</small></span><span aria-hidden="true">›</span></button>`).join('')}</section>
    <button type="button" data-dialog="welcome">Ver bienvenida y acceso</button><button type="button" class="danger" data-dialog="logout">Cerrar sesión de ejemplo</button></div>`;
}
const renderers = { Inicio: home, Movimientos: movementPage, Presupuestos: budgets, Metas: goals, Perfil: profile };
const states = {
  loading: ['Cargando tus datos…', 'Espera mientras se consulta la API. No se muestran cifras inventadas.'],
  empty: ['Todavía no hay datos', 'Comienza con un movimiento, presupuesto o meta según esta pantalla.'],
  error: ['No pudimos cargar la información', 'Tus datos no se han modificado. Vuelve a intentarlo.'],
  offline: ['Sin conexión con la API', 'Comprueba la conexión y que la computadora y el backend estén encendidos. No hay guardado offline en el MVP.'],
};
function render(focus = false) {
  document.querySelector('#page-title').textContent = currentPage;
  document.querySelector('#greeting').textContent = currentPage === 'Inicio' ? 'Hola, Alex · Resumen de tus finanzas' : 'Tu dinero, en buenas manos';
  document.querySelector('#navigation').innerHTML = pages.map((page, index) => `<button type="button" data-page="${page}" ${page === currentPage ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[index]}"/></svg>${page}</button>`).join('');
  main.setAttribute('aria-busy', String(currentState === 'loading'));
  if (currentState === 'ready') {
    main.innerHTML = renderers[currentPage]();
    if (currentPage === 'Movimientos') {
      document.querySelector('#search').value = search;
      updateMovementList();
    }
  } else {
    const [title, detail] = states[currentState];
    main.innerHTML = `<section class="state" aria-label="Estado de ${currentPage}"><span class="state-icon" aria-hidden="true">◇</span><h2>${title}</h2><p>${detail}</p><button type="button" class="primary" id="retry">${currentState === 'empty' ? 'Ver ejemplo' : 'Reintentar (simulación)'}</button></section>`;
    announce(title);
  }
  if (focus) document.querySelector('#page-title').focus();
}
function navigate(page) {
  if (!pages.includes(page)) return;
  currentPage = page;
  currentState = 'ready';
  document.querySelector('#demo-state').value = 'ready';
  render(true);
}
const field = (id, label, type = 'text', value = '', attributes = '') => `<label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" value="${value}" autocomplete="off" ${attributes} required>`;
const amountField = (value = '') => `${field('amount', 'Monto en USD', 'text', value, 'inputmode="decimal"')}<small>Hasta dos decimales. Ejemplo: 20.05</small>`;
const notice = '<p class="notice">Solo diseño: no se guarda ni envía información. Usa datos ficticios.</p>';
function movementFields(item = null) {
  const income = item?.type === 'income';
  return `${notice}<label for="type">Tipo</label><select id="type" name="type"><option ${income ? '' : 'selected'}>Gasto</option><option ${income ? 'selected' : ''}>Ingreso</option></select>
    ${amountField(item?.amount ?? '')}<label for="category">Categoría compatible</label><select id="category" name="category">${categoryOptions(income, item?.category)}</select>
    ${field('date', 'Fecha de operación', 'date', item?.day.startsWith('Ayer') ? '2026-11-26' : '2026-11-27')}
    ${field('time', 'Hora de operación (America/Guayaquil)', 'time', item?.time ?? '10:24')}
    ${field('description', 'Descripción (ejemplo)', 'text', item?.name ?? '')}`;
}
function categoryOptions(income, selected) {
  const options = income ? ['Trabajo', 'Otros'] : ['Alimentación', 'Transporte', 'Educación', 'Entretenimiento', 'Salud', 'Vivienda', 'Compras', 'Otros'];
  return options.map((name) => `<option ${name === selected ? 'selected' : ''}>${name}</option>`).join('');
}
function guardExit(action) {
  if (!dirty) { action(); return; }
  pendingExit = action;
  discard.showModal();
}
function secondaryState() {
  const state = document.querySelector('#secondary-state').value;
  const feedback = document.querySelector('#secondary-feedback');
  const ready = state === 'ready';
  document.querySelector('#dialog-fields').hidden = !ready;
  document.querySelector('#editor-form [type="submit"]').hidden = !ready;
  feedback.hidden = ready;
  feedback.replaceChildren();
  feedback.setAttribute('aria-busy', String(state === 'loading'));
  if (!ready) {
    const [title, detail] = states[state];
    const paragraph = document.createElement('p');
    paragraph.textContent = `${title} ${detail} Variante ilustrativa: no se ha consultado ningún servicio.`;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.id = 'secondary-retry';
    retry.textContent = 'Volver al diseño de ejemplo';
    feedback.append(paragraph, retry);
    announce(title);
  }
}
function openDialog(kind, trigger) {
  dialogKind = kind;
  returnFocus = trigger;
  dirty = false;
  if (kind === 'edit' && trigger?.dataset.fixture) activeMovement = fixtures[Number(trigger.dataset.fixture)];
  if (kind === 'withdrawal' && trigger?.dataset.available) availableAmount = trigger.dataset.available;
  const content = {
    movement: ['Nuevo movimiento', movementFields()],
    edit: ['Editar movimiento de ejemplo', `${movementFields(activeMovement)}<button type="button" class="danger" data-dialog="delete">Eliminar movimiento…</button>`],
    delete: ['¿Eliminar movimiento?', '<p>En la app se recalcularán saldo y presupuestos. Cancelar no cambia nada. Esta demostración no elimina datos.</p>'],
    budget: ['Nuevo presupuesto', `${notice}${amountField()}<p>Se admite $0.00: intención de no gastar; no se calcula porcentaje.</p>${field('month', 'Mes', 'month', '2026-11')}<label for="scope">Ámbito</label><select id="scope"><option>General</option><option>Alimentación</option></select>`],
    goal: ['Nueva meta', `${notice}${field('name', 'Nombre de la meta')}${amountField()}${field('date', 'Fecha objetivo', 'date')}`],
    contribution: ['Aporte virtual', `${notice}${amountField()}<p>No es un gasto. No reduce tu saldo. Puedes superar el objetivo.</p>`],
    withdrawal: ['Retiro virtual', `${notice}${amountField()}<p>Acumulado disponible de ejemplo: $ ${availableAmount}. No cambia el saldo financiero.</p>`],
    filters: ['Filtros de movimientos', `${notice}${field('from', 'Desde', 'date', '2026-11-01')}${field('to', 'Hasta', 'date', '2026-11-30')}<label for="filter-category">Categoría</label><select id="filter-category"><option>Todas</option><option>Alimentación</option><option>Transporte</option></select><p>Diseño de filtros; solo búsqueda y tipo funcionan sobre la muestra.</p>`],
    month: ['Seleccionar mes', `${notice}${field('month', 'Mes a consultar', 'month', '2026-11')}`],
    welcome: ['Bienvenido a FinControl', '<p>Tu dinero, en buenas manos.</p><p class="notice">No es una sesión real. No escribas credenciales personales.</p><div class="stack"><button type="button" data-dialog="login">Iniciar sesión (diseño)</button><button type="button" data-dialog="register">Crear cuenta (diseño)</button></div>'],
    login: ['Iniciar sesión', `${notice}${field('email', 'Correo ficticio', 'email', 'alex@example.test')}${field('password', 'Contraseña ficticia', 'password')}<button type="button" data-dialog="recovery">Olvidé mi contraseña</button>`],
    logout: ['Cerrar sesión de ejemplo', '<p>En la app se revocará la sesión y limpiarán datos sensibles. Este prototipo no contiene sesión ni tokens.</p>'],
    ...secondaryDialogs(),
  };
  const [title, fields] = content[kind] || content.future;
  document.querySelector('#dialog-title').textContent = title;
  document.querySelector('#dialog-fields').innerHTML = fields;
  document.querySelector('#form-feedback').textContent = '';
  document.querySelector('#secondary-state').value = 'ready';
  secondaryState();
  if (!dialog.open) dialog.showModal();
  (document.querySelector('#dialog-fields input:not(:disabled), #dialog-fields select, #dialog-fields textarea')
    ?? dialog.querySelector('[data-close]')).focus();
}
document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.page) navigate(button.dataset.page);
  if (button.dataset.dialog) guardExit(() => openDialog(button.dataset.dialog, dialog.open ? returnFocus : button));
  if (button.hasAttribute('data-close')) guardExit(() => dialog.close());
  if (button.id === 'keep-editing') { pendingExit = null; discard.close(); }
  if (button.id === 'discard-changes') {
    dirty = false;
    discard.close();
    const action = pendingExit;
    pendingExit = null;
    action?.();
  }
  if (button.id === 'secondary-retry') {
    document.querySelector('#secondary-state').value = 'ready';
    secondaryState();
  }
  if (button.dataset.filter) { filter = button.dataset.filter; render(); }
  if (button.id === 'hide-balance') { balanceHidden = !balanceHidden; render(); document.querySelector('#hide-balance').focus(); }
  if (button.id === 'retry') { currentState = 'ready'; document.querySelector('#demo-state').value = 'ready'; render(true); announce('Datos ficticios de ejemplo cargados.'); }
  if (button.id === 'notifications') openDialog('notifications', button);
});
document.querySelector('#demo-state').addEventListener('change', (event) => { currentState = event.target.value; render(); });
document.addEventListener('input', (event) => {
  if (event.target.id === 'search') { search = event.target.value; updateMovementList(); }
  if (event.target.closest('#dialog-fields')) dirty = true;
});
document.addEventListener('change', (event) => {
  if (event.target.id === 'secondary-state') secondaryState();
  if (event.target.closest('#dialog-fields')) dirty = true;
  if (event.target.id === 'type') document.querySelector('#category').innerHTML = categoryOptions(event.target.value === 'Ingreso');
});
// Algunos cierres nativos no son cancelables si no hubo activación de usuario.
// Interceptar la tecla evita perder el borrador antes de abrir la confirmación.
dialog.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && dirty) {
    event.preventDefault();
    guardExit(() => dialog.close());
  }
});
dialog.addEventListener('cancel', (event) => {
  if (event.cancelable) { event.preventDefault(); guardExit(() => dialog.close()); }
});
discard.addEventListener('cancel', () => { pendingExit = null; });
discard.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    pendingExit = null;
    discard.close();
  }
});
dialog.addEventListener('close', () => {
  document.querySelector('#editor-form').reset();
  document.querySelector('#dialog-fields').replaceChildren();
  dirty = false;
  if (returnFocus?.isConnected) returnFocus.focus();
});
document.querySelector('#editor-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const values = { available: availableAmount };
  for (const input of document.querySelectorAll('#dialog-fields input, #dialog-fields select')) values[input.id] = input.value;
  values.confirmPassword = values['confirm-password'];
  const validation = prototypeValidation(dialogKind, values);
  for (const input of document.querySelectorAll('[aria-invalid]')) {
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  }
  if (validation) {
    const input = document.getElementById(validation.field);
    document.querySelector('#form-feedback').textContent = validation.message;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', 'form-feedback');
    input.focus();
    return;
  }
  dirty = false;
  document.querySelector('#form-feedback').textContent = 'Simulación terminada. No se guardó, envió ni eliminó información.';
  announce('Simulación terminada, sin cambios en datos.');
});
render();
