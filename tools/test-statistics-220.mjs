import assert from 'node:assert/strict';
import { loadCalculatorHarness } from './vvuq-audit/lib/calculator-vm-harness.mjs';

const { api, elements, context } = loadCalculatorHarness(`
  sampleSplitLogProbability, summarizeConvergence, setResearchFilterEnabled, getResearchFilterState,
  getMonteCarloBoundsDescriptor, getStatisticalControlErrors, computeReplicatedSobol,
  useFit() { appliedGalacticDensitySource = 'test-profile'; }
`);
const field = (id, value = '', checked = false) => elements.set(id, { value: String(value), checked });
const select = (...ids) => {
  for (const id of Object.keys(api.getResearchFilterState())) api.setResearchFilterEnabled(id, ids.includes(id));
};
const config = { samples: 256, seed: 218042, distribution: 'lognormal', mcMode: 'customInput', updateUi: false };
const simulate = extras => api.monteCarloCalculate({ ...config, ...extras });
const range = a => Math.max(...a) - Math.min(...a);

const split = api.sampleSplitLogProbability;
for (const m of [1e-9, 1e-6, 1]) {
  const values = Array.from({ length: 101 }, (_, i) => split(m, 1e-9, 1, i / 100));
  assert.equal(values[0], 1e-9);
  assert.equal(values[100], 1);
  assert.ok(values.every((v, i) => Number.isFinite(v) && (!i || v >= values[i - 1])));
  assert.ok(values[50] > 1e-9 && values[50] < 1);
}
assert.equal(split(0, 0, 0, .4), 0);
assert.throws(() => split(.5, 0, 1, .2), /Invalid split-log/);
assert.equal(split(1e-6, 1e-9, 1, .5), 1e-6);
assert.ok(Math.abs(split(1e-6, 1e-9, 1, .975) - .0008693) < 1e-7);
process.stdout.write('PASS: split-log quantile, bounds, monotonicity and endpoint behaviour.\n');

select('f_complex_life');
for (const [suffix, v] of [['', 1e-6], ['_min', 1e-9], ['_max', 1]]) {
  elements.get('f_complex_life' + suffix).value = String(v);
}
const old = simulate();
field('mc-life-sampling', 'logit');
assert.deepEqual(old.results, simulate().results);
field('mc-life-sampling', 'splitLog');
for (const engine of ['standard', 'lhs']) {
  const s = simulate({ engine });
  assert.equal(s.inputDiagnostics[0].method, 'split-log');
  assert.equal(s.marginalExistenceProbability, null);
  assert.ok(!s.convergence.statistics.marginalExistenceProbability);
  assert.deepEqual(s.results, simulate({ engine }).results);
  assert.ok(s.p975 < old.p975);
}
const unsettled = api.summarizeConvergence([1, 2, 3].map(n => ({ n, mean: 10, q975: n + 20 })), 10);
assert.equal(unsettled.statistics.mean.stableAt, 1);
assert.equal(unsettled.stableAt, null);
assert.equal(unsettled.unsettled[0], 'q975');
select('N_GHZ', 'f_sun_type', 'f_sun_age');
const absolute = simulate();
assert.equal(Object.keys(absolute.convergence.statistics).length, 5);
assert.ok(Math.abs(absolute.marginalExistenceProbability -
  absolute.results.reduce((sum, n) => sum - Math.expm1(-n), 0) / absolute.n) < 1e-12);
assert.equal(absolute.convergence.statistics.q025.finalValue, absolute.p025);
assert.equal(absolute.convergence.statistics.q975.finalValue, absolute.p975);
process.stdout.write('PASS: replay, actual sampled diagnostics, quantile stability and count-only marginal probability.\n');

select('N_GHZ', 'f_sun_type', 'f_sun_age');
const replicate = () => api.computeReplicatedSobol(128, 57, 3, 50, config);
const replicated = replicate();
assert.deepEqual(replicated, replicate());
assert.equal(new Set(replicated.runs.map(r => r.seed)).size, 3);
assert.equal(api.computeReplicatedSobol(128, 57, 9, 50, config), null);
assert.equal(api.computeReplicatedSobol(128, 57, 3, 50, { ...config, correlation: 'heuristic' }), null);
for (const [id, row] of Object.entries(replicated.indices)) {
  const first = replicated.runs.map(r => r.indices[id].rawS);
  const mean = first.reduce((a, b) => a + b) / 3;
  const se = Math.sqrt(first.reduce((a, b) => a + (b - mean) ** 2, 0) / 6);
  assert.equal(row.rawS, mean);
  assert.ok(Math.abs(row.seS - se) < 1e-12);
  assert.ok(Math.abs(row.first95[1] - mean - 4.302653 * se) < 1e-10);
  assert.equal(row.bootstrapFirstDesign.valid, 50);
  for (const interval of [row.first95, row.total95, row.bootstrapFirstDesign.first, row.bootstrapFirstDesign.total]) {
    assert.ok(interval.every(Number.isFinite) && interval[0] <= interval[1]);
  }
}
process.stdout.write('PASS: replicated Sobol, uncertainty across designs, paired bootstrap and applicability.\n');

select('N_GHZ');
field('universe-denominator', 'auto');
field('mc-radial-total', '', true);
field('mc-total-min', 1e11);
field('mc-total-max', 3e11);
assert.equal(simulate(), null);
assert.ok(api.getStatisticalControlErrors(api.getMonteCarloBoundsDescriptor()).some(e => /enable a radial star count/.test(e.text)));
api.setAdvancedModule('radialGHZ', true);
const normalized = simulate();
assert.ok(range(normalized.sampledN_GHZ) > 1e9);
assert.equal(normalized.yieldSamples.length, normalized.n);
assert.ok(normalized.yieldSamples[0] > 0 && normalized.yieldSamples[0] < 1);
// Integral counts are rounded to the closest star, so allow one star at the smallest disk total.
assert.ok(range(normalized.yieldSamples) <= 1e-11);
field('mc-radial-scale', '', true);
field('mc-scale-min', 2);
field('mc-scale-max', 3.2);
const varied = simulate({ engine: 'lhs' });
assert.ok(range(varied.yieldSamples) > 1e-4);
assert.ok(varied.inputDiagnostics.every(rec => rec.min >= rec.low && rec.max <= rec.high && rec.min < rec.max));
const radialSobol = api.computeSobolIndices(128, api.createSeededRng(426), config);
assert.ok(radialSobol.indices.adv_scale_length.T > 0 && radialSobol.indices.adv_N_total_stars.T > 0);
field('mc-scale-min', 0);
assert.equal(simulate(), null);
assert.ok(api.getStatisticalControlErrors(api.getMonteCarloBoundsDescriptor()).some(e => /increasing bounds/.test(e.text)));
field('mc-scale-min', 2);
context.GalacticDensityProfiles = {};
api.useFit();
assert.ok(api.getStatisticalControlErrors(api.getMonteCarloBoundsDescriptor()).some(e => /fitted profile/.test(e.text)));
process.stdout.write('PASS: radial normalization, matching per-draw denominator, varying scale length and domain checks.\n');
