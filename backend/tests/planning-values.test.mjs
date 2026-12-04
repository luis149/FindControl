import test from 'node:test';
import assert from 'node:assert/strict';
import { budgetCents, budgetMonth, goalName, newBudget, newGoal, newGoalEntry, goalEntryType,
  budgetEvents, budgetSummary, planBudgetAlerts, nextGoalTotal, goalSummary } from '../dist/modules/planning/values.js';

const id = '650a9252-2d38-4559-8ea8-cc908bf1674b';
const budget = { month: '2026-12', amount: '100.00', category_id: null };
const goal = { name: 'Estudios', target_amount: '200.00', target_date: '2027-06-30' };
const entry = { type: 'contribution', amount: '50.00', occurred_at: '2026-12-01T14:30:00.123456-05:00' };
const rejects = fn => assert.throws(fn, error => error.statusCode === 422 && error.publicCode === 'VALIDATION_ERROR');

test('presupuesto admite cero exacto y máximo sin permitir precisión extra, floats ni exponentes', () => {
  assert.equal(budgetCents('0.00'), 0n); assert.equal(budgetCents('000.00'), 0n);
  assert.equal(budgetCents('999999999999.99'), 99999999999999n);
  for (const value of [0, 1.01, null, '', '0', '0.0', '-0.00', '-1.00', '1e2', '1,00',
    '1.001', ' 1.00', '1000000000000.00', '0000000000000.00', 'NaN', 'Infinity']) rejects(() => budgetCents(value));
});
test('mes contractual YYYY-MM sin zona implícita, día1 añadido solo al guardar en SQL', () => {
  for (const value of ['2026-01', '2026-12', '0099-02']) assert.equal(budgetMonth(value), value);
  for (const value of ['2026-1', '2026-00', '2026-13', '0000-01', '2026-01-01', '2026-01Z', '', 202601]) rejects(() => budgetMonth(value));
});
test('presupuesto normaliza monto/categoría, exige ámbito explícito y no acepta identidad de cliente', () => {
  assert.deepEqual(newBudget(budget), budget);
  assert.deepEqual(newBudget({ ...budget, amount: '000.01', category_id: id.toUpperCase() }), { ...budget, amount: '0.01', category_id: id });
  for (const key of ['user_id', 'owner_scope', 'created_at', 'spent', 'percentage']) rejects(() => newBudget({ ...budget, [key]: id }));
  for (const key of Object.keys(budget)) { const value = { ...budget }; delete value[key]; rejects(() => newBudget(value)); }
  for (const value of [null, [], new Date(), 'body']) rejects(() => newBudget(value));
  rejects(() => newBudget({ ...budget, category_id: '00000000-0000-0000-0000-000000000000' }));
});
test('nombre de meta: Unicode120puntos, sin controles/surrogates; objetivo positivo y fecha civil real', () => {
  assert.equal(goalName('  Estudios  '), 'Estudios');
  assert.equal(goalName('🌱'.repeat(120)), '🌱'.repeat(120));
  for (const value of ['', ' ', 'a'.repeat(121), 'A\nB', 'A\0B', '\ud800', null]) rejects(() => goalName(value));
  assert.deepEqual(newGoal(goal), goal);
  assert.equal(newGoal({ ...goal, target_date: '2024-02-29' }).target_date, '2024-02-29');
  for (const target_amount of ['0.00', '-1.00', '1.001', 200]) rejects(() => newGoal({ ...goal, target_amount }));
  rejects(() => newGoal({ ...goal, target_date: '2027-02-29' }));
  for (const key of ['user_id', 'accumulated', 'balance', 'status']) rejects(() => newGoal({ ...goal, [key]: 'fake' }));
});
test('entradas de metas: importe positivo/offset/microsegundos; nunca goal_id o saldo desde body', () => {
  assert.deepEqual(newGoalEntry(entry), entry);
  assert.equal(newGoalEntry({ ...entry, type: 'withdrawal' }).type, 'withdrawal');
  for (const type of ['expense', 'income', 'transfer', null, '']) rejects(() => goalEntryType(type));
  for (const amount of ['0.00', '-1.00', '1e2', 50]) rejects(() => newGoalEntry({ ...entry, amount }));
  rejects(() => newGoalEntry({ ...entry, occurred_at: '2026-12-01T14:30:00' }));
  for (const key of ['user_id', 'goal_id', 'created_at', 'balance']) rejects(() => newGoalEntry({ ...entry, [key]: id }));
});
test('presupuesto100/gasto79.99,80,100 compara enteros y cruces exactos', () => {
  assert.deepEqual(budgetEvents(10000n, 7999n), []);
  assert.deepEqual(budgetEvents(10000n, 8000n), ['threshold_80']);
  assert.deepEqual(budgetEvents(10000n, 9999n), ['threshold_80']);
  assert.deepEqual(budgetEvents(10000n, 10000n), ['threshold_80', 'threshold_100']);
  assert.equal(budgetSummary('100.00', 9999n).status, 'within_limit');
  assert.equal(budgetSummary('100.00', 10000n).status, 'reached');
  assert.equal(budgetSummary('100.00', 10001n).status, 'exceeded');
});
test('presupuesto cero nunca divide: sin gasto no evento, primercentavo solozero_exceeded', () => {
  assert.deepEqual(budgetSummary('0.00', 0n), { amount: '0.00', spent: '0.00', percentage: null, status: 'within_limit' });
  assert.deepEqual(budgetEvents(0n, 0n), []);
  assert.deepEqual(budgetEvents(0n, 1n), ['zero_exceeded']);
  assert.deepEqual(budgetSummary('0.00', 1n), { amount: '0.00', spent: '0.01', percentage: null, status: 'exceeded' });
});
test('porcentaje half-up solo presentación:79.999% redondea80.00 sin disparar umbral80', () => {
  assert.equal(budgetSummary('1000.00', 79999n).percentage, '80.00');
  assert.deepEqual(budgetEvents(100000n, 79999n), []);
  assert.equal(budgetSummary('3.00', 1n).percentage, '0.33');
  assert.equal(budgetSummary('8.00', 1n).percentage, '0.13');
});
test('sumas pueden superar NUMERICporfila/Number seguro, no truncar porcentaje ni acumulados', () => {
  const huge = 99999999999999n * 1000n;
  assert.equal(budgetSummary('1.00', huge).spent, '999999999999990.00');
  assert.equal(goalSummary('1.00', huge).percentage, '99999999999999000.00');
  for (const value of [-1n, 0, NaN, '0']) {
    rejects(() => budgetSummary('1.00', value));
    rejects(() => goalSummary('1.00', value));
  }
  rejects(() => budgetEvents(-1n, 0n));
});
test('plan alerta crea ambos umbrales al saltar100; misma historia no crea duplicados', () => {
  const both = ['threshold_80', 'threshold_100'];
  assert.deepEqual(planBudgetAlerts('100.00', 10000n, []), { create: both, resolve: [], reopen: [] });
  const saved = both.map(event_type => ({ event_type, resolved: false }));
  assert.deepEqual(planBudgetAlerts('100.00', 15000n, saved), { create: [], resolve: [], reopen: [] });
});
test('corregir gasto resuelve y recruzar reabre mismoevento, no crea nueva identidad ni muta historia', () => {
  const saved = Object.freeze([{ event_type: 'threshold_80', resolved: false }, { event_type: 'threshold_100', resolved: false }].map(Object.freeze));
  assert.deepEqual(planBudgetAlerts('100.00', 0n, saved), { create: [], resolve: ['threshold_80', 'threshold_100'], reopen: [] });
  const resolved = saved.map(item => ({ ...item, resolved: true }));
  assert.deepEqual(planBudgetAlerts('100.00', 8000n, resolved), { create: [], resolve: [], reopen: ['threshold_80'] });
  assert.equal(saved[0].resolved, false);
});
test('cambio de límite a cero con gasto resuelve umbralesanteriores y evalúaevento específico', () => {
  const old = [{ event_type: 'threshold_80', resolved: false }];
  assert.deepEqual(planBudgetAlerts('0.00', 1n, old), { create: ['zero_exceeded'], resolve: ['threshold_80'], reopen: [] });
  assert.deepEqual(planBudgetAlerts('100.00', 1n, [{ event_type: 'zero_exceeded', resolved: false }]),
    { create: [], resolve: ['zero_exceeded'], reopen: [] });
  rejects(() => planBudgetAlerts('1.00', 0n, [{ event_type: 'other', resolved: false }]));
  rejects(() => planBudgetAlerts('1.00', 0n, [{ event_type: 'zero_exceeded', resolved: 'false' }]));
  rejects(() => planBudgetAlerts('1.00', 0n, [old[0], old[0]]));
});
test('meta200 aporte50 y luego200 alcanza125% sin techo ni efectos sobre saldo financiero', () => {
  let accumulated = nextGoalTotal(0n, 'contribution', '50.00');
  assert.deepEqual(goalSummary('200.00', accumulated), { target_amount: '200.00', accumulated: '50.00', percentage: '25.00' });
  accumulated = nextGoalTotal(accumulated, 'contribution', '200.00');
  assert.deepEqual(goalSummary('200.00', accumulated), { target_amount: '200.00', accumulated: '250.00', percentage: '125.00' });
  assert.equal(goalSummary('100.00', accumulated).percentage, '250.00');
  assert.equal('balance' in goalSummary('200.00', accumulated), false);
});
test('retiro virtual50−20=30, exacto30 permitido; exceso30.01 rechaza409 sin alterar acumulado', () => {
  const accumulated = nextGoalTotal(5000n, 'withdrawal', '20.00');
  assert.equal(accumulated, 3000n);
  assert.equal(nextGoalTotal(accumulated, 'withdrawal', '30.00'), 0n);
  assert.throws(() => nextGoalTotal(accumulated, 'withdrawal', '30.01'), error => error.statusCode === 409);
  assert.equal(accumulated, 3000n);
  rejects(() => nextGoalTotal(0n, 'expense', '1.00'));
  rejects(() => nextGoalTotal(-1n, 'contribution', '1.00'));
  rejects(() => nextGoalTotal(0n, 'contribution', '0.00'));
});
