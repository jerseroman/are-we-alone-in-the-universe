#!/usr/bin/env node
// Numerical checks of the uniform comparison distance models ('2d' annulus, '3d-disk' slab,
// '3d-sphere' shell) on the radial model's geometry (R0 and the GHZ annulus):
//   - covered fractions against independent 1D integrations (ring and spherical-cap fractions
//     written here, not taken from the core) for observers inside the annulus, on an edge, in the
//     central hole and beyond the outer edge, and for circles that contain the Galactic centre;
//   - the slab volume against a Simpson z-integration and, for a circle inside the annulus,
//     against 4/3 pi r^3 (r <= T/2) and pi T (r^2 - T^2/12) (r > T/2), continuous at r = T/2;
//   - E[D | N >= 1] against a dense linear-grid integration that adds the empty gap, for small
//     and large expected counts, and against a seeded Poisson simulation of uniform points;
//   - the radial distance is unchanged by the shared integrator, buildDistanceMetrics uses the
//     comparison functions without a diameter-scaled geometry, and getGHZGeometryLy keeps its
//     diameter-scaled annulus (used by detection only for Galaxy X).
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
// Distance-model checkboxes carry no value attribute; enable them as the page does by default.
['model-radial', 'model-2d', 'model-3d-disk', 'model-3d-sphere'].forEach(id => els.set(id, { value: 'on', checked: true, style: {} }));
const ctx = vm.createContext({ console, document: { getElementById: id => els.get(id) || null }, setTimeout: f => f() });
vm.runInContext(`${core}\n;globalThis.__api = { getComparisonDistanceGeometry, comparisonCoveredFraction, comparisonExpectedWithin, comparisonNearestDistanceLy, expectedRadialNearestDistanceLy, buildDistanceMetrics, getGHZGeometryLy, KPC_TO_LY };`, ctx, { filename: 'src/calculator-core.js' });
const api = ctx.__api;
const K = api.KPC_TO_LY;
const set = (id, v) => { if (!els.has(id)) els.set(id, { value: '', style: {} }); els.get(id).value = String(v); };
const rel = (a, b) => Math.abs(a - b) / Math.abs(b);
const geometryFor = R0 => { set('distance-observer-R', R0); return api.getComparisonDistanceGeometry(); };

// Independent references (midpoint rule over galactocentric radius R).
const ringFraction = (R, R0, r) => {
  if (r >= R + R0) return 1;
  if (r <= Math.abs(R - R0)) return 0;
  return Math.acos(Math.max(-1, Math.min(1, (R * R + R0 * R0 - r * r) / (2 * R * R0)))) / Math.PI;
};
const capFraction = (R, R0, r) => {
  if (r >= R + R0) return 1;
  if (r <= Math.abs(R - R0)) return 0;
  return (1 - Math.max(-1, Math.min(1, (R * R + R0 * R0 - r * r) / (2 * R * R0)))) / 2;
};
const area2D = (g, r, n = 200000) => {
  const h = (g.outerKpc - g.innerKpc) / n;
  let s = 0;
  for (let i = 0; i < n; i++) { const R = g.innerKpc + (i + 0.5) * h; s += 2 * Math.PI * R * ringFraction(R, g.observerKpc, r) * h; }
  return s;
};
const shellVolume = (g, r, n = 200000) => {
  const h = (g.outerKpc - g.innerKpc) / n;
  let s = 0;
  for (let i = 0; i < n; i++) { const R = g.innerKpc + (i + 0.5) * h; s += 4 * Math.PI * R * R * capFraction(R, g.observerKpc, r) * h; }
  return s;
};
const slabVolume = (g, r, nz = 400, nR = 20000) => {
  const zm = Math.min(r, g.thicknessKpc / 2);
  const h = zm / nz;
  let s = 0;
  for (let i = 0; i <= nz; i++) {
    const z = i * h;
    const w = i === 0 || i === nz ? 1 : i % 2 ? 4 : 2;
    s += w * area2D(g, Math.sqrt(Math.max(0, r * r - z * z)), nR);
  }
  return 2 * s * h / 3;
};

// 1. Covered fractions.
{
  const cases = [
    ['inside the annulus', 8, 0.03], ['inside the annulus, r > T/2', 8, 0.4], ['on the inner edge', 7, 0.3],
    ['in the central hole', 1, 6.5], ['beyond the outer edge', 12, 3.5], ['circle contains the centre', 8, 12]
  ];
  const problems = [];
  let worst2 = 0, worstShell = 0, worstSlab = 0;
  cases.forEach(([name, R0, r]) => {
    const g = geometryFor(R0);
    const f2 = api.comparisonCoveredFraction('2d', r, g), r2 = area2D(g, r) / g.areaKpc2;
    const fs3 = api.comparisonCoveredFraction('3d-sphere', r, g), rs = shellVolume(g, r) / g.volumeShellKpc3;
    const e2 = r2 > 0 ? Math.abs(f2 - r2) / r2 : Math.abs(f2), es = rs > 0 ? Math.abs(fs3 - rs) / rs : Math.abs(fs3);
    worst2 = Math.max(worst2, e2); worstShell = Math.max(worstShell, es);
    if (!(e2 < 1e-6 && es < 1e-6)) problems.push(`${name}: 2D ${f2} vs ${r2}; shell ${fs3} vs ${rs}`);
    if (r <= 4) {
      const fd = api.comparisonCoveredFraction('3d-disk', r, g), rd = slabVolume(g, r) / g.volumeDiskKpc3;
      const ed = rd > 0 ? Math.abs(fd - rd) / rd : Math.abs(fd);
      worstSlab = Math.max(worstSlab, ed);
      if (!(ed < 1e-5)) problems.push(`${name}: slab ${fd} vs ${rd}`);
    }
  });
  set('distance-observer-R', 8);
  if (problems.length) fail(`Covered fractions: ${problems.join('; ')}.`);
  else pass(`Covered fractions match independent 1D integrations in ${cases.length} configurations (largest relative differences: 2D ${worst2.toExponential(1)}, shell ${worstShell.toExponential(1)}, slab ${worstSlab.toExponential(1)} against a Simpson z-integration).`);
}

// 2. Slab closed forms for a circle inside the annulus, and continuity at r = T/2.
{
  const g = geometryFor(8);
  const T = g.thicknessKpc;
  const vol = r => api.comparisonCoveredFraction('3d-disk', r, g) * g.volumeDiskKpc3;
  const checks = [
    ['r = T/4', T / 4, (4 / 3) * Math.PI * (T / 4) ** 3],
    ['r = T/2 (1 - 1e-9)', T / 2 * (1 - 1e-9), (4 / 3) * Math.PI * (T / 2 * (1 - 1e-9)) ** 3],
    ['r = T/2 (1 + 1e-9)', T / 2 * (1 + 1e-9), Math.PI * T * ((T / 2 * (1 + 1e-9)) ** 2 - T * T / 12)],
    ['r = T', T, Math.PI * T * (T * T - T * T / 12)],
    ['r = 2T', 2 * T, Math.PI * T * (4 * T * T - T * T / 12)]
  ];
  const errs = checks.map(([name, r, expected]) => [name, rel(vol(r), expected)]);
  const worst = Math.max(...errs.map(([, e]) => e));
  const oldCapped = Math.PI * T * T * T;
  if (worst < 1e-9) pass(`Slab volume inside the annulus: 4/3 π r³ up to T/2 and π T (r² − T²/12) above, continuous at T/2 (largest relative difference ${worst.toExponential(1)}); at r = T = ${(T * K).toFixed(0)} ly the capped π r² T is ${((oldCapped / (Math.PI * T * (T * T - T * T / 12)) - 1) * 100).toFixed(1)} % too high.`);
  else fail(`Slab closed forms: ${JSON.stringify(errs)}.`);
}

// 3. E[D | N >= 1] against a dense linear-grid integration with the exact gap.
{
  const reference = (model, mu, g) => {
    const gap = g.gapKpc;
    const max = model === '3d-disk' ? Math.hypot(g.observerKpc + g.outerKpc, g.thicknessKpc / 2) : g.observerKpc + g.outerKpc;
    const p = -Math.expm1(-mu);
    const n = 40000;
    const h = (max - gap) / n;
    let sum = 0, prev = p;
    for (let i = 1; i <= n; i++) {
      const L = Math.min(mu, api.comparisonExpectedWithin(model, mu, gap + i * h, g));
      const e = Math.exp(-L) * -Math.expm1(L - mu);
      sum += 0.5 * (prev + e) * h;
      prev = e;
      if (e < 1e-18 * p) break;
    }
    return (gap + sum / p) * K;
  };
  const rows = [];
  let worst = 0, worstAt = '';
  for (const model of ['2d', '3d-disk', '3d-sphere']) {
    for (const [R0, mu] of [[8, 1e4], [8, 1.1], [8.99, 1e4], [1, 1e4], [12, 2], [9.5, 5]]) {
      const g = geometryFor(R0);
      const value = api.comparisonNearestDistanceLy(model, mu, g);
      const ref = reference(model, mu, g);
      const e = rel(value, ref);
      if (e > worst) { worst = e; worstAt = `${model}, R0 ${R0}, N ${mu}`; }
      if (R0 === 8) rows.push(`${model} N ${mu}: ${value.toFixed(2)} ly`);
    }
  }
  set('distance-observer-R', 8);
  if (worst < 2e-4) pass(`E[D | N ≥ 1] for 3 models × 6 observer/count cases matches a 4 × 10^4-step linear integration within ${(worst * 100).toFixed(4)} % (worst ${worstAt}); at R0 = 8 kpc: ${rows.join(', ')}.`);
  else fail(`Comparison distances: largest relative error ${worst} at ${worstAt}.`);
}

// 4. Seeded Poisson simulation of uniform candidates (R0 = 8 kpc).
{
  const g = geometryFor(8);
  let state = 20260929;
  const rng = () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const poisson = mu => { const L = Math.exp(-mu); let k = 0, p = rng(); while (p > L) { k += 1; p *= rng(); } return k; };
  const point = {
    '2d': () => { const R = Math.sqrt(g.innerKpc ** 2 + rng() * (g.outerKpc ** 2 - g.innerKpc ** 2)); const phi = 2 * Math.PI * rng(); return [R * Math.cos(phi), R * Math.sin(phi), 0]; },
    '3d-disk': () => { const R = Math.sqrt(g.innerKpc ** 2 + rng() * (g.outerKpc ** 2 - g.innerKpc ** 2)); const phi = 2 * Math.PI * rng(); return [R * Math.cos(phi), R * Math.sin(phi), (rng() - 0.5) * g.thicknessKpc]; },
    '3d-sphere': () => { const R = Math.cbrt(g.innerKpc ** 3 + rng() * (g.outerKpc ** 3 - g.innerKpc ** 3)); const c = 2 * rng() - 1; const s = Math.sqrt(1 - c * c); const phi = 2 * Math.PI * rng(); return [R * s * Math.cos(phi), R * s * Math.sin(phi), R * c]; }
  };
  const rows = [];
  let ok = true;
  [['2d', 1.1, 200000], ['3d-disk', 2, 150000], ['3d-sphere', 5, 60000], ['3d-disk', 300, 8000]].forEach(([model, mu, runs]) => {
    let n1 = 0, sum = 0, sumSq = 0;
    for (let r = 0; r < runs; r++) {
      const n = poisson(mu);
      if (!n) continue;
      let best = Infinity;
      for (let k = 0; k < n; k++) {
        const [x, y, z] = point[model]();
        const d = Math.hypot(x - g.observerKpc, y, z);
        if (d < best) best = d;
      }
      const ly = best * K;
      n1 += 1; sum += ly; sumSq += ly * ly;
    }
    const mean = sum / n1;
    const se = Math.sqrt((sumSq / n1 - mean * mean) / n1);
    const value = api.comparisonNearestDistanceLy(model, mu, g);
    const z = (value - mean) / se;
    rows.push(`${model} N ${mu}: ${value.toFixed(1)} vs ${mean.toFixed(1)} ± ${(1.96 * se).toFixed(1)} ly (z ${z.toFixed(2)})`);
    if (!(Math.abs(z) < 4)) ok = false;
  });
  if (ok) pass(`Seeded Poisson simulation of uniform candidates agrees within 4 standard errors: ${rows.join('; ')}.`);
  else fail(`Poisson simulation: ${rows.join('; ')}.`);
}

// 5. Radial distance unchanged by the shared integrator; metrics wiring; detection geometry.
{
  const pins = [[8, 1e4, 163.6552267087211], [8, 1.1, 28159.47703855008], [1, 1e4, 19590.023229972634], [12, 2, 33887.35556036527], [8.99, 1e4, 255.9905547550592]];
  const changed = pins.filter(([R0, mu, v]) => { set('distance-observer-R', R0); return api.expectedRadialNearestDistanceLy(mu) !== v; });
  set('distance-observer-R', 8);
  const metrics = api.buildDistanceMetrics(1e4, 5e3, 2e4);
  const wired = metrics.model2d && metrics.model2d.distance === api.comparisonNearestDistanceLy('2d', 1e4) &&
    metrics.model3dDisk.distance === api.comparisonNearestDistanceLy('3d-disk', 1e4) &&
    metrics.model3dSphere.distance === api.comparisonNearestDistanceLy('3d-sphere', 1e4) &&
    metrics.model2d.ciLow === api.comparisonNearestDistanceLy('2d', 2e4) && metrics.model2d.ciHigh === api.comparisonNearestDistanceLy('2d', 5e3) &&
    metrics.comparisonGeometry.innerKpc === 7 && metrics.comparisonGeometry.outerKpc === 9 && metrics.comparisonGeometry.observerKpc === 8;
  const detection = api.getGHZGeometryLy();
  const detectionKept = Math.abs(detection.innerLy - 0.26 * 50000) < 1e-9 && Math.abs(detection.outerLy - 0.85 * 50000) < 1e-9 &&
    !('geom' in metrics);
  if (!changed.length && wired && detectionKept) pass(`Radial distances are bit-identical to the pre-refactor values in ${pins.length} cases; buildDistanceMetrics uses the comparison functions on the 7–9 kpc annulus at R0 = 8 kpc (2D ${metrics.model2d.distance.toFixed(2)}, disk ${metrics.model3dDisk.distance.toFixed(2)}, shell ${metrics.model3dSphere.distance.toFixed(2)} ly for 10^4); getGHZGeometryLy keeps its diameter-scaled 13,000–42,500 ly proxy (used by detection only for Galaxy X), and the distance metrics carry no such geometry.`);
  else fail(`Wiring: radial changed ${JSON.stringify(changed)}, metrics wired ${wired}, detection geometry kept ${detectionKept}.`);
}

if (failures) {
  process.stderr.write(`\n${failures} comparison-distance check(s) failed.\n`);
  process.exit(1);
}
process.stdout.write('\nAll comparison-distance checks passed.\n');
