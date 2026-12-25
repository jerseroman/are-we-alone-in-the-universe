#!/usr/bin/env node
// Model-aware distance/existence checks. These verify units and implementation,
// not empirical calibration of the selected spatial Poisson model.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const core = fs.readFileSync(path.join(root, 'src/calculator-core.js'), 'utf8');
let failures = 0;
let checks = 0;
function check(condition, message, details) {
  checks++;
  if (condition) process.stdout.write(`PASS: ${message}\n`);
  else { failures++; process.stderr.write(`FAIL: ${message}${details === undefined ? '' : ': ' + JSON.stringify(details)}\n`); }
}
const close = (a, b, tolerance = 1e-11) => Number.isFinite(a) && Number.isFinite(b) &&
  Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));
const elements = new Map();
for (const match of html.matchAll(/<input\b[^>]*>/gi)) {
  const attrs = Object.fromEntries([...match[0].matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
  if (attrs.id) elements.set(attrs.id, { value: attrs.value ?? '',
    checked: /\schecked(?:\s|>|=)/i.test(match[0]), style: {}, dataset: {},
    getAttribute: name => attrs[name] ?? null, classList: { add() {}, remove() {}, toggle() {} } });
}
for (const match of html.matchAll(/<select\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/gi)) {
  const options = [...match[2].matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/gi)];
  const selected = options.find(m => /\bselected\b/.test(m[1])) || options[0];
  if (selected) elements.set(match[1], { value: /\bvalue="([^"]*)"/.exec(selected[1])?.[1] ?? selected[2], style: {} });
}
const context = vm.createContext({ console, document: { getElementById: id => elements.get(id) || null,
  querySelectorAll: () => [] }, setTimeout: fn => { fn(); return 1; },
  allDistanceModelsDisabled: () => ['model-radial', 'model-2d', 'model-3d-disk', 'model-3d-sphere']
    .every(id => !elements.get(id)?.checked), renderDistanceHtml: () => '' });
vm.runInContext(`${core}\n;globalThis.__distanceTest = {
  getCurrentResultSemantics, buildDistanceScenario, buildDistanceMetrics,
  buildFermiContext, buildSparseFermiContext, getDistanceScenarioModelLabel,
  updateActiveDistanceSnapshot, getActiveDistanceSnapshot,
  applicability: () => typeof getDistanceApplicability === 'function' ? getDistanceApplicability() : null,
  value: () => computePlanetsAdvanced(applyAdvancedModules(getInputs())),
  setFilters(ids) { const wanted = new Set(ids); RESEARCH_FILTER_DEFINITIONS.forEach(d => setResearchFilterEnabled(d.id, wanted.has(d.id))); },
  radial(on) { ADV.enabled = on; ADV.modules.radialGHZ.enabled = on; },
  galaxy(mode = null) { isGalaxySettingsEnabled = !!mode; galaxyScalingMode = mode || 'manual'; galaxyName = mode ? 'Custom Galaxy X' : 'Milky Way (MW)'; },
  external() { galaxyName = 'Test external'; galaxyDistances['Test external'] = 2.5e6; },
  countSource: () => getNGHZSource()
};`, context, { filename: 'src/calculator-core.js' });
const api = context.__distanceTest;
const primary = ['N_GHZ', 'f_sun_type', 'f_sun_age'];
const set = (id, value) => { elements.get(id).value = String(value); };
const models = ['model-radial', 'model-2d', 'model-3d-disk', 'model-3d-sphere'];
api.setFilters(primary);
api.radial(false);
api.galaxy();
check(api.applicability()?.applicable === true && api.value() === 600000000,
  'The startup 600-million eligible-host-star result remains an absolute population.');
const baseline = api.buildDistanceScenario(api.value());
check(baseline.kind === 'geometric' && baseline.metrics && baseline.refModel &&
  Number.isFinite(baseline.fermiDistance) && baseline.fermiDistance > 0,
  'Absolute startup population retains its finite nearest-distance scenario.');

function checkNotApplicable(label, count) {
  const applicability = api.applicability();
  const scenario = api.buildDistanceScenario(count);
  check(applicability?.applicable === false && /star|normaliz|absolute/i.test(applicability.reason || ''),
    `${label}: applicability rejects a yield without absolute stellar normalization.`, applicability);
  check(scenario.kind === 'not-applicable' && scenario.metrics === null && scenario.refModel === null &&
    scenario.fermiDistance === null && /star|normaliz|absolute/i.test(scenario.html) &&
    !/P\(at least one modelled candidate\)\s*=|5[.,]82\s*%/i.test(scenario.html),
  `${label}: no distance or Galactic existence probability is fabricated.`, scenario);
  const contextHtml = api.buildFermiContext(900, null, { mode: 'dt', count }).html;
  const sparseHtml = api.buildSparseFermiContext(count, { mode: 'dt' }).html;
  check(!/existence probability:\s*<strong>\s*[\d.,]|radio signal travelling|round-trip|Fermi-paradox tension|5[.,]82\s*%/i.test(contextHtml + sparseHtml) &&
    /star|normaliz|absolute/i.test(contextHtml + sparseHtml),
  `${label}: both Fermi helpers reject Galactic context for a per-star quantity.`);
  api.updateActiveDistanceSnapshot(scenario, 'deterministic per-star yield');
  const snapshot = api.getActiveDistanceSnapshot();
  check(snapshot.displayedDistanceValue === null &&
    /not applicable|normaliz|per.star/i.test(snapshot.activeDistanceBasis + ' ' + snapshot.displayedDistanceLabel),
  `${label}: active snapshot records non-applicability rather than a distance.`);
}

api.setFilters(['f_sun_type', 'f_sun_age']);
check(close(api.value(), 0.06) && api.getCurrentResultSemantics().galaxyScoped === false,
  'Removing only N_GHZ preserves 0.08 × 0.75 = 0.06 as a per-star output.');
checkNotApplicable('The 0.06 startup per-star output', api.value());
const directGeometry = api.buildDistanceMetrics(1e4);
check(Number.isFinite(directGeometry.model2d?.distance) && Number.isFinite(directGeometry.modelRadial?.distance),
  'Pure geometry helpers remain usable with an explicit absolute numerical count independently of UI applicability.');

api.setFilters(['N_p_star']);
set('N_p_star', 20);
check(api.value() > 1 && api.getCurrentResultSemantics().galaxyScoped === false,
  'A large per-star yield is not mistaken for an absolute count merely because it exceeds one.');
checkNotApplicable('A per-star yield above one', api.value());
api.setFilters([]);
check(api.value() === 1 && api.getCurrentResultSemantics().key === 'empty-model',
  'The algebraic empty product is one, but it does not define a per-star result.');
checkNotApplicable('The empty product', 1);

api.setFilters(primary);
set('N_p_star', 1.6);
const restored = api.buildDistanceScenario(api.value());
check(api.applicability().applicable && restored.kind === 'geometric' &&
  close(restored.fermiDistance, baseline.fermiDistance),
  'Restoring the star-count term restores the original nearest-distance result.');
api.setFilters(['N_GHZ']);
set('N_GHZ', 0.06);
const sparse = api.buildDistanceScenario(api.value());
check(api.applicability().applicable && sparse.kind === 'sparse' &&
  /P\(at least one modelled candidate\)/.test(sparse.html) && /5[.,]82/.test(sparse.html),
  'A genuine absolute expectation below one retains the legitimate Poisson existence probability.');
set('N_GHZ', 1e10);
models.forEach(id => { elements.get(id).checked = false; });
check(api.buildDistanceScenario(1e10).kind === 'no-model',
  'An absolute count with disabled geometry keeps the separate no-model explanation.');
models.forEach(id => { elements.get(id).checked = true; });
api.external();
const external = api.buildDistanceScenario(1e10);
check(external.kind === 'external' && external.fermiDistance === 2.5e6,
  'An absolute external-galaxy scenario preserves the Earth-reference distance.');
api.setFilters([]);
checkNotApplicable('An empty external-galaxy model', 20);

api.galaxy();
api.setFilters(['f_sun_type', 'f_sun_age']);
api.radial(true);
const radialCount = api.value();
check(api.getCurrentResultSemantics().galaxyScoped && api.applicability().applicable && radialCount > 1 &&
  api.buildDistanceScenario(radialCount).kind === 'geometric',
  'An enabled radial replacement supplies an absolute stellar scale even when the base N_GHZ card is excluded.');
api.radial(false);
for (const mode of ['simple', 'radial']) {
  api.galaxy(mode);
  check(api.countSource() !== 'manual_raw_N_GHZ' && !api.applicability().applicable &&
    api.buildDistanceScenario(api.value()).kind === 'not-applicable',
  `Galaxy X ${mode}: an available count source does not normalize an excluded equation term.`);
}
api.galaxy();
api.setFilters(primary);
check(api.applicability().applicable && api.buildDistanceScenario(api.value()).kind === 'geometric',
  'Returning from unavailable scenarios restores a valid absolute distance calculation.');

process.stdout.write(`\n${checks - failures}/${checks} distance-applicability checks passed.\n`);
if (failures) process.exitCode = 1;
