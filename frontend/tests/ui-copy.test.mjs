import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = path => readFileSync(new URL(`../src/app/features/${path}`, import.meta.url), 'utf8');
test('Perfil limpio: oculta alertas/preferencias y aviso técnico sin borrar su implementación', () => {
  const shell = source('shell.page.ts');
  assert.doesNotMatch(shell, /AlertsComponent|<app-alerts|Versión en desarrollo|sin modo offline|Consultar alertas en Perfil/);
  assert.match(shell, /Mi perfil/); assert.match(shell, /Cerrar sesión/);
  assert.match(source('alerts.component.ts'), /Notificaciones de presupuesto/);
  assert.match(source('alerts.component.ts'), /savePreference/);
});
test('Reportes: lenguaje sencillo, privacidad y acciones protegidas; límites internos intactos', () => {
  const html = source('reporting.component.html');
  const panel = html.slice(html.indexOf('class="card export-panel"'));
  assert.match(panel, />Guardar reporte<\/button>/); assert.match(panel, />Compartir reporte<\/button>/);
  assert.doesNotMatch(panel, />[^<]*(?:CSV|5000|5 MiB|10 minutos|tres copias)/);
  assert.match(panel, /información financiera/); assert.match(panel, /Retirar copias temporales/);
  assert.match(panel, /exportCsv\('save'\)/); assert.match(panel, /exportCsv\('share'\)/);
  assert.match(panel, /!summary\(\) \|\| loading\(\) \|\| exporting\(\) \|\| !csvAvailable\(\)/);
});
