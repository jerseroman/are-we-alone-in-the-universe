import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { loadCalculatorHarness } from './vvuq-audit/lib/calculator-vm-harness.mjs';

const config = { samples: 2000, seed: 218042, distribution: 'lognormal', mcMode: 'customInput', updateUi: false };
const pass = message => process.stdout.write('PASS: ' + message + '\n');

function model(...ids) {
  const { api, context, elements } = loadCalculatorHarness(`
    runMonteCarloSimulation, getResearchFilterState, setResearchFilterEnabled, markScenarioModified,
    getParamSamplingState, getMonteCarloBoundsBlockingErrors, getMonteCarloSampledParameterIds,
    ADV_SAMPLE_IDS, ADV_SOBOL_CONFIG, sampleNormalQuantile, sampleLogNormalQuantile, sampleHistogram
  `);
  vm.runInContext(fs.readFileSync(new URL('../src/charts.js', import.meta.url), 'utf8'), context);
  const only = (...keys) => {
    for (const id of Object.keys(api.getResearchFilterState())) api.setResearchFilterEnabled(id, keys.includes(id));
  };
  only(...ids);
  function set(id, value, checked = false) {
    if (!elements.has(id)) elements.set(id, {});
    Object.assign(elements.get(id), { value: String(value), checked });
  }
  function range(id, center, min, max) {
    set(id, center);
    set(id + '_min', min);
    set(id + '_max', max);
  }
  set('sampling_uncertainty', 50);
  const run = opts => api.runMonteCarloSimulation({ ...config, ...opts });
  const sobol = opts => api.computeSobolIndices(512, api.createSeededRng(config.seed), { ...config, ...opts });
  return { api, context, only, range, run, set, sobol, elements };
}

{
  const { api, only, range, set, run, sobol, elements } = model();
  api.setPreset('consensus');
  only('f_H2O', 'f_x', 'f_complex_life');
  api.markScenarioModified();
  const opts = { samples: 128, mcMode: 'auto' };
  const advanced = [...api.ADV_SAMPLE_IDS];
  assert.equal(advanced.length, 11);
  for (const id of advanced) {
    api.setAdvancedModule(api.ADV_SOBOL_CONFIG[id].module, true);
    const center = Number(elements.get(id).value);
    range(id, center, center, center);
  }
  range('f_x', .5, .2, .8);
  range('f_complex_life', .5, .2, .8);
  const summary = run(opts);
  assert.equal(summary.mcConfig.effectiveBasis, 'modifiedPresetLocal');
  for (const id of advanced) {
    const d = summary.inputDiagnostics.find(row => row.id === id);
    assert.ok(d && d.min === d.central && d.max === d.central && d.method === 'fixed', id);
    for (const lo of ['', .99]) {
      set(id + '_min', lo);
      assert.ok(api.getMonteCarloBoundsBlockingErrors().some(e => e.id.startsWith(id)), id);
      assert.equal(run(opts), null, id);
      assert.equal(sobol(opts), null, id);
    }
    set(id + '_min', d.central);
  }
  assert.deepEqual([...sobol(opts).activeIds].sort(), ['f_complex_life', 'f_x']);
  api.resetAdvancedModules();
  only('f_composition');
  api.setAdvancedModule('radiusValley', true);
  range('adv_P_rocky', .12, .12, .12);
  for (const mcMode of ['auto', 'presetLocal', 'customInput']) {
    assert.ok(run({ ...opts, mcMode }).results.every(value => value === .12));
  }
  range('adv_P_rocky', .12, .06, .25);
  assert.ok(run(opts).p025 < .12 && run(opts).p975 > .12);
  pass('02: all 11 advanced controls use visible bounds in modified Auto, reject blank/reversed limits and leave Sobol when fixed.');
}
{
  const { api, range, run, sobol, only } = model('f_complex_life');
  const normal = { distribution: 'normal' };
  range('f_complex_life', 5e-16, 1e-16, 9e-16);
  for (const engine of ['standard', 'lhs']) {
    const r = run({ ...normal, engine });
    assert.ok(r.p025 > 1e-16 && r.p025 < 2.5e-16 && r.p975 > 7.5e-16 && r.p975 < 9e-16);
    assert.ok(new Set(r.results).size > r.n * .99);
  }
  // Truncated symmetric normal at ±2 sigma: inverse of Phi(-2) + 0.975 * (Phi(2)-Phi(-2)).
  assert.ok(Math.abs(api.sampleNormalQuantile(.5, .1, .9, .975) - .83572) < .0001);
  only('f_complex_life', 'f_x');
  range('f_x', .5, .1, .9);
  range('f_complex_life', .5, .1, .9);
  const a = sobol(normal);
  range('f_complex_life', 5e-16, 1e-16, 9e-16);
  const b = sobol(normal);
  for (const id of ['f_complex_life', 'f_x']) {
    assert.ok(Math.abs(a.indices[id].T - b.indices[id].T) < 1e-12);
  }
  pass('05: standard MC and LHS retain spread at 1e-16; Sobol total effects are invariant under rescaling.');
}
{
  const { api, range, context, run } = model('f_x');
  for (const constant of [0, .12, 1]) {
    range('f_x', constant, constant, constant);
    const r = run();
    assert.equal(r.mode, constant);
    for (const log of [false, true]) assert.deepEqual([...api.sampleHistogram(r.results, log).bins], [r.n]);
  }
  range('f_x', .45, .05, .9);
  vm.runInContext("currentScale = 'linear'", context);
  const a = run();
  vm.runInContext("currentScale = 'log'", context);
  const b = run();
  assert.equal(a.mode, b.mode);
  assert.ok(a.mode >= a.results[0] && a.mode <= a.results.at(-1));
  pass('06: zero, one and positive constants have one bin and an exact mode; the display scale does not redefine the mode.');
}
{
  const { api, context, range, set, run } = model('f_lunar_stability', 'f_tilt');
  api.setAdvancedModule('sensitivity', true);
  range('f_lunar_stability', .7, .4, .9);
  set('conditional-tilt', '', true);
  set('f_tilt_with_moon', .1);
  set('f_tilt_without_moon', .9);
  const r = run();
  const tornado = vm.runInContext('SENS.compute()', context);
  assert.deepEqual([...r.inputDiagnostics].map(row => row.id), ['f_lunar_stability']);
  assert.deepEqual([...tornado].map(row => row.param), ['f_lunar_stability']);
  assert.ok(tornado[0].r < -.95);
  api.setAdvancedModule('longterm', true);
  run();
  const ids = [...vm.runInContext('SENS.compute()', context)].map(item => item.param).sort();
  assert.deepEqual(ids, ['adv_f_clim', 'adv_f_radio', 'adv_f_tect', 'f_lunar_stability']);
  pass('07: Tornado ranks the sampled Moon (negative), not the conditional outcome, and reports separate geodynamics inputs.');
}
{
  const { range, run } = model('f_complex_life');
  for (const scale of [1, 1e-13]) {
    range('f_complex_life', .1 * scale, .1 * scale, .4 * scale);
    const r = run({ distribution: 'uniform' });
    assert.ok(r.p025 > r.deterministic && r.intervalComparison.below && r.intervalComparison.outside);
  }
  range('f_complex_life', 0, 0, 0);
  assert.equal(run().intervalComparison.outside, false);
  pass('20: DT outside the interval is detected at both scales; exactly zero matches zero.');
}
{
  const { api, range, run } = model('N_p_star');
  range('N_p_star', 1e-14, 1e-15, 1e-13);
  for (const engine of ['standard', 'lhs']) {
    const r = run({ engine });
    assert.ok(r.p025 < 1e-14 && r.p975 > 1e-14 && r.p975 < 1e-13);
    assert.ok(Math.abs(r.median / 1e-14 - 1) < .15);
  }
  for (const k of [1e-14, 1e-200, 1e200]) {
    const q = api.sampleLogNormalQuantile(k, .1 * k, 10 * k, .5);
    assert.ok(Math.abs(q / k - 1) < 1e-9);
  }
  pass('21: tiny positive inputs do not collapse to their upper bound; transformed medians scale consistently.');
}
{
  const { api, range, run, sobol } = model('f_complex_life', 'f_x');
  range('f_x', .5, .1, .9);
  for (const [low, high] of [[.95, .4], [.6, .9], ['', .9]]) {
    range('f_complex_life', .5, low, high);
    assert.equal(api.monteCarloCalculate(config), null);
    assert.equal(run(), null);
    let issue;
    assert.equal(sobol({ onUnavailable: reason => { issue = reason; } }), null);
    assert.match(issue, /Complex-life/i);
  }
  pass('22: UI, programmatic Monte Carlo and Sobol reject the same invalid active input bounds.');
}
