import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { choiceIndex, choiceLabel, namedChoices } from '../dist/tests/choice.js';

test('selector: claves vacías, Unicode y categorías preservadas sin inventar selección ni modificar datos', () => {
  const rows = [{ id: 'A', name: '<img onerror=alert(1)>', type: 'expense', active: false }];
  const before = JSON.stringify(rows), choices = namedChoices(rows, 'Todas', true);
  assert.equal(choices[0].value, '');
  assert.equal(choices[1].value, 'A');
  assert.equal(choices[1].label, '<img onerror=alert(1)> · Gasto (inactiva)');
  assert.equal(choiceLabel(choices, 'missing', 'Elegir'), 'Elegir');
  assert.equal(choiceLabel(choices, '', 'Elegir'), 'Todas');
  assert.equal(JSON.stringify(rows), before);
});
test('selector: teclado Home/End/flechas, wrap y opciones deshabilitadas sin confirmar', () => {
  const choices = [{ value: '', label: 'Todas' }, { value: 'B', label: 'B', disabled: true }, { value: 'C', label: 'C' }];
  assert.equal(choiceIndex(choices, 0, 'ArrowDown'), 2);
  assert.equal(choiceIndex(choices, 2, 'ArrowDown'), 0);
  assert.equal(choiceIndex(choices, 0, 'ArrowUp'), 2);
  assert.equal(choiceIndex(choices, 0, 'End'), 2);
  assert.equal(choiceIndex(choices, 2, 'Home'), 0);
  assert.equal(choiceIndex([], -1, 'Home'), -1);
});
test('selector: CVA, cierre sin commit, sin submit, diálogo local, limpieza y guard de fieldset', () => {
  const source = readFileSync(new URL('../src/app/shared/choice.component.ts', import.meta.url), 'utf8');
  assert.match(source, /NG_VALUE_ACCESSOR/);
  assert.match(source, /\[id\]="controlId\(\)"/);
  assert.match(source, /type="button"/);
  assert.match(source, /<dialog/); assert.match(source, /showModal\(\)/);
  assert.match(source, /aria-haspopup="dialog"/);
  assert.match(source, /role="listbox"/); assert.match(source, /role="option"/);
  assert.match(source, /matches\(':disabled'\)/);
  assert.match(source, /@HostListener\('window:fincontrol:background'\)/);
  assert.match(source, /ngOnDestroy/);
  assert.doesNotMatch(source.slice(source.indexOf('close(restoreFocus'), source.indexOf('choose(value:')), /this\.change\(/);
  assert.match(source, /trigger.focus\(\{ preventScroll: true \}\)/);
  assert.doesNotMatch(source, /innerHTML|fetch\(|localStorage|<select/);
  for (const file of readdirSync(new URL('../src/app/features/', import.meta.url))) {
    if (!/\.(html|ts)$/.test(file)) continue;
    assert.doesNotMatch(readFileSync(new URL(`../src/app/features/${file}`, import.meta.url), 'utf8'), /<select\b/, file);
  }
});
