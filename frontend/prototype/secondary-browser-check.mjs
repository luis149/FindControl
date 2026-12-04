// Complementa las pruebas existentes; solo navegador de escritorio real.
export async function secondaryBrowserChecks({ evaluate, check, command, capture }) {
  const close = async () => evaluate(`new Promise(resolve => {
    document.querySelector('#editor').addEventListener('close', () => resolve(true), {once: true});
    document.querySelector('#editor [data-close]').click();
    if (document.querySelector('#discard').open) document.querySelector('#discard-changes').click();
  })`);
  const input = async (id, value) => evaluate(`(() => {
    const input = document.getElementById(${JSON.stringify(id)});
    input.value = ${JSON.stringify(value)};
    input.dispatchEvent(new Event('input', {bubbles:true}));
  })()`);
  const submit = () => evaluate(`document.querySelector('#editor-form').requestSubmit()`);
  const open = (kind) => evaluate(`openDialog(${JSON.stringify(kind)}, document.querySelector('nav button'))`);
  await command('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const kinds = await evaluate(`Object.keys(secondaryDialogs())`);
  for (const kind of kinds) {
    await open(kind);
    await check(`Wireframe secundario: ${kind}`, `document.querySelector('#editor').open && document.querySelector('#dialog-title').textContent.length > 3 && document.querySelector('#dialog-fields').children.length > 0`);
    await check(`Etiquetas de campos: ${kind}`, `[...document.querySelectorAll('#dialog-fields input, #dialog-fields select, #dialog-fields textarea')].every(e => !!document.querySelector('label[for="' + e.id + '"]') || !!e.closest('label'))`);
    if (['categories', 'reports', 'privacy', 'ai', 'receipt', 'future', 'delete-account', 'category-delete'].includes(kind)) await capture(`secondary-${kind}-390.png`);
    for (const state of ['loading', 'empty', 'error', 'offline']) {
      await evaluate(`document.querySelector('#secondary-state').value = '${state}'; document.querySelector('#secondary-state').dispatchEvent(new Event('change', {bubbles:true}))`);
      await check(`${kind}: variante ${state}`, `document.querySelector('#dialog-fields').hidden && !document.querySelector('#secondary-feedback').hidden && document.querySelector('#secondary-feedback').getAttribute('aria-busy') === '${state === 'loading'}'`);
      await evaluate(`document.querySelector('#secondary-retry').click()`);
      await check(`${kind}: volver desde ${state}`, `!document.querySelector('#dialog-fields').hidden && document.querySelector('#secondary-feedback').hidden`);
    }
    await close();
  }
  await evaluate(`navigate('Movimientos'); filter = 'all'; search = ''; render(); document.querySelector('[data-fixture="1"]').click()`);
  await check('Edición precarga movimiento elegido', `document.querySelector('#amount').value === '850.00' && document.querySelector('#description').value === 'Salario' && document.querySelector('#type').value === 'Ingreso'`);
  await evaluate(`document.querySelector('#type').value = 'Gasto'; document.querySelector('#type').dispatchEvent(new Event('change', {bubbles:true}))`);
  await check('Categoría compatible cambia con tipo', `!document.querySelector('#category').textContent.includes('Trabajo')`);
  await close();
  await open('movement');
  await input('description', 'Borrador sintético');
  await evaluate(`document.querySelector('#editor [data-close]').click()`);
  await check('Cancelar requiere confirmar descarte', `document.querySelector('#discard').open && document.querySelector('#description').value === 'Borrador sintético'`);
  await evaluate(`document.querySelector('#keep-editing').click()`);
  await check('Seguir editando conserva campos', `document.querySelector('#editor').open && !document.querySelector('#discard').open && document.querySelector('#description').value === 'Borrador sintético'`);
  await close();
  await check('Descarte explícito limpia campos', `!document.querySelector('#editor').open && document.querySelector('#dialog-fields').children.length === 0`);
  await open('movement');
  await input('description', 'Borrador con teclado');
  await command('Page.bringToFront');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await evaluate(`new Promise(resolve => requestAnimationFrame(() => resolve(true)))`);
  await check('Escape real solicita descarte de borrador', `document.querySelector('#discard').open && document.querySelector('#editor').open`);
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await evaluate(`new Promise(resolve => requestAnimationFrame(() => resolve(true)))`);
  await check('Escape en confirmación conserva edición', `!document.querySelector('#discard').open && document.querySelector('#editor').open && document.querySelector('#description').value === 'Borrador con teclado'`);
  await close();
  await open('movement');
  await input('description', 'Ejemplo');
  await input('amount', '1.001');
  await submit();
  await check('Precisión inválida no se redondea silenciosamente', `document.querySelector('#amount').getAttribute('aria-invalid') === 'true'`);
  await close();
  await evaluate(`navigate('Metas'); document.querySelector('[data-available="70.00"]').click()`);
  await input('amount', '70.01');
  await submit();
  await check('Retiro limitado a la meta seleccionada', `document.querySelector('#form-feedback').textContent.includes('70.00') && document.querySelector('#amount').getAttribute('aria-invalid') === 'true'`);
  await input('amount', '70.00');
  await submit();
  await check('Retiro exacto simulado sin alterar totales', `document.querySelector('#form-feedback').textContent.includes('No se guardó') && document.querySelector('main').textContent.includes('320.00')`);
  await close();
  await open('reports');
  await input('from', '2026-12-01');
  await submit();
  await check('Rango invertido en reporte es error asociado', `document.querySelector('#to').getAttribute('aria-describedby') === 'form-feedback'`);
  await close();
  await open('register');
  await input('name', 'Alex');
  await input('email', 'alex@example.test');
  await input('password', 'contraseña-ficticia-123');
  await input('confirm-password', 'distinta-ficticia-123');
  await evaluate(`document.querySelector('#terms').click()`);
  await submit();
  await check('Registro: confirmación de contraseña coincide', `document.querySelector('#confirm-password').getAttribute('aria-invalid') === 'true'`);
  await close();
  await open('category-delete');
  await check('Categoría en uso exige reasignación y confirmación', `!!document.querySelector('#replacement') && document.querySelector('#reassign-confirm').required && !document.querySelector('#editor-form').checkValidity()`);
  await close();
  await open('delete-account');
  await input('password', 'solo-ejemplo-no-real');
  await input('confirmation', 'eliminar');
  await evaluate(`document.querySelector('#delete-confirm').click()`);
  await submit();
  await check('Borrado requiere texto explícito sin ejecutar operación', `document.querySelector('#confirmation').getAttribute('aria-invalid') === 'true'`);
  await close();
  await evaluate(`navigate('Presupuestos')`);
  await check('Presupuesto 100% y cero sin gasto presentes', `document.querySelector('main').textContent.includes('100% del límite') && document.querySelector('main').textContent.includes('Sin gasto permitido')`);
  for (const width of [320, 440]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true });
    for (const kind of kinds) {
      await open(kind);
      await check(`Diálogo sin desborde ${width}px: ${kind}`, `document.querySelector('#editor').scrollWidth <= document.querySelector('#editor').clientWidth && document.documentElement.scrollWidth <= window.innerWidth`);
      await close();
    }
  }
}
