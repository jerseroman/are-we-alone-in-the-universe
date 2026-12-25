import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import { loadCalculatorHarness } from './vvuq-audit/lib/calculator-vm-harness.mjs';

const config = { samples: 2000, seed: 218042, distribution: 'lognormal', mcMode: 'customInput', updateUi: false };
function model(...ids) {
  const { api, context, elements } = loadCalculatorHarness(`
    setResearchFilterEnabled, getResearchFilterState, sampleLogitNormalQuantile, getMonteCarloSampledParameterIds
  `);
  vm.runInContext(fs.readFileSync(new URL('../src/charts.js', import.meta.url), 'utf8'), context);
  const sens = vm.runInContext('SENS', context);
  for (const id of Object.keys(api.getResearchFilterState())) api.setResearchFilterEnabled(id, ids.includes(id));
  const field = (id, value, checked = false) => {
    if (!elements.has(id)) elements.set(id, {});
    Object.assign(elements.get(id), { value: String(value), checked });
  };
  const range = (id, center, min, max) => {
    field(id, center);
    field(id + '_min', min);
    field(id + '_max', max);
  };
  // Match the visible startup cards, not the harness's synthetic registry defaults.
  range('N_GHZ', 1e10, 5e9, 4e10);
  range('f_sun_type', .08, .07, .20);
  range('f_sun_age', .75, .60, .80);
  range('N_p_star', 1.6, 1, 2.5);
  range('f_composition', .25, .15, .35);
  range('f_orbit', .21, .10, .21);
  const run = extras => api.monteCarloCalculate({ ...config, ...extras });
  return { api, sens, field, range, run };
}
const six = ['N_GHZ', 'f_sun_type', 'f_sun_age', 'N_p_star', 'f_composition', 'f_orbit'];
{
  const { api, field, run } = model('N_GHZ');
  api.setAdvancedModule('radialGHZ', true);
  field('mc-radial-scale', '', true);
  field('mc-scale-min', 1);
  field('mc-scale-max', 10);
  field('adv_scale_length', 2.6);
  field('adv_ghz_inner', 7);
  field('adv_ghz_outer', 9);
  const r = run({ robustBounds: true });
  assert.equal(r.envelope.kind, 'two_endpoint_scenarios');
  assert.equal(r.envelope.isBound, false);
  assert.ok(r.deterministic > r.envelope.high && r.p975 > r.envelope.high);
  process.stdout.write(['PASS P1-04: radial result outside the two endpoints is not presented as bounded.'].join(' ') + '\n');
}
{
  const { field, range, run } = model('f_magnetosphere');
  field('conditional-atmosphere', '', true);
  field('f_atm_with_magnetosphere', 0.1);
  field('f_atm_without_magnetosphere', 0.9);
  range('f_magnetosphere', .5, .2, .8);
  const { envelope } = run({ robustBounds: true, samples: 64 });
  assert.ok(Math.abs(envelope.allLower - .74) < 1e-14);
  assert.ok(Math.abs(envelope.allUpper - .26) < 1e-14);
  assert.equal(envelope.isBound, false);
  process.stdout.write(['PASS P1-04: decreasing conditional mixture retains the direction of the inputs.'].join(' ') + '\n');
}
{
  const { api, range, run } = model(...six, 'f_complex_life');
  for (const [m, a, b] of [[1e-12, 1e-14, 1e-6], [1e-12, 1e-14, 1e-10],
    [1e-25, 1e-28, 1e-23], [1e-25, 0, 1e-23], [1 - 1e-12, 1 - 1e-10, 1]]) {
    const q = u => api.sampleLogitNormalQuantile(m, a, b, u);
    const seq = Array.from({ length: 101 }, (_, i) => q(i / 100));
    assert.ok(seq.every((x, i) => x >= a && x <= b && (!i || x >= seq[i - 1])));
    assert.ok(q(.49) < m && q(.51) > m && q(.5) === m);
    assert.ok(q(.4999) <= m && q(.5001) >= m);
  }
  range('f_complex_life', 1e-12, 1e-14, 1e-6);
  for (const engine of ['standard', 'lhs']) {
    const r = run({ engine });
    assert.ok(Math.abs(r.deterministic / 5.04e-5 - 1) < 1e-12, 'N=' + r.deterministic);
    assert.ok(r.p025 < r.p500 && r.p500 < r.p975 && r.p500 < 1e-3);
  }
  range('f_complex_life', 1e-25, 1e-27, 1e-23);
  const sobol = api.computeSobolIndices(256, api.createSeededRng(218042), config);
  assert.ok(sobol.indices.f_complex_life.T > 0);
  process.stdout.write(['PASS P1-05: rare-event medians, monotonic quantiles, positive variance, MC, LHS and Sobol.'].join(' ') + '\n');
}
{
  const { api, sens, range, run } = model('N_GHZ', 'f_sun_age');
  range('N_GHZ', 1e10, 1e10, 1e10);
  range('f_sun_age', .75, .74999999, .75000001);
  api.setAdvancedModule('sensitivity', true);
  run();
  const [age] = sens.compute();
  assert.equal(age.param, 'f_sun_age');
  assert.ok(age.r > 1 - 1e-9 && age.r <= 1);
  assert.equal(sens.pearson([1, 1, 1], [1, 2, 3]), null);
  assert.ok(Math.abs(sens.pearson([1, 2, 3], [3, 2, 1]) + 1) < 1e-14);
  sens.storage = { N: [1e-30, 2e-30, 3e-30], f_complex_life: [1e-31, 2e-31, 3e-31] };
  assert.ok(sens.compute()[0].r > .99999);
  sens.storage.N[0] = 0;
  assert.equal(sens.compute().length, 0);
  process.stdout.write(['PASS P1-06: narrow interval, correlation =', age.r, '; constants and zero logs omitted.'].join(' ') + '\n');
}
{
  const { api, range, run } = model(...six);
  api.setAdvancedModule('radiusValley', true);
  assert.ok(!api.getMonteCarloSampledParameterIds().includes('f_composition'));
  for (const engine of ['standard', 'lhs']) {
    range('f_composition', .25, .15, .35);
    const r = run({ engine });
    range('f_composition', .25, .25, .25);
    assert.deepEqual(run({ engine }).results, r.results);
  }
  process.stdout.write(['PASS P2-05: inactive bounds do not perturb either seeded sequence.'].join(' ') + '\n');
}
{
  const { api, sens, run, field } = model('f_sun_type', 'f_sun_age');
  api.setAdvancedModule('sensitivity', true);
  field('mc-replicate-precision', '', true);
  for (const engine of ['standard', 'lhs']) {
    const options = { engine, samples: 256, distribution: 'uniform' };
    const r = run(options);
    const { runs, statistics } = r.convergence.precision;
    assert.equal(new Set(runs.map(x => x.seed)).size, 4);
    assert.equal(sens.storage.N.length, options.samples);
    const replay = runs.map(x => run({ ...options, replicatePrecision: false, seed: x.seed }));
    assert.deepEqual(r.results, replay[0].results);
    const means = replay.map(x => x.p025);
    const mean = means.reduce((a, b) => a + b) / 4;
    const sd = Math.sqrt(means.reduce((s, m) => s + (m - mean) ** 2, 0) / 3);
    assert.ok(sd > 0 && Math.abs(statistics.q025.sd / sd - 1) < 1e-12);
    assert.equal(statistics.marginalExistenceProbability, undefined);
  }
  process.stdout.write(['PASS M1: independently replayed design SDs; no pooling or sensitivity contamination.'].join(' ') + '\n');
}
