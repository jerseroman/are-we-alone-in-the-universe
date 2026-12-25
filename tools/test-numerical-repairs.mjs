import assert from 'node:assert/strict';
import { loadCalculatorHarness } from './vvuq-audit/lib/calculator-vm-harness.mjs';

function model(ids) {
  const { api, elements } = loadCalculatorHarness(`
    getResearchFilterState, setResearchFilterEnabled, getCurrentDeterministicPlanets,
    sampleLogitNormalQuantile, sampleLogNormalQuantile, normalTailQuantile,
    getMonteCarloSampledParameterIds, applyBaseCorrelationModel, getInputs,
    summarizeConvergence, getConvergenceAlert
  `);
  for (const id of Object.keys(api.getResearchFilterState())) api.setResearchFilterEnabled(id, ids.includes(id));
  const set = (id, value) => { elements.get(id).value = String(value); };
  const bounds = (id, center, lo, hi) => {
    set(id, center);
    set(id + '_min', lo);
    set(id + '_max', hi);
  };
  const mc = options => api.monteCarloCalculate({
    samples: 512, seed: 321, distribution: 'lognormal', mcMode: 'customInput', updateUi: false, ...options
  });
  return { api, set, bounds, mc };
}

function near(value, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(value - expected) <= tolerance, `${value} not within ${tolerance} of ${expected}`);
}

const stars = ['N_GHZ', 'f_sun_type', 'f_sun_age'];
{
  const { api, set, mc } = model(stars);
  assert.equal(api.getCurrentDeterministicPlanets(), 600000000);
  api.setAdvancedModule('hostChannels', true);
  api.setAdvancedModule('spinObliquity', true);
  // Independently sum the three surviving classes: no M lock and no Moon.
  const surviving = .076 * .95 * .35 + .121 * 1.15 * .85 * .25 + .703 * .8 * .3 * .08;
  near(api.getCurrentDeterministicPlanets(), 1e10 * .75 * surviving, 1e-6);
  assert.deepEqual([...api.getMonteCarloSampledParameterIds()], ['N_GHZ', 'f_sun_age']);
  for (const [id, value] of Object.entries({
    adv_f_G: .5, adv_f_K: .5, adv_f_M: 0, adv_w_G_act: 1, adv_w_K_act: 1,
    adv_w_G_hz: 1, adv_w_K_hz: 0, adv_f_spin_G: 0, adv_f_spin_K: 1
  })) set(id, value);
  assert.equal(api.getCurrentDeterministicPlanets(), 0, 'Excluded hosts must not supply spin survival');
  assert.ok(mc({}).results.every(x => x === 0));
  set('adv_w_G_hz', 0);
  assert.equal(api.getCurrentDeterministicPlanets(), 0, 'Zero host total must not divide by zero');
  set('adv_w_G_hz', 1);
  set('adv_w_K_hz', 1);
  set('adv_f_spin_G', .2);
  set('adv_moon_boost', 2);
  api.setResearchFilterEnabled('f_lunar_stability', true);
  set('f_lunar_stability', 1);
  near(api.getCurrentDeterministicPlanets(), 1e10 * .75 * (.5 * .4 + .5 * 1), 1e-6);
}
process.stdout.write('PASS: host and spin probabilities use the same stellar population, including Moon saturation.\n');

{
  const { api, bounds, mc } = model(['f_magnetosphere']);
  // Independent midpoint quadrature of phi(z+t)/phi(z) tests the new
  // inverse without any CDF subtraction, root solving or Mills ratio.
  function integral(z, width) {
    const n = 10000;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const t = (i + .5) * width / n;
      sum += Math.exp(-z * t - t * t / 2);
    }
    return sum * width / n;
  }
  for (const z of [3, 8, 40, 100000]) {
    const width = 8 / z;
    for (const q of [.001, .5, .99]) {
      const t = api.normalTailQuantile(z, width, q);
      near(integral(z, t) / integral(z, width), q, 1e-7);
    }
  }
  for (const [m, a, b] of [[.69, .2, .7], [.79, .1, .8], [.201, .2, .7], [.69999999, .2, .7]]) {
    const [low, median, high] = [.025, .5, .975].map(q => api.sampleLogitNormalQuantile(m, a, b, q));
    assert.ok(a <= low && low < median && median < high && high <= b);
    near(median, m);
  }
  near(api.sampleLogNormalQuantile(9.9999, 1, 10, .5), 9.9999);
  bounds('f_magnetosphere', .69, .2, .7);
  for (const engine of ['standard', 'lhs']) {
    const run = mc({ engine });
    assert.ok(run.p025 < .68 && run.p975 > .695);
    assert.ok(run.results.every(x => x >= .2 && x <= .7));
    assert.ok(new Set(run.results).size > run.n * .99);
    near(run.median, .69, .003);
  }
  bounds('f_magnetosphere', .7, .2, .7);
  const boundary = mc({ engine: 'lhs' });
  assert.deepEqual([...boundary.convergence.adaptiveEndpointIds], ['f_magnetosphere']);
  assert.ok(boundary.p025 < boundary.median && boundary.median < .7);
}
process.stdout.write('PASS: standard and LHS adaptive tails retain spread and interior q50; endpoint shifts are disclosed.\n');

{
  const { api, bounds, mc } = model(['f_magnetosphere', 'f_size', 'f_tilt', 'f_lunar_stability']);
  bounds('f_magnetosphere', 0, 0, 0);
  assert.ok(mc({ correlation: 'heuristic' }).results.every(x => x === 0));
  bounds('f_magnetosphere', .5, .49, .51);
  bounds('f_tilt', .6, .59, .61);
  const mean = api.getInputs();
  for (const [d, mag, tilt] of [[0, .49, .59], [1, .51, .61]]) {
    const sample = { ...mean, f_size: d, f_lunar_stability: d };
    const transformed = api.applyBaseCorrelationModel(sample, mean, 'heuristic');
    near(transformed.f_magnetosphere, mag);
    near(transformed.f_tilt, tilt);
  }
  api.setAdvancedModule('radiusValley', true);
  const transformed = api.applyBaseCorrelationModel({ ...mean, f_size: 1 }, mean, 'heuristic');
  near(transformed.f_magnetosphere, mean.f_magnetosphere);
}
process.stdout.write('PASS: heuristic links preserve fixed zeros, effective intervals and overridden inputs.\n');

{
  const { api, bounds } = model(stars);
  const sobol = options => api.computeSobolIndices(256, api.createSeededRng(42), options);
  assert.equal(sobol({ correlation: 'heuristic' }), null);
  const independent = sobol({});
  assert.deepEqual([...independent.activeIds], stars);
  for (const { rawS, T, seS, seT } of Object.values(independent.indices)) {
    assert.ok([rawS, T, seS, seT].every(Number.isFinite));
    assert.ok(T >= 0 && seT >= 0 && seS >= 0);
  }
  // The optimist preset fixes complex life at one; the custom interval
  // for the same central value has nonzero width.
  api.setPreset('optimist');
  assert.ok(!sobol({ mcMode: 'presetLocal' }).activeIds.includes('f_complex_life'));
  assert.ok(sobol({ mcMode: 'customInput' }).activeIds.includes('f_complex_life'));
  bounds('f_sun_age', 0, 0, 0);
  let reason;
  assert.equal(sobol({ mcMode: 'customInput', onUnavailable: message => { reason = message; } }), null);
  assert.match(reason, /zero variance/);
}
process.stdout.write('PASS: Sobol uses effective ranges and skips dependent or constant output scenarios.\n');

{
  const { api } = model(stars);
  const summary = means => api.summarizeConvergence(means.map((mean, i) => ({ n: i + 1, mean })), means.at(-1));
  assert.equal(summary([1]).stableAt, null);
  assert.equal(summary([1, 1]).stableAt, null);
  assert.equal(summary([.5, .8, 1]).stableAt, null);
  assert.equal(summary([1e-18, 1e-18, 2e-18]).stableAt, null);
  assert.equal(summary([.5, .99, 1.01, 1]).stableAt, 2);
  assert.equal(summary([0, 0, 0]).tailDriftPct, null);
  assert.equal(api.getConvergenceAlert(summary([1, 1, 1])), null);
  assert.equal(api.getConvergenceAlert(summary([.2, .75, 1])).level, 'warning');
}
process.stdout.write('PASS: stability requires at least three consistent final checkpoints at the correct scale.\n');
