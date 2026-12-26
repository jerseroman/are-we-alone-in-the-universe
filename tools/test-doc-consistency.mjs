#!/usr/bin/env node
// Keeps the method documents and visible explanations aligned with the code for the
// published model and charts: the exceedance step tolerance, the radial GHZ default
// boundaries, and the distinction between literature comparison and active calculation.
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
let failures = 0;
const fail = message => { failures += 1; process.stderr.write(`FAIL: ${message}\n`); };
const pass = message => process.stdout.write(`PASS: ${message}\n`);

// Check local navigation without relying on a network or on GitHub redirects.
{
  const version = JSON.parse(read('package.json')).version;
  const notes = 'docs/releases/RELEASE_NOTES_v' + version + '.md';
  const citation = /^doi: "([^"]+)"$/m.exec(read('CITATION.cff'))?.[1];
  const home = read('README.md');
  if (!home.includes('](' + notes + ')')) fail('README must link to the current release notes.');
  if (citation && !home.includes('https://doi.org/' + citation + ')')) fail('README and citation DOI differ.');
  const pages = ['README.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'REPRODUCIBILITY.md',
    ...fs.readdirSync(path.join(root, 'docs'), {recursive: true}).filter(f => f.endsWith('.md')).map(f => 'docs/' + f),
    'paper/methods-222/README.md', 'paper/methods-' + version.replaceAll('.', '') + '/README.md'];
  let count = 0;
  for (const page of pages) {
    // Code examples include notation such as [Fe/H](R), not Markdown links.
    const prose = read(page).replace(/```[\s\S]*?```|`[^`\n]*`/g, '');
    for (const [, ref] of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(?:[a-z]+:|#)/i.test(ref)) continue;
      const file = path.resolve(root, path.dirname(page), ref.split(/[?#]/)[0]);
      if (!fs.existsSync(file)) fail(`${page}: missing local link ${ref}`);
      count++;
    }
  }
  if (!failures) pass(`${count} local documentation links and release metadata checked.`);
}

const charts = read('src/charts.js');
const core = read('src/calculator-core.js');
const registry = read('src/scientific-parameters.js');
const html = read('index.html');
const mcDoc = read('docs/MONTE_CARLO_METHOD.md');
const distanceDoc = read('docs/DISTANCE_MODEL_METHOD.md');
const paramDoc = read('docs/PARAMETER_REGISTRY.md');

// Exceedance step tolerance: code constant, document and caption.
{
  const tol = Number((/const EXCEEDANCE_STEP_TOLERANCE_PP = ([\d.]+);/.exec(charts) || [])[1]);
  const docMentions = new RegExp(`below ${tol} percentage points[\\s\\S]*more than ${tol} percentage points above`).test(mcDoc);
  const captionUsesConstant = /drawn within '\s*\+ EXCEEDANCE_STEP_TOLERANCE_PP \+ ' percentage points/.test(charts);
  if (tol > 0 && docMentions && captionUsesConstant && /P_hat\(N >= t\)/.test(mcDoc)) {
    pass(`Exceedance step tolerance ${tol} pp matches docs/MONTE_CARLO_METHOD.md and the caption uses the constant.`);
  } else {
    fail(`Exceedance tolerance: code ${tol}, doc mentions ${docMentions}, caption uses constant ${captionUsesConstant}.`);
  }
  const sections = ['Empirical sample property', 'Display choices', 'Model assumptions'];
  const missing = sections.filter(s => !mcDoc.includes(`**${s}.**`));
  if (missing.length) fail(`docs/MONTE_CARLO_METHOD.md exceedance section lacks: ${missing.join(', ')}.`);
  else pass('Exceedance section separates the empirical sample property, display choices and model assumptions.');
}

// The HTML supplies the defaults. An edited blank must not restore a hidden default.
{
  const inner = Number((/id="adv_ghz_inner"[^>]*value="([\d.]+)"/.exec(html) || [])[1]);
  const outer = Number((/id="adv_ghz_outer"[^>]*value="([\d.]+)"/.exec(html) || [])[1]);
  const fields = { adv_ghz_inner: { value: String(inner) }, adv_ghz_outer: { value: String(outer) } };
  const ctx = vm.createContext({ console, document: { getElementById: id => fields[id] || null } });
  vm.runInContext(core, ctx);
  const geometry = ctx.getRadialDistanceGeometry();
  const rejectsBlank = Object.values(fields).every(field => {
    const saved = field.value;
    field.value = '';
    const rejected = !!ctx.getGalacticDensityConfigurationError() && !ctx.computeRadialGHZDetails().valid &&
      ctx.buildRadialGHZDensityProfile() === null;
    field.value = saved;
    return rejected;
  });
  const docOk = new RegExp(`default inner and outer boundaries are ${inner} and ${outer} kpc`).test(distanceDoc);
  if (inner === 7 && outer === 9 && geometry.innerKpc === inner && geometry.outerKpc === outer && rejectsBlank && docOk) {
    pass(`Radial GHZ defaults ${inner}–${outer} kpc agree across index.html, calculator-core.js and docs/DISTANCE_MODEL_METHOD.md. Empty fields are rejected.`);
  } else {
    fail(`Radial GHZ: html ${inner}–${outer}, geometry ${geometry.innerKpc}–${geometry.outerKpc}, blank rejected ${rejectsBlank}, doc ${docOk}.`);
  }
}

// Radial distance and the GHZ annulus. With the radial GHZ module on, the star count and the
// density normalization share the annulus integral, so the near-solar intensity and nearest
// distance barely move between annuli; with a fixed count the narrower annulus concentrates the
// candidates. The document must describe both cases.
{
  const require = createRequire(import.meta.url);
  const { SCIENTIFIC_PARAMETER_REGISTRY: R } = require(path.join(root, 'src', 'scientific-parameters.js'));
  const evaluate = (inner, outer, moduleOn) => {
    const els = new Map();
    const ensure = (id, v = '') => { if (!els.has(id)) els.set(id, { value: String(v), checked: false, style: {} }); return els.get(id); };
    // The documented worked example is the full Kepler/Gaia preset, not the registry central values.
    for (const k of R.parameterOrder) {
      const p = R.parameters[k];
      ensure(k, R.presets.kepler.values[k] ?? 1);
      ensure(`${k}_min`, p.min);
      ensure(`${k}_max`, p.max);
    }
    for (const m of html.matchAll(/<input\b[^>]*>/g)) {
      const id = /\bid="(adv_[^"]+)"/.exec(m[0]);
      const v = /\bvalue="([^"]*)"/.exec(m[0]);
      if (id && v) ensure(id[1], v[1]);
    }
    ensure('adv_ghz_inner').value = String(inner);
    ensure('adv_ghz_outer').value = String(outer);
    const ctx = vm.createContext({ console, document: { getElementById: id => els.get(id) || null }, setTimeout: f => f() });
    vm.runInContext(`${core}\n;globalThis.__R = (() => {
      if (${moduleOn}) { ADV.modules.radialGHZ.enabled = true; ADV.enabled = true; }
      const N = computePlanetsAdvanced(applyAdvancedModules(getInputs()));
      const profile = buildRadialGHZDensityProfile();
      return { N, intensity: N * profile.localWeight / profile.totalWeight, distance: expectedRadialNearestDistanceLy(N) };
    })();`, ctx, { filename: 'src/calculator-core.js' });
    return ctx.__R;
  };
  const onWide = evaluate(4, 13, true), onNarrow = evaluate(7, 9, true);
  const offWide = evaluate(4, 13, false), offNarrow = evaluate(7, 9, false);
  const [wide, narrow, onA, onB] = [offWide, offNarrow, onWide, onNarrow].map(r => Math.round(r.distance));
  if (Math.abs(offWide.N - 235758.6) < 1e-6 && onA === onB &&
      distanceDoc.includes(`about ${wide} to ${narrow} light-years for the full preset`) &&
      distanceDoc.includes(`about ${onA} light-years in both cases`)) {
    pass(`Full Kepler/Gaia projected examples: ${wide} to ${narrow} ly (fixed); ${onA} and ${onB} ly (radial).`);
  } else fail(`Projected Kepler/Gaia examples disagree with the document: N=${offWide.N}, distances=${[wide,narrow,onA,onB]}.`);
  const onIntensity = onNarrow.intensity / onWide.intensity, onDistance = onNarrow.distance / onWide.distance;
  const offIntensity = offNarrow.intensity / offWide.intensity, offDistance = offNarrow.distance / offWide.distance;
  if (Math.abs(onIntensity - 1) < 0.03 && Math.abs(onDistance - 1) < 0.03 && onNarrow.N < onWide.N) {
    pass(`Radial GHZ module on: 4–13 → 7–9 kpc lowers the count ${(onWide.N / onNarrow.N).toFixed(2)}× but changes the near-solar intensity ×${onIntensity.toFixed(3)} and the nearest distance ×${onDistance.toFixed(3)} (annulus integral cancels).`);
  } else {
    fail(`Radial GHZ module on: intensity ×${onIntensity}, distance ×${onDistance}, counts ${onWide.N} -> ${onNarrow.N}.`);
  }
  if (offNarrow.N === offWide.N && offIntensity > 3 && offDistance < 0.6) {
    pass(`Fixed count (module off): the same count in the 7–9 kpc annulus raises the near-solar intensity ×${offIntensity.toFixed(2)} and scales the nearest distance ×${offDistance.toFixed(3)}.`);
  } else {
    fail(`Fixed count: counts ${offWide.N} -> ${offNarrow.N}, intensity ×${offIntensity}, distance ×${offDistance}.`);
  }
  const docBoth = /\*\*Fixed candidate count\*\*/.test(distanceDoc) && /\*\*Radial GHZ module on\*\*/.test(distanceDoc) &&
    /`W` cancels/.test(distanceDoc) && !/concentrates the same number of candidates around the solar-neighbourhood radius, radial nearest-neighbour distances are shorter/.test(distanceDoc);
  if (docBoth) pass('docs/DISTANCE_MODEL_METHOD.md describes the fixed-count and radial-module cases separately.');
  else fail('docs/DISTANCE_MODEL_METHOD.md does not describe both radial-distance cases (or keeps the unconditional "distances are shorter" claim).');
}

// Kepler/Gaia preset: the stated factorized occurrence is the four-factor product of the preset
// values (including a size cut; different host and size definitions still matter), the comparison is framed
// as a consistency check rather than a validation, and η⊕ is not called an observed rate.
{
  const require = createRequire(import.meta.url);
  const { SCIENTIFIC_PARAMETER_REGISTRY: R } = require(path.join(root, 'src', 'scientific-parameters.js'));
  const v = R.presets.kepler.values;
  const product = v.N_p_star * v.f_composition * v.f_orbit * v.f_size;
  const sources = [['scientific-parameters.js', registry], ['calculator-core.js', core], ['index.html', html]];
  const problems = [];
  sources.forEach(([name, text]) => {
    const m = /N_p × f_rocky × f_HZ × f_size gives about ([\d.]+) planets per star/.exec(text);
    if (!m) problems.push(`${name}: four-factor statement missing`);
    else if (Number(m[1]) !== Number(product.toPrecision(2))) problems.push(`${name}: states ${m[1]}, preset product is ${product}`);
    if (!/Model-versus-literature consistency check, not a validation/.test(text)) problems.push(`${name}: not framed as a consistency check`);
    if (/about 0\.08 planets per star|observed occurrence rate|observed η⊕/.test(text)) problems.push(`${name}: stale three-factor or "observed" wording`);
  });
  if (Math.abs(product - 0.0462) > 1e-12) problems.push(`preset product ${product} is not 1.6 × 0.25 × 0.21 × 0.55 = 0.0462`);
  if (problems.length) fail(`Kepler/Gaia occurrence wording: ${problems.join('; ')}.`);
  else pass(`Kepler/Gaia preset text states the four-factor product ${product.toFixed(4)} ≈ ${product.toPrecision(2)} planets per star in all ${sources.length} sources, framed as a consistency check, with no "observed" wording.`);
}

// Literature values can be cited for comparison without supplying a calculation mode.
{
  const require = createRequire(import.meta.url);
  const { SCIENTIFIC_OBSERVATIONAL_PRIORS: priors } = require(path.join(root, 'src', 'scientific-parameters.js'));
  const documented = /factorized/i.test(paramDoc) && /Bryson/i.test(paramDoc) &&
    /Radius-Valley/i.test(paramDoc) && !paramDoc.includes('absorbed_terms');
  const factorizedOnly = priors.pre && priors.post && !Object.hasOwn(priors, 'bryson_eta_direct');
  const directActionRemoved = !/id="bayes-eta"/.test(html);
  if (documented && factorizedOnly && directActionRemoved) {
    pass('Registry and docs retain the factorized overlays and literature comparison without a direct occurrence action.');
  } else {
    fail('Occurrence consistency: docs ' + documented + ', factorized priors ' + factorizedOnly + ', action removed ' + directActionRemoved + '.');
  }
}

if (failures) {
  process.stderr.write(`\n${failures} documentation-consistency check(s) failed.\n`);
  process.exit(1);
}
process.stdout.write('\nAll documentation-consistency checks passed.\n');
