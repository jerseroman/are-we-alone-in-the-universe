// Verify the published supplement without launching the calculator or fetching citations.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const dir = 'paper/methods-222/';
const html = read(dir + 'Paper-v2.22.html');
const md = read(dir + 'Paper-v2.22.md');
const json = read(dir + 'examples.json');
const { fingerprints, runs, experiment } = JSON.parse(json);

assert.ok(read('index.html').includes('href="' + dir + 'Paper-v2.22.html"'));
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
assert.equal(experiment.groups.length, 4);
for (const group of experiment.groups) {
  assert.equal(group.trials.length, 8);
  assert.equal(new Set(group.trials.map(t => t.seed)).size, 8);
  const average = group.trials.reduce((sum,t) => sum + t.mean, 0) / group.trials.length;
  assert.equal(average, group.statistics.mean.centre);
}
process.stdout.write('PASS: article, navigation, embedded data, source fingerprints, reference runs and replicate structure.\n');
