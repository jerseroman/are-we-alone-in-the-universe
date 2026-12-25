#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const api = require(path.join(root, 'src', 'galactic-density-profiles.js'));
const sourceData = require(path.join(root, 'assets', 'data', 'apogee-imig2025-profiles.json'));
let failures = 0;
const check = (condition, message) => {
  if (condition) process.stdout.write(`PASS: ${message}\n`);
  else { failures++; process.stderr.write(`FAIL: ${message}\n`); }
};
const close = (value, reference, tolerance = 1e-9) =>
  Number.isFinite(value) && Math.abs(value - reference) <= tolerance * Math.max(Math.abs(reference), 1e-300);

function directApogee(radius) {
  const r0 = sourceData.reconstruction.solar_radius_kpc;
  const limit = sourceData.reconstruction.vertical_limit_kpc;
  let result = 0;
  for (const row of sourceData.rows) {
    const exponent = r => r <= row.R_BREAK
      ? -(r - r0) / row.HR_IN + (1 / row.HR_IN - 1 / row.HR_OUT) * (row.R_BREAK - r0)
      : -(r - r0) / row.HR_OUT;
    const height = row.H_Z + row.A_FLARE * (radius - r0);
    const v = 2 * height * (1 - Math.exp(-limit / height));
    const v0 = 2 * row.H_Z * (1 - Math.exp(-limit / row.H_Z));
    result += row.SMD_0 * Math.exp(exponent(radius) - exponent(r0)) * v / v0;
  }
  return result;
}

function simpson(fn, a, b, n = 20000) {
  const h = (b - a) / n;
  let value = fn(a) + fn(b);
  for (let i = 1; i < n; i++) value += (i % 2 ? 4 : 2) * fn(a + i * h);
  return value * h / 3;
}

check(JSON.stringify(api.getAvailableIds()) === '["gaia","twomass","apogee"]', 'Three supported shapes are available; VVV is not fabricated.');
check(api.getProfile('vvv') === null && Number.isNaN(api.surfaceDensity('vvv', 8)), 'Unsupported VVV has no numerical density.');
check(api.support.minKpc === 3 && api.support.maxKpc === 20, 'All source modes share the declared fixed 3–20 kpc disk support.');

for (const id of api.getAvailableIds()) {
  const descriptor = api.getProfile(id);
  check(Object.isFrozen(descriptor) && descriptor.doi && descriptor.citationUrl && descriptor.transferAssumption &&
    descriptor.limitations.length > 0 && JSON.stringify(descriptor.normalizationSupport) === '[3,20]',
  `${id}: immutable descriptor identifies source, support, transfer assumption and limitations.`);
  let finite = true;
  for (let i = 0; i <= 1700; i++) {
    const value = api.surfaceDensity(id, 3 + i / 100);
    if (!(Number.isFinite(value) && value >= 0)) finite = false;
  }
  check(finite, `${id}: finite nonnegative surface density throughout the complete support.`);
  check([-1, 0, 2.999, 20.001, Infinity, NaN, '8', null].every(r => Number.isNaN(api.surfaceDensity(id, r))) &&
    Number.isNaN(api.integral(id, 2.99, 9)) && Number.isNaN(api.integral(id, 7, 20.01)) &&
    Number.isNaN(api.integral(id, 9, 7)) && api.integral(id, 7, 7) === 0,
  `${id}: invalid, reversed and unsupported boundaries are explicit; zero-width interval is zero.`);
  const all = api.integral(id, 3, 20);
  const fragments = api.integral(id, 3, 7.123) + api.integral(id, 7.123, 12.345) + api.integral(id, 12.345, 20);
  check(all > 0 && close(fragments, all, 5e-12), `${id}: radial integral is positive and additive across non-grid boundaries.`);
  let previous = 0, monotone = true;
  for (let i = 1; i <= 170; i++) {
    const integral = api.integral(id, 3, 3 + i / 10);
    if (!(integral >= previous && integral <= all * (1 + 1e-12))) monotone = false;
    previous = integral;
  }
  check(monotone, `${id}: cumulative count is monotone and bounded by its own normalization.`);
  check(api.integral(id, 7, 9) / all > 0 && api.integral(id, 7, 9) / all < 1,
    `${id}: annulus-to-support ratio is dimensionless and in (0,1).`);
  const centre = 8.001, epsilon = 1e-6;
  const strip = api.integral(id, centre - epsilon, centre + epsilon);
  check(close(strip / (2 * epsilon), 2 * Math.PI * centre * api.surfaceDensity(id, centre), 2e-7),
    `${id}: narrow-strip integral matches 2*pi*R*surfaceDensity without a staircase.`);
}

const gaiaDirect = r => Math.exp(-3 / r) *
  (0.34 * Math.exp(-r / 4.24) / 10.794068240802623 + 0.66 * Math.exp(-r / 2.66) / 3.350530388756677);
const twoMassDirect = r => 0.360 * Math.exp(0.025 / 0.360) * Math.exp(-(r - 8) / 3.7) +
  0.07 * 1.020 * Math.exp(0.025 / 1.020) * Math.exp(-(r - 8) / 5);
for (const [id, direct] of [['gaia', gaiaDirect], ['twomass', twoMassDirect]]) {
  check([3, 5.456, 8, 14, 20].every(r => close(api.surfaceDensity(id, r), direct(r), 2e-15)),
    `${id}: surface shape matches the source's separately normalized or local-density-weighted components.`);
  for (const [lo, hi] of [[3, 20], [7, 9], [3.14159, 12.71828], [19.99, 20]]) {
    const reference = simpson(r => 2 * Math.PI * r * direct(r), lo, hi);
    check(close(api.integral(id, lo, hi), reference, 2e-11), `${id}: quadrature agrees with independent 20,000-step Simpson integration for ${lo}–${hi} kpc.`);
  }
}

let largestPointError = 0;
for (let i = 0; i < 251; i++) {
  const radius = 3 + 17 * ((i * 0.6180339887498949) % 1);
  const exact = directApogee(radius);
  largestPointError = Math.max(largestPointError, Math.abs(api.surfaceDensity('apogee', radius) - exact) / exact);
}
check(largestPointError < 1e-4, `APOGEE: 0.005 kpc interpolation agrees with direct source reconstruction (max relative error ${largestPointError.toExponential(3)}).`);
for (const [lo, hi] of [[3, 20], [7, 9], [3.14159, 12.71828], [19.99, 20]]) {
  const reference = simpson(r => 2 * Math.PI * r * directApogee(r), lo, hi, 20000);
  check(close(api.integral('apogee', lo, hi), reference, 1e-4),
    `APOGEE: continuous prefix integral agrees with independent direct-row Simpson integration for ${lo}–${hi} kpc.`);
}
const apogeeAll = api.integral('apogee', 3, 20);
check(close(apogeeAll, 25815.3462064447, 1e-4) && close(api.integral('apogee', 7, 9) / apogeeAll, 0.14558170369370677, 1e-4),
  'APOGEE: total mass-shape integral and 7–9 kpc fraction match independent pinned-source anchors.');
const smdSum = sourceData.rows.reduce((sum, row) => sum + row.SMD_0, 0);
check(close(api.surfaceDensity('apogee', 8.122), smdSum, 1e-5),
  'APOGEE: the solar-reference surface density reconstructs the sum of the source SMD_0 weights.');

const context = vm.createContext({ APOGEE_IMIG2025_DATA: JSON.parse(JSON.stringify(sourceData)) });
vm.runInContext(fs.readFileSync(path.join(root, 'src', 'galactic-density-profiles.js'), 'utf8'), context);
check(['gaia', 'twomass', 'apogee'].every(id => api.integral(id, 7, 9) === context.GalacticDensityProfiles.integral(id, 7, 9)),
  'Browser-global and Node JSON paths return identical results.');
const wrapperContext = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, 'src', 'apogee-imig2025-data.js'), 'utf8'), wrapperContext);
check(JSON.stringify(wrapperContext.APOGEE_IMIG2025_DATA) === JSON.stringify(sourceData),
  'Bundled browser data exactly matches the checked-in source-derived JSON, including all 186 fitted rows.');
vm.runInContext(fs.readFileSync(path.join(root, 'src', 'galactic-density-profiles.js'), 'utf8'), wrapperContext);
check(api.integral('apogee', 3, 20) === wrapperContext.GalacticDensityProfiles.integral('apogee', 3, 20),
  'The actual bundled browser data wrapper reconstructs the identical APOGEE integral.');
const noData = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, 'src', 'galactic-density-profiles.js'), 'utf8'), noData);
check(noData.GalacticDensityProfiles.getProfile('apogee') === null, 'Missing APOGEE data is unavailable, never replaced with a fabricated fit.');
noData.APOGEE_IMIG2025_DATA = sourceData;
check(noData.GalacticDensityProfiles.getAvailableIds().includes('apogee'), 'A subsequently loaded browser data bundle is recognized safely.');

if (failures) {
  process.stderr.write(`\n${failures} galactic-density profile checks failed.\n`);
  process.exitCode = 1;
} else process.stdout.write('\nAll galactic-density profile checks passed.\n');
