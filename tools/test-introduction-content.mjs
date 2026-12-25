#!/usr/bin/env node
// Static safeguards for the scientific meaning of the six introduction sections.
// These checks preserve qualifications and source targets; they do not establish
// empirical validity of the calculator or replace the per-star runtime tests.
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let checks = 0;
let failures = 0;
const check = (condition, message) => {
  checks++;
  if (condition) process.stdout.write(`PASS: ${message}\n`);
  else { failures++; process.stderr.write(`FAIL: ${message}\n`); }
};
const countClass = (markup, name) => [...markup.matchAll(/\bclass=["']([^"']*)["']/g)]
  .filter(match => match[1].split(/\s+/).includes(name)).length;
const visibleText = markup => String(markup)
  .replace(/<[^>]*>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const all = (text, patterns) => patterns.every(pattern => pattern.test(text));

const introMatch = /<details\b[^>]*\bclass=["'][^"']*\bintro-dropdown\b[^"']*["'][^>]*>([\s\S]*?)<\/details>/i.exec(html);
check(!!introMatch, 'The introduction remains a details disclosure.');
const intro = introMatch?.[1] || '';
const sectionStarts = [...intro.matchAll(/<div\b[^>]*\bclass=["'][^"']*\bcollapsible-section\b[^"']*["'][^>]*>/g)]
  .map(match => match.index);
const sections = sectionStarts.map((start, index) =>
  intro.slice(start, sectionStarts[index + 1] ?? intro.length));
const texts = sections.map(visibleText);
const [general = '', about = '', priors = '', mc = '', distance = '', output = ''] = texts;

check(sections.length === 6 && countClass(intro, 'read-more-btn') === 6 &&
  countClass(intro, 'collapsible-preview') === 6 && countClass(intro, 'collapsible-body') === 6,
'All six Read more sections retain their preview, body and toggle button.');
check(sections.every(section => countClass(section, 'collapsible-preview') === 1 &&
  countClass(section, 'collapsible-body') === 1 && countClass(section, 'read-more-btn') === 1 &&
  /onclick=["']toggleSection\(this\)["']/.test(section) && /Read more\s*↓/.test(section)),
'Every individual section keeps its existing expansion control and initial label.');
for (const heading of ['About the Calculator', 'Observational Priors and Research Filters',
  'Stochastic Approach (Monte Carlo)', 'Distance Estimation', 'Output Data']) {
  check(visibleText(intro).includes(heading), `The ${heading} section remains discoverable.`);
}

const references = new Map([...intro.matchAll(/<li\b[^>]*\bid=["']intro-ref-(\d+)["'][^>]*>([\s\S]*?)<\/li>/g)]
  .map(match => [Number(match[1]), match[2]]));
const referenceIds = [...intro.matchAll(/\bid=["']intro-ref-(\d+)["']/g)].map(match => Number(match[1]));
const citationIds = [...intro.matchAll(/\bhref=["']#intro-ref-(\d+)["']/g)].map(match => Number(match[1]));
check(referenceIds.length === 22 && references.size === 22 &&
  Array.from({ length: 22 }, (_, index) => index + 1).every(id => references.has(id)),
'References 1–22 remain unique and complete, including the original 19 anchors.');
check(citationIds.length > 0 && citationIds.every(id => references.has(id)) &&
  [20, 21, 22].every(id => citationIds.includes(id)),
'Every introduction citation resolves, and all three added primary studies are cited.');
for (const source of [
  { id: 20, author: /Campante/, year: /2015/, url: 'https://arxiv.org/abs/1501.06227', doi: '10.1088/0004-637X/799/2/170' },
  { id: 21, author: /Price/, year: /2020/, url: 'https://arxiv.org/abs/1906.07750', doi: '10.3847/1538-3881/ab65f1' },
  { id: 22, author: /Grimaldi/, year: /2018/, url: 'https://arxiv.org/abs/1802.09399', doi: '10.1088/1538-3873/aaac6a' }
]) {
  const reference = references.get(source.id) || '';
  check(reference.includes(`href="${source.url}"`) && reference.includes(source.doi) &&
    source.author.test(reference) && source.year.test(reference),
  `Reference ${source.id} retains the checked primary URL, DOI, author and year.`);
}
check(/130,\s*054101/.test(visibleText(references.get(22))) &&
  !/064502/.test(visibleText(references.get(22))),
'The Grimaldi reference uses the verified PASP article number 054101.');

check(all(general, [/selected stars/i, /eligible host stars/i, /complex-life/i,
  /per-star model yield/i, /rather than a Galactic population count/i]),
'The general description distinguishes dynamic model stages and per-star yields from Galactic counts.');
check(all(about, [/At startup, only/i, /Stars in GHZ/i, /Sun-like stars/i, /Old enough stars/i,
  /600 million eligible host stars/i, /not a count of planets/i]),
'The default three stellar cards are explicitly described as 600 million eligible host stars.');
check(all(about, [/neutralizes its own input/i, /replacement module may still supply/i,
  /equation identifies that source/i, /not all measured confidence limits/i]),
'Card exclusion, module replacement and the status of input ranges are qualified correctly.');

check(all(priors, [/direct literature values/i, /model priors/i, /speculative inputs/i,
  /does not by itself validate/i, /Bayesian posterior/i]),
'Evidence labels do not claim to validate every value or establish a Bayesian posterior.');
check(all(priors, [/Gaia, 2MASS or APOGEE/i, /spatial density shape/i,
  /separately assumed total/i, /3[–-]20 kpc/i, /different tracer or mass populations/i,
  /Catalogue inventories are not used/i, /VVV\/VVVX.*overview, not an applied whole-disk/i]),
'The source overview separates fitted shapes, assumed normalization, population transfer and unsupported VVV counts.');

check(all(mc, [/controls supported by the sampling engine/i, /independent input draws/i,
  /Independent draws do not establish physical independence/i]),
'Monte Carlo coverage is limited to supported sampled controls, not assumed physical independence.');
check(all(mc, [/remain fixed/i, /radial star-count normalization and geometry/i,
  /density-profile parameters/i, /host-channel and spin settings/i,
  /Profile-fit and tracer-to-population conversion uncertainty are not propagated/i]),
'Fixed radial/profile/host/spin controls and omitted profile-transfer uncertainty are stated explicitly.');
check(all(mc, [/missing sampling interval can leave a control fixed/i,
  /inconsistent bounds.*must be corrected before Monte Carlo can run/i]),
'Missing sampling intervals are distinguished from inconsistent bounds that block a run.');
check(all(mc, [/heuristic input-correlation transform/i, /not a measured covariance matrix/i,
  /all-lower and all-upper endpoint scenarios/i, /does not cover every source/i]),
'Heuristic correlations and the two-endpoint envelope do not claim complete scientific uncertainty coverage.');

check(all(general, [/non-detection is not proof/i, /can nevertheless constrain/i,
  /survey sensitivity/i, /spatial and temporal coverage/i, /assumed signal model/i]),
'Non-detections can constrain specified hypotheses without proving that no source ever existed.');
check(all(general, [/radiation already emitted continues to propagate/i,
  /source stops transmitting/i, /need not still be active/i]),
'Previously emitted radiation is not described as vanishing when a transmitter stops.');
check(all(general, [/product represents a joint fraction only/i,
  /appropriately conditional/i, /independence is assumed/i, /Related filters may overlap/i,
  /warnings.*do not supply an empirical correction/i]),
'The filter product requires conditional definitions or an independence assumption, with overlap limitations retained.');
check(all(general, [/illustrative universe-scale/i, /10²²[–-]10²⁴/,
  /not a measured census or statistical confidence interval/i,
  /does not model differences in galaxy populations/i]),
'The universe star-count range is an illustrative scale, not a measured uncertainty interval.');
check(all(general, [/Kepler-444/i, /about 11 billion years/i,
  /not evidence that those planets were habitable or inhabited/i,
  /age or location.*does not establish/i]),
'Ancient small planets and habitable-zone location are not presented as evidence of habitability or life.');

check(all(distance, [/absolute population estimate/i, /spatial Poisson assumptions/i,
  /mean conditional on at least one/i, /finite region/i]),
'Nearest-neighbour distances require an absolute population and stated finite-region Poisson conditioning.');
check(all(distance, [/current Monte Carlo q50/i, /transformed q2\.5[–-]q97\.5 count bounds/i,
  /otherwise the deterministic estimate/i, /do not include every uncertainty/i]),
'Distance bounds and the deterministic fallback describe the actual limited model basis.');
check(all(distance, [/positive sparse counts/i, /presentation choice/i,
  /per-star yield has no Galactic distance or Galactic existence probability/i,
  /absolute population normalization/i]),
'Sparse-count display policy is separated from the prohibition on Galactic distances for per-star yields.');
check(all(general, [/Poisson spatial process/i, /finite-region geometry/i,
  /mean is conditional on at least one/i, /verify the implementation under those assumptions/i]) &&
  /href=["']docs\/DISTANCE_MODEL_METHOD\.md["']/.test(intro),
'The general introduction links the conditional distance method and avoids claiming empirical validation.');

check(all(output, [/q50 median/i, /arithmetic mean/i, /q2\.5[–-]q97\.5/i,
  /only the configured sampled inputs/i, /not an observational confidence interval/i]),
'Output summaries preserve the distinction between a sampled model interval and observational uncertainty.');
check(all(output, [/scientific diagnostics separately compare spatial profiles/i,
  /heuristic radial weights/i, /excluded uncertainty sources/i, /normalization scenarios/i,
  /do not automatically widen the Monte Carlo interval/i, /JSON exports.*source provenance/i]),
'New diagnostics and JSON provenance are described without claiming that they widen Monte Carlo uncertainty.');
check(all(output, [/running-mean stability checks/i, /model-relative sensitivity/i,
  /do not prove convergence of every statistic/i, /physical causes in nature/i]),
'Stability and sensitivity summaries are not portrayed as full convergence or causal proof.');

process.stdout.write(`\n${checks - failures}/${checks} introduction-content checks passed.\n`);
if (failures) process.exitCode = 1;
