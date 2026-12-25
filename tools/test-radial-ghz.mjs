#!/usr/bin/env node
// Numerical checks of the radial GHZ integrator (computeRadialGHZDetails) and of the radial
// distance profile that shares its rings:
//   - the geometric count equals the closed-form exponential-disk integral on the stated
//     support 0 <= R <= Rmax;
//   - the weighted count agrees with an independent fine midpoint integration;
//   - the decomposition N_geometric × metallicityFactor × snSurvivalFactor returns N_weighted,
//     with the factors as successive conditional means in [0, 1];
//   - moving a boundary changes the count continuously (no jump when a bin centre crosses it,
//     for example around 7.05 kpc with the default 100 bins);
//   - the result converges with the bin count: the relative error at each tested bin count,
//     from the minimum of 20 upwards, is measured and must stay within 0.1 %;
//   - the expected count inside the observer's search circle: the ring-fraction geometry against
//     the analytic area of two intersecting circles, the weighted integral against a fine 1D
//     radial integration and a converging polar grid around the observer, for an observer on an
//     annulus edge, inside the annulus, outside it, inside its central hole, with the circle
//     containing the Galactic centre, and for d near the profile bin width; and the expected
//     nearest distance for a fixed count on both sides of an annulus edge at the observer;
//   - the nearest distance is the mean given at least one candidate: a seeded Poisson
//     simulation of candidates drawn from the weighted radial profile reproduces it and
//     P(N >= 1) for expected counts 1.1, 2, 5 and 200;
//   - the observer radius comes only from its explicit control (default 8.0 kpc), with or
//     without Galaxy settings; the Temporal Habitability Window radius does not affect distances;
//   - the nearest distance for an observer in the central hole, on an edge or beyond the outer
//     edge matches a dense linear-grid integration that adds the empty gap to the annulus.
// The metallicity and supernova-survival weight functions are the model definitions; they are
// taken from the core and are not validated here.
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
  if (id && v) els.set(id[1], { value: v[1], checked: false, style: {} });
}
const ctx = vm.createContext({ console, document: { getElementById: id => els.get(id) || null }, setTimeout: f => f() });
vm.runInContext(`${core}\n;globalThis.__api = { computeRadialGHZDetails, buildRadialGHZDensityProfile, radialGHZMetallicityWeight, radialGHZSupernovaSurvival, radialGHZWeight, integrateOverObserverCircle, ringFractionInsideObserverCircle, radialMeanWithinDistance, expectedRadialNearestDistanceLy, getRadialDistanceGeometry, KPC_TO_LY, setGalaxySettings: on => { isGalaxySettingsEnabled = on; } };`, ctx, { filename: 'src/calculator-core.js' });
const api = ctx.__api;

const DEFAULTS = { adv_N_total_stars: 2e11, adv_scale_length: 2.6, adv_ghz_inner: 7, adv_ghz_outer: 9, adv_met_thresh: -1, adv_radial_bins: 100 };
const details = over => api.computeRadialGHZDetails({ ...DEFAULTS, ...over });
const rel = (a, b) => Math.abs(a - b) / Math.abs(b);
const fmt = x => x.toExponential(4);

// Independent references on the same support.
const G = (R, Rd) => (1 + R / Rd) * Math.exp(-R / Rd);
const supportOf = () => 30;
// `support` overrides Rmax so that a thin strip can be normalized like the full annulus.
function reference(over, steps = 1_000_000, support = null) {
  const s = { ...DEFAULTS, ...over };
  const Rd = s.adv_scale_length;
  const lo = Math.min(s.adv_ghz_inner, s.adv_ghz_outer);
  const hi = Math.max(s.adv_ghz_inner, s.adv_ghz_outer);
  const norm = s.adv_N_total_stars / (2 * Math.PI * Rd * Rd * (1 - G(support ?? supportOf(s), Rd)));
  const geometric = norm * 2 * Math.PI * Rd * Rd * (G(lo, Rd) - G(hi, Rd));
  const h = (hi - lo) / steps;
  let z = 0;
  let zs = 0;
  for (let i = 0; i < steps; i++) {
    const R = lo + (i + 0.5) * h;
    const mass = Math.exp(-R / Rd) * 2 * Math.PI * R * h;
    const w = api.radialGHZMetallicityWeight(R, s.adv_met_thresh);
    z += mass * w;
    zs += mass * w * api.radialGHZSupernovaSurvival(R);
  }
  return { geometric, metallicityWeighted: norm * z, weighted: norm * zs };
}

// 1. Defaults: geometric count, weighted count and decomposition.
{
  const d = details({});
  const ref = reference({});
  const product = d.N_geometric * d.metallicityFactor * d.snSurvivalFactor;
  const problems = [];
  if (!(rel(d.N_geometric, ref.geometric) < 1e-12)) problems.push(`geometric ${d.N_geometric} vs closed form ${ref.geometric}`);
  if (!(rel(d.N_metallicityWeighted, ref.metallicityWeighted) < 1e-6)) problems.push(`metallicity-weighted ${d.N_metallicityWeighted} vs ${ref.metallicityWeighted}`);
  if (!(rel(d.N_weighted, ref.weighted) < 1e-6)) problems.push(`weighted ${d.N_weighted} vs ${ref.weighted}`);
  if (!(rel(product, d.N_weighted) < 1e-12)) problems.push(`product ${product} vs N_weighted ${d.N_weighted}`);
  if (d.N_GHZ !== d.N_weighted) problems.push(`N_GHZ ${d.N_GHZ} is not the unrounded weighted count`);
  if (d.supportKpc !== supportOf(DEFAULTS)) problems.push(`support ${d.supportKpc} kpc`);
  if (problems.length) fail(`Default radial GHZ: ${problems.join('; ')}.`);
  else pass(`Default 7–9 kpc: N_geometric ${fmt(d.N_geometric)} (closed form on 0–${d.supportKpc} kpc) × metallicity ${d.metallicityFactor.toFixed(6)} × SN survival ${d.snSurvivalFactor.toFixed(6)} = N_weighted ${fmt(d.N_weighted)}, within 1e-6 of a 10^6-step integration; N_GHZ = ${d.N_GHZ}.`);
}

// 2. Factors are successive conditional means in [0, 1], in several scenarios.
{
  const scenarios = [{}, { adv_ghz_inner: 4, adv_ghz_outer: 13 }, { adv_met_thresh: 0 }, { adv_ghz_inner: 0, adv_ghz_outer: 15, adv_met_thresh: -0.3 }, { adv_ghz_inner: 9, adv_ghz_outer: 7 }];
  const problems = [];
  scenarios.forEach(over => {
    const d = details(over);
    const ref = reference(over);
    const ok = d.N_geometric >= d.N_metallicityWeighted && d.N_metallicityWeighted >= d.N_weighted &&
      d.metallicityFactor >= 0 && d.metallicityFactor <= 1 && d.snSurvivalFactor >= 0 && d.snSurvivalFactor <= 1 &&
      rel(d.N_geometric * d.metallicityFactor * d.snSurvivalFactor, d.N_weighted) < 1e-12 &&
      rel(d.N_geometric, ref.geometric) < 1e-12 && rel(d.N_weighted, ref.weighted) < 1e-6;
    if (!ok) problems.push(`${JSON.stringify(over)}: ${JSON.stringify({ geo: d.N_geometric, z: d.metallicityFactor, sn: d.snSurvivalFactor, w: d.N_weighted, ref })}`);
  });
  if (problems.length) fail(`Decomposition: ${problems.join('; ')}.`);
  else pass(`Decomposition holds in ${scenarios.length} scenarios (including reversed boundaries): N_geometric ≥ metallicity-weighted ≥ weighted, both factors in [0, 1], product equal to N_weighted, counts within 1e-6 of the reference.`);
}

// 3. Continuity when a boundary crosses a bin centre. With 100 bins on 0–30 kpc the centres
// are at 7.05, 7.35, ... kpc; the old centre-inclusion rule jumped by a whole bin there.
{
  const a = details({ adv_ghz_inner: 7.049 });
  const b = details({ adv_ghz_inner: 7.051 });
  const expected = reference({ adv_ghz_inner: 7.049, adv_ghz_outer: 7.051 }, 1000, supportOf(DEFAULTS)).weighted;
  const jump = a.N_weighted - b.N_weighted;
  let maxStep = 0;
  let maxStepAt = 0;
  const h = 0.0005;
  for (let r = 6.9; r < 7.6; r += h) {
    const step = details({ adv_ghz_inner: r }).N_weighted - details({ adv_ghz_inner: r + h }).N_weighted;
    if (step > maxStep) { maxStep = step; maxStepAt = r; }
  }
  const stripMax = reference({ adv_ghz_inner: 6.9, adv_ghz_outer: 6.9 + h }, 1000, supportOf(DEFAULTS)).weighted;
  if (jump > 0 && rel(jump, expected) < 1e-3 && maxStep <= stripMax * 1.001) {
    pass(`Inner boundary 7.049 → 7.051 kpc lowers N_weighted by ${fmt(jump)}, the weighted stars in that 0.002 kpc strip (${fmt(expected)}); scanning 6.9–7.6 kpc in 0.5 pc steps, no step exceeds the strip content (max ${fmt(maxStep)} at ${maxStepAt.toFixed(4)} kpc).`);
  } else {
    fail(`Boundary continuity: 7.049 → 7.051 kpc change ${jump} vs strip ${expected}; max step ${maxStep} at ${maxStepAt} vs strip bound ${stripMax}.`);
  }
}

// 4. Convergence in the bin count, measured for every allowed order of magnitude.
{
  const scenarios = [
    ['default 7–9 kpc', {}],
    ['inner edge 7.05 kpc', { adv_ghz_inner: 7.05 }],
    ['4–13 kpc', { adv_ghz_inner: 4, adv_ghz_outer: 13 }],
    ['metallicity threshold 0 dex (transition at 7.1 kpc)', { adv_met_thresh: 0 }],
    ['0–15 kpc, threshold -0.3 dex', { adv_ghz_inner: 0, adv_ghz_outer: 15, adv_met_thresh: -0.3 }],
    ['Rd 1.5 kpc, 2–6 kpc', { adv_scale_length: 1.5, adv_ghz_inner: 2, adv_ghz_outer: 6 }]
  ];
  const binCounts = [20, 30, 50, 100, 200, 500];
  const rows = [];
  let worst = 0;
  let worstAt = '';
  scenarios.forEach(([name, over]) => {
    const ref = reference(over).weighted;
    const errs = binCounts.map(bins => rel(details({ ...over, adv_radial_bins: bins }).N_weighted, ref));
    errs.forEach((e, i) => { if (e > worst) { worst = e; worstAt = `${name}, ${binCounts[i]} bins`; } });
    rows.push(`${name}: ${errs.map((e, i) => `${binCounts[i]}→${(e * 100).toExponential(1)}%`).join(' ')}`);
  });
  process.stdout.write(`      relative error of N_weighted against a 10^6-step integration:\n${rows.map(r => `        ${r}`).join('\n')}\n`);
  if (worst <= 1e-3) pass(`Bin convergence: the largest relative error over ${scenarios.length} scenarios and ${binCounts.join('/')} bins is ${(worst * 100).toExponential(2)} % (${worstAt}), within 0.1 %.`);
  else fail(`Bin convergence: relative error ${(worst * 100).toFixed(3)} % at ${worstAt} exceeds 0.1 %.`);
}

// 5. The radial distance profile uses the same rings: its local-to-total weight ratio matches the
// reference and is continuous across a bin centre (profile bins = max(120, 2 × bins), 200 on
// the 0–30 kpc support gives centres at 7.125, 7.275, ... kpc).
{
  const setInputs = over => Object.entries({ ...DEFAULTS, 'distance-observer-R': 8, ...over }).forEach(([id, v]) => {
    if (!els.has(id)) els.set(id, { value: '', style: {} });
    els.get(id).value = String(v);
  });
  const ratio = over => {
    setInputs(over);
    const p = api.buildRadialGHZDensityProfile();
    return p.localWeight / p.totalWeight;
  };
  const refRatio = over => {
    const s = { ...DEFAULTS, ...over };
    const r = reference(over);
    const norm = s.adv_N_total_stars / (2 * Math.PI * s.adv_scale_length ** 2 * (1 - G(supportOf(s), s.adv_scale_length)));
    return api.radialGHZWeight(8, s.adv_scale_length, s.adv_met_thresh) * norm / r.weighted;
  };
  const r0 = ratio({});
  const e0 = rel(r0, refRatio({}));
  const below = ratio({ adv_ghz_inner: 7.124 });
  const above = ratio({ adv_ghz_inner: 7.126 });
  const expectedChange = rel(refRatio({ adv_ghz_inner: 7.126 }), refRatio({ adv_ghz_inner: 7.124 }));
  const change = rel(above, below);
  setInputs({});
  if (e0 < 1e-6 && Math.abs(change - expectedChange) < 1e-5) {
    pass(`Radial distance profile: local-to-total weight ratio within ${e0.toExponential(1)} of the reference; moving the inner boundary across a profile bin centre (7.124 → 7.126 kpc) changes it by ${(change * 100).toExponential(2)} %, as the reference does.`);
  } else {
    fail(`Radial distance profile: ratio error ${e0}; change across bin centre ${change} vs reference ${expectedChange}.`);
  }
}

// 6. Expected count inside the observer's search circle of radius d.
{
  // Area of the circle (radius d, centre at R0 from the Galactic centre) inside radius rho.
  const lens = (R0, d, rho) => {
    if (d <= 0 || rho <= 0) return 0;
    if (R0 + d <= rho) return Math.PI * d * d;
    if (R0 + rho <= d) return Math.PI * rho * rho;
    if (R0 >= d + rho) return 0;
    const a = Math.acos((R0 * R0 + d * d - rho * rho) / (2 * R0 * d));
    const b = Math.acos((R0 * R0 + rho * rho - d * d) / (2 * R0 * rho));
    return d * d * (a - Math.sin(2 * a) / 2) + rho * rho * (b - Math.sin(2 * b) / 2);
  };
  const weight = R => api.radialGHZWeight(R, 2.6, -1);
  // Fine 1D radial midpoint integral of f(R) 2 pi R × ring fraction over the annulus.
  const radial1D = (f, Rin, Rout, R0, d, n = 200000) => {
    const a = Math.max(Rin, 0);
    const b = Math.min(Rout, R0 + d);
    if (!(b > a)) return 0;
    const h = (b - a) / n;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const R = a + (i + 0.5) * h;
      sum += f(R) * 2 * Math.PI * R * api.ringFractionInsideObserverCircle(R, R0, d) * h;
    }
    return sum;
  };
  // Polar midpoint grid around the observer (independent of the ring-fraction function).
  const polar = (f, Rin, Rout, R0, d, nr, nphi) => {
    let sum = 0;
    for (let i = 0; i < nr; i++) {
      const rho = (i + 0.5) * d / nr;
      for (let j = 0; j < nphi; j++) {
        const phi = (j + 0.5) * 2 * Math.PI / nphi;
        const R = Math.hypot(R0 + rho * Math.cos(phi), rho * Math.sin(phi));
        if (R >= Rin && R <= Rout) sum += f(R) * rho;
      }
    }
    return sum * (d / nr) * (2 * Math.PI / nphi);
  };
  const cases = [
    ['observer on the inner edge', 7.999999, 9, 8, 0.03],
    ['observer on the inner edge (R_in = R0)', 8, 9, 8, 0.03],
    ['circle inside the annulus', 7, 9, 8, 0.03],
    ['d near the profile bin width', 7.95, 9, 8, 0.11],
    ['observer outside, no overlap', 8.5, 9, 8, 0.3],
    ['observer outside, partial overlap', 8.5, 9, 8, 0.6],
    ['observer outside, circle beyond the annulus', 8.5, 9, 8, 1.2],
    ['both edges inside the circle', 7.95, 8.05, 8, 0.2],
    ['circle contains the Galactic centre', 0, 15, 8, 10],
    ['observer in the central hole', 7, 9, 3, 6]
  ];
  const geometry = [];
  const weighted = [];
  cases.forEach(([name, Rin, Rout, R0, d]) => {
    const g = api.integrateOverObserverCircle(() => 1, Rin, Rout, R0, d);
    const gRef = lens(R0, d, Rout) - lens(R0, d, Rin);
    const gErr = gRef > 0 ? rel(g, gRef) : Math.abs(g);
    if (!(gErr < 1e-9)) geometry.push(`${name}: ${g} vs ${gRef}`);
    const w = api.integrateOverObserverCircle(weight, Rin, Rout, R0, d);
    const wRef = radial1D(weight, Rin, Rout, R0, d);
    const wErr = wRef > 0 ? rel(w, wRef) : Math.abs(w);
    if (!(wErr < 1e-6)) weighted.push(`${name}: ${w} vs ${wRef}`);
  });
  const halfFraction = api.integrateOverObserverCircle(() => 1, 8, 9, 8, 0.03) / (Math.PI * 0.03 * 0.03);
  if (!geometry.length) pass(`Search-circle geometry matches the analytic area of two intersecting circles to 1e-9 in ${cases.length} configurations (observer on the inner edge at d = 0.03 kpc: ${halfFraction.toFixed(6)} of the circle).`);
  else fail(`Search-circle geometry: ${geometry.join('; ')}.`);
  if (!weighted.length) pass(`Weighted search-circle integral matches a 2 × 10^5-step radial integration to 1e-6 in ${cases.length} configurations.`);
  else fail(`Weighted search-circle integral: ${weighted.join('; ')}.`);

  // Polar grid convergence for two configurations (independent of the ring-fraction rule). With
  // the edge exactly at the observer the boundary leaves the 90° ray by at most d / (2 R0) rad,
  // below one grid cell, so a polar grid returns exactly half the circle; that case is covered by
  // the analytic check above, and the grid uses an edge 10 pc from the observer instead.
  const polarRows = [];
  let polarOk = true;
  [['inner edge 10 pc from the observer', 7.99, 9, 8, 0.03], ['both edges inside the circle', 7.95, 8.05, 8, 0.2]].forEach(([name, Rin, Rout, R0, d]) => {
    const target = api.integrateOverObserverCircle(weight, Rin, Rout, R0, d);
    const errs = [[20, 200], [40, 400], [80, 800]].map(([nr, nphi]) => rel(polar(weight, Rin, Rout, R0, d, nr, nphi), target));
    polarRows.push(`${name}: ${errs.map(e => e.toExponential(1)).join(' → ')}`);
    if (!(errs[2] < errs[0] && errs[2] < 2e-3)) polarOk = false;
  });
  if (polarOk) pass(`Polar grids around the observer (20×200 → 40×400 → 80×800) converge to the search-circle integral: ${polarRows.join('; ')}.`);
  else fail(`Polar grid convergence: ${polarRows.join('; ')}.`);

  // Old failure mode: for d below the bin width the full-circle shortcut doubled the count for
  // an observer on the annulus edge.
  const setInputs = over => Object.entries({ ...DEFAULTS, 'distance-observer-R': 8, ...over }).forEach(([id, v]) => {
    if (!els.has(id)) els.set(id, { value: '', style: {} });
    els.get(id).value = String(v);
  });
  setInputs({ adv_ghz_inner: 8 });
  const profile = api.buildRadialGHZDensityProfile();
  const lambdaRatio = api.radialMeanWithinDistance(1, profile, 0.03) * profile.totalWeight / radial1D(weight, 8, 9, 8, 0.03);
  if (Math.abs(lambdaRatio - 1) < 1e-5) pass(`Observer on the inner edge, d = 0.03 kpc: expected count / reference = ${lambdaRatio.toFixed(6)} (the full-circle shortcut gave about 2.007).`);
  else fail(`Observer on the inner edge, d = 0.03 kpc: expected count / reference = ${lambdaRatio}.`);

  // Expected nearest distance for 30 000 candidates with the inner edge 1 pc either side of the
  // observer, against E[D] = integral of exp(-Lambda(d)) dd with Lambda from the 1D reference.
  const rows = [];
  let distanceOk = true;
  [7.999, 8.001].forEach(Rin => {
    setInputs({ adv_ghz_inner: Rin });
    const p = api.buildRadialGHZDensityProfile();
    const actual = api.expectedRadialNearestDistanceLy(30000);
    const total = radial1D(weight, Rin, 9, 8, 100, 400000);
    let E = 0;
    let prevS = 1;
    const step = 0.0005;
    for (let d = step; d <= 0.25 + 1e-12; d += step) {
      const S = Math.exp(-30000 * radial1D(weight, Rin, 9, 8, d, 4000) / total);
      E += 0.5 * (prevS + S) * step;
      prevS = S;
    }
    const expected = E * api.KPC_TO_LY;
    rows.push(`R_in ${Rin} kpc: ${actual.toFixed(2)} ly (reference ${expected.toFixed(2)} ly)`);
    if (!(rel(actual, expected) < 2e-3 && rel(p.totalWeight, total) < 1e-6)) distanceOk = false;
  });
  setInputs({});
  if (distanceOk) pass(`Expected nearest distance, 30 000 candidates, inner edge 1 pc either side of the observer: ${rows.join('; ')}; within 0.2 %.`);
  else fail(`Expected nearest distance: ${rows.join('; ')}.`);
}

// 7. Conditional nearest distance against a seeded Poisson simulation (default 7–9 kpc, R0 = 8).
{
  const setInputs = over => Object.entries({ ...DEFAULTS, 'distance-observer-R': 8, ...over }).forEach(([id, v]) => {
    if (!els.has(id)) els.set(id, { value: '', style: {} });
    els.get(id).value = String(v);
  });
  setInputs({});
  const Rin = 7, Rout = 9, R0 = 8;
  // Inverse CDF of the weighted radial profile on a fine grid (linear inside each cell).
  const cells = 20000;
  const h = (Rout - Rin) / cells;
  const cdf = new Float64Array(cells + 1);
  for (let i = 0; i < cells; i++) {
    const R = Rin + (i + 0.5) * h;
    cdf[i + 1] = cdf[i] + api.radialGHZWeight(R, 2.6, -1) * R * h;
  }
  const sampleR = u => {
    const target = u * cdf[cells];
    let lo = 0, hi = cells;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cdf[mid] <= target) lo = mid; else hi = mid; }
    return Rin + (lo + (target - cdf[lo]) / (cdf[lo + 1] - cdf[lo])) * h;
  };
  let state = 20260928;
  const rng = () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const poisson = mu => { const L = Math.exp(-mu); let k = 0, p = rng(); while (p > L) { k += 1; p *= rng(); } return k; };
  const rows = [];
  let ok = true;
  [[1.1, 200000], [2, 150000], [5, 80000], [200, 20000]].forEach(([mu, runs]) => {
    let nonEmpty = 0, sum = 0, sumSq = 0;
    for (let r = 0; r < runs; r++) {
      const n = poisson(mu);
      if (!n) continue;
      let best = Infinity;
      for (let k = 0; k < n; k++) {
        const R = sampleR(rng());
        const phi = 2 * Math.PI * rng();
        const dist = Math.sqrt(R * R + R0 * R0 - 2 * R * R0 * Math.cos(phi));
        if (dist < best) best = dist;
      }
      const ly = best * api.KPC_TO_LY;
      nonEmpty += 1; sum += ly; sumSq += ly * ly;
    }
    const mean = sum / nonEmpty;
    const se = Math.sqrt((sumSq / nonEmpty - mean * mean) / nonEmpty);
    const pHat = nonEmpty / runs;
    const pSe = Math.sqrt(pHat * (1 - pHat) / runs);
    const model = api.expectedRadialNearestDistanceLy(mu);
    const pModel = -Math.expm1(-mu);
    const z = (model - mean) / se;
    const zp = pSe > 0 ? (pModel - pHat) / pSe : 0;
    rows.push(`N = ${mu}: model ${model.toFixed(1)} ly, simulation ${mean.toFixed(1)} ± ${(1.96 * se).toFixed(1)} ly (z ${z.toFixed(2)}); P(N ≥ 1) ${pModel.toFixed(4)} vs ${pHat.toFixed(4)}`);
    if (!(Math.abs(z) < 4 && Math.abs(zp) < 4)) ok = false;
  });
  if (ok) pass(`Nearest distance given at least one candidate matches a seeded Poisson simulation within 4 standard errors: ${rows.join('; ')}.`);
  else fail(`Conditional nearest distance: ${rows.join('; ')}.`);
}

// 8. Stated size of the conditioning effect and the console formula.
{
  const docText = fs.readFileSync(path.join(root, 'docs', 'DISTANCE_MODEL_METHOD.md'), 'utf8');
  const appText = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');
  const Dmax = (8 + 9) * api.KPC_TO_LY;
  const difference = mu => {
    const c = api.expectedRadialNearestDistanceLy(mu);
    const p = -Math.expm1(-mu);
    return 100 * ((c * p + Dmax * (1 - p)) / c - 1);
  };
  const stated = [...docText.matchAll(/([\d.]+) % at `mu = (\d+)`/g)].map(m => [Number(m[2]), Number(m[1])]);
  const wrong = stated.filter(([mu, pct]) => Math.abs(difference(mu) - pct) > 0.005 + pct * 0.05);
  const unconditional = /\\int_0\^\\\\infty \\\\exp\[-\\\\Lambda/.test(appText);
  const conditional = appText.includes('E[D \\\\mid N \\\\ge 1]');
  if (stated.length >= 3 && !wrong.length && !unconditional && conditional) {
    pass(`Truncated vs conditional mean: ${stated.map(([mu]) => `${difference(mu).toFixed(3)} % at N = ${mu}`).join(', ')}, as docs/DISTANCE_MODEL_METHOD.md states; the calculation console shows the conditional formula.`);
  } else {
    fail(`Conditioning effect: stated ${JSON.stringify(stated)}, computed ${stated.map(([mu]) => difference(mu).toFixed(3)).join(', ')}; console unconditional ${unconditional}, conditional ${conditional}.`);
  }
}

// 9. Observer radius source: the explicit control, with or without Galaxy settings.
{
  const set = (id, v) => { if (!els.has(id)) els.set(id, { value: '', style: {} }); els.get(id).value = String(v); };
  Object.entries(DEFAULTS).forEach(([id, v]) => set(id, v));
  set('adv_temporal_R', 8); set('distance-observer-R', 8);
  api.setGalaxySettings(false);
  const base = api.expectedRadialNearestDistanceLy(1e4);
  set('adv_temporal_R', 12);
  const temporalMoved = api.expectedRadialNearestDistanceLy(1e4);
  set('distance-observer-R', 9.5);
  const outside = api.expectedRadialNearestDistanceLy(1e4);
  const outsideGeometry = api.getRadialDistanceGeometry();
  api.setGalaxySettings(true);
  const withGalaxySettings = api.expectedRadialNearestDistanceLy(1e4);
  api.setGalaxySettings(false);
  set('distance-observer-R', 8);
  const back = api.expectedRadialNearestDistanceLy(1e4);
  const backGeometry = api.getRadialDistanceGeometry();
  set('distance-observer-R', 0.2);
  const clamped = api.getRadialDistanceGeometry().observerKpc;
  set('adv_temporal_R', 8); set('distance-observer-R', 8);
  const ok = temporalMoved === base && outsideGeometry.observerKpc === 9.5 && outsideGeometry.observerOutsideAnnulus && !outsideGeometry.observerIsDefault &&
    outside > 5 * base && withGalaxySettings === outside && back === base && backGeometry.observerIsDefault && !backGeometry.observerOutsideAnnulus && clamped === 1;
  if (ok) pass(`Observer radius: the Temporal radius (12 kpc) leaves the distance at ${base.toFixed(1)} ly; the explicit control moves it without Galaxy settings (R0 = 9.5 kpc, flagged outside the 7–9 kpc annulus: ${outside.toFixed(0)} ly, the same with Galaxy settings on); R0 = 8 restores ${back.toFixed(1)} ly; values below 1 kpc are clamped to 1.`);
  else fail(`Observer radius: ${JSON.stringify({ base, temporalMoved, outside, outsideGeometry, withGalaxySettings, back, backGeometry, clamped })}.`);
}

// 10. Observer outside the annulus: E[D | N >= 1] = g + integral over u = d - g, where g is the
// distance to the annulus. Reference: linear grid in u with Lambda from the search-circle
// integral (checked above against the analytic geometry and a fine radial integration).
{
  const set = (id, v) => { if (!els.has(id)) els.set(id, { value: '', style: {} }); els.get(id).value = String(v); };
  Object.entries(DEFAULTS).forEach(([id, v]) => set(id, v));
  const weight = R => api.radialGHZWeight(R, 2.6, -1);
  const Rin = 7, Rout = 9;
  const total = api.integrateOverObserverCircle(weight, Rin, Rout, 8, 100);
  const referenceLy = (mu, R0) => {
    const g = Math.max(0, Rin - R0, R0 - Rout);
    const span = R0 + Rout - g;
    const p = -Math.expm1(-mu);
    const n = 40000;
    const h = span / n;
    let sum = 0;
    let prev = p;
    for (let i = 1; i <= n; i++) {
      const L = Math.min(mu, mu * api.integrateOverObserverCircle(weight, Rin, Rout, R0, g + i * h) / total);
      const e = Math.exp(-L) * -Math.expm1(L - mu);
      sum += 0.5 * (prev + e) * h;
      prev = e;
      if (e < 1e-18 * p) break;
    }
    return (g + sum / p) * api.KPC_TO_LY;
  };
  const rows = [];
  let worst = 0;
  [[1, 1e4], [1, 1.1], [12, 1e4], [9.5, 1e4], [8.99, 1e4], [7, 1e4], [8, 1e4]].forEach(([R0, mu]) => {
    set('distance-observer-R', R0);
    const model = api.expectedRadialNearestDistanceLy(mu);
    const ref = referenceLy(mu, R0);
    const err = rel(model, ref);
    worst = Math.max(worst, err);
    rows.push(`R0 ${R0}, N ${mu}: ${model.toFixed(3)} vs ${ref.toFixed(3)} ly`);
  });
  set('distance-observer-R', 8);
  if (worst < 2e-4) pass(`Observer inside the central hole, on or beyond the annulus edges: nearest distance within ${(worst * 100).toFixed(4)} % of a 4 × 10^4-step linear integration (${rows.join('; ')}).`);
  else fail(`Observer outside the annulus: largest relative error ${worst}; ${rows.join('; ')}.`);
}

// Optional radial 3D sensitivity check. Independent midpoint slices in z
// against the transformed quadrature, plus an analytic local Poisson limit.
{
  const count = 6e8;
  const profile = api.buildRadialGHZDensityProfile();
  const g = ctx.getComparisonDistanceGeometry();
  const within = r => ctx.radialSlabExpectedWithin(count, profile, g, r);
  const radii = [0.0007, 0.1, 0.6, 1.001, 1.3, 5, 16, 18];
  let worst = 0;
  let previous = 0;
  for (const r of radii) {
    const h = Math.min(r, g.thicknessKpc / 2);
    let ref = 0;
    for (let i = 0; i < 400; i++) {
      const z = (i + 0.5) * h / 400;
      ref += api.radialMeanWithinDistance(count, profile, Math.sqrt(r * r - z * z));
    }
    ref *= 2 * h / (400 * g.thicknessKpc);
    const value = within(r);
    if (!(value >= previous && value <= count)) fail(`Radial slab: invalid enclosed count ${value} at ${r} kpc.`);
    previous = value;
    worst = Math.max(worst, rel(value, ref));
  }
  if (worst < 2e-5 && within(0) === 0 && within(18) === count) pass(`Radial slab: zero to full mass, monotone; 400 midpoint height slices agree to ${worst.toExponential(2)} relative.`);
  else fail(`Radial slab mass or height integration: worst error ${worst}.`);
  const rho = count * profile.localWeight / profile.totalWeight / g.thicknessKpc;
  const localMeanLy = api.KPC_TO_LY * 0.8929795115692492 * Math.cbrt(3 / (4 * Math.PI * rho)); // Gamma(4/3)
  const mean = ctx.expectedRadialSlabNearestDistanceLy(count, g);
  const projected = api.expectedRadialNearestDistanceLy(count);
  const thin = ctx.expectedRadialSlabNearestDistanceLy(count, { ...g, thicknessKpc: 1e-9 });
  if (mean > projected && rel(mean, localMeanLy) < 1e-4 && rel(thin, projected) < 1e-5) {
    pass(`Radial slab: ${mean.toFixed(5)} ly vs local 3D Poisson limit ${localMeanLy.toFixed(5)} ly. Thin slab recovers the projected ${projected.toFixed(5)} ly.`);
  } else fail(`Radial slab mean ${mean}, local limit ${localMeanLy}, thin ${thin}, projected ${projected}.`);
  const outside = { ...g, observerKpc: 11, gapKpc: 2 };
  if (ctx.radialSlabExpectedWithin(count, { ...profile, R0: 11 }, outside, 2) === 0 &&
      !Number.isFinite(ctx.expectedRadialSlabNearestDistanceLy(0))) pass('Radial slab respects the annular gap and suppresses a zero population.');
  else fail('Radial slab gap or zero population is incorrect.');
}

if (failures) {
  process.stderr.write(`\n${failures} radial GHZ check(s) failed.\n`);
  process.exit(1);
}
process.stdout.write('\nAll radial GHZ checks passed.\n');
