// Verify the published supplement without launching the calculator or fetching citations.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const version = JSON.parse(read('package.json')).version;
const dir = 'paper/methods-' + version.replaceAll('.', '') + '/';
const paper = dir + 'Paper-v' + version;
const html = read(paper + '.html');
const md = read(paper + '.md');
const json = read(dir + 'examples.json');
const { fingerprints, runs, experiment, bioelementChecks } = JSON.parse(json);

assert.ok(read('index.html').includes('href="' + paper + '.html"'));
assert.equal(JSON.parse(read('.zenodo.json')).version, version);
assert.ok(read('CITATION.cff').split(/\r?\n/).includes('version: "' + version + '"'));
assert.ok(html.includes('Calculator v' + version + ' | Methods</title>'));
assert.ok(html.includes('download="v' + version + '-example-results.json"'));
assert.ok(html.includes('calculator v' + version + '. It is not a calculator settings snapshot.'));
assert.ok(html.includes('/     v' + version + ' '), 'Print footer must identify the same release');
assert.ok(md.includes('version **v' + version + '**'));
assert.ok(html.includes('href="../../index.html"'));
const data = html.match(/href="data:application\/json;base64,([^"]+)"/);
assert.equal(Buffer.from(data[1], 'base64').toString('utf8'), json, 'Embedded numerical supplement differs');
assert.doesNotMatch(html + md, /\{\{|[\u00b7\u2022\u22c5\u2010-\u2015\u2212]/);
const hero = html.match(/<section class="hero">([\s\S]*?)<\/section>/)[1];
assert.doesNotMatch(hero.replace(/<[^>]+>/g,''), /\d|minutes? read|independent researcher/i);
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
const targets = new Set(ids);
assert.equal(ids.length, targets.size, 'Repeated article anchor');
for (const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(targets.has(id), 'Missing: ' + id);

for (const [file, digest] of Object.entries(fingerprints)) {
  assert.match(file, /^(index\.html|src\/[a-z\d-]+\.(js|css))$/);
  assert.equal(createHash('sha256').update(read(file)).digest('hex'), digest, 'Recheck the paper after changes to ' + file);
}
assert.equal(Object.keys(runs).length, 6);
assert.match(md, /Chemical enrichment, planetary bioavailability and the risk of double counting/);
assert.match(md, /235,758\.6 × 0\.15 = 35,363\.79/);
for (const run of Object.values(runs)) assert.ok(!Object.hasOwn(run.terms, 'f_CHNOPS'));
for (const [name, q] of Object.entries({kepler:0.15, consensus:0.10, optimist:0.50, pessimist:0.05})) {
  const c = bioelementChecks[name];
  assert.equal(c.without, runs[name].deterministic);
  assert.equal(c.factor, q);
  assert.equal(c.rockyWarning, true);
  assert.equal(c.restored, c.without);
  assert.ok(Math.abs(c.withCard / c.without - q) < 1e-12);
}
assert.ok(Math.abs(bioelementChecks.kepler.without - 235758.6) < 1e-8);
assert.ok(Math.abs(bioelementChecks.kepler.withCard - 35363.79) < 1e-8);
assert.equal(experiment.groups.length, 4);
for (const group of experiment.groups) {
  assert.equal(group.trials.length, 8);
  assert.equal(new Set(group.trials.map(t => t.seed)).size, 8);
  const average = group.trials.reduce((sum,t) => sum + t.mean, 0) / group.trials.length;
  assert.equal(average, group.statistics.mean.centre);
}
process.stdout.write('PASS: article, navigation, embedded data, source fingerprints, reference runs, matched bioelement scenarios and replicate structure.\n');
