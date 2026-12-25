#!/usr/bin/env node
// Numerical checks of the detection geometry (computeDetectionFilter):
//   - the detection annulus is the editable radial GHZ annulus for the Milky Way (module on or
//     off) and the diameter-scaled proxy for Galaxy X with the module off (boundarySource);
//     edited boundaries (for example 6–10 kpc, also entered reversed) are used with the module off
//     and match the distance models' comparison geometry;
//   - the fraction of the detection annulus within the horizon is the exact circle/annulus
//     intersection around the observer at R0, against an independent 1D ring integration;
//   - limits: a horizon inside the annulus gives pi L^2 / A; a horizon of at least R0 + R_out gives
//     1 and is capped there; an observer outside the annulus sees nothing until the horizon
//     reaches the gap;
//   - N_within = N_tx × fraction and N_det = N_within × L / T_gal, and the result does not depend
//     on which distance models are displayed;
//   - the nearest active transmitter distance is the mean given at least one on the finite annulus,
//     against a dense linear integration and a seeded simulation with an exact zero-truncated
//     Poisson count (every run conditional on at least one active transmitter);
//   - the Fermi diagnostics no longer use the capped-area ratio;
//   - computeDetectionEstimateForCount (pure) matches the UI wrapper computeDetectionFilter;
//   - the Fermi waiting time L / N_det equals 1 / (rate of new arriving signals) while the timing
//     factor is constant (checked by simulating signal passages that begin in the next century)
//     and is shown as undefined where p(d) varies inside the reach; required f_tx comes from the
//     arriving share within the reach, so it is finite at f_tx = 0 and gives N_det = 1;
//   - the Monte Carlo mixture P_mix = mean[1 - exp(-c N_i)]: equal to the single-count probability
//     for identical samples, zero for f_tx = 0 or H = 0, stable for tiny and huge c N, below the
//     Jensen bound 1 - exp(-c mean N), and equal to a lognormal Laplace transform by quadrature.
//   - the transmission lifetime L (timing factor) and the search reach H (geometry) are separate:
//     with H = L the former results are reproduced exactly; N_det is linear in L at fixed H until
//     L = T_gal and then saturates; H changes only the covered fraction; L = 0 and H = 0 give zero
//     without NaN; an external galaxy is within reach when H covers its Earth distance;
//   - a simulation of uniformly distributed start times confirms the arriving-signal estimand
//     (sources beyond cL are received) and shows that the still-active estimand is smaller.
//   - outside the domain of the constant timing factor (source distances beyond T - L, e.g. a
//     very large Galaxy X or L near T_gal) the exact p(d) = max(0, min(L, T - d)) / T is used:
//     checked against a Riemann-Stieltjes sum and a simulation of start times, and for an external
//     galaxy near or beyond T_gal light-years.
// The uniform start times over T_gal and the sharp reach H are model assumptions.
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const core = fs.readFileSync(path.join(root, 'src', 'calculator-core.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let failures = 0;
const fail = message => { failures += 1; process.stderr.write(`FAIL: ${message}\n`); };
const pass = message => process.stdout.write(`PASS: ${message}\n`);

const els = new Map();
for (const m of html.matchAll(/<input\b[^>]*>/g)) {
  const id = /\bid="([^"]+)"/.exec(m[0]);
  const v = /\bvalue="([^"]*)"/.exec(m[0]);
  if (id && v) els.set(id[1], { value: v[1], checked: /\bchecked\b/.test(m[0]), style: {} });
}
['model-radial', 'model-2d', 'model-3d-disk', 'model-3d-sphere'].forEach(id => els.set(id, { value: 'on', checked: true, style: {} }));
const ctx = vm.createContext({ console, document: { getElementById: id => els.get(id) || null }, setTimeout: f => f() });
vm.runInContext(`${core}
;simulationCompleted = true;
getDetectionApplicability = () => ({ applicable: true });
globalThis.__api = {
  getDetectionGeometry, detectionHorizonFraction, computeDetectionFilter, computeDetectionEstimateForCount, buildFermiContext, getComparisonDistanceGeometry, detectionMixtureProbability, detectionProbabilityQuantiles, computeDetectionMixtureForCurrentRun, percentile, KPC_TO_LY, DETECTION_PRESETS,
  setLastResults: values => { lastResults = values; },
  setSimulationCompleted: on => { simulationCompleted = on; },
  setGalaxyName: name => { galaxyName = name; },
  setGalaxySettings: on => { isGalaxySettingsEnabled = on; galaxyName = on ? 'Custom Galaxy X' : 'Milky Way (MW)'; },
  setGalaxyScalingMode: mode => { galaxyScalingMode = mode; },
  nGhzSource: () => getNGHZSource(),
  // No named external galaxy remains in the calculator; register a test one at 2.5 Mly.
  externalGalaxy: () => { galaxyDistances['Test external galaxy'] = 2.5e6; return ['Test external galaxy', 2.5e6]; },
  setRadialModule: on => { ADV.enabled = on; ADV.modules.radialGHZ.enabled = on; }
};`, ctx, { filename: 'src/calculator-core.js' });
const api = ctx.__api;
const K = api.KPC_TO_LY;
const set = (id, v) => { if (!els.has(id)) els.set(id, { value: '', style: {} }); els.get(id).value = String(v); };
const rel = (a, b) => Math.abs(a - b) / Math.abs(b);

// Independent reference: 1D integral over galactocentric radius of the ring fraction inside the
// observer's circle, divided by the annulus area.
const referenceFraction = (g, rKpc, n = 400000) => {
  const h = (g.outerKpc - g.innerKpc) / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const R = g.innerKpc + (i + 0.5) * h;
    let f;
    if (rKpc >= R + g.observerKpc) f = 1;
    else if (rKpc <= Math.abs(R - g.observerKpc)) f = 0;
    else f = Math.acos(Math.max(-1, Math.min(1, (R * R + g.observerKpc ** 2 - rKpc * rKpc) / (2 * R * g.observerKpc)))) / Math.PI;
    s += 2 * Math.PI * R * f * h;
  }
  return s / (Math.PI * (g.outerKpc ** 2 - g.innerKpc ** 2));
};

// 1. Detection annulus source and horizon fraction at L = 30,000 ly, R0 = 8 kpc.
{
  const rows = [];
  let ok = true;
  [
    ['Milky Way, radial module off', false, false, 0.3889, 'milky_way_radial_boundaries', 7, 9],
    ['Milky Way, radial module on', true, false, 0.3889, 'active_radial_ghz_boundaries', 7, 9],
    ['Galaxy X (diameter 100,000 ly), radial module off', false, true, 0.3546, 'galaxy_diameter_fractions', 0.26 * 50000 / K, 0.85 * 50000 / K]
  ].forEach(([name, on, galaxyX, approx, source, inner, outer]) => {
    api.setRadialModule(on);
    api.setGalaxySettings(galaxyX);
    if (galaxyX) set('galaxy-diameter', 100000);
    const g = api.getDetectionGeometry();
    if (!(g.boundarySource === source && Math.abs(g.innerKpc - inner) < 1e-9 && Math.abs(g.outerKpc - outer) < 1e-9)) ok = false;
    const f = api.detectionHorizonFraction(30000, g);
    const ref = referenceFraction(g, 30000 / K);
    const old = Math.min(Math.PI * 30000 ** 2, g.areaKpc2 * K * K) / (g.areaKpc2 * K * K);
    rows.push(`${name}, ${g.innerKpc.toFixed(3)}–${g.outerKpc.toFixed(3)} kpc: ${f.toFixed(4)} (reference ${ref.toFixed(4)}; capped-area ratio ${old.toFixed(4)}, ×${(old / f).toFixed(2)})`);
    if (!(rel(f, ref) < 1e-6 && Math.abs(f - approx) < 0.0005)) ok = false;
  });
  api.setRadialModule(false);
  api.setGalaxySettings(false);
  if (ok) pass(`Detection annulus: the Milky Way uses the editable radial GHZ boundaries with or without the module, Galaxy X the diameter-scaled proxy; the horizon fraction at L = 30,000 ly, R0 = 8 kpc matches an independent ring integration: ${rows.join('; ')}.`);
  else fail(`Detection horizon fraction: ${rows.join('; ')}.`);
}

// 2. Limits.
{
  api.setRadialModule(false);
  const g = api.getDetectionGeometry();
  const A = g.areaKpc2 * K * K;
  const inside = api.detectionHorizonFraction(1000, g);
  const full = api.detectionHorizonFraction(g.maxDistanceKpc * K, g);
  const beyond = api.detectionHorizonFraction(10 * g.maxDistanceKpc * K, g);
  set('distance-observer-R', 2);
  const gOut = api.getDetectionGeometry();
  const belowGap = api.detectionHorizonFraction(0.99 * gOut.gapKpc * K, gOut);
  const aboveGap = api.detectionHorizonFraction(1.2 * gOut.gapKpc * K, gOut);
  set('distance-observer-R', 8);
  const ok = rel(inside, Math.PI * 1000 ** 2 / A) < 1e-12 && full === 1 && beyond === 1 &&
    gOut.observerOutsideAnnulus && belowGap === 0 && aboveGap > 0;
  if (ok) pass(`Limits: a 1,000 ly horizon inside the annulus gives π L²/A; a horizon of R0 + R_out = ${(g.maxDistanceKpc * K).toFixed(0)} ly or more gives exactly 1; an observer at 2 kpc (gap ${(gOut.gapKpc * K).toFixed(0)} ly) sees 0 below the gap and ${aboveGap.toExponential(2)} at 1.2 × gap.`);
  else fail(`Limits: ${JSON.stringify({ inside, expected: Math.PI * 1000 ** 2 / A, full, beyond, belowGap, aboveGap })}.`);
}

// 3. computeDetectionFilter: products, horizon cap, independence from displayed distance models.
{
  api.setRadialModule(false);
  set('detection-L', 30000); set('detection-f_tx', 0.01);
  const r = api.computeDetectionFilter(1e4);
  const g = api.getDetectionGeometry();
  const f = api.detectionHorizonFraction(30000, g);
  ['model-radial', 'model-2d', 'model-3d-disk', 'model-3d-sphere'].forEach(id => { els.get(id).checked = false; });
  const rNoModels = api.computeDetectionFilter(1e4);
  ['model-radial', 'model-2d', 'model-3d-disk', 'model-3d-sphere'].forEach(id => { els.get(id).checked = true; });
  set('detection-H', 1e6);
  const rCap = api.computeDetectionFilter(1e4);
  set('detection-H', 30000);
  const pTemporal = 30000 / 13.5e9;
  const ok = r.horizon_fraction === f && rel(r.N_within, 1e4 * 0.01 * f) < 1e-12 && rel(r.N_det, r.N_within * pTemporal) < 1e-12 &&
    rel(r.p_detect_pct / 100, -Math.expm1(-r.N_det)) < 1e-9 &&
    JSON.stringify(rNoModels) === JSON.stringify(r) &&
    rCap.horizon_fraction === 1 && rCap.d_horizon === Math.round(g.maxDistanceKpc * K);
  const oldNDet = 1e4 * 0.01 * Math.min(Math.PI * 30000 ** 2, g.areaKpc2 * K * K) / (g.areaKpc2 * K * K) * pTemporal;
  if (ok) pass(`computeDetectionFilter(10^4, L = 30,000 ly, f_tx = 0.01): fraction ${f.toFixed(4)}, N_within ${r.N_within.toFixed(3)}, N_det ${r.N_det.toExponential(3)} (capped-area ratio gave ${oldNDet.toExponential(3)}); identical with every distance model hidden; a reach H = 10^6 ly is capped at R0 + R_out = ${rCap.d_horizon} ly with fraction 1.`);
  else fail(`computeDetectionFilter: ${JSON.stringify({ r, f, rCap })}.`);
}

// 4. Nearest active transmitter: conditional mean on the finite annulus.
{
  api.setRadialModule(false);
  const g = api.getDetectionGeometry();
  const reference = mu => {
    const p = -Math.expm1(-mu);
    const n = 40000;
    const h = (g.maxDistanceKpc - g.gapKpc) / n;
    let sum = 0, prev = p;
    for (let i = 1; i <= n; i++) {
      const L = Math.min(mu, mu * api.detectionHorizonFraction((g.gapKpc + i * h) * K, g));
      const e = Math.exp(-L) * -Math.expm1(L - mu);
      sum += 0.5 * (prev + e) * h;
      prev = e;
    }
    return (g.gapKpc + sum / p) * K;
  };
  let state = 20260929;
  const rng = () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Knuth's method underflows for a large mean; a Poisson(mu) count is a sum of Poisson(mu / m).
  const poisson = mu => {
    let k = 0;
    for (let rest = mu; rest > 0; rest -= 500) {
      const L = Math.exp(-Math.min(500, rest));
      let p = rng();
      while (p > L) { k += 1; p *= rng(); }
    }
    return k;
  };
  // Exact zero-truncated Poisson draw, N | N >= 1. For mu < 1 by inverse CDF over k >= 1 with
  // P(k | N >= 1) = mu^k / (k! expm1(mu)); otherwise by rejecting zeros (P(0) <= e^-1).
  const truncatedPoisson = mu => {
    if (mu >= 1) {
      let k;
      do { k = poisson(mu); } while (k === 0);
      return k;
    }
    const u = rng();
    let k = 1;
    let pk = mu / Math.expm1(mu);
    let cumulative = pk;
    while (u > cumulative && k < 1000) {
      k += 1;
      pk *= mu / k;
      cumulative += pk;
    }
    return k;
  };
  // Every run is one realisation conditional on at least one active transmitter.
  const simulate = (mu, runs) => {
    let n1 = 0, sum = 0, sumSq = 0;
    for (let r = 0; r < runs; r++) {
      const n = truncatedPoisson(mu);
      let best = Infinity;
      for (let k = 0; k < n; k++) {
        const R = Math.sqrt(g.innerKpc ** 2 + rng() * (g.outerKpc ** 2 - g.innerKpc ** 2));
        const phi = 2 * Math.PI * rng();
        best = Math.min(best, Math.hypot(R * Math.cos(phi) - g.observerKpc, R * Math.sin(phi)));
      }
      const ly = best * K; n1 += 1; sum += ly; sumSq += ly * ly;
    }
    const mean = sum / n1;
    return { mean, se: Math.sqrt((sumSq / n1 - mean * mean) / n1) };
  };
  const rows = [];
  let ok = true;
  // mu_active = N × f_tx × L / T_gal: the default gives about 2e-4, where P(N >= 2 | N >= 1) is
  // about mu / 2 = 1e-4; the zero-truncated sampler draws those rare multi-point cases exactly.
  [[1e4, 0.01, 30000, 200000], [1e4, 1, 1e7, 100000], [1e6, 1, 1e8, 20000]].forEach(([N, ftx, L, runs]) => {
    set('detection-L', L); set('detection-f_tx', ftx);
    const r = api.computeDetectionFilter(N);
    const ref = reference(r.mu_active);
    const sim = simulate(r.mu_active, runs);
    const z = (r.d_nearest_det - sim.mean) / sim.se;
    rows.push(`mu_active ${r.mu_active.toExponential(2)}: ${r.d_nearest_det.toFixed(1)} ly (linear ${ref.toFixed(1)}, zero-truncated Poisson simulation ${sim.mean.toFixed(1)} ± ${(1.96 * sim.se).toFixed(1)}, z ${z.toFixed(2)}; P(≥1 active) ${r.p_active_exists.toExponential(2)})`);
    if (!(rel(r.d_nearest_det, ref) < 2e-4 && Math.abs(z) < 4)) ok = false;
  });
  set('detection-L', 30000); set('detection-f_tx', 0.01);
  if (ok) pass(`Nearest arriving-signal source (alias d_nearest_det), mean given at least one on the finite annulus: ${rows.join('; ')}.`);
  else fail(`Nearest arriving-signal source: ${rows.join('; ')}.`);
}

// 5. Fermi diagnostics use the detection fraction, not the capped-area ratio.
{
  const capped = /Math\.min\(Math\.PI \* detection\.d_horizon \* detection\.d_horizon, geom\.area\)/.test(core);
  const shared = /const horizonFraction = detectionFraction;/.test(core) && /: detection\.horizon_fraction;/.test(core);
  if (!capped && shared) pass('The Fermi distance term and required-f_tx estimate use detection.horizon_fraction; the capped-area ratio is gone.');
  else fail(`Fermi diagnostics: capped ratio present ${capped}, shared fraction ${shared}.`);
}

// 6. Transmission lifetime L and search reach H.
{
  const pins = [[30000, 0.01, 10000, false, 7.880804773548906e-05, 0.007880494246286915, 0.35463621480970076, 37101.07713706698, 30000], [3000, 0.0001, 10000, false, 1.2215605435944416e-09, 1.2215605428483366e-07, 0.005497022446174987, 37102.16902600358, 3000], [30000, 0.01, 10000, true, 8.641590871104661e-05, 0.008641217496395993, 0.38887158919970977, 33394.47567134673, 30000], [1000000, 1, 1000000, false, 74.07407407407408, 100, 1, 4166.625457186568, 68592]];
  const run = ({ L, H, ftx = 0.01, N = 1e4, radial = false }) => {
    api.setRadialModule(radial);
    set('detection-L', L); set('detection-H', H); set('detection-f_tx', ftx);
    return api.computeDetectionFilter(N);
  };
  const problems = [];
  // Former results with H = L (the presets and the default).
  // The pins were recorded with the diameter-scaled annulus for the module-off cases; that
  // annulus now applies to Galaxy X (diameter 100,000 ly), the radial one to the Milky Way.
  pins.forEach(([L, ftx, N, radial, Ndet, pPct, fraction, dNearest, dHorizon]) => {
    api.setGalaxySettings(!radial);
    if (!radial) set('galaxy-diameter', 100000);
    const r = run({ L, H: L, ftx, N, radial });
    api.setGalaxySettings(false);
    if (!(r.N_det === Ndet && r.p_detect_pct === pPct && r.horizon_fraction === fraction && r.d_nearest_arriving === dNearest && r.d_horizon === dHorizon)) {
      problems.push(`H = L = ${L}, f_tx ${ftx}, N ${N}, radial ${radial}: ${JSON.stringify([r.N_det, r.p_detect_pct, r.horizon_fraction, r.d_nearest_arriving, r.d_horizon])} vs ${JSON.stringify([Ndet, pPct, fraction, dNearest, dHorizon])}`);
    }
  });
  // Milky Way with the module off now matches the module-on geometry for the same count.
  const mwOff = run({ L: 30000, H: 30000, radial: false });
  const mwOn = run({ L: 30000, H: 30000, radial: true });
  api.setRadialModule(false);
  if (!(mwOff.N_det === mwOn.N_det && mwOff.detection_geometry.boundarySource === 'milky_way_radial_boundaries')) problems.push(`Milky Way module off vs on: ${mwOff.N_det} vs ${mwOn.N_det}`);
  const presetsOk = api.DETECTION_PRESETS.pessimistic.H === api.DETECTION_PRESETS.pessimistic.L && api.DETECTION_PRESETS.optimistic.H === api.DETECTION_PRESETS.optimistic.L;
  if (!presetsOk) problems.push('presets do not set H = L');
  // Linear in L at fixed H until T_gal, then saturated.
  const T = 13.5e9;
  const perYear = [3000, 30000, 1e6, 1e9].map(L => run({ L, H: 30000 }).N_det / L);
  const linear = perYear.every(v => rel(v, perYear[0]) < 1e-12);
  const saturated = run({ L: T, H: 30000 }).N_det === run({ L: 3 * T, H: 30000 }).N_det;
  if (!linear || !saturated) problems.push(`linearity ${JSON.stringify(perYear)}, saturation ${saturated}`);
  // H changes only the covered fraction; L does not change the reach.
  const a = run({ L: 30000, H: 10000 }), b = run({ L: 30000, H: 60000 }), c = run({ L: 3000, H: 60000 });
  if (!(rel(a.N_det / a.horizon_fraction, b.N_det / b.horizon_fraction) < 1e-12 && c.horizon_fraction === b.horizon_fraction && c.d_horizon === b.d_horizon)) {
    problems.push(`H/L separation: ${JSON.stringify([a.horizon_fraction, b.horizon_fraction, c.horizon_fraction])}`);
  }
  // Zeros.
  const zeroL = run({ L: 0, H: 30000 }), zeroH = run({ L: 30000, H: 0 });
  const finiteFields = r => [r.N_det, r.p_detect_pct, r.horizon_fraction, r.mu_arriving, r.p_arriving_exists].every(Number.isFinite);
  if (!(zeroL.N_det === 0 && zeroL.mu_arriving === 0 && zeroL.d_nearest_arriving === Infinity && finiteFields(zeroL))) problems.push(`L = 0: ${JSON.stringify(zeroL)}`);
  if (!(zeroH.N_det === 0 && zeroH.horizon_fraction === 0 && zeroH.mu_arriving > 0 && Number.isFinite(zeroH.d_nearest_arriving) && finiteFields(zeroH))) problems.push(`H = 0: ${JSON.stringify(zeroH)}`);
  // New fields and aliases.
  const d = run({ L: 30000, H: 30000 });
  if (!(d.estimand === 'signal_arriving_now' && d.H === 30000 && d.mu_active === d.mu_arriving && d.p_active_exists === d.p_arriving_exists && d.d_nearest_det === d.d_nearest_arriving)) problems.push('fields/aliases');
  // External galaxy: the reach H, not L, decides whether it is in range.
  const [name, earth] = api.externalGalaxy();
  api.setGalaxyName(name);
  const shortL = run({ L: 1000, H: 2 * earth }), shortH = run({ L: 2 * earth, H: 0.5 * earth });
  api.setGalaxyName('Milky Way (MW)');
  if (!(shortL.is_external_reference && shortL.N_within > 0 && shortL.N_det > 0 && shortH.N_within === 0 && shortH.N_det === 0)) problems.push(`external ${name}: ${JSON.stringify([shortL.N_within, shortH.N_within])}`);
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01); api.setRadialModule(false);
  if (problems.length) fail(`L and H: ${problems.join('; ')}.`);
  else pass(`L and H: H = L reproduces the former results bit for bit in ${pins.length} cases (presets set H = L); N_det/L is constant for L = 3,000–10^9 yr at H = 30,000 ly and saturates at L = T_gal; H changes only the covered fraction; L = 0 and H = 0 give zero without NaN; for ${name} (${earth.toExponential(2)} ly) H decides the range gate, not L.`);
}

// 7. Arriving-signal estimand against a simulation of start times (L = 20,000 yr, H = 60,000 ly,
// so most of the reach lies beyond cL). Start times are drawn uniformly in the window
// [T - W, T] with W = 10^5 + L yr, outside which no signal can arrive now (d <= 70,000 ly), and
// weighted by W / T: an exact, unbiased estimate of the per-source probabilities.
{
  api.setRadialModule(false);
  const L = 20000, H = 60000, T = 13.5e9, W = 1e5 + L;
  const g = api.getDetectionGeometry();
  let state = 20260930;
  const rng = () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const n = 2000000;
  let arriving = 0, stillActive = 0, beyondCL = 0;
  for (let i = 0; i < n; i++) {
    const R = Math.sqrt(g.innerKpc ** 2 + rng() * (g.outerKpc ** 2 - g.innerKpc ** 2));
    const phi = 2 * Math.PI * rng();
    const dLy = Math.hypot(R * Math.cos(phi) - g.observerKpc, R * Math.sin(phi)) * K;
    if (dLy > H) continue;
    const start = T - W * rng();
    const emitted = T - dLy; // emission time of the light that arrives now (c = 1 ly/yr)
    if (emitted >= start && emitted <= start + L) { arriving += 1; if (dLy > L) beyondCL += 1; }
    if (start <= emitted && start + L >= T) stillActive += 1;
  }
  const pArriving = arriving / n * W / T, pActive = stillActive / n * W / T;
  set('detection-L', L); set('detection-H', H); set('detection-f_tx', 1);
  const r = api.computeDetectionFilter(1);
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01);
  const model = r.N_det; // per candidate, f_tx = 1
  const se = Math.sqrt(arriving) / n * W / T;
  const z = (model - pArriving) / se;
  if (Math.abs(z) < 4 && beyondCL > 0 && pActive < 0.8 * pArriving) {
    pass(`Arriving-signal estimand: per-candidate model ${model.toExponential(4)} vs simulated ${pArriving.toExponential(4)} (z ${z.toFixed(2)}); ${beyondCL} of ${arriving} simulated arrivals come from beyond cL = ${L} ly; the still-active estimand would give ${pActive.toExponential(3)} (${(pActive / pArriving * 100).toFixed(0)} %).`);
  } else {
    fail(`Arriving-signal estimand: model ${model}, simulated ${pArriving} (z ${z}), beyond cL ${beyondCL}, still active ${pActive}.`);
  }
}

// 8. Outside the domain of the constant timing factor.
{
  const T = 13.5e9;
  const pExact = (d, L) => Math.max(0, Math.min(Math.min(L, T), T - d)) / T;
  const problems = [];
  // Default Milky Way settings stay in the constant-factor domain.
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01);
  if (api.computeDetectionFilter(1e4).timing_factor_constant !== true) problems.push('default not in the constant domain');
  // A Galaxy X of diameter 3e10 ly: annulus 3.9e9–1.275e10 ly, beyond T - L for L = 5e9 yr.
  api.setGalaxySettings(true);
  set('galaxy-diameter', 3e10);
  const L = 5e9;
  set('detection-L', L); set('detection-H', 1e12); set('detection-f_tx', 1);
  const g = api.getDetectionGeometry();
  const r = api.computeDetectionFilter(1);
  const maxLy = g.maxDistanceKpc * K;
  // Riemann-Stieltjes reference: sum p(midpoint) × dF.
  const n = 200000;
  let sum = 0, prevF = 0;
  for (let i = 1; i <= n; i++) {
    const s1 = maxLy * i / n, mid = maxLy * (i - 0.5) / n;
    const F1 = api.detectionHorizonFraction(s1, g);
    sum += pExact(mid, L) * (F1 - prevF);
    prevF = F1;
  }
  // Simulation of positions and start times (c = 1 ly/yr, present = T).
  let state = 20261001;
  const rng = () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const m = 400000;
  let hits = 0;
  for (let i = 0; i < m; i++) {
    const R = Math.sqrt(g.innerKpc ** 2 + rng() * (g.outerKpc ** 2 - g.innerKpc ** 2));
    const phi = 2 * Math.PI * rng();
    const d = Math.hypot(R * Math.cos(phi) - g.observerKpc, R * Math.sin(phi)) * K;
    const start = T * rng();
    if (T - d >= start && T - d <= start + L) hits += 1;
  }
  const pSim = hits / m, se = Math.sqrt(pSim * (1 - pSim) / m);
  const z = (r.mu_arriving - pSim) / se;
  const constantWouldGive = Math.min(1, L / T);
  if (!(r.timing_factor_constant === false && rel(r.mu_arriving, sum) < 1e-5 && r.N_det === r.mu_arriving && Math.abs(z) < 4)) {
    problems.push(`large Galaxy X: mu ${r.mu_arriving} vs Stieltjes ${sum}, simulation ${pSim} (z ${z}), constant flag ${r.timing_factor_constant}`);
  }
  // Conditional nearest distance with the distance-dependent thinning: dense linear reference.
  set('detection-f_tx', 1);
  const rr = api.computeDetectionFilter(8);
  const mu = rr.mu_arriving, p1 = -Math.expm1(-mu);
  const steps = 20000;
  const h = (maxLy - g.gapKpc * K) / steps;
  let acc = 0, prevExcess = p1, prevF2 = api.detectionHorizonFraction(g.gapKpc * K, g), cum = 0;
  for (let i = 1; i <= steps; i++) {
    const s1 = g.gapKpc * K + i * h, mid = s1 - h / 2;
    const F1 = api.detectionHorizonFraction(s1, g);
    cum += pExact(mid, L) * (F1 - prevF2);
    prevF2 = F1;
    const Lambda = Math.min(mu, 8 * cum);
    const e = Math.exp(-Lambda) * -Math.expm1(Lambda - mu);
    acc += 0.5 * (prevExcess + e) * h;
    prevExcess = e;
  }
  const refNearest = g.gapKpc * K + acc / p1;
  if (!(rel(rr.d_nearest_arriving, refNearest) < 1e-3)) problems.push(`large Galaxy X nearest ${rr.d_nearest_arriving} vs ${refNearest}`);
  set('galaxy-diameter', 100000);
  api.setGalaxySettings(false);
  // External galaxy near and beyond T_gal light-years; ordinary distance unchanged.
  const [name] = api.externalGalaxy();
  api.setGalaxyName(name);
  const ext = (d, Lx) => { set('galaxy-earth-distance', d); set('detection-L', Lx); set('detection-H', 1e12); set('detection-f_tx', 1); return api.computeDetectionFilter(1); };
  const near = ext(1.3e10, 1e9), beyond = ext(1.4e10, 1e9), ordinary = ext(2.5e6, 3e4);
  api.setGalaxyName('Milky Way (MW)');
  set('galaxy-earth-distance', 0);
  const extOk = rel(near.N_det, (T - 1.3e10) / T) < 1e-12 && near.timing_factor_constant === false && beyond.N_det === 0 &&
    ordinary.N_det === Math.min(1, 3e4 / T) && ordinary.timing_factor_constant === true;
  if (!extOk) problems.push(`external: ${JSON.stringify([near.N_det, beyond.N_det, ordinary.N_det, near.earth_distance])}`);
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01);
  if (problems.length) fail(`Timing-factor domain: ${problems.join('; ')}.`);
  else pass(`Timing-factor domain: defaults stay constant; a 3 × 10^10 ly Galaxy X with L = 5 × 10^9 yr uses the exact p(d): arriving share ${r.mu_arriving.toFixed(5)} (Riemann–Stieltjes ${sum.toFixed(5)}, simulation ${pSim.toFixed(5)} ± ${(1.96 * se).toFixed(5)}; the constant factor would give ${constantWouldGive.toFixed(5)}); conditional nearest distance within 0.1 % of a dense reference; an external galaxy at 1.3 × 10^10 ly gets (T − d)/T, beyond T_gal it gets 0, at 2.5 Mly it keeps L/T.`);
}

// 9. Pure API: computeDetectionEstimateForCount is what computeDetectionFilter returns after a
// calculation, and it also works before one (deterministic console preview).
{
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01);
  const wrapped = api.computeDetectionFilter(1e4);
  const pure = api.computeDetectionEstimateForCount(1e4);
  api.setSimulationCompleted(false);
  const wrappedBefore = api.computeDetectionFilter(1e4);
  const pureBefore = api.computeDetectionEstimateForCount(1e4);
  api.setSimulationCompleted(true);
  const same = JSON.stringify(wrapped) === JSON.stringify(pure) && JSON.stringify(pureBefore) === JSON.stringify(pure);
  const invalid = [NaN, -1, Infinity, null].every(n => api.computeDetectionEstimateForCount(n) === null);
  const zero = api.computeDetectionEstimateForCount(0);
  if (same && wrappedBefore === null && invalid && zero?.N_det === 0 && zero.p_detect_pct === 0 && !Number.isFinite(zero.d_nearest_arriving)) pass('The deterministic preview agrees with the post-run signal estimate. Zero implies no signals or nearest source; negative and missing counts are invalid.');
  else fail(`Pure detection API: same ${same}, wrapper before calculation ${JSON.stringify(wrappedBefore)}, invalid counts ${invalid}.`);
}

// 10. Fermi waiting time and required f_tx.
{
  const T = 13.5e9;
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01);
  api.setRadialModule(false);
  const r = api.computeDetectionFilter(1e4);
  const g = api.getDetectionGeometry();
  const rate = 1e4 * 0.01 * r.horizon_fraction / T;
  // Simulated passages beginning in (T, T + 100 yr]: start times importance-sampled in a window
  // of length W that contains every contributing start (d <= 70,000 ly), weight W / T.
  let state = 20261002;
  const rng = () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const delta = 100, W = 1e5, n = 2000000;
  let hits = 0;
  for (let i = 0; i < n; i++) {
    const R = Math.sqrt(g.innerKpc ** 2 + rng() * (g.outerKpc ** 2 - g.innerKpc ** 2));
    const phi = 2 * Math.PI * rng();
    const d = Math.hypot(R * Math.cos(phi) - g.observerKpc, R * Math.sin(phi)) * K;
    if (d > 30000) continue;
    const start = T - W * rng();
    if (start + d > T && start + d <= T + delta) hits += 1;
  }
  const simRate = hits / n * W / T / delta * (1e4 * 0.01);
  const simSe = Math.sqrt(hits) / n * W / T / delta * (1e4 * 0.01);
  const z = (r.N_det / r.L - simRate) / simSe;
  const html = api.buildFermiContext(1000, null, { count: 1e4 }).html;
  const shown = /Mean waiting time/.test(html) && !/Not defined in this regime/.test(html);
  // Variable regime: a very large Galaxy X.
  api.setGalaxySettings(true);
  set('galaxy-diameter', 3e10); set('detection-L', 5e9); set('detection-H', 1e12); set('detection-f_tx', 0.001);
  const v = api.computeDetectionFilter(8);
  const vHtml = api.buildFermiContext(1000, null, { count: 8 }).html;
  const hidden = v.timing_factor_constant === false && /Not defined in this regime/.test(vHtml) && !/Mean waiting time/.test(vHtml);
  set('detection-f_tx', 0.001 / v.N_det);
  const atRequired = api.computeDetectionFilter(8).N_det;
  set('galaxy-diameter', 100000); api.setGalaxySettings(false);
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01);
  if (rel(r.N_det / r.L, rate) < 1e-12 && Math.abs(z) < 4 && shown && hidden && Math.abs(atRequired - 1) < 1e-9) {
    pass(`Fermi waiting time: N_det / L = N_tx F(H) / T_gal = ${rate.toExponential(4)} yr^-1, matching simulated passages starting in the next century (${simRate.toExponential(4)}, z ${z.toFixed(2)}), so E[wait] = L / N_det is shown; for the 3 × 10^10 ly Galaxy X (variable p(d)) it is marked undefined; there f_tx / N_det gives N_det = ${atRequired.toFixed(12)}.`);
  } else {
    fail(`Fermi waiting time: rate ${r.N_det / r.L} vs ${rate} vs simulated ${simRate} (z ${z}); shown ${shown}; hidden ${hidden}; N_det at required f_tx ${atRequired}.`);
  }
}

// 11. Required f_tx at f_tx = 0, and the waiting time decided within the reach.
{
  const T = 13.5e9;
  const problems = [];
  api.setGalaxySettings(true);
  // (1) Variable timing inside the reach, f_tx = 0.
  set('galaxy-diameter', 3e10); set('detection-L', 5e9); set('detection-H', 1e12); set('detection-f_tx', 0);
  const zero = api.computeDetectionFilter(8);
  const zeroHtml = api.buildFermiContext(1000, null, { count: 8 }).html;
  const required = 1 / (8 * zero.arriving_share_within_reach);
  set('detection-f_tx', required);
  const atRequired = api.computeDetectionFilter(8).N_det;
  if (!(zero.N_det === 0 && zero.timing_constant_within_reach === false && zero.arriving_share_within_reach > 0 &&
    /model would require <span class="bold-number">f<sub>tx<\/sub> ≈/.test(zeroHtml) && !/Even <span class="bold-number">f<sub>tx<\/sub> = 1/.test(zeroHtml) &&
    Math.abs(atRequired - 1) < 1e-9)) {
    problems.push(`f_tx = 0: share ${zero.arriving_share_within_reach}, N_det at required ${atRequired}`);
  }
  // (2) Whole annulus beyond T - L, but the reach H = 6e9 ly <= T - L = 8.5e9 ly.
  set('galaxy-diameter', 2.2e10); set('detection-L', 5e9); set('detection-H', 6e9); set('detection-f_tx', 0.01);
  const w = api.computeDetectionFilter(1e3);
  const wHtml = api.buildFermiContext(1000, null, { count: 1e3 }).html;
  const rate = 1e3 * 0.01 * w.horizon_fraction / T;
  if (!(w.timing_factor_constant === false && w.timing_constant_within_reach === true && w.N_det > 0 &&
    rel(w.N_det / w.L, rate) < 1e-12 && /Mean waiting time/.test(wHtml) && !/Not defined in this regime/.test(wHtml))) {
    problems.push(`reach-constant: ${JSON.stringify({ global: w.timing_factor_constant, reach: w.timing_constant_within_reach, N_det: w.N_det, rate, perL: w.N_det / w.L })}`);
  }
  set('galaxy-diameter', 100000); api.setGalaxySettings(false);
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01);
  if (problems.length) fail(`Required f_tx / reach timing: ${problems.join('; ')}.`);
  else pass(`Required f_tx at f_tx = 0 in the variable regime is 1 / (N × arriving share) = ${required.toFixed(4)} and gives N_det = 1; with the whole 2.2 × 10^10 ly Galaxy X annulus beyond T − L but H = 6 × 10^9 ly ≤ T − L, the factor is constant inside the reach, N_det / L = N_tx F(H) / T_gal, and the waiting time is shown.`);
}

// 12. mean_arrival_probability_within_H: independent of f_tx, null when nothing lies inside H.
{
  const T = 13.5e9;
  const problems = [];
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0);
  const mw = api.computeDetectionFilter(1e4);
  if (!(mw.N_within === 0 && mw.mean_arrival_probability_within_H === 30000 / T)) problems.push(`MW f_tx = 0: ${mw.mean_arrival_probability_within_H}`);
  set('detection-H', 0);
  if (api.computeDetectionFilter(1e4).mean_arrival_probability_within_H !== null) problems.push('H = 0 not null');
  api.setGalaxySettings(true);
  set('galaxy-diameter', 3e10); set('detection-L', 5e9); set('detection-H', 1e12); set('detection-f_tx', 0);
  const v = api.computeDetectionFilter(8);
  set('detection-f_tx', 0.3);
  const v3 = api.computeDetectionFilter(8);
  set('galaxy-diameter', 100000); api.setGalaxySettings(false);
  const expected = v.arriving_share_within_reach / v.horizon_fraction;
  if (!(v.mean_arrival_probability_within_H === expected && v3.mean_arrival_probability_within_H === expected &&
    rel(v3.N_det, 8 * 0.3 * v.horizon_fraction * expected) < 1e-12 && expected < 5e9 / T)) {
    problems.push(`variable regime: ${v.mean_arrival_probability_within_H} vs ${expected}, f_tx = 0.3 gives ${v3.mean_arrival_probability_within_H}`);
  }
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01);
  if (problems.length) fail(`mean_arrival_probability_within_H: ${problems.join('; ')}.`);
  else pass(`mean_arrival_probability_within_H is L / T_gal for the Milky Way at f_tx = 0 (where N_within = 0), null for H = 0, and for the 3 × 10^10 ly Galaxy X equals share / F(H) = ${expected.toFixed(5)} (below the nominal ${(5e9 / T).toFixed(5)}) for f_tx = 0 and 0.3 alike, with N_det = N f_tx F(H) × that mean.`);
}

// 13. Monte Carlo mixture of the arriving-signal probability.
{
  const problems = [];
  const mix = api.detectionMixtureProbability;
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01); api.setRadialModule(false);
  const perCandidate = api.computeDetectionEstimateForCount(1);
  const c = perCandidate.f_tx * perCandidate.arriving_share_within_reach;
  // Identical samples reproduce the single-count probability.
  const N0 = 2.7e5;
  const single = api.computeDetectionEstimateForCount(N0).p_detect_pct / 100;
  const degenerate = mix(new Array(1000).fill(N0), c);
  if (!(degenerate.sample_count === 1000 && rel(degenerate.p_at_least_one_mc_mixture, single) < 1e-12 && rel(c, api.computeDetectionEstimateForCount(N0).N_det / N0) < 1e-12)) {
    problems.push(`degenerate ${degenerate.p_at_least_one_mc_mixture} vs ${single}`);
  }
  // Seeded lognormal samples: Jensen bound and a quadrature oracle for E[1 - exp(-c N)].
  let state = 20261003;
  const rng = () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
  const mu = Math.log(3e5), sigma = 2.5, n = 200000;
  const samples = Array.from({ length: n }, () => Math.exp(mu + sigma * gauss()));
  const m = mix(samples, c);
  let quad = 0;
  const zs = 20000, zmax = 9;
  for (let i = 0; i < zs; i++) {
    const z = -zmax + (i + 0.5) * 2 * zmax / zs;
    quad += Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * -Math.expm1(-c * Math.exp(mu + sigma * z)) * 2 * zmax / zs;
  }
  let sq = 0;
  samples.forEach(N => { const v = -Math.expm1(-c * N) - m.p_at_least_one_mc_mixture; sq += v * v; });
  const se = Math.sqrt(sq / (n - 1) / n);
  const median = mix([Math.exp(mu)], c).p_at_least_one_mc_mixture; // at the median count; no ordering implied
  if (!(m.p_at_least_one_mc_mixture <= m.jensen_upper_bound && Math.abs(m.p_at_least_one_mc_mixture - quad) < 4 * se)) {
    problems.push(`lognormal: mixture ${m.p_at_least_one_mc_mixture}, quadrature ${quad} ± ${se}, Jensen ${m.jensen_upper_bound}`);
  }
  // f_tx = 0 and H = 0 give zero; the sample count is still reported.
  set('detection-f_tx', 0);
  api.setLastResults(samples.slice(0, 1000));
  const fZero = api.computeDetectionMixtureForCurrentRun();
  set('detection-f_tx', 0.01); set('detection-H', 0);
  const hZero = api.computeDetectionMixtureForCurrentRun();
  set('detection-H', 30000);
  if (!(fZero.p_at_least_one_mc_mixture === 0 && fZero.sample_count === 1000 && hZero.p_at_least_one_mc_mixture === 0 && hZero.coefficient === 0)) {
    problems.push(`zeros: ${JSON.stringify([fZero.p_at_least_one_mc_mixture, hZero.p_at_least_one_mc_mixture])}`);
  }
  // Large Galaxy X (distance-dependent timing): identical samples again reproduce the estimate.
  api.setGalaxySettings(true);
  set('galaxy-diameter', 3e10); set('detection-L', 5e9); set('detection-H', 1e12); set('detection-f_tx', 0.001);
  api.setLastResults(new Array(500).fill(8));
  const big = api.computeDetectionMixtureForCurrentRun();
  const bigSingle = api.computeDetectionEstimateForCount(8).p_detect_pct / 100;
  set('galaxy-diameter', 100000); api.setGalaxySettings(false);
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01);
  if (!(rel(big.p_at_least_one_mc_mixture, bigSingle) < 1e-12 && big.sample_count === 500)) problems.push(`large Galaxy X ${big.p_at_least_one_mc_mixture} vs ${bigSingle}`);
  // Numerical stability and invalid samples.
  const tiny = mix([1e3, 1e3], 1e-20);
  const huge = mix([1e8, 0], 1e-3);
  const dirty = mix([NaN, -5, Infinity, 'x', 2, 4], 0.5);
  // Strict types: null, booleans and numeric strings are skipped, not converted to 0, 1 or 5.
  const typed = mix([null, true, false, '5', '', undefined, 3], 0.5);
  const typedCoefficient = [mix([1, 2], null), mix([1, 2], '0.5'), mix([1, 2], true)];
  // Large finite counts: the mean stays finite (a plain sum would overflow) and c = 0 gives 0.
  const large = mix([1e308, 1e308], 0);
  const largePositive = mix([1e308, 1e308], 1e-300);
  if (!(rel(tiny.p_at_least_one_mc_mixture, 1e-17) < 1e-9 && huge.p_at_least_one_mc_mixture === 0.5 &&
    dirty.sample_count === 2 && dirty.input_count === 6 && dirty.skipped_count === 4 && rel(dirty.p_at_least_one_mc_mixture, (-Math.expm1(-1) - Math.expm1(-2)) / 2) < 1e-15 &&
    large.mean_count === 1e308 && large.jensen_upper_bound === 0 && large.p_at_least_one_mc_mixture === 0 && large.skipped_count === 0 &&
    largePositive.mean_count === 1e308 && Number.isFinite(largePositive.jensen_upper_bound) && largePositive.p_at_least_one_mc_mixture <= largePositive.jensen_upper_bound &&
    typed.input_count === 7 && typed.sample_count === 1 && typed.skipped_count === 6 && typed.mean_count === 3 &&
    rel(typed.p_at_least_one_mc_mixture, -Math.expm1(-1.5)) < 1e-15 &&
    typedCoefficient.every(r => r.p_at_least_one_mc_mixture === null && r.coefficient === null && r.sample_count === 2) &&
    mix([], c).p_at_least_one_mc_mixture === null && mix([1, 2], -1).p_at_least_one_mc_mixture === null)) {
    problems.push(`stability/validity: ${JSON.stringify([tiny.p_at_least_one_mc_mixture, huge.p_at_least_one_mc_mixture, dirty, large, largePositive, typed, typedCoefficient])}`);
  }
  // Wrapper requires a completed run.
  api.setLastResults(samples.slice(0, 1000));
  const withRun = api.computeDetectionMixtureForCurrentRun();
  api.setSimulationCompleted(false);
  const noRun = api.computeDetectionMixtureForCurrentRun();
  api.setSimulationCompleted(true);
  api.setLastResults([]);
  if (!(noRun === null && api.computeDetectionMixtureForCurrentRun() === null && rel(withRun.p_at_least_one_mc_mixture, mix(samples.slice(0, 1000), c).p_at_least_one_mc_mixture) < 1e-15)) {
    problems.push('wrapper');
  }
  if (problems.length) fail(`Monte Carlo mixture: ${problems.join('; ')}.`);
  else pass(`Monte Carlo mixture: identical samples reproduce the single-count probability; for lognormal counts (median 3 × 10^5, sigma 2.5, n = ${n}) P_mix = ${m.p_at_least_one_mc_mixture.toExponential(4)} matches quadrature ${quad.toExponential(4)} (±${se.toExponential(1)}) and stays below the Jensen bound ${m.jensen_upper_bound.toExponential(4)}; the probability at the median count is ${median.toExponential(4)} (no fixed ordering); f_tx = 0 and H = 0 give 0; the large Galaxy X case agrees; c N = 1e-17 keeps full precision; counts of 1e308 keep a finite mean and Jensen bound; invalid samples are skipped and counted (input 6, used 2, skipped 4), and null, booleans and numeric strings are skipped rather than converted (samples and coefficient); the wrapper needs a completed run.`);
}

// 14. Sampled model interval of the arriving-signal probability, P(percentile(N, p)).
{
  const problems = [];
  const q = api.detectionProbabilityQuantiles;
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01); api.setRadialModule(false);
  const perCandidate = api.computeDetectionEstimateForCount(1);
  const c = perCandidate.f_tx * perCandidate.arriving_share_within_reach;
  const f = N => -Math.expm1(-c * N);
  // Seeded lognormal counts, unsorted input; n = 1001 gives integer and fractional percentile indices.
  let state = 20261004;
  const rng = () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
  const samples = Array.from({ length: 1002 }, () => Math.exp(Math.log(3e5) + 2.5 * gauss()));
  const copy = samples.slice();
  const r = q(samples, c);
  const sortedN = samples.slice().sort((x, y) => x - y);
  const sortedP = sortedN.map(f);
  const [lo, mid, hi] = r.quantiles;
  const medianCount = api.percentile(sortedN, 0.5);
  const atMedian = api.computeDetectionEstimateForCount(medianCount).p_detect_pct / 100;
  // Direct interpolation of the P_i is never larger (P is concave) and equal at integer indices.
  const direct = r.quantiles.map(x => api.percentile(sortedP, x.level));
  if (!(JSON.stringify(samples) === JSON.stringify(copy) &&
    r.sample_count === 1002 && lo.probability <= mid.probability && mid.probability <= hi.probability &&
    lo.probability >= 0 && hi.probability <= 1 &&
    r.quantiles.every(x => x.probability === f(api.percentile(sortedN, x.level))) &&
    mid.count === medianCount && rel(mid.probability, atMedian) < 1e-12 &&
    r.quantiles.every((x, i) => direct[i] <= x.probability + 1e-18))) {
    problems.push(`lognormal: ${JSON.stringify({ quantiles: r.quantiles, direct, atMedian })}`);
  }
  // Degenerate, single sample, zeros, strict types.
  const degenerate = q(new Array(50).fill(2.7e5), c);
  const single = q([4e5], c);
  const zeroC = q(samples, 0);
  const typed = q([null, true, '5', 3, 1], 0.5);
  if (!(degenerate.quantiles.every(x => x.probability === f(2.7e5)) && single.quantiles.every(x => x.probability === f(4e5)) &&
    zeroC.quantiles.every(x => x.probability === 0) &&
    typed.sample_count === 2 && typed.skipped_count === 3 && typed.quantiles[1].count === 2 &&
    q([], c).quantiles.every(x => x.probability === null && x.count === null) &&
    q([1, 2], null).quantiles.every(x => x.probability === null) && q([1, 2], -1).quantiles.every(x => x.probability === null))) {
    problems.push('degenerate/zero/types');
  }
  // Numerical range.
  const tiny = q([1e3, 1e3, 1e3], 1e-20);
  const hugeCount = q([1e308, 1e308], 1e-300);
  if (!(rel(tiny.quantiles[1].probability, 1e-17) < 1e-9 && hugeCount.quantiles.every(x => Number.isFinite(x.probability) && x.probability > 0 && x.probability <= 1))) {
    problems.push('numerical range');
  }
  // H = 0 and the large Galaxy X through the wrapper.
  set('detection-H', 0);
  api.setLastResults(sortedN);
  const hZero = api.computeDetectionMixtureForCurrentRun();
  set('detection-H', 30000);
  api.setGalaxySettings(true);
  set('galaxy-diameter', 3e10); set('detection-L', 5e9); set('detection-H', 1e12); set('detection-f_tx', 0.001);
  api.setLastResults([4, 8, 8, 16]);
  const big = api.computeDetectionMixtureForCurrentRun();
  const bigMedian = api.computeDetectionEstimateForCount(8).p_detect_pct / 100;
  set('galaxy-diameter', 100000); api.setGalaxySettings(false);
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01);
  api.setLastResults([]);
  if (!(hZero.probability_quantiles.every(x => x.probability === 0) && rel(big.probability_quantiles[1].probability, bigMedian) < 1e-12 &&
    big.probability_quantiles[0].probability <= big.p_at_least_one_mc_mixture && big.p_at_least_one_mc_mixture <= big.probability_quantiles[2].probability)) {
    problems.push(`wrapper: ${JSON.stringify([hZero.probability_quantiles, big.probability_quantiles, big.p_at_least_one_mc_mixture])}`);
  }
  if (problems.length) fail(`Probability interval: ${problems.join('; ')}.`);
  else pass(`Sampled model interval of P: for 1,002 lognormal counts q2.5/q50/q97.5 = ${lo.probability.toExponential(3)} / ${mid.probability.toExponential(3)} / ${hi.probability.toExponential(3)}, each exactly P(percentile(N, p)); the median equals the probability at the Monte Carlo median count; direct interpolation of the P_i is never larger; the input is not mutated; degenerate, single, c = 0, H = 0 and strict-type cases, c N = 1e-17 and counts of 1e308 behave; the large Galaxy X wrapper agrees.`);
}

// 15. Edited radial boundaries with the module off (Milky Way): detection follows the current
// editable boundaries, not a fixed 7–9 kpc, and matches the distance models' annulus.
{
  const problems = [];
  api.setRadialModule(false); api.setGalaxySettings(false);
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01);
  const rows = [];
  [[6, 10], [10, 6]].forEach(([inner, outer]) => {
    set('adv_ghz_inner', inner); set('adv_ghz_outer', outer);
    const g = api.getDetectionGeometry();
    const cg = api.getComparisonDistanceGeometry();
    const f = api.detectionHorizonFraction(30000, g);
    const ref = referenceFraction(g, 30000 / K);
    const r = api.computeDetectionFilter(1e4);
    if (!(g.boundarySource === 'milky_way_radial_boundaries' && g.innerKpc === 6 && g.outerKpc === 10 &&
      cg.innerKpc === g.innerKpc && cg.outerKpc === g.outerKpc && rel(g.areaKpc2, Math.PI * (100 - 36)) < 1e-12 &&
      rel(f, ref) < 1e-6 && r.horizon_fraction === f && r.detection_geometry.boundarySource === 'milky_way_radial_boundaries')) {
      problems.push(`entered ${inner}–${outer}: ${JSON.stringify({ source: g.boundarySource, inner: g.innerKpc, outer: g.outerKpc, f, ref })}`);
    }
    rows.push(`entered ${inner}–${outer} kpc → 6–10 kpc, F(30,000 ly) = ${f.toFixed(4)}`);
  });
  set('adv_ghz_inner', 7); set('adv_ghz_outer', 9);
  const back = api.getDetectionGeometry();
  if (!(back.innerKpc === 7 && back.outerKpc === 9)) problems.push('restore 7–9');
  if (problems.length) fail(`Edited radial boundaries: ${problems.join('; ')}.`);
  else pass(`Edited radial boundaries with the module off: the Milky Way detection annulus follows them (${rows.join('; ')}), boundarySource stays milky_way_radial_boundaries, and it equals the distance models' annulus.`);
}

// 16. Galaxy X in the radial N_GHZ scaling mode (Radial GHZ module off): the count is the number
// of stars inside the radial boundaries, so detection uses that annulus, independent of the
// galaxy diameter, and agrees with the module-on result; manual and simple modes keep the proxy.
{
  const problems = [];
  api.setRadialModule(false);
  set('detection-L', 30000); set('detection-H', 30000); set('detection-f_tx', 0.01);
  api.setGalaxySettings(true);
  api.setGalaxyScalingMode('radial');
  set('galaxy-diameter', 50000);
  if (api.computeDetectionFilter(1e4) !== null) problems.push('a 9 kpc outer radius cannot fit a 50,000 ly disk');
  const radialRows = [60000, 100000, 200000].map(diameter => {
    set('galaxy-diameter', diameter);
    const g = api.getDetectionGeometry();
    return { diameter, source: api.nGhzSource(), boundarySource: g.boundarySource, inner: g.innerKpc, outer: g.outerKpc, N_det: api.computeDetectionFilter(1e4).N_det };
  });
  api.setRadialModule(true);
  set('galaxy-diameter', 100000);
  const moduleOn = api.computeDetectionFilter(1e4);
  api.setRadialModule(false);
  const proxyRows = ['manual', 'simple'].map(mode => {
    api.setGalaxyScalingMode(mode);
    const g = api.getDetectionGeometry();
    return { mode, boundarySource: g.boundarySource, inner: g.innerKpc };
  });
  api.setGalaxyScalingMode('manual');
  api.setGalaxySettings(false);
  if (!radialRows.every(r => r.source === 'radial_ghz_integrator' && r.boundarySource === 'galaxy_radial_count_boundaries' && r.inner === 7 && r.outer === 9 && r.N_det === radialRows[0].N_det)) {
    problems.push(`radial count mode: ${JSON.stringify(radialRows)}`);
  }
  if (!(moduleOn.detection_geometry.boundarySource === 'active_radial_ghz_boundaries' && rel(moduleOn.N_det, radialRows[0].N_det) < 1e-12)) {
    problems.push(`module on ${moduleOn.N_det} vs radial count mode ${radialRows[0].N_det}`);
  }
  if (!proxyRows.every(r => r.boundarySource === 'galaxy_diameter_fractions' && Math.abs(r.inner - 0.26 * 50000 / K) < 1e-9)) {
    problems.push(`proxy modes: ${JSON.stringify(proxyRows)}`);
  }
  if (problems.length) fail(`Galaxy X radial count mode: ${problems.join('; ')}.`);
  else pass(`Galaxy X radial mode rejects an undersized disk and shares 7–9 kpc for valid diameters 60,000–200,000 ly, N_det ${radialRows[0].N_det.toExponential(4)} equal to the module-on result; manual and simple modes keep the diameter-scaled proxy.`);
}

if (failures) {
  process.stderr.write(`\n${failures} detection-geometry check(s) failed.\n`);
  process.exit(1);
}
process.stdout.write('\nAll detection-geometry checks passed.\n');
