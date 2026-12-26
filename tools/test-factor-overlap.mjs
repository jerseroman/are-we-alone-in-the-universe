#!/usr/bin/env node
// Factor-overlap audit regression.
//
// For every finding, this verifies that the named terms are active in the computation:
// neutralizing one whole term must change computePlanetsAdvanced() by the reported
// multiplier. That sensitivity check does not measure a physical overlap or prove an
// independence assumption wrong. Replacement modules must silence absorbed-term findings.
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const {
  SCIENTIFIC_PARAMETER_REGISTRY
} = require(path.join(root, 'src', 'scientific-parameters.js'));

let failures = 0;

function fail(message) {
  failures += 1;
  process.stderr.write(`FAIL: ${message}\n`);
}

function pass(message) {
  process.stdout.write(`PASS: ${message}\n`);
}

function makeElement(value = '') {
  return { value: String(value), checked: false, style: {}, disabled: false, innerHTML: '', textContent: '' };
}

function readAdvancedDefaults() {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const defaults = {};
  for (const match of html.matchAll(/<input\b[^>]*>/g)) {
    const tag = match[0];
    const id = /\bid="(adv_[^"]+)"/.exec(tag);
    const value = /\bvalue="([^"]*)"/.exec(tag);
    if (id && value) defaults[id[1]] = value[1];
  }
  return defaults;
}

function createDocumentStub() {
  const elements = new Map();
  const ensure = (id, value = '') => {
    if (!elements.has(id)) elements.set(id, makeElement(value));
    return elements.get(id);
  };

  for (const key of SCIENTIFIC_PARAMETER_REGISTRY.parameterOrder) {
    const parameter = SCIENTIFIC_PARAMETER_REGISTRY.parameters[key];
    ensure(key, parameter.central);
    ensure(`${key}_min`, parameter.min);
    ensure(`${key}_max`, parameter.max);
  }
  for (const [id, value] of Object.entries(readAdvancedDefaults())) ensure(id, value);

  ensure('iterations', 1000);
  ensure('galaxy-diameter', 100000);
  ensure('sampling_uncertainty', 50);
  ensure('distribution', 'lognormal');
  ensure('model-radial').checked = true;
  ensure('model-2d').checked = true;
  ensure('model-3d-disk').checked = true;
  ensure('model-3d-sphere').checked = true;

  return {
    elements,
    document: {
      getElementById(id) {
        return elements.get(id) || null;
      }
    }
  };
}

function loadCalculator() {
  const { elements, document } = createDocumentStub();
  const source = fs.readFileSync(path.join(root, 'src', 'calculator-core.js'), 'utf8');
  const context = vm.createContext({ console, document, setTimeout(fn) { fn(); return 1; } });

  vm.runInContext(
    `${source}\n;globalThis.__OVERLAP_TEST__ = {
      findings: () => getFactorOverlapFindings(),
      evidence: () => getModelEvidenceFindings(),
      breakdown: () => getEquationEvidenceBreakdown(applyAdvancedModules(getInputs())),
      terms: () => getActiveEquationTerms(applyAdvancedModules(getInputs())),
      warnings: () => getConfigurationWarnings(),
      count: () => computePlanetsAdvanced(applyAdvancedModules(getInputs())),
      baseCount: () => computePlanetsBase(applyAdvancedModules(getInputs())),
      setMoonTiltPercent: value => setMoonTiltDependencePercent(value),
      getMoonTiltPercent: () => getMoonTiltDependencePercent(),
      moonTiltJoint: (a, b, percent) => getMoonTiltJointDetails(a, b, percent),
      setValue(id, value) {
        const el = document.getElementById(id);
        if (!el) throw new Error('Unknown element: ' + id);
        el.value = String(value);
      },
      getValue: id => document.getElementById(id).value,
      setModule(key, on) {
        ADV.modules[key].enabled = !!on;
        ADV.enabled = Object.values(ADV.modules).some(module => module.enabled);
      },
      setFilter: (id, on) => setResearchFilterEnabled(id, on),
      setOverlay(mode) { astronomyOverrideMode = mode; },
      setGalaxyMode(mode, enabled = true) {
        isGalaxySettingsEnabled = enabled;
        galaxyScalingMode = mode;
      },
      countSource: () => getNGHZSource()
    };`,
    context,
    { filename: 'src/calculator-core.js' }
  );

  return context.__OVERLAP_TEST__;
}

const codesOf = api => api.findings().map(f => f.code);

// How to neutralize the redundant term of each rule in the real inputs.
const NEUTRALIZERS = {
  OVERLAP_ROCKY_SIZE: api => api.setValue('f_size', 1),
  OVERLAP_ROCKY_CHNOPS: api => api.setValue('f_CHNOPS', 1),
  OVERLAP_MOON_TILT: api => api.setValue('f_lunar_stability', 1),
  OVERLAP_HOST_LOCK_ROTATION: api => api.setValue('adv_w_M_lock', 1),
  OVERLAP_HOST_ACTIVITY_XUV: api => ['G', 'K', 'M'].forEach(t => api.setValue(`adv_w_${t}_act`, 1)),
  OVERLAP_RADIAL_GHZ_RADIATION: api => api.setValue('adv_f_rad', 1),
  OVERLAP_RADIAL_GHZ_CHNOPS: api => api.setValue('f_CHNOPS', 1),
  OVERLAP_ATMOSPHERE_MAGNETOSPHERE: api => api.setValue('adv_f_atm_ret', 1),
  OVERLAP_ATMOSPHERE_WATER: api => api.setValue('adv_f_atm_ret', 1),
  OVERLAP_ATMOSPHERE_XUV: api => api.setValue('adv_f_atm_ret', 1),
  OVERLAP_XUV_MAGNETOSPHERE: api => api.setValue('adv_f_xuv', 1),
  OVERLAP_BINARY_STABILITY: api => api.setValue('adv_f_binary', 1)
};

const SCENARIOS = [
  { name: 'default base model', setup: () => {}, expect: ['OVERLAP_MOON_TILT', 'OVERLAP_ROCKY_SIZE'] },
  {
    name: 'retired overlay cannot suppress rocky-size overlap',
    setup: api => api.setOverlay('bryson_eta_direct'),
    expect: ['OVERLAP_MOON_TILT', 'OVERLAP_ROCKY_SIZE']
  },
  {
    name: 'host channels without spin module',
    setup: api => api.setModule('hostChannels', true),
    expect: ['OVERLAP_HOST_LOCK_ROTATION']
  },
  {
    name: 'host channels + space weather',
    setup: api => { api.setModule('hostChannels', true); api.setModule('spaceWeather', true); },
    expect: ['OVERLAP_HOST_ACTIVITY_XUV', 'OVERLAP_XUV_MAGNETOSPHERE']
  },
  {
    name: 'manual GHZ with optional planetary bioavailability',
    setup: api => api.setFilter('f_CHNOPS', true),
    expect: ['OVERLAP_ROCKY_CHNOPS']
  },
  {
    name: 'radial GHZ + radiation + planetary bioavailability',
    setup: api => { api.setModule('radialGHZ', true); api.setModule('radiation', true); api.setFilter('f_CHNOPS', true); },
    expect: ['OVERLAP_RADIAL_GHZ_RADIATION', 'OVERLAP_RADIAL_GHZ_CHNOPS', 'OVERLAP_ROCKY_CHNOPS']
  },
  {
    name: 'atmospheric retention',
    setup: api => api.setModule('atmRet', true),
    expect: ['OVERLAP_ATMOSPHERE_MAGNETOSPHERE', 'OVERLAP_ATMOSPHERE_WATER']
  },
  {
    name: 'atmospheric retention + volatile split',
    setup: api => { api.setModule('atmRet', true); api.setModule('volatileSplit', true); },
    expect: ['OVERLAP_ATMOSPHERE_WATER']
  },
  {
    name: 'atmospheric retention + space weather',
    setup: api => { api.setModule('atmRet', true); api.setModule('spaceWeather', true); },
    expect: ['OVERLAP_ATMOSPHERE_XUV']
  },
  {
    name: 'binary filter',
    setup: api => api.setModule('binary', true),
    expect: ['OVERLAP_BINARY_STABILITY']
  }
];

const RELATIVE_TOLERANCE = 1e-9;

// The optional percentage is a convex mixture of two admissible joint probabilities.
// It must change the real product, not only the warning, and preserve the blank baseline.
{
  const api = loadCalculator();
  const baseline = api.count();
  const expected = [
    { percent: null, joint: 0.42, ratio: 1 },
    { percent: 0, joint: 0.42, ratio: 1 },
    { percent: 50, joint: 0.51, ratio: 0.51 / 0.42 },
    { percent: 100, joint: 0.60, ratio: 0.60 / 0.42 }
  ];
  for (const point of expected) {
    api.setMoonTiltPercent(point.percent);
    const detail = api.moonTiltJoint(0.7, 0.6, point.percent);
    const count = api.count();
    const terms = api.terms();
    const equation = terms.reduce((product, term) => product * term.value, 1);
    const tolerance = 1e-12 * Math.max(1, Math.abs(baseline));
    if (!detail || Math.abs(detail.selectedJoint - point.joint) > 1e-12 ||
        Math.abs(count - baseline * point.ratio) > tolerance ||
        Math.abs(equation - count) > tolerance ||
        (point.percent === null && count !== baseline)) {
      fail(`Moon–tilt dependence ${point.percent}%: joint=${detail?.selectedJoint}, N=${count}, equation=${equation}, baseline=${baseline}.`);
    } else {
      pass(`Moon–tilt dependence ${point.percent === null ? 'blank' : point.percent + '%'}: joint ${detail.selectedJoint.toFixed(2)}, N ratio ${point.ratio.toFixed(4)}, equation agrees.`);
    }
  }
  api.setMoonTiltPercent(50);
  const activeFinding = api.findings().find(finding => finding.code === 'OVERLAP_MOON_TILT');
  if (Math.abs(activeFinding?.multiplier - 0.85) > 1e-12 ||
      Math.abs(activeFinding?.inflationFactor - 1 / 0.85) > 1e-12 ||
      activeFinding?.severity !== 'overlap' ||
      !activeFinding?.label.startsWith('Joint scenario:')) {
    fail(`Active moon–tilt warning metadata does not describe the actual conditional factor: ${JSON.stringify(activeFinding)}.`);
  } else pass('Active warning metadata reports the actual conditional multiplier, not the old moon multiplier.');
  const reversed = api.moonTiltJoint(0.4, 0.6, 100);
  if (reversed?.selectedJoint !== 0.4 || reversed?.conditionalMoonGivenTilt > 1) {
    fail(`Moon–tilt 100% must respect the smaller marginal when moon < tilt: ${JSON.stringify(reversed)}.`);
  } else {
    pass('Moon–tilt 100% uses min(a,b), including when the moon marginal is smaller.');
  }
  const lower = (a, b) => Math.max(0, a + b - 1);
  let boundFailures = 0;
  for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) {
    const a = i / 20, b = j / 20;
    for (const percent of [0, 17, 50, 83, 100]) {
      const q = api.moonTiltJoint(a, b, percent)?.selectedJoint;
      if (!(q >= lower(a, b) - 1e-14 && q <= Math.min(a, b) + 1e-14)) boundFailures++;
    }
  }
  if (boundFailures) fail(`${boundFailures} moon–tilt joint scenarios violate the probability bounds.`);
  else pass('Moon–tilt joint respects Fréchet bounds in 2,205 tested marginal/weight combinations.');
  const beforeInvalid = api.getMoonTiltPercent();
  for (const invalid of [-1, 101, NaN, '50']) {
    let rejected = false;
    try { api.setMoonTiltPercent(invalid); } catch (error) { rejected = error instanceof RangeError || error?.name === 'RangeError'; }
    if (!rejected || api.getMoonTiltPercent() !== beforeInvalid) fail(`Invalid moon–tilt percentage ${invalid} was accepted or mutated the setting.`);
  }
  api.setMoonTiltPercent(50);
  api.setFilter('f_lunar_stability', false);
  const noMoon = api.count();
  api.setMoonTiltPercent(null);
  if (api.count() !== noMoon) fail('Moon–tilt dependence changed N with the moon card disabled.');
  else pass('Moon–tilt dependence has no effect when one card is disabled.');
  const spin = loadCalculator();
  spin.setModule('spinObliquity', true);
  const noDependence = spin.count();
  spin.setMoonTiltPercent(100);
  if (spin.count() !== noDependence) fail('Moon–tilt dependence changed the Spin~Obliquity replacement.');
  else pass('Moon–tilt dependence has no effect when the Spin~Obliquity module replaces the pair.');
}

for (const scenario of SCENARIOS) {
  const api = loadCalculator();
  scenario.setup(api);
  const findings = api.findings();
  const codes = findings.map(f => f.code);

  const missing = scenario.expect.filter(code => !codes.includes(code));
  if (missing.length) fail(`${scenario.name}: expected findings missing: ${missing.join(', ')} (got ${codes.join(', ') || 'none'}).`);
  else pass(`${scenario.name}: reports ${scenario.expect.join(', ')}.`);

  const warningLabels = api.warnings().map(w => w.label);
  findings.forEach(finding => {
    if (!warningLabels.includes(finding.label)) fail(`${scenario.name}: ${finding.code} not surfaced in configuration warnings.`);
  });

  // Verify the arithmetic sensitivity to neutralizing the entire nominated term. This is
  // not a calibrated correction for the amount of physical overlap between the terms.
  for (const finding of findings) {
    const probe = loadCalculator();
    scenario.setup(probe);
    const before = probe.count();
    NEUTRALIZERS[finding.code](probe);
    const after = probe.count();
    const observed = after > 0 ? before / after : NaN;
    const relErr = Math.abs(observed - finding.multiplier) / finding.multiplier;

    if (!(relErr <= RELATIVE_TOLERANCE)) {
      fail(`${scenario.name}: ${finding.code} multiplier ${finding.multiplier} does not match the real product ratio ${observed}.`);
    } else {
      pass(`${scenario.name}: ${finding.code} multiplier ${finding.multiplier.toPrecision(4)} matches the real product.`);
    }

    if (codesOf(probe).includes(finding.code)) {
      fail(`${scenario.name}: ${finding.code} still reported after its redundant term was neutralized.`);
    }
  }
}

// Every active-pair warning identifies both actual cards, with usable navigation targets.
// The copy must distinguish whole-term sensitivity from an estimated overlap correction.
{
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  let metadataFailures = 0;
  const seen = new Set();
  for (const scenario of SCENARIOS) {
    const api = loadCalculator();
    scenario.setup(api);
    const before = api.count();
    for (const finding of api.findings()) {
      seen.add(finding.code);
      if (!Array.isArray(finding.filters) || finding.filters.length !== 2 ||
          new Set(finding.filters.map(filter => filter.id)).size !== 2 ||
          finding.filters.some(filter => !filter.id || !filter.label || !ids.has(filter.targetId)) ||
          finding.filters.some(filter => !finding.filterTitle?.includes(filter.label))) {
        metadataFailures++;
        fail(`${scenario.name}: ${finding.code} does not name both cards and their actual targets: ${JSON.stringify(finding.filters)}.`);
      }
      if (!finding.moonTiltScenario &&
          (!/sensitivity/i.test(finding.impactText) ||
           /shared part lowers|repeated term lowers|overlap (?:is|equals)\s*\d/i.test(finding.impactText))) {
        metadataFailures++;
        fail(`${finding.code} misrepresents whole-term sensitivity as a measured overlap: ${finding.impactText}`);
      }
    }
    if (api.count() !== before) {
      metadataFailures++;
      fail(`${scenario.name}: reading named overlap metadata changes the actual calculation.`);
    }
  }
  if (!metadataFailures) pass(`All ${seen.size} overlap rules name two real card targets; warning evaluation does not change N.`);
}

// Atmospheric retention and sustained XUV exposure can describe the same loss pathway.
// Warn only while both restrictive factors actually remain in the product.
{
  const code = 'OVERLAP_ATMOSPHERE_XUV';
  const pair = () => {
    const api = loadCalculator();
    api.setModule('atmRet', true);
    api.setModule('spaceWeather', true);
    return api;
  };
  const active = pair().findings().find(finding => finding.code === code);
  if (!active || !['atmRet', 'spaceWeather'].every(id => active.filters?.some(filter => filter.id === id))) {
    fail('Atmosphere–XUV warning does not identify Atmospheric Retention and Space Weather.');
  } else pass('Atmosphere–XUV warning identifies the two active cards by name.');
  for (const field of ['adv_f_atm_ret', 'adv_f_xuv']) {
    const api = pair();
    api.setValue(field, 1);
    if (codesOf(api).includes(code)) fail(`${code} remains when ${field} is neutral.`);
  }
  for (const module of ['atmRet', 'spaceWeather']) {
    const api = pair();
    api.setModule(module, false);
    if (codesOf(api).includes(code)) fail(`${code} remains when ${module} is disabled.`);
  }
  const zero = pair();
  zero.setValue('adv_f_atm_ret', 0);
  const zeroFinding = zero.findings().find(finding => finding.code === code);
  if (!zeroFinding || zero.count() !== 0 || /×(?:Infinity|∞)|by up to/.test(zeroFinding.impactText)) {
    fail(`Zero atmosphere factor must remain valid without claiming a finite correction: ${JSON.stringify(zeroFinding)}.`);
  } else pass('Atmosphere–XUV neutral, disabled and zero-factor cases are handled without a fabricated correction.');
}

// A radial star count can be supplied by Galaxy X mode, not just by the module switch.
// Both paths use identical weighted counts and therefore need the same overlap warnings.
{
  const radialCodes = ['OVERLAP_RADIAL_GHZ_RADIATION', 'OVERLAP_RADIAL_GHZ_CHNOPS'];
  const api = loadCalculator();
  api.setFilter('f_CHNOPS', true);
  api.setGalaxyMode('radial');
  api.setModule('radiation', true);
  const galaxyOnlyCount = api.count();
  const galaxyFindings = api.findings().filter(finding => radialCodes.includes(finding.code));
  if (api.countSource() !== 'radial_ghz_integrator' || galaxyFindings.length !== 2 ||
      galaxyFindings.some(finding => !finding.filters?.some(filter =>
        filter.id === 'radialGHZ' && filter.label === 'Radial GHZ star count' &&
        filter.targetId === 'distance-geometry-controls'))) {
    fail(`Galaxy radial star-count warnings are missing or target an inactive module: ${JSON.stringify(galaxyFindings)}.`);
  } else pass('Galaxy radial scaling warns for metallicity/CHNOPS and SN/radiation using the active shared geometry target.');
  api.setModule('radialGHZ', true);
  if (!Number.isFinite(galaxyOnlyCount) || api.count() !== galaxyOnlyCount || radialCodes.some(code => !codesOf(api).includes(code))) {
    fail('Equivalent module and Galaxy X radial-count paths do not produce identical counts and warnings.');
  } else pass('Equivalent radial-count sources produce identical numerical results and warning codes.');
  api.setModule('radialGHZ', false);
  api.setFilter('N_GHZ', false);
  if (codesOf(api).some(code => radialCodes.includes(code))) {
    fail('Radial overlap is reported although the star-count card is absent and the module is off.');
  } else pass('No radial warning when the weighted star-count term is absent.');
  api.setModule('radialGHZ', true);
  if (radialCodes.some(code => !codesOf(api).includes(code))) {
    fail('The radial module supplies a weighted count but its warnings disappear when the base star-count card is absent.');
  } else pass('The supplying radial module remains covered even when the base star-count card is absent.');
  api.setModule('radialGHZ', false);
  api.setFilter('N_GHZ', true);
  api.setGalaxyMode('manual');
  if (codesOf(api).some(code => radialCodes.includes(code))) {
    fail('Manual star-count mode incorrectly inherits the radial integrator overlap warnings.');
  } else pass('Manual star counts do not inherit radial integrator overlap warnings.');
}

// Volatile replacement warnings must point at the replacement card, not a superseded
// surface-water control whose values no longer supply the live water-retention factor.
{
  const api = loadCalculator();
  api.setModule('atmRet', true);
  api.setModule('volatileSplit', true);
  const finding = api.findings().find(item => item.code === 'OVERLAP_ATMOSPHERE_WATER');
  if (!finding || !finding.filters?.some(filter => filter.id === 'volatileSplit' && filter.targetId === 'adv-volatileSplit') ||
      finding.filters.some(filter => filter.id === 'f_H2O')) {
    fail(`Water overlap must identify the active Volatile Delivery + Water Retention replacement: ${JSON.stringify(finding?.filters)}.`);
  } else pass('Water overlap names the active volatile-delivery/water-retention replacement card.');
}

// Module replacements neutralize terms in the real inputs, so they must silence findings.
{
  const api = loadCalculator();
  api.setModule('spinObliquity', true);
  if (codesOf(api).includes('OVERLAP_MOON_TILT')) fail('Spin~Obliquity module folds the moon in, but OVERLAP_MOON_TILT is still reported.');
  else pass('Spin~Obliquity module replacement silences OVERLAP_MOON_TILT.');
}
{
  const api = loadCalculator();
  api.setModule('hostChannels', true);
  api.setModule('spinObliquity', true);
  if (codesOf(api).includes('OVERLAP_HOST_LOCK_ROTATION')) fail('Spin module omits the M tidal-lock penalty, but OVERLAP_HOST_LOCK_ROTATION is still reported.');
  else pass('Spin module (which omits the tidal-lock penalty) silences OVERLAP_HOST_LOCK_ROTATION.');
}
{
  const api = loadCalculator();
  api.setOverlay('bryson_eta_direct');
  const before = api.count();
  const originalSize = Number(api.getValue('f_size'));
  api.setValue('f_size', originalSize / 2);
  const after = api.count();
  if (!codesOf(api).includes('OVERLAP_ROCKY_SIZE') || !(before > 0) || !(Math.abs(after / before - 0.5) <= 1e-12)) {
    fail('A stale overlay suppressed the size term or its overlap warning.');
  } else pass('Halving the size cut halves the population even with a stale overlay.');
}
{
  const api = loadCalculator();
  api.setModule('radiusValley', true);
  if (codesOf(api).includes('OVERLAP_ROCKY_SIZE')) fail('Radius-Valley replaces f_rocky × f_size, yet OVERLAP_ROCKY_SIZE is still reported.');
  else pass('Radius-Valley module replacement silences OVERLAP_ROCKY_SIZE.');
}
{
  const api = loadCalculator();
  api.setFilter('f_lunar_stability', false);
  api.setFilter('f_size', false);
  if (codesOf(api).length) fail(`Base model without f_moon and f_size should be overlap-free, got ${codesOf(api).join(', ')}.`);
  else pass('Base model without f_moon and f_size reports no overlaps.');
}

// Evidence audit: contested filters, occurrence calibration, and the evidence breakdown.
{
  const api = loadCalculator();
  const codes = api.evidence().map(f => f.code);
  const expected = ['CONTESTED_F_ROTATION', 'CONTESTED_F_LUNAR_STABILITY', 'CONTESTED_F_MAGNETOSPHERE', 'CALIBRATION_OCCURRENCE_VS_ETA_EARTH'];
  const missing = expected.filter(code => !codes.includes(code));
  if (missing.length) fail(`Default base model evidence findings missing: ${missing.join(', ')} (got ${codes.join(', ')}).`);
  else pass('Default base model flags the three contested filters and the occurrence-vs-η⊕ calibration gap.');

  const calibration = api.evidence().find(f => f.code === 'CALIBRATION_OCCURRENCE_VS_ETA_EARTH');
  if (calibration && !/below/.test(calibration.explanation)) fail('Calibration finding should report the factorized occurrence as below η⊕.');
  if (!calibration?.explanation.includes('0.37-0.6 planets per star for the conservative HZ') ||
      !calibration.explanation.includes('not a confidence interval') || /direct mode/i.test(calibration.fixText)) {
    fail('Compare only like HZ scenarios, with explicit limitations and no retired direct-mode suggestion.');
  }

  const labels = api.warnings().map(w => w.label);
  api.evidence().forEach(finding => {
    if (!labels.includes(finding.label)) fail(`${finding.code} not surfaced in configuration warnings.`);
  });
}
{
  const api = loadCalculator();
  const gap = () => api.evidence().find(f => f.code === 'CALIBRATION_OCCURRENCE_VS_ETA_EARTH');
  for (const id of ['N_p_star', 'f_composition', 'f_orbit', 'f_size']) {
    api.setFilter(id, false);
    if (gap()) fail(`Occurrence comparison persists without ${id}.`);
    api.setFilter(id, true);
  }
  api.setModule('radiusValley', true);
  if (gap()) fail('Radius-valley replacement neutralises the separate size cut.');
  api.setModule('radiusValley', false);
  for (const id of ['f_composition', 'f_orbit', 'f_size']) api.setValue(id, 1);
  api.setValue('N_p_star', 0.7);
  if (!/above/.test(gap()?.explanation)) fail('0.7 is above the conservative HZ endpoint, even if inside the optimistic one.');
  api.setValue('N_p_star', 0.5);
  if (gap()) fail('0.5 is between the conservative HZ endpoints.');
}
{
  const api = loadCalculator();
  api.setModule('spinObliquity', true);
  const codes = api.evidence().map(f => f.code);
  if (codes.includes('CONTESTED_F_ROTATION') || codes.includes('CONTESTED_F_LUNAR_STABILITY')) {
    fail('Spin module neutralizes f_ω and f_moon, yet they are still flagged as contested multipliers.');
  } else {
    pass('Contested flags follow the real inputs (Spin module neutralizes f_ω and f_moon).');
  }
}
{
  const api = loadCalculator();
  const terms = api.terms();
  const b = api.breakdown();
  const expectedOrders = terms
    .filter(t => t.value > 0 && t.value < 1)
    .reduce((sum, t) => sum - Math.log10(t.value), 0);
  const parts = b.data + b.mechanism + b.speculative;
  if (Math.abs(b.total - expectedOrders) > 1e-9 || Math.abs(parts - b.total) > 1e-9) {
    fail(`Evidence breakdown ${JSON.stringify(b)} does not add up to the ${expectedOrders} orders removed by the equation's fractions.`);
  } else {
    pass(`Evidence breakdown adds up: ${b.total.toFixed(2)} orders = data ${b.data.toFixed(2)} + mechanism ${b.mechanism.toFixed(2)} + speculative ${b.speculative.toFixed(2)}.`);
  }
}

// A stale overlay must not change any host channel, the active product or the literature
// comparison. In particular it must not introduce transfer warnings for an inactive rate.
for (const hostChannels of [false, true]) {
  const api = loadCalculator();
  api.setModule('hostChannels', hostChannels);
  const snapshot = () => ({
    count: api.count(), terms: api.terms(), findings: api.evidence(), warnings: api.warnings()
  });
  const clean = snapshot();
  api.setOverlay('bryson_eta_direct');
  const stale = snapshot();
  const comparison = stale.findings.find(f => f.code === 'CALIBRATION_OCCURRENCE_VS_ETA_EARTH');
  if (!(clean.count > 0) || JSON.stringify(clean) !== JSON.stringify(stale) ||
      stale.findings.some(f => f.code.startsWith('ETA_EARTH_HOST_')) ||
      !comparison?.explanation.includes('10.3847/1538-3881/abc418') ||
      !stale.warnings.some(w => w.label === comparison.label)) {
    fail('Stale overlay altered host terms, warnings or literature comparison (hostChannels=' + hostChannels + ').');
  } else pass('Literature comparison remains advisory and host terms are unchanged (hostChannels=' + hostChannels + ').');
}

// Equation term stages: 'base' for computePlanetsBase factors, then 'advanced' from _f_atm_ret on.
{
  const STAGE_MODULES = ['atmRet', 'longterm', 'spaceWeather', 'prebioticUV', 'binary', 'radiation', 'hostChannels', 'volatileSplit'];
  let stageErrors = 0;
  for (const overlay of [null, 'pre', 'post']) {
    for (let mask = 0; mask < 1 << STAGE_MODULES.length; mask += 7) {
      const api = loadCalculator();
      api.setOverlay(overlay);
      STAGE_MODULES.forEach((key, i) => { if (mask & (1 << i)) api.setModule(key, true); });
      const terms = api.terms();
      const firstAdvanced = terms.findIndex(t => t.stage === 'advanced');
      const ordered = terms.every((t, i) => t.stage === (firstAdvanced === -1 || i < firstAdvanced ? 'base' : 'advanced'));
      const startsAtAtm = firstAdvanced === -1 || terms[firstAdvanced].key.startsWith('_f_');
      const baseProduct = terms.filter(t => t.stage === 'base').reduce((p, t) => p * t.value, 1);
      const baseN = api.baseCount();
      const baseMatches = Math.abs(baseProduct - baseN) <= 1e-12 * Math.max(1, Math.abs(baseN));
      if (!ordered || !startsAtAtm || !baseMatches || terms.some(t => t.stage !== 'base' && t.stage !== 'advanced')) stageErrors += 1;
    }
  }
  if (stageErrors) fail(`${stageErrors} module states have misordered stages or a base-stage product different from computePlanetsBase.`);
  else pass('Equation terms carry stage base/advanced in order; base-stage product equals computePlanetsBase in all sampled module states.');
}

if (failures) {
  process.stderr.write(`\n${failures} factor-overlap check(s) failed.\n`);
  process.exit(1);
}
process.stdout.write('\nAll factor-overlap checks passed.\n');
