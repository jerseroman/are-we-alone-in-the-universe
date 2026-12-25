#!/usr/bin/env node
// Displayed-equation consistency regression.
//
// Randomized over research-filter subsets, multiplier modules and astronomy overlay states, the
// product of the terms shown in the Active Research Equation (getActiveEquationTerms) must
// equal the N that computePlanetsAdvanced() actually returns. A mismatch means the equation
// shows a term the calculation does not use, or hides one it does.
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const { SCIENTIFIC_PARAMETER_REGISTRY } = require(path.join(root, 'src', 'scientific-parameters.js'));

const TRIALS = Number(process.env.EQUATION_CONSISTENCY_TRIALS || 4000);
const MULTIPLIER_MODULES = [
  'hostChannels', 'atmRet', 'volatileSplit', 'longterm', 'spinObliquity', 'radiusValley',
  'radialGHZ', 'spaceWeather', 'prebioticUV', 'binary', 'radiation'
];

let failures = 0;
const fail = message => { failures += 1; process.stderr.write(`FAIL: ${message}\n`); };
const pass = message => process.stdout.write(`PASS: ${message}\n`);

function readAdvancedDefaults() {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const defaults = {};
  for (const match of html.matchAll(/<input\b[^>]*>/g)) {
    const id = /\bid="(adv_[^"]+)"/.exec(match[0]);
    const value = /\bvalue="([^"]*)"/.exec(match[0]);
    if (id && value) defaults[id[1]] = value[1];
  }
  return defaults;
}

const coreSource = fs.readFileSync(path.join(root, 'src', 'calculator-core.js'), 'utf8');
const advancedDefaults = readAdvancedDefaults();

function loadCalculator() {
  const elements = new Map();
  const ensure = (id, value = '') => {
    if (!elements.has(id)) elements.set(id, { value: String(value), checked: false, style: {} });
    return elements.get(id);
  };
  for (const key of SCIENTIFIC_PARAMETER_REGISTRY.parameterOrder) {
    const parameter = SCIENTIFIC_PARAMETER_REGISTRY.parameters[key];
    ensure(key, parameter.central);
    ensure(`${key}_min`, parameter.min);
    ensure(`${key}_max`, parameter.max);
  }
  for (const [id, value] of Object.entries(advancedDefaults)) ensure(id, value);

  const context = vm.createContext({
    console,
    document: { getElementById: id => elements.get(id) || null },
    setTimeout(fn) { fn(); return 1; }
  });
  vm.runInContext(
    `${coreSource}\n;globalThis.__EQ__ = {
      evaluate(legacyInputs = {}) {
        const inputs = Object.assign(getInputs(), legacyInputs);
        const full = applyAdvancedModules(inputs);
        return {
          occurrenceMode: getActiveOccurrenceMode(),
          occurrence: resolveOccurrenceTerm(full),
          terms: getActiveEquationTerms(full),
          base: computePlanetsBase(full),
          N: computePlanetsAdvanced(full),
          layers: getEquationLayerBreakdown(full),
          classes: getActiveEquationTerms(full).map(term => getTermEvidenceClass(term, full))
        };
      },
      setValue(id, value) {
        const el = document.getElementById(id);
        if (el) el.value = String(value);
      },
      filterIds: () => RESEARCH_FILTER_DEFINITIONS.map(d => d.id),
      setFilter: (id, on) => setResearchFilterEnabled(id, on),
      setModule(key, on) {
        ADV.modules[key].enabled = !!on;
        ADV.enabled = Object.values(ADV.modules).some(module => module.enabled);
      },
      setOverlay(mode) { astronomyOverrideMode = mode; },
      evidenceClasses: () => ({ ...TERM_EVIDENCE_CLASS }),
      contentLayers: () => ({ ...TERM_CONTENT_LAYER }),
      // Replace the active terms with a fixed list to exercise the layer breakdown directly.
      breakdownOf(fixedTerms) {
        const original = getActiveEquationTerms;
        getActiveEquationTerms = () => fixedTerms.map(term => ({ stage: 'base', latex: term.key, overlapKey: null, ...term }));
        try {
          const full = applyAdvancedModules(getInputs());
          return getEquationLayerBreakdown(full);
        } finally {
          getActiveEquationTerms = original;
        }
      }
    };`,
    context,
    { filename: 'src/calculator-core.js' }
  );
  return context.__EQ__;
}

let seed = 20260927;
const random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};

let mismatches = 0;
let firstMismatch = null;
let perStarLabelErrors = 0;
let stageMismatches = 0;
let firstStageMismatch = null;

for (let trial = 0; trial < TRIALS; trial++) {
  const api = loadCalculator();
  const config = { off: [], modules: [], overlay: null };
  for (const id of api.filterIds()) {
    const on = random() < 0.6;
    api.setFilter(id, on);
    if (!on) config.off.push(id);
  }
  for (const key of MULTIPLIER_MODULES) {
    if (random() < 0.3) {
      api.setModule(key, true);
      config.modules.push(key);
    }
  }
  config.overlay = [null, 'pre', 'post'][Math.floor(random() * 3)];
  api.setOverlay(config.overlay);

  const { terms, base, N } = api.evaluate();
  const shown = terms.reduce((product, term) => product * term.value, 1);
  const relErr = Math.abs(shown - N) / Math.max(Math.abs(N), 1e-300);

  // The calculation console separately renders the base and advanced stages using these
  // same terms. Both stage products must match their corresponding computed values.
  const validStages = terms.every(term => term.stage === 'base' || term.stage === 'advanced');
  const shownBase = terms.filter(term => term.stage === 'base')
    .reduce((product, term) => product * term.value, 1);
  const shownAdvanced = terms.filter(term => term.stage === 'advanced')
    .reduce((product, term) => product * term.value, 1);
  const baseRelErr = Math.abs(shownBase - base) / Math.max(Math.abs(base), 1e-300);
  const finalRelErr = Math.abs(shownBase * shownAdvanced - N) / Math.max(Math.abs(N), 1e-300);
  if (!validStages || !(baseRelErr <= 1e-12) || !(finalRelErr <= 1e-12)) {
    stageMismatches += 1;
    if (!firstStageMismatch) {
      firstStageMismatch = { config, validStages, shownBase, base, shownAdvanced, N };
    }
  }

  if (!(relErr <= 1e-12) || terms.some(term => !Number.isFinite(term.value))) {
    mismatches += 1;
    if (!firstMismatch) firstMismatch = { config, shown, N, terms: terms.map(t => `${t.key}=${t.value}`) };
  }

  const hasStarCount = terms.some(term => term.key === 'N_GHZ');
  const starCountActive = !config.off.includes('N_GHZ') || config.modules.includes('radialGHZ');
  if (hasStarCount !== starCountActive) perStarLabelErrors += 1;
}

// Value-randomized states: probabilities exactly 0 or 1 or random, planets per star and
// host-channel HZ weights above 1, log-uniform star counts. The layer breakdown must rebuild
// the active product exactly, report no orders of magnitude for zero factors, and keep every
// cumulative value after a zero term at exactly 0.
const PROBABILITY_IDS = SCIENTIFIC_PARAMETER_REGISTRY.parameterOrder.filter(id => id !== 'N_GHZ' && id !== 'N_p_star');
const ADV_PROBABILITY_IDS = Object.keys(advancedDefaults).filter(id =>
  /^adv_(f_|w_[GKM]_(act|lock)$|P_rocky$)/.test(id) && !/_(min|max)$/.test(id));
const ADV_WEIGHT_IDS = ['adv_w_G_hz', 'adv_w_K_hz', 'adv_w_M_hz'];
const randomProbability = () => {
  const r = random();
  if (r < 0.08) return 0;
  if (r < 0.16) return 1;
  return random();
};

let layerMismatches = 0;
let firstLayerMismatch = null;
let zeroStates = 0;
let aboveOneStates = 0;

for (let trial = 0; trial < TRIALS; trial++) {
  const api = loadCalculator();
  for (const id of api.filterIds()) api.setFilter(id, random() < 0.7);
  const modules = MULTIPLIER_MODULES.filter(() => random() < 0.3);
  modules.forEach(key => api.setModule(key, true));
  api.setOverlay([null, 'pre', 'post'][Math.floor(random() * 3)]);

  PROBABILITY_IDS.forEach(id => api.setValue(id, randomProbability()));
  ADV_PROBABILITY_IDS.forEach(id => api.setValue(id, randomProbability()));
  ADV_WEIGHT_IDS.forEach(id => api.setValue(id, random() < 0.1 ? 0 : 2 * random()));
  api.setValue('N_p_star', random() < 0.08 ? 0 : 3 * random());
  api.setValue('N_GHZ', Math.pow(10, 8 + 3 * random()));

  const { terms, N, layers, classes } = api.evaluate();
  const shown = terms.reduce((product, term) => product * term.value, 1);
  if (terms.some(term => term.value === 0)) zeroStates += 1;
  if (terms.some(term => term.key !== 'N_GHZ' && term.value > 1)) aboveOneStates += 1;

  const problems = [];
  const close = (a, b) => (a === 0 || b === 0) ? a === b : Math.abs(a - b) / Math.abs(b) <= 1e-12;
  if (!close(shown, N)) problems.push(`equation product ${shown} vs N ${N}`);
  if (!close(layers.product, N)) problems.push(`layer product ${layers.product} vs N ${N}`);

  const layerTermCount = layers.layers.reduce((n, layer) => n + layer.terms.length, 0);
  if (layerTermCount !== terms.length) problems.push(`layers hold ${layerTermCount} of ${terms.length} terms`);

  let running = 1;
  let zeroSeen = false;
  layers.layers.forEach(layer => {
    const factor = layer.terms.reduce((product, term) => product * term.value, 1);
    running *= factor;
    if (!close(layer.factor, factor)) problems.push(`${layer.id} factor`);
    if (!close(layer.cumulative, running)) problems.push(`${layer.id} cumulative`);
    if (factor === 0) {
      zeroSeen = true;
      if (layer.orders !== null) problems.push(`${layer.id} reports orders for a zero factor`);
    } else if (!Number.isFinite(layer.orders)) problems.push(`${layer.id} orders not finite`);
    if (zeroSeen && (layer.cumulative !== 0 || layer.cumulativeOrders !== null)) problems.push(`${layer.id} cumulative after zero is not exactly 0`);
    if (!zeroSeen && !Number.isFinite(layer.cumulativeOrders)) problems.push(`${layer.id} cumulative orders not finite`);
  });

  const expectedHypothetical = terms.reduce((product, term, k) =>
    (classes[k] === 'MS' || classes[k] === 'MP') ? product : product * term.value, 1);
  const expectedNeutralized = terms.filter((term, k) => classes[k] === 'MS' || classes[k] === 'MP').map(term => term.key);
  if (!close(layers.hypotheticalWithoutMsMp.value, expectedHypothetical)) problems.push('hypothetical MS/MP=1 value');
  if (JSON.stringify(layers.hypotheticalWithoutMsMp.neutralizedTerms) !== JSON.stringify(expectedNeutralized)) problems.push('hypothetical neutralized term list');

  if (problems.length) {
    layerMismatches += 1;
    if (!firstLayerMismatch) firstLayerMismatch = { problems, modules, terms: terms.map(t => `${t.key}=${t.value}`) };
  }
}

if (layerMismatches) {
  fail(`${layerMismatches}/${TRIALS} value-randomized states break the layer breakdown. First: ${JSON.stringify(firstLayerMismatch)}`);
} else if (zeroStates < 50 || aboveOneStates < 50) {
  fail(`Value randomization did not exercise enough zero (${zeroStates}) or above-one (${aboveOneStates}) terms.`);
} else {
  pass(`Layer breakdown rebuilds the active product in all ${TRIALS} value-randomized states (${zeroStates} with a zero term, ${aboveOneStates} with a factor above 1); zero factors report no log10 and zero every later cumulative value.`);
}

if (mismatches) {
  fail(`${mismatches}/${TRIALS} random states show an equation whose product differs from the computed N. First: ${JSON.stringify(firstMismatch)}`);
} else {
  pass(`Displayed equation product equals computed N in all ${TRIALS} random filter/module/overlay states.`);
}

if (stageMismatches) {
  fail(`${stageMismatches}/${TRIALS} random states have inconsistent console equation stages. First: ${JSON.stringify(firstStageMismatch)}`);
} else {
  pass(`Base and advanced equation-stage products match computed values in all ${TRIALS} random states.`);
}

if (perStarLabelErrors) fail(`${perStarLabelErrors} states mislabel whether the equation contains the N_GHZ star count.`);
else pass('Equation contains the N_GHZ star count exactly when the calculation uses one (per-star yield otherwise).');

// Legacy overlay and input fields must not substitute a direct occurrence, absorb size,
// or suppress the active Radius-Valley replacement in the displayed or numerical model.
for (const radiusValley of [false, true]) {
  const api = loadCalculator();
  const values = { N_p_star: 1.6, f_composition: 0.25, f_orbit: 0.21, f_size: 0.55 };
  for (const id of api.filterIds()) api.setFilter(id, Object.hasOwn(values, id));
  for (const [id, value] of Object.entries(values)) api.setValue(id, value);
  api.setValue('adv_P_rocky', 0.12);
  api.setModule('radiusValley', radiusValley);
  const expectedTerms = radiusValley ? { N_p_star: 1.6, f_composition: 0.12, f_orbit: 0.21 } : values;
  const expectedOccurrence = 1.6 * expectedTerms.f_composition * 0.21;
  const expectedN = expectedOccurrence * (radiusValley ? 1 : 0.55);
  const stale = { _occurrence_mode: 'eta_earth_direct', _eta_earth_bryson: 0.91 };
  for (const overlay of [null, 'bryson_eta_direct']) {
    api.setOverlay(overlay);
    for (const input of [{}, stale]) {
      const { occurrenceMode, occurrence, terms, base, N, layers } = api.evaluate(input);
      const matches = terms.length === Object.keys(expectedTerms).length &&
        terms.every(term => term.value === expectedTerms[term.key]) &&
        Object.keys(expectedTerms).every(key => terms.some(term => term.key === key));
      if (occurrenceMode !== 'factorized' || !matches ||
          !(Math.abs(occurrence - expectedOccurrence) < 1e-12) ||
          ![base, N, layers.product].every(x => Math.abs(x - expectedN) < 1e-12)) {
        fail('Factorized occurrence changed: ' + JSON.stringify({ radiusValley, overlay, input, occurrenceMode, occurrence, N, expectedN, terms }));
      }
    }
  }
  if (!failures) pass('Legacy occurrence fields ignored with ' + (radiusValley ? 'Radius-Valley' : 'separate size and rocky factors') + '.');
}

// The evidence classes used for the breakdown must match the calibration badges on the cards.
{
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const classes = loadCalculator().evidenceClasses();
  let checked = 0;
  const mismatched = [];
  for (const match of html.matchAll(/<div\b[^>]*\bid="card-([A-Za-z_0-9]+)"/g)) {
    const key = match[1];
    if (!(key in classes)) continue;
    const next = html.indexOf('<div class="input-card', match.index + 1);
    const card = html.slice(match.index, next === -1 ? html.length : next);
    const badge = /\bcalibration-badge\b[^>]*>(LC|LI|MS|MP)</.exec(card);
    if (!badge) continue;
    checked += 1;
    if (badge[1] !== classes[key]) mismatched.push(`${key}: code ${classes[key]} vs card ${badge[1]}`);
  }
  if (mismatched.length || checked < 10) fail(`Evidence classes out of sync with card badges (${checked} checked): ${mismatched.join('; ')}`);
  else pass(`Evidence classes match the calibration badges on ${checked} base-parameter cards.`);
}

// Every term getActiveEquationTerms can emit must have a content layer and an evidence
// class, so a new factor cannot silently inherit a scientific label.
{
  const api = loadCalculator();
  const layers = api.contentLayers();
  const classes = api.evidenceClasses();
  const start = coreSource.indexOf('function getActiveEquationTerms(full)');
  const end = coreSource.indexOf('\n}\n', start);
  const body = coreSource.slice(start, end);
  const emitted = [...new Set([...body.matchAll(/push\('([A-Za-z_0-9]+)'/g)].map(m => m[1]))];
  const missingLayer = emitted.filter(key => !(key in layers));
  const missingClass = emitted.filter(key => !(key in classes));
  if (emitted.length < 20) fail(`Only ${emitted.length} term keys found in getActiveEquationTerms; the source scan is broken.`);
  else if (missingLayer.length || missingClass.length) {
    fail(`Terms without a content layer: ${missingLayer.join(', ') || 'none'}; without an evidence class: ${missingClass.join(', ') || 'none'}.`);
  } else {
    pass(`All ${emitted.length} term keys emitted by getActiveEquationTerms have a content layer and an evidence class.`);
  }
  const staleLayer = Object.keys(layers).filter(key => !emitted.includes(key));
  if (staleLayer.length) fail(`TERM_CONTENT_LAYER lists keys the equation never emits: ${staleLayer.join(', ')}.`);
}

// An unknown term is reported as unclassified, not filed as speculative or MP.
{
  const breakdown = loadCalculator().breakdownOf([
    { key: 'N_GHZ', value: 1e10 },
    { key: 'f_future_factor', value: 0.5 }
  ]);
  const layer = breakdown.layers.find(l => l.terms.some(t => t.key === 'f_future_factor'));
  const term = layer && layer.terms.find(t => t.key === 'f_future_factor');
  const speculative = breakdown.layers.find(l => l.id === 'speculative');
  if (layer && layer.id === 'unclassified' && term.evidenceClass === 'unclassified' &&
      breakdown.unclassifiedTerms.includes('f_future_factor') && !speculative.terms.length &&
      !breakdown.hypotheticalWithoutMsMp.neutralizedTerms.includes('f_future_factor') &&
      breakdown.product === 5e9) {
    pass('An unmapped term goes to an explicit unclassified layer with an unclassified evidence class and stays in the product.');
  } else {
    fail(`Unmapped term handling: layer=${layer && layer.id}, class=${term && term.evidenceClass}, unclassified=${JSON.stringify(breakdown.unclassifiedTerms)}, product=${breakdown.product}.`);
  }
}

// The hypothetical comparison is a difference of logs: it stays finite where the ratio of the
// two products would overflow.
{
  const breakdown = loadCalculator().breakdownOf([
    { key: 'N_GHZ', value: 1e10 },
    { key: 'f_stability', value: 1e-160 },
    { key: 'f_magnetosphere', value: 1e-160 }
  ]);
  const hyp = breakdown.hypotheticalWithoutMsMp;
  const ratio = hyp.value / breakdown.product;
  // 1e-310 is subnormal, so the computed product carries a small relative error; the delta must
  // equal the log difference of the values actually computed and sit at ~320 orders.
  const expectedDelta = Math.log10(hyp.value) - Math.log10(breakdown.product);
  if (breakdown.product > 0 && !Number.isFinite(ratio) && hyp.ordersDelta === expectedDelta && Math.abs(hyp.ordersDelta - 320) < 1e-4) {
    pass(`Hypothetical orders difference is ${hyp.ordersDelta.toFixed(3)} where the ratio of products overflows to ${ratio}.`);
  } else {
    fail(`Hypothetical orders difference ${hyp.ordersDelta} (product ${breakdown.product}, ratio ${ratio}); expected 320 without overflow.`);
  }
  const zero = loadCalculator().breakdownOf([{ key: 'N_GHZ', value: 1e10 }, { key: 'f_x', value: 0 }]);
  if (zero.hypotheticalWithoutMsMp.ordersDelta !== null) fail('Hypothetical orders difference must be null when the active product is 0.');
}

// Trailing layers without terms are reported through lastActiveLayer.
{
  const breakdown = loadCalculator().breakdownOf([{ key: 'N_GHZ', value: 1e10 }, { key: 'f_sun_type', value: 0.08 }]);
  const ids = breakdown.layers.map(l => l.id);
  if (breakdown.lastActiveLayer === ids.indexOf('host')) pass('lastActiveLayer marks where the active equation ends (host selection for the startup filters).');
  else fail(`lastActiveLayer was ${breakdown.lastActiveLayer}, expected ${ids.indexOf('host')}.`);
}

if (failures) {
  process.stderr.write(`\n${failures} equation-consistency check(s) failed.\n`);
  process.exit(1);
}
process.stdout.write('\nAll equation-consistency checks passed.\n');
