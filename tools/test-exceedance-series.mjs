#!/usr/bin/env node
// Exceedance-series data regression (no browser).
//
// Checks buildExceedanceSeries on synthetic samples: every plotted value equals the direct
// count of P(N >= t), outputs below 1 get their own range (no artificial floor of 1),
// identical positive values get a one-decade range, and the mass the logarithmic axis cannot
// show (zeros, positive samples outside the plotted range) is reported and described.
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
const fail = message => { failures += 1; process.stderr.write(`FAIL: ${message}\n`); };
const pass = message => process.stdout.write(`PASS: ${message}\n`);

const source = fs.readFileSync(path.join(root, 'src', 'charts.js'), 'utf8');
const context = vm.createContext({ console, window: {}, byId: () => null, document: { getElementById: () => null } });
vm.runInContext(`${source}\n;globalThis.__EX__ = { buildExceedanceSeries, describeExceedanceCoverage, buildExceedanceStepVertices, EXCEEDANCE_STEP_TOLERANCE_PP, formatExceedanceThreshold };`, context, { filename: 'src/charts.js' });
const { buildExceedanceSeries, describeExceedanceCoverage, buildExceedanceStepVertices, EXCEEDANCE_STEP_TOLERANCE_PP, formatExceedanceThreshold } = context.__EX__;

const pGE = (samples, t) => (100 * samples.filter(v => v >= t).length) / samples.length;

function checkExact(name, samples) {
  const s = buildExceedanceSeries(samples);
  if (!s.ok) { fail(`${name}: series not ok (${s.reason}).`); return s; }
  const worst = s.thresholds.reduce((m, t, i) => Math.max(m, Math.abs(s.exceedance[i] - pGE(samples, t))), 0);
  const monotone = s.exceedance.every((v, i) => i === 0 || v <= s.exceedance[i - 1] + 1e-9);
  const bounded = s.exceedance.every(v => v >= 0 && v <= 100);
  // Plotted values are rounded to 0.01 percentage points.
  if (worst <= 0.005 + 1e-9 && monotone && bounded) {
    pass(`${name}: all ${s.thresholds.length} plotted values equal the direct count of P(N ≥ t) (max diff ${worst.toFixed(4)} pp), monotone, within 0–100 %.`);
  } else {
    fail(`${name}: max diff ${worst} pp, monotone ${monotone}, bounded ${bounded}.`);
  }
  return s;
}

// Outputs below 1: previously the range was forced to start at 1 and the curve was flat at 0 %.
{
  const samples = Array.from({ length: 1000 }, (_, i) => 1e-6 * (1 + (i % 100) / 10));
  const s = checkExact('Below 1', samples);
  // 60 log-spaced thresholds must survive de-duplication (a fixed-decimal key merged them).
  if (s.ok && s.thresholds.length >= 55 && s.range.hi < 1 && s.range.lo < s.range.hi && Math.max(...s.exceedance) > 90 && Math.min(...s.exceedance) < 10) {
    pass(`Below 1: ${s.thresholds.length} thresholds over range ${s.range.lo.toExponential(2)}–${s.range.hi.toExponential(2)} spans the samples; the curve falls from ${s.exceedance[0]}% to ${s.exceedance[s.exceedance.length - 1]}%.`);
  } else {
    fail(`Below 1: range ${JSON.stringify(s.range)}, exceedance ${s.exceedance && s.exceedance.slice(0, 3)}…`);
  }
}

// Identical positive values: one decade centred on the value, not lo + 1.
{
  const samples = Array.from({ length: 200 }, () => 5e-3);
  const s = checkExact('Identical positive values', samples);
  const ratio = s.ok ? s.range.hi / s.range.lo : NaN;
  const below = s.ok ? s.thresholds.filter(t => t <= 5e-3) : [];
  const above = s.ok ? s.thresholds.filter(t => t > 5e-3) : [];
  if (s.ok && Math.abs(ratio - 10) < 1e-9 && Math.abs(Math.sqrt(s.range.lo * s.range.hi) - 5e-3) < 1e-15 &&
      below.every(t => s.exceedance[s.thresholds.indexOf(t)] === 100) && above.every(t => s.exceedance[s.thresholds.indexOf(t)] === 0)) {
    pass('Identical positive values: range is one decade centred on the value; 100 % at and below it, 0 % above.');
  } else {
    fail(`Identical positive values: range ${JSON.stringify(s.range)} (ratio ${ratio}).`);
  }
}

// Repeated values (atoms).
checkExact('Repeated values', Array.from({ length: 1000 }, (_, i) => [10, 100, 100, 100, 1000][i % 5]));

// Zeros: reported and described; the curve starts below 100 %.
{
  const samples = Array.from({ length: 1000 }, (_, i) => (i < 300 ? 0 : 10 ** (1 + (i % 50) / 10)));
  const s = checkExact('Zeros', samples);
  const text = describeExceedanceCoverage(s);
  if (s.ok && Math.abs(s.zeroShare - 30) < 1e-12 && s.exceedance[0] <= 70 && /30\.0% of samples are exactly 0/.test(text) &&
      s.rangeRule?.lo === 'minPositive' && s.range.lo === 10 &&
      /from 10 \(the smallest positive sample, because the 0\.5% quantile is 0\)/.test(text) && !/the 0\.5% sample quantile/.test(text)) {
    pass(`Zeros: zeroShare ${s.zeroShare}%, curve starts at ${s.exceedance[0]}%, caption: "${text.slice(0, 80)}…"`);
  } else {
    fail(`Zeros: zeroShare ${s.zeroShare}, first ${s.exceedance && s.exceedance[0]}, caption "${text}".`);
  }
}

// Tails: shares of positive samples below and above the plotted range match direct counts.
{
  const samples = Array.from({ length: 5000 }, (_, i) => Math.exp(((i * 7919) % 5000) / 5000 * 20 - 10));
  const s = checkExact('Tails', samples);
  const n = samples.length;
  const below = (100 * samples.filter(v => v > 0 && v < s.range.lo).length) / n;
  const above = (100 * samples.filter(v => v > s.range.hi).length) / n;
  const text = describeExceedanceCoverage(s);
  if (Math.abs(s.belowRangeShare - below) < 1e-12 && Math.abs(s.aboveRangeShare - above) < 1e-12 && s.zeroShare === 0 &&
      /\(the 0\.5% sample quantile\) to .* \(the 99\.5% sample quantile\)/.test(text) && !/exactly 0/.test(text)) {
    pass(`Tails: ${s.belowRangeShare.toFixed(2)}% below and ${s.aboveRangeShare.toFixed(2)}% above the plotted range, matching direct counts and the caption.`);
  } else {
    fail(`Tails: below ${s.belowRangeShare} vs ${below}, above ${s.aboveRangeShare} vs ${above}, caption "${text}".`);
  }
}

// Unchanged guards: too few or no finite samples give no curve.
{
  const tooFew = buildExceedanceSeries([1, 2, 3]);
  const none = buildExceedanceSeries([NaN, Infinity]);
  const allZero = buildExceedanceSeries(Array.from({ length: 50 }, () => 0));
  if (!tooFew.ok && !none.ok && none.reason === 'invalid' && !allZero.ok && allZero.reason === 'invalid' && describeExceedanceCoverage(allZero) === '') {
    pass('Too few, non-finite and all-zero samples still produce no curve and no coverage text.');
  } else {
    fail(`Guards: tooFew ${tooFew.ok}, none ${none.reason}, allZero ${allZero.reason}.`);
  }
}

// Numerical extremes: ok: true must mean a finite positive range and finite, positive,
// strictly increasing thresholds, including at the ends of the double range.
function checkFiniteSeries(name, samples) {
  const s = buildExceedanceSeries(samples);
  const problems = [];
  if (s.ok) {
    if (!(Number.isFinite(s.range.lo) && Number.isFinite(s.range.hi) && s.range.lo > 0 && s.range.hi > s.range.lo)) problems.push(`range ${s.range.lo}..${s.range.hi}`);
    if (!s.thresholds.every((t, i) => Number.isFinite(t) && t > 0 && (i === 0 || t > s.thresholds[i - 1]))) problems.push('thresholds not finite, positive and strictly increasing');
    if (!s.points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y))) problems.push('non-finite plotted point');
    if (s.thresholds[0] !== s.range.lo || s.thresholds[s.thresholds.length - 1] !== s.range.hi) problems.push('ends are not the exact range values');
    const worst = s.thresholds.reduce((m, t, i) => Math.max(m, Math.abs(s.exceedance[i] - pGE(samples, t))), 0);
    if (worst > 0.005 + 1e-9) problems.push(`value differs from direct count by ${worst}`);
    const step = buildExceedanceStepVertices(s.samples, s.range.lo, s.range.hi, EXCEEDANCE_STEP_TOLERANCE_PP, []);
    if (!step.vertices.every(v => Number.isFinite(v.x) && Number.isFinite(v.y) && v.threshold > 0)) problems.push('non-finite step vertex');
  } else if (s.reason !== 'range' && s.reason !== 'invalid') {
    problems.push(`unexpected reason ${s.reason}`);
  }
  if (problems.length) fail(`${name}: ${problems.join('; ')}`);
  else pass(`${name}: ${s.ok ? `range ${s.range.lo.toExponential(3)}–${s.range.hi.toExponential(3)}, ${s.thresholds.length} finite strictly increasing thresholds, rule ${s.rangeRule?.lo}/${s.rangeRule?.hi}` : `no curve (${s.reason})`}.`);
  return s;
}

{
  const minOnly = checkFiniteSeries('Extreme: 50 × Number.MIN_VALUE', Array(50).fill(Number.MIN_VALUE));
  const maxOnly = checkFiniteSeries('Extreme: 50 × Number.MAX_VALUE', Array(50).fill(Number.MAX_VALUE));
  checkFiniteSeries('Extreme: MIN_VALUE and MAX_VALUE mixed', Array.from({ length: 200 }, (_, i) => (i % 2 ? Number.MAX_VALUE : Number.MIN_VALUE)));
  checkFiniteSeries('Extreme: spread across the double range', Array.from({ length: 1000 }, (_, i) => 10 ** (-320 + (628 * i) / 999)).map(v => (Number.isFinite(v) ? v : Number.MAX_VALUE)));
  checkFiniteSeries('Extreme: identical 1e-320 (subnormal)', Array(40).fill(1e-320));
  if (minOnly.ok && minOnly.range.lo === Number.MIN_VALUE && minOnly.exceedance[0] === 100) {
    pass('Extreme: at Number.MIN_VALUE the decade is anchored at the value (100 % at the lower end), not underflowed to 0.');
  } else if (minOnly.ok) {
    fail(`Extreme: MIN_VALUE range ${minOnly.range.lo}, first exceedance ${minOnly.exceedance[0]}.`);
  }
  if (maxOnly.ok && maxOnly.range.hi === Number.MAX_VALUE && maxOnly.exceedance[maxOnly.exceedance.length - 1] === 100) {
    pass('Extreme: at Number.MAX_VALUE the decade is anchored at the value (100 % at the upper end), not overflowed to Infinity.');
  } else if (maxOnly.ok) {
    fail(`Extreme: MAX_VALUE range ${maxOnly.range.hi}, last exceedance ${maxOnly.exceedance[maxOnly.exceedance.length - 1]}.`);
  }
  const text = describeExceedanceCoverage(maxOnly);
  if (/one decade around the single positive sample value/.test(text)) pass('Extreme: the caption names the one-decade fallback for a single positive value.');
  else fail(`Extreme: caption for a single positive value: "${text}".`);
}

// Threshold display: moderate significant precision, independent of the locale's separators.
{
  const parseShown = text => Number(text.replace(/,/g, ''));
  const cases = [1.49, 1.51, 1.5, 2.25, 15.962, 999.94, 1000, 1234.6, 625464498.37, 0.5, 1.234e-6, 1.236e-6, 3.3e-320];
  const problems = [];
  cases.forEach(v => {
    const text = formatExceedanceThreshold(v);
    const shown = parseShown(text);
    const rel = Math.abs(shown - v) / v;
    if (!(rel <= 5e-4)) problems.push(`${v} -> "${text}" (relative error ${rel})`);
  });
  const a = formatExceedanceThreshold(1.49);
  const b = formatExceedanceThreshold(1.51);
  if (a === b || a === formatExceedanceThreshold(1) || b === formatExceedanceThreshold(2)) problems.push(`1.49 -> "${a}", 1.51 -> "${b}" are not distinct non-integer labels`);
  if (formatExceedanceThreshold(1.234e-6) === formatExceedanceThreshold(1.236e-6)) problems.push('1.234e-6 and 1.236e-6 share a label');
  if (formatExceedanceThreshold(10) !== '10' || formatExceedanceThreshold(1e6) !== '1,000,000') problems.push('reference-threshold labels changed');
  if (problems.length) fail(`Threshold labels: ${problems.join('; ')}`);
  else pass(`Threshold labels keep four significant digits below 1000 (1.49 -> "${a}", 1.51 -> "${b}", 1.234e-6 -> "${formatExceedanceThreshold(1.234e-6)}") and read back within 0.05 % for ${cases.length} values; reference labels unchanged.`);
}

// ---------------------------------------------------------------------------
// Drawn step curve (buildExceedanceStepVertices)
// ---------------------------------------------------------------------------
// Geometry: every segment is vertical (a jump at a sample value) or horizontal (a constant
// stretch). Accuracy: on each horizontal stretch the drawn level equals the true P(N >= t)
// within the tolerance, checked at every distinct sample value against both one-sided limits.
let seed = 20260928;
const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const lognormal = (count, mu, sigma) => Array.from({ length: count }, () => {
  const u1 = Math.max(rand(), 1e-12), u2 = rand();
  return Math.exp(mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2));
});

function checkStep(name, samples, { expectAtoms = [] } = {}) {
  const series = buildExceedanceSeries(samples);
  if (!series.ok) { fail(`${name}: series not ok.`); return; }
  const sorted = series.samples;
  const n = sorted.length;
  const tol = EXCEEDANCE_STEP_TOLERANCE_PP;
  const refs = series.refMarkers.map(m => m.threshold);
  const t0 = process.hrtime.bigint();
  const step = buildExceedanceStepVertices(sorted, series.range.lo, series.range.hi, tol, refs);
  const buildMs = Number(process.hrtime.bigint() - t0) / 1e6;
  const v = step.vertices;
  const problems = [];

  for (let k = 1; k < v.length; k++) {
    const vertical = v[k].threshold === v[k - 1].threshold;
    const horizontal = v[k].y === v[k - 1].y;
    if (!vertical && !horizontal) problems.push(`segment ${k} is neither vertical nor horizontal`);
    if (v[k].threshold < v[k - 1].threshold) problems.push(`x decreases at ${k}`);
    if (v[k].y > v[k - 1].y + 1e-12) problems.push(`y rises at ${k}`);
  }
  if (v.some(p => p.y < -1e-12 || p.y > 100 + 1e-12)) problems.push('value outside 0-100 %');
  if (v[0].threshold !== series.range.lo || v[v.length - 1].threshold !== series.range.hi) problems.push('ends not kept');
  const pGEexact = t => (100 * (n - lowerBound(sorted, t))) / n;
  const pGTexact = t => (100 * (n - upperBound(sorted, t))) / n;
  if (Math.abs(v[0].y - pGEexact(series.range.lo)) > 1e-9) problems.push('first vertex is not P(N >= lo)');

  // Drawn level on the horizontal stretch that contains t (t strictly between vertex x values).
  const levelAt = t => {
    let k = 0;
    while (k + 1 < v.length && v[k + 1].threshold <= t) k++;
    return v[k].y;
  };
  let maxErr = 0;
  const distinct = [...new Set(sorted.filter(x => x > series.range.lo && x < series.range.hi))];
  // Drawn level just after u (right limit) versus P(N > u), and just before u versus P(N >= u).
  let k = 0;
  let prevLevelAfter = v[0].y;
  const vx = v.map(p => p.threshold);
  distinct.forEach(u => {
    while (k + 1 < v.length && vx[k + 1] < u) k++;
    const before = v[k].y;               // level on the stretch ending at u
    let m = k;
    while (m + 1 < v.length && vx[m + 1] <= u) m++;
    const after = v[m].y;                // level on the stretch starting at u
    maxErr = Math.max(maxErr, Math.abs(before - pGEexact(u)), Math.abs(after - pGTexact(u)));
    if (before < pGEexact(u) - 1e-9 || after < pGTexact(u) - 1e-9) problems.push(`drawn level below the true curve at ${u}`);
  });
  if (maxErr > tol + 1e-9) problems.push(`max vertical error ${maxErr} pp > ${tol}`);
  if (Math.abs(step.maxError - maxErr) > 1e-9 && step.maxError > maxErr + 1e-9) problems.push(`reported maxError ${step.maxError} exceeds measured ${maxErr}`);

  expectAtoms.forEach(a => {
    const jump = pGEexact(a) - pGTexact(a);
    const has = v.some((p, i) => i > 0 && p.threshold === a && v[i - 1].threshold === a && v[i - 1].y - p.y > 0);
    if (jump >= tol && !has) problems.push(`atom at ${a} (${jump} pp) is not drawn as a vertical jump`);
  });

  const bound = 2 * Math.ceil(100 / tol) + refs.length + 6;
  if (v.length > bound) problems.push(`${v.length} vertices exceed the bound ${bound}`);

  if (problems.length) fail(`${name}: ${problems.slice(0, 4).join('; ')}`);
  else pass(`${name}: n=${n}, ${v.length} vertices (bound ${bound}), max vertical error ${maxErr.toFixed(4)} pp ≤ ${tol}, only vertical/horizontal segments, monotone, both ends kept, built in ${buildMs.toFixed(1)} ms.`);
}

function lowerBound(a, x) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < x) lo = m + 1; else hi = m; } return lo; }
function upperBound(a, x) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= x) lo = m + 1; else hi = m; } return lo; }

checkStep('Step, lognormal 2,000', lognormal(2000, Math.log(3e4), 1.2));
checkStep('Step, lognormal 200,000', lognormal(200000, Math.log(3e4), 1.5));
checkStep('Step, repeated values', Array.from({ length: 1000 }, (_, i) => [10, 100, 100, 100, 1000][i % 5]), { expectAtoms: [100] });
checkStep('Step, zeros and atoms', Array.from({ length: 5000 }, (_, i) => (i < 1500 ? 0 : i < 2500 ? 500 : 10 ** (1 + (i % 50) / 10))), { expectAtoms: [500] });
checkStep('Step, below 1', Array.from({ length: 1000 }, (_, i) => 1e-6 * (1 + (i % 100) / 10)));
checkStep('Step, identical positive values', Array.from({ length: 200 }, () => 5e-3), { expectAtoms: [5e-3] });

if (failures) {
  process.stderr.write(`\n${failures} exceedance-series check(s) failed.\n`);
  process.exit(1);
}
process.stdout.write('\nAll exceedance-series checks passed.\n');
