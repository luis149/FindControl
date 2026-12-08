import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
test('mascota local transparente con ojos azules y collar rojo, sin scripts ni fotografía personal', () => {
  const svg = source('assets/illustrations/assistant-cat.svg');
  assert.match(svg, /viewBox="170 160 720 820"/);
  assert.match(svg, /id="eye"/); assert.match(svg, /id="collar"/);
  assert.doesNotMatch(svg, /d="M0 0h1000v1100H0z"|<script|<image|<foreignObject|href=/);
  const component = source('app/shared/mascot.component.ts');
  assert.match(component, /alt="" aria-hidden="true"/);
  assert.doesNotMatch(component, /fetch\(|innerHTML|https?:|localStorage/);
});
test('MichiConsulta: nombre aprobado en Inicio/Perfil/asistente, proveedor explícito en privacidad', () => {
  for (const path of ['app/features/reporting.component.html', 'app/features/shell.page.ts', 'app/features/assistant.component.html']) {
    assert.match(source(path), /<app-mascot/);
  }
  const assistant = source('app/features/assistant.component.html');
  assert.doesNotMatch(assistant, /pelusa|class="robot"/i);
  assert.match(assistant, /Autorizo enviar estos datos/);
  assert.match(assistant, /!flow.available \|\| flow.busy/);
  assert.match(assistant, /<h2>MichiConsulta<\/h2><p>Tu asistente financiero<\/p>/);
  assert.match(assistant, /<strong>MichiConsulta<\/strong>/);
  assert.doesNotMatch(assistant, /ASISTENTE CON GEMINI/);
  assert.match(assistant, /Se enviarán a Google Gemini/);
  assert.match(assistant, /Autorizo enviar estos datos a Google Gemini/);
  for (const path of ['app/features/reporting.component.html', 'app/features/shell.page.ts']) {
    assert.match(source(path), /Pregúntale a Michi/);
  }
});
