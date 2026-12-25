#!/usr/bin/env node
// Regression checks on provenance, model domains and wording. These checks
// do not independently reproduce the source papers or query live catalogues.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import science from '../src/scientific-parameters.js';
import { loadCalculatorHarness } from './vvuq-audit/lib/calculator-vm-harness.mjs';

const { SCIENTIFIC_PARAMETERS: params, SCIENTIFIC_PARAMETER_ORDER: keys, SOURCE_LINKS: sources } = science;
const { api, elements } = loadCalculatorHarness('ardReferenceCheck, computeARD, STAR_DB, TERM_EVIDENCE_CLASS,');
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

assert.equal(keys.length, 16);
for (const key of keys) {
  const { provenance: p } = params[key];
  assert.equal(p.startupValue, api.PRESETS.kepler[key], key);
  const field = html.match(new RegExp('<input\\b[^>]*id="' + key + '"[^>]*>'))?.[0];
  assert.equal(Number(field?.match(/value="([^"]+)"/)?.[1]), p.startupValue, key);
  assert.deepEqual(p.scenarioBounds, [params[key].min, params[key].max]);
  assert.equal(p.valueDomain.max, p.unit === 'fraction' ? 1 : null);
  assert.ok(p.denominator && p.population && p.uncertaintyBasis && p.evidenceRole, key);
  assert.equal(p.sourceKeys.length === 0, key === 'f_x', key);
  if (key !== 'f_x') assert.ok(p.sourceLocation, key);
  for (const id of p.sourceKeys) {
    assert.ok(sources[id]?.title && sources[id]?.url, id);
    assert.match(sources[id].doi, /^10\.\d+\//, id);
  }
}
assert.equal(params.f_sun_age.valueType, 'transformed');
assert.equal(api.TERM_EVIDENCE_CLASS.f_sun_age, 'LI');
assert.match(params.f_sun_age.exactLocation, /abstract.*older than the Sun/);
assert.doesNotMatch(html, /Prantzos 2008: 0\.65|Bell-shaped photochemical|100% of HZ retains/);
assert.match(sources['Steffen et al. 2012'].title, /Confirmation of 27 planets/);
assert.match(sources['Ranjan et al. 2017'].title, /Surface UV Environment.*M Dwarfs/);
assert.match(sources['Ranjan et al. 2022'].title, /UV Transmission in Natural Waters/);
assert.match(sources['Van Looveren et al. 2025'].title, /HaZARD.*secondary atmospheres/);
const apogee = JSON.parse(fs.readFileSync(new URL('../assets/data/apogee-imig2025-profiles.json', import.meta.url), 'utf8'));
const retained = apogee.rows.reduce((sum, row) => sum + row.N_STARS_OBS, 0);
assert.equal(retained, apogee.selection.retained_observed_rgb_stars);
assert.ok(html.includes(`${apogee.rows.length} retained fit rows represent ${retained.toLocaleString('en-US')}`));
assert.match(html, /fitted red-clump mass shares beyond 3 kpc \(34% and 66%\)/);
process.stdout.write('PASS: all base priors distinguish startup, denominator, population, evidence and uncertainty.\n');

for (const [star, source, status] of [
  ['Tau Ceti', 'NASA Exoplanet Archive: tau Ceti', /controversial.*refuted/],
  ['Upsilon Andromedae', 'NASA Exoplanet Archive: ups And', /b, c and d.*refuted/],
  ['the Andromeda Galaxy (M31)', 'Sawala et al. 2025', /uncertain/]
]) {
  const entry = api.STAR_DB.find(row => row.name === star);
  assert.match(entry.note, status);
  assert.equal(entry.catalogLink, sources[source].url);
}
process.stdout.write('PASS: distance examples distinguish contested, refuted and uncertain claims.\n');

const check = api.ardReferenceCheck;
for (const args of [[0, 'co2', 4], [1.21, 'n2', 1], [1, 'x', 4], [1, 'n2', NaN], [1, 'n2', 12.1]]) {
  assert.equal(check(...args).status, 'invalid');
}
assert.equal(check(0.5, 'co2', 4).status, 'unavailable');
assert.match(check(0.5, 'n2', 4).note, /outer HZ edge but not the inner edge/);
assert.match(check(0.1, 'co2', 6).note, /7 Gyr.*9 Gyr.*before both/);
assert.match(check(0.4, 'co2', 1.5).note, /1 Gyr.*2 Gyr.*within the span/);
assert.match(check(0.4, 'co2', 3).note, /after both/);
assert.equal(check(0.4, 'n2', 1.5).status, 'unavailable');
elements.set('adv-ard-result', { textContent: '' });
const result = api.computeARD();
assert.equal(result.status, 'reference-only');
assert.match(result.note, /4\.6 Gyr.*at 4 Gyr.*do not predict survival/);
assert.equal(result.note, elements.get('adv-ard-result').textContent);
assert.equal('fractionRetained' in result, false);
assert.match(html, /id="adv_ard_mass"[^>]+max="1\.2"/);
assert.match(html, /id="adv_ard_age"[^>]+step="0\.1"/);
process.stdout.write('PASS: HaZARD comparisons use distinct compositions and epochs, without a survival percentage.\n');
