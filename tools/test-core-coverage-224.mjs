// Exercise the real calculator script through the shared DOM/VM test harness.
// These are checks of model implementation, not evidence for the physical priors.
import assert from 'node:assert/strict';
import { loadCalculatorHarness } from './vvuq-audit/lib/calculator-vm-harness.mjs';

function model() {
  const { api, elements, context: c } = loadCalculatorHarness(`
    setGalaxy(name) { galaxyName = name; },
    get run() { return lastMonteCarloRunMetadata; },
    get display() { return lastMonteCarloDisplayConfig; }
  `);
  const el = id => elements.get(id);
  function set(id, value) {
    if (!el(id)) elements.set(id, c.document.createElement('input'));
    el(id).value = String(value);
  }
  function only(...ids) {
    for (const id of Object.keys(c.getResearchFilterState())) c.setResearchFilterEnabled(id, ids.includes(id));
  }
  return { c, api, el, set, only };
}

function close(actual, expected, tolerance = 1e-12) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance * Math.abs(expected),
    `Expected ${expected} (relative tolerance ${tolerance}), received ${actual}`);
}

const lyPerKpc = 3261.56;
const pass = message => process.stdout.write('PASS: ' + message + '\n');

{
  const { c, set } = model();
  // Unit circles separated by one radius form two 120-degree segments.
  const lens = 2 * Math.PI / 3 - Math.sqrt(3) / 2;
  close(c.circleAreaInsideRadius(1, 1, 1), lens);
  close(c.integrateOverObserverCircle(() => 1, 0, 1, 1, 1), lens);
  close(c.ballVolumeInsideRadius(1, 1, 1), 5 * Math.PI / 12);
  for (const [radius, observer, distance, share] of [[0, 1, 1, 1], [1, 0, 0.1, 0],
    [1, 1, 0, 0], [1, 3, 2, 0], [1, 3, 4, 1], [1, 1, 1, 1 / 3]]) {
    close(c.ringFractionInsideObserverCircle(radius, observer, distance), share);
  }

  // At small radius the entire search ball lies within both 3D geometries.
  const g = c.getComparisonDistanceGeometry();
  const r = 0.1;
  const ball = 4 * Math.PI * r ** 3 / 3;
  close(c.comparisonCoveredFraction('2d', r, g), Math.PI * r ** 2 / g.areaKpc2);
  close(c.comparisonCoveredFraction('3d-disk', r, g), ball / g.volumeDiskKpc3);
  close(c.comparisonCoveredFraction('3d-sphere', r, g), ball / g.volumeShellKpc3);
  for (const kind of ['2d', '3d-disk', '3d-sphere']) {
    close(c.comparisonCoveredFraction(kind, c.comparisonMaxDistanceKpc(kind, g), g), 1);
    assert.equal(c.comparisonNearestDistanceLy(kind, 0, g), Infinity);
    assert.ok(Number.isNaN(c.comparisonCoveredFraction(kind, r, { ...g, valid: false })));
  }
  assert.throws(() => c.comparisonCoveredFraction('invalid', r, g), /Unknown/);
  set('distance-observer-R', 1);
  const external = c.getComparisonDistanceGeometry();
  assert.equal(external.gapKpc, 3);
  const profile = c.buildRadialGHZDensityProfile();
  assert.equal(profile.localWeight, 0);
  assert.equal(c.radialMeanWithinDistance(100, profile, 3), 0);
  assert.equal(c.radialSlabExpectedWithin(100, profile, external, 3), 0);
  assert.ok(c.expectedRadialNearestDistanceLy(100) > 3 * lyPerKpc);
  pass('Observer intersections, finite support and central hole for projected and spatial geometry.');
}

{
  const { c, set } = model();
  // Uniform source distances on [2, 5] kpc: integrate the conditional
  // Poisson survival analytically, including its nonzero empty-set mass.
  for (const n of [0.1, 1, 100]) {
    const expected = 2 + 3 * (1 / n - 1 / Math.expm1(n));
    close(c.conditionalNearestDistanceKpc(d => n * (d - 2) / 3, n, 2, 5), expected, 5e-5);
  }
  close(c.conditionalNearestDistanceKpc(d => d * 1e-20, 1e-20, 0, 1), 0.5);
  const metrics = c.buildDistanceMetrics(10, 1, 100);
  assert.equal(c.getFermiReferenceModel(metrics), metrics.model3dDisk);
  for (const m of [metrics.modelRadial, metrics.model2d, metrics.model3dDisk, metrics.model3dSphere]) {
    close(m.geometryValue * m.densityValue, 10);
    close(m.pAtLeastOne, 1 - Math.exp(-10));
    assert.ok(0 < m.ciLow && m.ciLow < m.distance && m.distance < m.ciHigh);
  }
  close(metrics.model2d.geometryValue, Math.PI * (13 ** 2 - 4 ** 2) * lyPerKpc ** 2);
  close(metrics.model3dDisk.geometryValue, 1000 * metrics.model2d.geometryValue);
  assert.ok(metrics.model3dDisk.distance > metrics.model2d.distance);
  // A nonzero independent vertical offset cannot reduce the nearest distance.
  assert.ok(c.expectedRadialSlabNearestDistanceLy(10) > metrics.modelRadial.distance);
  set('adv_ghz_inner', 13);
  assert.equal(c.buildRadialGHZDensityProfile(), null);
  assert.equal(c.expectedRadialNearestDistanceLy(10), Infinity);
  assert.equal(c.getFermiReferenceModel(c.buildDistanceMetrics(10)), null);
  pass('Conditional Poisson distances, count interval reversal, density units and invalid annuli.');
}

{
  const { c, set, api } = model();
  // Locally, F(r) is proportional to r². For L=T and 0<r<T the mean
  // arrival probability in a circle is 1-E[d]/T = 1-2r/(3T).
  const g = c.getDetectionGeometry();
  const radius = 1000;
  const T = 2000;
  const F = Math.PI * (radius / lyPerKpc) ** 2 / g.areaKpc2;
  close(c.arrivingFractionWithin(radius, T, T, g), F * (1 - 2 * radius / (3 * T)));
  close(c.arrivingFractionWithin(radius, 500, T, g), F / 4);
  close(c.arrivingFractionWithin(T + 500, T, T, g), 4 * F / 3);
  set('detection-H', radius);
  set('detection-L', 13.5e9);
  set('detection-f_tx', 0.25);
  const local = c.computeDetectionEstimateForCount(8);
  assert.equal(local.timing_constant_within_reach, false);
  close(local.N_det, 2 * F * (1 - 2 * radius / (3 * 13.5e9)));
  close(local.p_detect_pct, -100 * Math.expm1(-local.N_det));
  assert.equal(c.computeDetectionEstimateForCount(-1), null);
  assert.equal(c.computeDetectionEstimateForCount(0).d_nearest_arriving, Infinity);
  set('detection-f_tx', 1.01);
  assert.match(c.getDetectionApplicability().reason, /Transmitter fraction/);
  assert.equal(c.computeDetectionEstimateForCount(8), null);
  set('detection-f_tx', 0.25);

  // The external reference uses a single distance, not an annulus.
  api.setGalaxy('Andromeda');
  set('galaxy-earth-distance', 2500000);
  set('detection-H', 2499999);
  const below = c.computeDetectionEstimateForCount(8);
  assert.equal(below.is_external_reference, true);
  assert.equal(below.N_det, 0);
  assert.equal(below.mean_arrival_probability_within_H, null);
  set('detection-H', 2500000);
  const edge = c.computeDetectionEstimateForCount(8);
  close(edge.N_det, 2 * (1 - 2500000 / 13.5e9));
  assert.equal(edge.d_nearest_det, 2500000);
  pass('Finite travel-time integral and inclusive external reach threshold.');
}

{
  const { c, set } = model();
  set('detection-geometry', 'radial3d');
  const g = c.getDetectionGeometry();
  assert.equal(g.source, 'detection_radial_3d');
  const old = c.detectionCoveredFraction(0.1, g);
  assert.ok(old > 0 && old < c.detectionCoveredFraction(1, g));
  close(c.detectionCoveredFraction(g.maxDistanceKpc, g), 1);
  // A new observer must invalidate the last cached CDF, not the old snapshot.
  set('distance-observer-R', 1);
  assert.equal(c.detectionCoveredFraction(0.1, c.getDetectionGeometry()), 0);
  close(c.detectionCoveredFraction(0.1, g), old);
  set('adv_radial_bins', 'not-a-number');
  assert.equal(c.getDetectionApplicability().applicable, false);
  pass('Radial slab signal coverage, observer cache invalidation and invalid resolution.');
}

{
  const { c } = model();
  const samples = [2, NaN, -1, null, false, '1', Infinity, 0];
  const mix = c.detectionMixtureProbability(samples, Math.LN2);
  assert.equal(mix.skipped_count, 6);
  assert.equal(mix.sample_count, 2);
  close(mix.mean_count, 1);
  close(mix.p_at_least_one_mc_mixture, 3 / 8);
  close(mix.jensen_upper_bound, 1 / 2);
  const interval = c.detectionProbabilityQuantiles(samples, Math.LN2, [0, 0.5, 1]);
  assert.deepEqual(Array.from(interval.quantiles, q => q.count), [0, 1, 2]);
  close(interval.quantiles[1].probability, 1 / 2);
  const large = c.detectionMixtureProbability(new Float64Array([1e308, 1e308]), 1e-308);
  close(large.expected_signals_mc_mean, 1);
  close(large.p_at_least_one_mc_mixture, 1 - Math.exp(-1));
  for (const [invalid, coefficient] of [[[], 1], [[NaN], 0], [[2], '1'], [[2], -1]]) {
    assert.equal(c.detectionMixtureProbability(invalid, coefficient).p_at_least_one_mc_mixture, null);
    assert.equal(c.detectionProbabilityQuantiles(invalid, coefficient).quantiles[1].probability, null);
  }
  pass('Mixture vs probability of median count, strict numeric types and overflow-safe averages.');
}

{
  const { c, el, set } = model();
  for (const bad of ['', -1, 0.1, 2 ** 32, 'not-a-seed']) {
    set('monte-carlo-seed', bad);
    assert.equal(c.monteCarloCalculate(), null);
    assert.equal(el('monte-carlo-seed-warning').style.display, 'block');
    assert.equal(el('loading').style.display, 'none');
  }
  set('monte-carlo-seed-mode', 'random');
  c.updateMonteCarloSeedControlState();
  assert.equal(el('monte-carlo-seed').disabled, true);
  assert.equal(el('monte-carlo-seed-warning').textContent, '');
  c.crypto = { getRandomValues(values) { values[0] = 0xffffffff; return values; } };
  const config = { samples: 64, updateUi: false };
  const generated = c.monteCarloCalculate(config);
  assert.equal(generated.seed, 0xffffffff);
  assert.equal(generated.seedMode, 'random');
  set('monte-carlo-seed-mode', 'fixed');
  set('monte-carlo-seed', generated.seed);
  c.updateMonteCarloSeedControlState();
  assert.equal(el('monte-carlo-seed').disabled, false);
  assert.deepEqual(c.monteCarloCalculate(config).results, generated.results);
  assert.equal(c.computeDetectionFilter(), null);
  const a = c.createSeededRng('seed-a');
  const b = c.createSeededRng('seed-a');
  assert.deepEqual(Array.from({ length: 10 }, a), Array.from({ length: 10 }, b));
  pass('Invalid fixed seeds, generated uint32 boundary, replay and deferred UI commit.');
}

{
  const { c, set } = model();
  for (const [dist, label] of [['normal', 'Normal'], ['uniform', 'Uniform'], ['lognormal', 'Log-normal']]) {
    set('distribution', dist);
    assert.equal(c.describeSimulationOptions().distributionShort, label);
  }
  const preview = c.getResolvedMonteCarloDisplayConfig({ engine: 'LHS', correlation: 'scaffold', profile: 'unknown' });
  assert.equal(preview.engine, 'lhs');
  assert.equal(preview.correlationModel, 'heuristic');
  assert.equal(preview.profile, 'baseline');
  assert.equal(preview.seedValueLabel, 'Fixed (unset)');
  assert.equal(c.monteCarloBasisPlainLabel('globalEnvelope'), 'global envelope');
  // Uniform in transformed coordinates: truncate to the shorter half-width.
  for (const [u, probability, scale] of [[0, 0.2, 2], [0.5, 0.5, 4], [1, 0.8, 8]]) {
    close(c.sampleUniformCentered(0.5, 0.1, 0.8, true, false, u), probability);
    close(c.sampleUniformCentered(4, 2, 64, false, true, u), scale);
    close(c.sampleUniformCentered(0.4, 0, 1, true, false, u), u);
  }
  pass('Method preview labels and transformed, centred uniform quantiles.');
}

{
  const { c, api, el, set, only } = model();
  only('N_GHZ', 'N_p_star', 'f_composition', 'f_orbit');
  // app.js supplies these view functions in a browser. Capture the panel data
  // and use the core's plain-text failure message, without testing HTML escaping.
  let panel;
  c.renderSobolPanel = (result, reason) => { panel = { result, reason }; };
  c.escapeHtml = String;
  assert.equal(c.runSobolAnalysis(), null);
  assert.equal(c.computeDetectionMixtureForCurrentRun(), null);
  c.calculateDeterministic();
  const deterministic = el('deterministicResult').innerHTML;
  assert.match(deterministic, /DETERMINISTIC/);
  const config = { samples: 256, seed: 0, distribution: 'uniform', mcMode: 'customInput' };
  const m = c.monteCarloCalculate({ ...config, engine: 'lhs' });
  assert.equal(c.getMonteCarloState(), 'current');
  assert.equal(api.run.validSamples, 256);
  assert.equal(api.display.seedValueLabel, '0');
  assert.equal(api.display.engine, 'lhs');
  assert.equal(api.display.distribution, 'uniform');
  assert.match(el('monteCarloResult').innerHTML, /LATIN HYPERCUBE Q50 MEDIAN/);
  assert.match(el('stats').innerHTML, /SAMPLED MODEL INTERVAL/);
  close(c.computeModelHealthSummary().cov, m.stdDev / m.mean);
  const mix = c.computeDetectionMixtureForCurrentRun();
  assert.equal(mix.sample_count, 256);
  close(mix.probability_quantiles[1].probability, c.computeDetectionFilter().p_detect_pct / 100);
  assert.ok(mix.p_at_least_one_mc_mixture <= mix.jensen_upper_bound);
  set('distribution', 'normal');
  set('correlation-model', 'heuristic');
  assert.equal(c.getResolvedMonteCarloDisplayConfig(m.simulationOptions, m.resolvedModelState, m.mcConfig).compactMethodLine,
    api.display.compactMethodLine);
  const sobol = c.runSobolAnalysis({ samples: 256, seed: 17, scrollIntoView: true });
  assert.ok(sobol);
  assert.equal(panel.result, sobol);
  assert.equal(api.run.sobol.seed, 17);
  assert.deepEqual([...sobol.activeIds].sort(), ['N_GHZ', 'N_p_star', 'f_composition', 'f_orbit']);
  c.monteCarloCalculate(config);
  assert.equal(api.run.sobol, null);
  assert.equal(c.runSobolAnalysis(), null);
  assert.equal(api.run.sobol.available, false);
  assert.match(panel.reason, /independent/i);

  c.setResearchFilterEnabled('N_GHZ', false);
  assert.match(c.getDetectionApplicability().reason, /per-star/);
  assert.equal(c.computeDetectionFilter(), null);
  assert.equal(c.computeDetectionMixtureForCurrentRun(), null);
  c.setResearchFilterEnabled('N_GHZ', true);
  set('correlation-model', 'independent');
  // Fault injection through the public RNG hook: no valid sample may be
  // replaced by the previous successful run, even though its DT still exists.
  const failed = c.monteCarloCalculate({ ...config, rng: () => NaN });
  assert.equal(failed.n, 0);
  assert.equal(api.run.error, 'NO_VALID_MONTE_CARLO_SAMPLES');
  assert.equal(api.run.validSamples, 0);
  assert.equal(api.display, null);
  assert.equal(c.getMonteCarloState(), 'not-run');
  assert.equal(c.computeDetectionMixtureForCurrentRun(), null);
  assert.match(el('stats').innerHTML, /no valid samples/);
  assert.equal(el('deterministicResult').innerHTML, deterministic);
  pass('MC lifecycle, frozen display metadata, Sobol applicability and recovery from nonfinite draws.');
}

{
  const { c, set, only } = model();
  only('N_GHZ', 'N_p_star', 'f_composition', 'f_orbit', 'f_size', 'f_x', 'f_magnetosphere');
  for (const [id, value] of Object.entries({
    N_GHZ: 1000, N_p_star: 2, f_composition: 0.5, f_orbit: 0.5, f_size: 0.4,
    f_x: 0.01, f_magnetosphere: 0.1, adv_P_rocky: 0.3
  })) set(id, value);
  const resolve = () => c.applyAdvancedModules(c.resolveInputsForCalculation());
  const full = resolve();
  const breakdown = c.getEquationLayerBreakdown(full);
  close(breakdown.product, 0.2);
  assert.equal(breakdown.unclassifiedTerms.length, 0);
  close(breakdown.hypotheticalWithoutMsMp.value, 200);
  close(breakdown.hypotheticalWithoutMsMp.ordersDelta, 3);
  const evidence = c.getEquationEvidenceBreakdown(full);
  close(evidence.data, 1);
  close(evidence.mechanism, 1);
  close(evidence.speculative, 2);
  close(evidence.total, 4);
  const joint = c.compareOverlapChoice('OVERLAP_ROCKY_SIZE', full);
  close(joint.original, 0.2);
  close(joint.alternative, 0.3);
  close(joint.change_percent, 50);
  close(c.computePlanetsAdvanced(full), 0.2);
  set('f_magnetosphere', 0);
  const zero = resolve();
  const layer = c.getEquationLayerBreakdown(zero);
  assert.deepEqual([...layer.zeroTerms], ['f_magnetosphere']);
  assert.equal(layer.hypotheticalWithoutMsMp.ordersDelta, null);
  const omit = c.compareOverlapChoice('OVERLAP_ATMOSPHERE_MAGNETOSPHERE', zero);
  assert.equal(omit.change_percent, null);
  close(omit.alternative, 2);
  assert.equal(c.computePlanetsAdvanced(zero), 0);
  pass('Layer products, evidence orders, joint replacement and zero-baseline sensitivity without mutation.');
}

{
  const { c, api, set } = model();
  for (const key of ['hostChannels', 'spaceWeather', 'binary', 'atmRet', 'radialGHZ', 'radiation']) {
    api.setAdvancedModule(key, true);
  }
  c.setResearchFilterEnabled('f_CHNOPS', true);
  set('f_CHNOPS', 0.5);
  // One host population isolates the activity and tidal-lock multipliers.
  set('adv_f_G', 0);
  set('adv_f_K', 0);
  set('adv_f_M', 1);
  set('adv_w_M_lock', 0.4);
  set('adv_w_M_act', 0.2);
  const penalties = () => Object.fromEntries(c.getFactorOverlapFindings().map(row => [row.code, row.multiplier]));
  const initial = penalties();
  close(initial.OVERLAP_HOST_LOCK_ROTATION, 0.4);
  close(initial.OVERLAP_HOST_ACTIVITY_XUV, 0.2);
  close(initial.OVERLAP_RADIAL_GHZ_CHNOPS, 0.5);
  api.setAdvancedModule('spinObliquity', true);
  const spin = penalties();
  assert.equal(spin.OVERLAP_HOST_LOCK_ROTATION, undefined);
  close(spin.OVERLAP_HOST_ACTIVITY_XUV, 0.2);
  assert.equal(c.compareOverlapChoice('OVERLAP_MOON_TILT', c.getFactorOverlapContext().full), null);
  pass('Host channel overlap ratios and suppression of the redundant rotation warning.');
}

{
  const { c, set, el } = model();
  for (const [radius, start, remaining] of [[1, 7.5, 2], [8, 6.8, 2.7], [20, 14, 0]]) {
    set('adv_temporal_R', radius);
    const t = c.computeTemporal();
    close(t.tStart, start);
    close(t.tComplex, start + 4);
    close(t.cWindow, remaining);
    close(t.window, Math.max(0, 13.5 - start));
    assert.equal(el('adv-temporal-timeline').innerHTML.includes('Complex ('), remaining > 0);
  }
  const { pts, T_gal, T_min_met, T_complex, T_sun } = c.computeTemporalNt();
  close(T_sun, 8.9);
  close(T_complex - T_min_met, 4);
  close(pts.at(-1).t, T_gal);
  close(pts.at(-1).frac, 1);
  assert.ok(pts.some(p => p.frac > 0 && p.frac < 1));
  assert.ok(pts.every((p, i) => (p.t > T_min_met || p.frac === 0)
    && (!i || (p.t > pts[i - 1].t && p.frac >= pts[i - 1].frac))));
  pass('Temporal windows and monotone, normalized cumulative history.');
}

{
  const { c, api, set } = model();
  api.setPreset('consensus');
  const config = { samples: 256, seed: 11, mcMode: 'auto', updateUi: false };
  const clean = c.monteCarloCalculate(config);
  assert.equal(clean.boundsMode, 'presetLocal');
  const stars = clean.inputDiagnostics.find(row => row.id === 'N_GHZ');
  close(stars.central, api.PRESETS.consensus.N_GHZ);
  close(stars.low * stars.high, stars.central ** 2);
  const global = c.monteCarloCalculate({ ...config, mcMode: 'globalEnvelope' });
  assert.equal(global.boundsMode, 'globalEnvelope');
  set('f_orbit', 0.1);
  c.markScenarioModified();
  const changed = c.monteCarloCalculate(config);
  assert.equal(changed.boundsMode, 'modifiedPresetLocal');
  close(changed.inputDiagnostics.find(row => row.id === 'f_orbit').central, 0.1);
  set('f_orbit', api.PRESETS.consensus.f_orbit);
  c.reconcileScenarioStateWithVisiblePreset();
  assert.deepEqual(c.monteCarloCalculate(config).results, clean.results);
  pass('Baseline-local log symmetry and exact seeded recovery after editing and restoring an input.');
}

{
  const { c, el, set, only } = model();
  only('f_x', 'f_complex_life');
  for (const id of ['f_x', 'f_complex_life']) {
    set(id, 0.5);
    set(id + '_min', 0.2);
    set(id + '_max', 0.8);
  }
  set('sobol-extended', 'on');
  el('sobol-extended').checked = true;
  set('sobol-designs', 2);
  set('sobol-bootstraps', 49);
  const config = { samples: 128, seed: 901, distribution: 'uniform' };
  const errors = c.getMonteCarloBoundsBlockingErrors();
  assert.deepEqual(Array.from(errors, e => e.id).sort(), ['sobol-bootstraps', 'sobol-designs']);
  assert.equal(c.monteCarloCalculate(config), null);
  set('sobol-designs', 3);
  set('sobol-bootstraps', 50);
  c.renderSobolPanel = () => {};
  assert.equal(c.monteCarloCalculate(config).n, config.samples);
  const run = c.runSobolAnalysis(config);
  assert.equal(run.designs, 3);
  assert.equal(new Set(run.runs.map(r => r.seed)).size, 3);
  for (const id of ['f_x', 'f_complex_life']) {
    const estimate = run.indices[id];
    const totals = run.runs.map(r => r.indices[id].T);
    const mean = (totals[0] + totals[1] + totals[2]) / 3;
    close(estimate.T, mean);
    close(estimate.seT, Math.hypot(...totals.map(t => t - mean)) / Math.sqrt(6));
    assert.equal(estimate.bootstrapFirstDesign.valid, 50);
    assert.ok(estimate.bootstrapFirstDesign.total[0] <= estimate.bootstrapFirstDesign.total[1]);
  }
  pass('Extended Sobol controls block invalid designs, then publish replicated means and standard errors.');
}
