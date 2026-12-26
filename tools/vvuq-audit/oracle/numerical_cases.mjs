// Inputs, not resolved equation terms. Python receives no JS-derived values
// from which to construct the expected model or the random design.
import { loadCalculatorHarness } from '../lib/calculator-vm-harness.mjs';

const base = {
  N_GHZ: 1e10, f_sun_type: .14, f_sun_age: .68, N_p_star: 1.8, f_composition: .3,
  f_orbit: .16, f_stability: .49, f_magnetosphere: .29, f_lunar_stability: .62,
  f_size: .45, f_rotation: .32, f_tilt: .71, f_H2O: .37, f_CHNOPS: .31,
  f_complex_life: .00003, f_x: .82
};
const controls = {
  adv_f_G: .19, adv_f_K: .28, adv_f_M: .68, adv_w_M_lock: .42,
  adv_w_G_hz: 1.1, adv_w_K_hz: .95, adv_w_M_hz: .55,
  adv_w_G_act: .98, adv_w_K_act: .75, adv_w_M_act: .27,
  adv_f_spin_G: .91, adv_f_spin_K: .38, adv_f_spin_M: .08, adv_moon_boost: 1.5,
  adv_f_atm_ret: .44, adv_f_vol_del: .48, adv_f_wat_ret: .37,
  adv_f_tect: .23, adv_f_radio: .69, adv_f_clim: .51, adv_P_rocky: .14,
  adv_f_xuv: .61, adv_f_uv: .42, adv_f_binary: .67, adv_f_rad: .88,
  f_atm_with_magnetosphere: .86, f_atm_without_magnetosphere: .16,
  f_tilt_with_moon: .91, f_tilt_without_moon: .29,
  adv_N_total_stars: 2e11, adv_scale_length: 2.6, adv_ghz_inner: 7,
  adv_ghz_outer: 9, adv_met_thresh: -.1, adv_radial_bins: 100,
  'distance-observer-R': 8, 'universe-denominator': 'ghz', 'universe-total-stars': 3e10,
  'galaxy-total-stars': 1.6e11, 'galaxy-ghz-fraction': .08, sampling_uncertainty: 50
};
const modules = [
  'hostChannels', 'atmRet', 'volatileSplit', 'longterm', 'spinObliquity',
  'radiusValley', 'radialGHZ', 'spaceWeather', 'prebioticUV', 'binary', 'radiation'
];
const conditional = ['conditional-tilt', 'conditional-atmosphere'];

function fixture(name, enabled = [], options = {}) {
  return { name, enabled, checked: [], disabled: [], dependence: null, ...options };
}

function design(seed) {
  const bounds = { N_GHZ: [4e9, 2e10], f_sun_age: [.48, .85], f_orbit: [.08, .27] };
  const simulation = (name, overrides = {}) => fixture(name, [], {
    samples: 1001, seed, distribution: 'uniform', engine: 'standard', bounds, ...overrides
  });
  return {
    base, controls,
    advanced: [
      fixture('base'), ...modules.map(key => fixture(key, [key])),
      fixture('combination', modules),
      fixture('conditional', ['atmRet'], { checked: conditional, dependence: 70 }),
      fixture('conditional-no-advanced', [], { checked: conditional }),
      fixture('spin-priority', modules, { checked: conditional }),
      fixture('disabled-filters', ['volatileSplit'], {
        checked: conditional, disabled: ['f_H2O', 'f_lunar_stability', 'f_magnetosphere']
      }),
      fixture('moon-tilt', [], { dependence: 45 }),
      fixture('no-hosts', ['spinObliquity', 'hostChannels'], {
        values: { adv_f_G: 0, adv_f_K: 0, adv_f_M: 0 }
      }),
      fixture('wide-ring', ['radialGHZ'], {
        values: { adv_ghz_inner: 13, adv_ghz_outer: 3, adv_scale_length: 4, adv_met_thresh: .1 }
      })
    ],
    spatial: [
      fixture('empty', [], { count: 0 }),
      fixture('rare', [], { count: .01 }),
      fixture('dense', [], { count: 1e4 }),
      fixture('edge', [], { count: 80, values: { 'distance-observer-R': 7 } }),
      fixture('gap', [], { count: 3, values: { 'distance-observer-R': 11 } })
    ],
    simulations: [
      simulation('variable-ghz'),
      simulation('log-ghz', { distribution: 'lognormal' }),
      simulation('manual', { samples: 1000, engine: 'lhs', values: { 'universe-denominator': 'manual' } }),
      simulation('invalid-parent-draws', { values: { 'universe-denominator': 'manual', 'universe-total-stars': 1.1e10 } }),
      simulation('per-star', { disabled: ['N_GHZ'], distribution: 'normal' }),
      simulation('simple-galaxy', { simple: true, distribution: 'lognormal', engine: 'lhs',
        values: { 'universe-denominator': 'auto' } }),
      simulation('sampled-disk', {
        enabled: ['radialGHZ', 'atmRet'], checked: [...conditional, 'mc-radial-total', 'mc-radial-scale'],
        engine: 'lhs', values: { 'universe-denominator': 'manual' },
        bounds: { ...bounds, f_magnetosphere: [.11, .7], f_lunar_stability: [.33, .85],
          adv_N_total_stars: [1e11, 5e11], adv_scale_length: [2, 4] }
      })
    ]
  };
}

function setup(inputs, scenario) {
  const { api, elements, document } = loadCalculatorHarness(`
    resetResearchFilterState, setMoonTiltDependencePercent, getConditionalPhysicsSnapshot,
    computeRadialGHZDetails, expectedRadialNearestDistanceLy, expectedRadialSlabNearestDistanceLy,
    comparisonNearestDistanceLy, runMonteCarloSimulation,
    simpleGalaxy() { isGalaxySettingsEnabled = true; galaxyScalingMode = 'simple'; }
  `);
  function set(id, value, checked = false) {
    if (!elements.has(id)) elements.set(id, document.createElement('input'));
    Object.assign(elements.get(id), { id, value: String(value), checked });
  }
  const settings = { ...inputs.controls, ...inputs.base, ...scenario.values };
  for (const [id, value] of Object.entries(settings)) set(id, value);
  for (const id of scenario.checked) set(id, '', true);
  for (const id of Object.keys(inputs.base)) {
    const [low, high] = scenario.bounds?.[id] ?? [settings[id], settings[id]];
    set(id + '_min', low);
    set(id + '_max', high);
  }
  for (const [key, id] of [['total', 'adv_N_total_stars'], ['scale', 'adv_scale_length']]) {
    if (!scenario.bounds?.[id]) continue;
    set('mc-' + key + '-min', scenario.bounds[id][0]);
    set('mc-' + key + '-max', scenario.bounds[id][1]);
  }
  api.resetResearchFilterState(Object.fromEntries(
    Object.keys(inputs.base).map(id => [id, !scenario.disabled.includes(id)])
  ));
  api.setMoonTiltDependencePercent(scenario.dependence);
  if (scenario.simple) api.simpleGalaxy();
  for (const key of scenario.enabled) api.setAdvancedModule(key, true);
  return api;
}

function advanced(api) {
  const full = api.applyAdvancedModules(api.resolveInputsForCalculation());
  const branches = api.getConditionalPhysicsSnapshot();
  return {
    count: api.computePlanetsAdvanced(full), full,
    atmosphere: branches.atmosphere.status, tilt: branches.tilt.status,
    radial: api.ADV.modules.radialGHZ.enabled ? api.computeRadialGHZDetails() : null
  };
}

function spatial(api, { count }) {
  const distances = {
    radial: api.expectedRadialNearestDistanceLy(count),
    radialSlab: api.expectedRadialSlabNearestDistanceLy(count)
  };
  for (const model of ['2d', '3d-disk', '3d-sphere']) {
    distances[model] = api.comparisonNearestDistanceLy(model, count);
  }
  // Distinguish the zero-count sentinel from NaN and missing evidence.
  return Object.fromEntries(Object.entries(distances).map(([id, value]) => [id, value === Infinity ? 'Infinity' : value]));
}

function simulations(api, { name, seed, samples, distribution, engine }) {
  const result = api.runMonteCarloSimulation({
    samples, seed, engine, distribution, seedMode: 'fixed', correlation: 'independent', mcMode: 'customInput'
  });
  if (!result?.n) throw new Error('Rejected numerical fixture: ' + name);
  const { n, mean, median, p025, p500, p975, stdDev, deterministic, marginalExistenceProbability,
    results, sampledN_GHZ, yieldSamples, yieldStats } = result;
  return { n, mean, median, p025, p500, p975, stdDev, deterministic, marginalExistenceProbability,
    results, sampledN_GHZ, yieldSamples, yieldStats };
}

export function numericalCases(seed) {
  const inputs = design(seed);
  const observed = {};
  for (const [area, evaluate] of Object.entries({ advanced, spatial, simulations })) {
    observed[area] = Object.fromEntries(inputs[area].map(s => [s.name, evaluate(setup(inputs, s), s)]));
  }
  return { inputs, observed };
}
