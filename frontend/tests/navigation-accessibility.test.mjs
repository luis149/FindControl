import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
test('estructura: listeners de atrás se liberan al salir de cada página', () => {
  for (const page of ['access','reset-password','shell']) {
    const text = source(`app/features/${page}.page.ts`);
    assert.match(text, /subscribeWithPriority\(10/);
    assert.match(text, /this\.back\?\.unsubscribe\(\)/);
  }
});
test('estructura: ocultación al fondo y sin datos en eventos; no se desactiva Keystore', () => {
  const state = source('app/core/app-state.service.ts');
  assert.match(state, /App\.addListener\('pause'/);
  assert.match(state, /App\.addListener\('appStateChange'/);
  assert.match(state, /await this\.auth\.session\.profile\(\)/);
  assert.match(state, /new Event\('fincontrol:background'\)/);
  assert.doesNotMatch(state, /localStorage|sessionStorage|console\.log|removeAllListeners/);
  assert.match(source('app/app.component.ts'), /\[attr\.inert\]/);
});
test('estructura accesible: foco en títulos, enlaces48px y navegación conserva cinco destinos', () => {
  const shell = source('app/features/shell.page.ts');
  for (const label of ['Inicio','Movimientos','Presupuestos','Metas','Perfil']) assert.ok(shell.includes(`label: '${label}'`));
  assert.match(shell, /tabindex="-1"/);
  assert.match(shell, /section-title'\)\?\.focus/);
  assert.match(source('styles.css'), /a \{[^}]*min-height: 48px/);
});
