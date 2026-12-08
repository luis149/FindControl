// Evaluación de evidencia ya ejecutada; NO vuelve a ejecutar OCR.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

if (process.argv.slice(2).join(' ') !== '--assess-fixed-report') throw Error('EXPLICIT_ASSESSMENT_FLAG_REQUIRED');
const reportName = 'phase-10-paddle-trial-855c97f7-f99b-461f-952b-4d03f28a8bcc.json';
const report = JSON.parse(readFileSync(new URL(`../../docs/test-results/${reportName}`, import.meta.url)));
assert.equal(report.status, 'completed');
assert.equal(report.realOcr, true);
assert.equal(report.originalsUnchanged, true);
assert.equal(report.productionChanged, false);
assert.equal(report.rawTextSaved, false);
assert.equal(report.childExitCode, 0);
const forbidden = ['rawText', 'groupedText'];
assert.ok(!forbidden.some(key => new RegExp(`"${key}"\\s*:`).test(JSON.stringify(report))));
const row = name => {
  const matches = report.rows.filter(item => item.name === name);
  assert.equal(matches.length, 1);
  return matches[0];
};
const fieldsMatch = (candidate, expected) => Object.entries(expected).every(([key, value]) => candidate[key] === value);
const positive = [
  ['handwritten', '2026-12-07'],
  ['handwritten-warm', '2026-12-07'],
  ['printed', '2026-12-04'],
].map(([name, date]) => ({
  name, passed: fieldsMatch(row(name).geometricCandidates,
    { merchant: 'TIENDA ALFA', date, total: '20.05', currency: 'USD' }),
}));
const negatives = ['blank', 'ambiguous-total', 'subtotal-only'].map(name => ({
  name, passed: row(name).geometricCandidates.total === null && row(name).geometricCandidates.currency === null,
}));
negatives.push({ name: 'subtotal-and-total', passed: fieldsMatch(row('subtotal-and-total').geometricCandidates,
  { total: '20.05', currency: 'USD' }) });
assert.ok(negatives.every(item => item.passed)); // No debilitar estos controles.
const coldToFirstResultMs = report.importMs + report.initializeMs + row('handwritten').elapsedMs;
const assessment = {
  decision: 'DEC-107', sourceReport: reportName, evidenceChecks: 'PASS',
  interpretation: 'Recorded evidence assessment, not a new OCR run',
  positive, negatives, candidateAccepted: positive.every(item => item.passed),
  coldToFirstResultMs, coldFitsCurrent15000ms: coldToFirstResultMs <= 15000,
  warmHandwrittenMs: row('handwritten-warm').elapsedMs,
  peakWorkingSetBytes: Math.max(...report.rows.map(item => item.processPeakWorkingSetBytes)),
  productionChanged: false,
};
writeFileSync(new URL('../../docs/test-results/phase-10-paddle-trial-assessment.json', import.meta.url),
  JSON.stringify(assessment, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(assessment));
