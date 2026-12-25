#!/usr/bin/env node
// Implementation/consistency checks, not observational calibration of the model.
// Weight integrals below use an independent composite Simpson rule and explicit
// model definitions, rather than the production rings or their conditional means.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const profiles = require(path.join(root, 'src', 'galactic-density-profiles.js'));
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const core = fs.readFileSync(path.join(root, 'src', 'calculator-core.js'), 'utf8');
let failures = 0;
let checks = 0;
const check = (condition, message, details) => {
  checks++;
  if (condition) process.stdout.write(`PASS: ${message}\n`);
  else {
    failures++;
    process.stderr.write(`FAIL: ${message}${details === undefined ? '' : ': ' + JSON.stringify(details)}\n`);
  }
};
const close = (a, b, tolerance = 1e-6) => Number.isFinite(a) && Number.isFinite(b) &&
  Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));

function element(value = '', attributes = {}) {
  return { value: String(value), checked: false, disabled: false, style: {}, dataset: {},
    textContent: '', innerHTML: '',
    getAttribute: name => attributes[name] ?? null,
    classList: { add() {}, remove() {}, toggle() {} } };
}
const elements = new Map();
for (const match of html.matchAll(/<input\b[^>]*>/gi)) {
  const attributes = Object.fromEntries([...match[0].matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
  if (attributes.id) {
    const node = element(attributes.value ?? '', attributes);
    node.checked = /\schecked(?:\s|>|=)/i.test(match[0]);
    elements.set(attributes.id, node);
  }
}
for (const match of html.matchAll(/<select\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/gi)) {
  const options = [...match[2].matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/gi)];
  const selected = options.find(m => /\bselected\b/.test(m[1])) || options[0];
  if (selected) elements.set(match[1], element(/\bvalue="([^"]*)"/.exec(selected[1])?.[1] ?? selected[2]));
}
for (const id of ['galaxy-normalization-low', 'galaxy-normalization-high']) {
  if (!elements.has(id)) elements.set(id, element());
}
const context = vm.createContext({ console, GalacticDensityProfiles: profiles,
  document: { getElementById: id => elements.get(id) || null, querySelectorAll: () => [] },
  setTimeout: fn => { fn(); return 1; } });
vm.runInContext(`${core}\n;globalThis.__diagnosticsTest = {
  computeRadialGHZDetails, getGalacticModelDiagnostics, getInputs, applyAdvancedModules,
  computePlanetsAdvanced, getActiveGalacticDensityProfileId, getResearchFilterState,
  getScenarioState, getNGHZSource,
  initializeResearchStartup() { const primary = new Set(['N_GHZ', 'f_sun_type', 'f_sun_age']);
    RESEARCH_FILTER_DEFINITIONS.forEach(definition =>
      setResearchFilterEnabled(definition.id, primary.has(definition.id))); },
  selectSource(id) { appliedGalacticDensitySource = id; selectedGalacticDataSource = id;
    ADV.enabled = true; ADV.modules.radialGHZ.enabled = true; },
  clearSource() { resetGalacticDataSourceSelection(); ADV.enabled = false;
    ADV.modules.radialGHZ.enabled = false; },
  snapshot() { return { applied: appliedGalacticDensitySource,
    selected: selectedGalacticDataSource, advanced: JSON.stringify(ADV),
    filters: getResearchFilterState(), scenario: getScenarioState() }; }
};`, context, { filename: 'src/calculator-core.js' });
const api = context.__diagnosticsTest;
// The browser's app initialization intentionally selects only three stellar
// cards, whereas the reusable core retains legacy defaults for audit callers.
api.initializeResearchStartup();
const defaults = { adv_N_total_stars: 2e11, adv_scale_length: 2.6,
  adv_ghz_inner: 7, adv_ghz_outer: 9, adv_met_thresh: -1, adv_radial_bins: 100 };
const set = overrides => Object.entries({ ...defaults, ...overrides }).forEach(([id, value]) => {
  if (!elements.has(id)) elements.set(id, element(value));
  else elements.get(id).value = String(value);
});
const blankSensitivity = () => ['galaxy-normalization-low', 'galaxy-normalization-high']
  .forEach(id => { elements.get(id).value = ''; });
const stateSnapshot = () => JSON.stringify({ state: api.snapshot(),
  values: Object.fromEntries([...elements].map(([id, el]) => [id, el.value])) });

function simpson(fn, a, b, count = 6000) {
  const step = (b - a) / count;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < count; i++) sum += (i % 2 ? 4 : 2) * fn(a + i * step);
  return sum * step / 3;
}

function independentCounts(id, values) {
  const lo = Math.min(values.adv_ghz_inner, values.adv_ghz_outer);
  const hi = Math.max(values.adv_ghz_inner, values.adv_ghz_outer);
  const density = r => 2 * Math.PI * r * profiles.surfaceDensity(id, r);
  const normalization = simpson(density, 3, 20, 12000);
  const scale = values.adv_N_total_stars / normalization;
  const metal = r => 1 / (1 + Math.exp(-((0.5 - 0.07 * r) - values.adv_met_thresh) / 0.05));
  const sn = r => 1 / (1 + Math.exp(-0.8 * (r - 4)));
  return {
    N_geometric: scale * simpson(density, lo, hi),
    N_metallicityWeighted: scale * simpson(r => density(r) * metal(r), lo, hi),
    N_supernovaWeighted: scale * simpson(r => density(r) * sn(r), lo, hi),
    N_weighted: scale * simpson(r => density(r) * metal(r) * sn(r), lo, hi)
  };
}

set({});
blankSensitivity();
const startupBefore = stateSnapshot();
const initial = api.getGalacticModelDiagnostics();
check(stateSnapshot() === startupBefore && api.getActiveGalacticDensityProfileId() === null,
  'Viewing startup diagnostics does not apply a source or mutate any input/card/scenario.');
check(api.computePlanetsAdvanced(api.applyAdvancedModules(api.getInputs())) === 600000000,
  'Startup calculation remains 600 million eligible hosts.');
check(initial.available && initial.comparisonRows.length === 3 && initial.activeProfileId === null &&
  initial.comparisonRows.every(row => row.selected === false && row.relativeToSelected === null),
  'Startup comparison is hypothetical: three profiles, no implied applied selection.');
check(JSON.stringify(initial.normalizationSupportKpc) === '[3,20]' &&
  initial.assumedTotalStars === 2e11 && JSON.stringify(initial.annulusKpc) === '[7,9]',
  'All three compared profiles share the same explicit total and fixed support.');
check(initial.normalizationSensitivity.status === 'not-configured',
  'No normalization spread is invented when the two scenario bounds are blank.');

for (const id of ['gaia', 'twomass', 'apogee']) {
  for (const overrides of [{}, { adv_ghz_inner: 3, adv_ghz_outer: 20, adv_met_thresh: 0 },
    { adv_ghz_inner: 8.123, adv_ghz_outer: 8.124, adv_met_thresh: -0.1 }]) {
    const values = { ...defaults, ...overrides };
    const before = stateSnapshot();
    const actual = api.computeRadialGHZDetails(values, id);
    const reference = independentCounts(id, values);
    const allMatch = Object.entries(reference).every(([key, value]) => close(actual[key], value, 1e-5));
    check(actual.valid && actual.densitySource === id && actual.supportInnerKpc === 3 && actual.supportKpc === 20 && allMatch,
      `${id}: all four ${values.adv_ghz_inner}–${values.adv_ghz_outer} kpc counterfactuals match independent integration.`,
      { actual, reference });
    check(actual.N_weighted <= actual.N_metallicityWeighted * (1 + 1e-12) &&
      actual.N_weighted <= actual.N_supernovaWeighted * (1 + 1e-12) &&
      actual.N_metallicityWeighted <= actual.N_geometric * (1 + 1e-12) &&
      actual.N_supernovaWeighted <= actual.N_geometric * (1 + 1e-12) && actual.N_weighted >= 0,
      `${id}: both weights retain no more stars than either weight alone, and either retains no more than no weights.`);
    check(stateSnapshot() === before,
      `${id}: explicit profile override is read-only even when no source is applied.`);
    const half = api.computeRadialGHZDetails({ ...values, adv_N_total_stars: values.adv_N_total_stars / 2 }, id);
    check(Object.keys(reference).every(key => close(half[key], actual[key] / 2, 1e-12)) &&
      Math.abs(half.N_GHZ - actual.N_GHZ / 2) <= 1,
      `${id}: all counterfactual counts scale linearly with the assumed normalization.`);
  }
}
for (const id of ['vvv', 'not-a-profile']) {
  const before = stateSnapshot();
  const unsupported = api.computeRadialGHZDetails(defaults, id);
  check(!unsupported.valid && Number.isNaN(unsupported.N_GHZ) &&
    Number.isNaN(unsupported.N_geometric) && Number.isNaN(unsupported.N_weighted) && stateSnapshot() === before,
    `${id}: unsupported source overrides return unavailable, not a fabricated zero-star estimate.`);
}
for (const key of Object.keys(defaults)) {
  const invalid = api.computeRadialGHZDetails({ ...defaults, [key]: NaN }, 'gaia');
  check(!invalid.valid && Number.isNaN(invalid.N_GHZ),
    `A non-finite ${key} override is rejected before integration.`);
}

for (const id of ['gaia', 'twomass', 'apogee']) {
  const weighted = api.computeRadialGHZDetails({ ...defaults, adv_ghz_inner: 3,
    adv_ghz_outer: 20, adv_met_thresh: 0 }, id);
  const marginalSn = weighted.N_supernovaWeighted / weighted.N_geometric;
  const conditionalSn = weighted.N_weighted / weighted.N_metallicityWeighted;
  check(Math.abs(marginalSn - conditionalSn) > 1e-3,
    `${id}: SN-only retention is not mistakenly reused from SN retention conditional on metallicity.`);
}

set({});
api.selectSource('gaia');
const selectedBefore = stateSnapshot();
const report = api.getGalacticModelDiagnostics();
const selected = report.comparisonRows.find(row => row.id === 'gaia');
check(report.activeProfileId === 'gaia' && selected.selected && close(selected.relativeToSelected, 1, 1e-12) &&
  report.comparisonRows.every(row => close(row.relativeToSelected, row.weightedCount / selected.weightedCount, 1e-12)),
  'Comparison ratios use the applied source, not the displayed overview or a catalogue inventory.');
check(stateSnapshot() === selectedBefore && api.getActiveGalacticDensityProfileId() === 'gaia',
  'Comparing alternate profiles does not change the active source or model state.');
const cachedCount = selected.weightedCount;
selected.weightedCount = -1;
check(api.getGalacticModelDiagnostics().comparisonRows.find(row => row.id === 'gaia').weightedCount === cachedCount,
  'Mutating a returned comparison row cannot corrupt the internal cached scenario.');
selected.weightedCount = cachedCount;
const referenceWhileSelected = api.computeRadialGHZDetails(defaults, null);
check(referenceWhileSelected.valid && referenceWhileSelected.densitySource === null &&
  referenceWhileSelected.supportInnerKpc === 0 && api.getActiveGalacticDensityProfileId() === 'gaia',
  'An explicit reference-disk override remains independent of an applied source and preserves selection.');
const counts = report.comparisonRows.map(row => row.weightedCount);
check(close(report.betweenModelRange.min, Math.min(...counts), 1e-12) &&
  close(report.betweenModelRange.max, Math.max(...counts), 1e-12) &&
  close(report.betweenModelRange.ratio, Math.max(...counts) / Math.min(...counts), 1e-12),
  'Between-model span is the actual range of the three conditional scenarios.');
check(report.uncertaintyBudget.included.length > 0 && report.uncertaintyBudget.excluded.length > 0 &&
  /profile/i.test(report.uncertaintyBudget.excluded.join(' ')) &&
  /normaliz|total/i.test(report.uncertaintyBudget.excluded.join(' ')) &&
  /transfer|population/i.test(report.uncertaintyBudget.excluded.join(' ')),
  'The uncertainty budget explicitly excludes fit, normalization and population-transfer uncertainty.');

elements.get('galaxy-normalization-low').value = '100000000000';
elements.get('galaxy-normalization-high').value = '400000000000';
const sensitivityBefore = stateSnapshot();
const sensitivity = api.getGalacticModelDiagnostics().normalizationSensitivity;
check(sensitivity.status === 'valid' && sensitivity.minTotal === 1e11 && sensitivity.maxTotal === 4e11 &&
  sensitivity.rows.every(row => {
    const baseline = report.comparisonRows.find(value => value.id === row.id);
    return baseline && close(row.minCount, baseline.weightedCount / 2, 1e-12) &&
      close(row.maxCount, baseline.weightedCount * 2, 1e-12);
  }), 'User normalization what-if range scales each profile without claiming an observational interval.');
check(stateSnapshot() === sensitivityBefore, 'Normalization what-if evaluation does not mutate actual model inputs.');
elements.get('galaxy-normalization-low').value = '0';
check(api.getGalacticModelDiagnostics().normalizationSensitivity.status === 'valid' &&
  api.getGalacticModelDiagnostics().normalizationSensitivity.rows.every(row => row.minCount === 0),
  'A zero lower scenario bound gives exactly zero lower counts, not a division singularity.');
for (const [low, high] of [['300000000000', '400000000000'], ['400000000000', '100000000000'],
  ['-1', '400000000000'], ['', '400000000000'], ['NaN', '400000000000'], ['0', 'Infinity']]) {
  elements.get('galaxy-normalization-low').value = low;
  elements.get('galaxy-normalization-high').value = high;
  const invalid = api.getGalacticModelDiagnostics();
  check(invalid.normalizationSensitivity.status === 'invalid' &&
    invalid.normalizationSensitivity.rows.length === 0 && invalid.comparisonRows.length === 3 &&
    api.computeRadialGHZDetails().valid,
    `Invalid scenario range ${low || '(blank)'}–${high} clears only hypothetical range results.`);
}
blankSensitivity();

const originalGaia = api.getGalacticModelDiagnostics().comparisonRows.find(row => row.id === 'gaia').weightedCount;
set({ adv_N_total_stars: 1e11 });
check(close(api.getGalacticModelDiagnostics().comparisonRows.find(row => row.id === 'gaia').weightedCount,
  originalGaia / 2, 1e-12), 'Diagnostics cache updates after total-star normalization changes.');
set({ adv_met_thresh: 0.2 });
const changedMetal = api.getGalacticModelDiagnostics().comparisonRows.find(row => row.id === 'gaia');
check(changedMetal.weightedCount < originalGaia && close(changedMetal.supernovaOnlyCount,
  report.comparisonRows.find(row => row.id === 'gaia').supernovaOnlyCount, 1e-12),
  'Metallicity edits update the joint count, but do not contaminate the SN-only counterfactual.');
set({ adv_ghz_inner: 8, adv_ghz_outer: 10 });
const changedBounds = api.getGalacticModelDiagnostics();
check(JSON.stringify(changedBounds.annulusKpc) === '[8,10]' &&
  !close(changedBounds.comparisonRows.find(row => row.id === 'gaia').weightedCount, originalGaia, 1e-3),
  'Diagnostics cache updates after annulus changes.');
api.selectSource('apogee');
check(api.getGalacticModelDiagnostics().activeProfileId === 'apogee' &&
  api.getGalacticModelDiagnostics().comparisonRows.find(row => row.id === 'apogee').selected,
  'Applied source changes update the selected comparison row.');

set({ adv_ghz_outer: 25 });
const invalidSupport = api.getGalacticModelDiagnostics();
check(!invalidSupport.available && invalidSupport.comparisonRows.length === 0 && invalidSupport.reason &&
  !api.computeRadialGHZDetails().valid,
  'Outside common support, comparison and count are explicitly unavailable, with no partial or fabricated estimate.');
set({});
const recovered = api.getGalacticModelDiagnostics();
check(recovered.available && recovered.comparisonRows.length === 3,
  'Returning to supported bounds restores comparison without losing the selected profile.');

for (const id of ['adv_ghz_inner', 'adv_ghz_outer']) {
  for (const value of ['', 'NaN']) {
    set({ [id]: value });
    const incomplete = api.getGalacticModelDiagnostics();
    check(!incomplete.available && incomplete.comparisonRows.length === 0 && incomplete.reason,
      `An incomplete ${id} (${value || 'blank'}) is unavailable, not a silently substituted display-geometry comparison.`);
  }
}
set({});
set({ adv_N_total_stars: 0 });
const zeroTotal = api.getGalacticModelDiagnostics();
check(zeroTotal.available && zeroTotal.comparisonRows.every(row => row.geometricCount === 0 &&
  row.weightedCount === 0 && row.relativeToSelected === null) && zeroTotal.betweenModelRange.ratio === null,
  'A zero assumed total produces zero counts and undefined ratios, never NaN/Infinity or a fabricated relative factor.');

process.stdout.write(`\n${checks - failures}/${checks} galactic model diagnostics checks passed.\n`);
if (failures) process.exitCode = 1;
