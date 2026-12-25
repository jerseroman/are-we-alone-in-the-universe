// Check the production lookup without a simulated time zone or network requests.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const core = readFileSync(new URL('../src/calculator-core.js', import.meta.url), 'utf8');
const start = core.indexOf('const HISTORY_DB = [');
const end = core.indexOf('function getConfigurationWarnings', start);
assert.ok(start >= 0 && end > start);
const api = vm.createContext({});
vm.runInContext(core.slice(start, end), api);

const now = 2026;
const lookup = years => api.getHistoricalContextForLookback(years, now);
const atYear = year => lookup(now - year);
const periods = [
  [20000, 'Last Glacial Maximum'],
  [30000, 'ice sheets were expanding'],
  [60000, 'Marine Isotope Stage 4'],
  [100000, 'Neanderthals'],
  [400000, 'Middle Pleistocene'],
  [510000, 'Middle Pleistocene'],
  [774000, 'Early Pleistocene']
];
for (const [years, period] of periods) {
  const result = lookup(years);
  assert.equal(result.nearestAnchor, null);
  assert.ok(result.text.includes(years.toLocaleString('en-US') + ' years ago'));
  assert.ok(result.text.includes(period), result.text);
  assert.doesNotMatch(result.text, /10000 BCE|1 million years ago/);
  assert.equal(api.getHistoricalContext(years).text, result.text);
}
assert.equal(atYear(-10050).nearestAnchor.year, -10000);
assert.equal(atYear(-10051).nearestAnchor, null);
assert.equal(lookup(990000).nearestAnchor.lookbackYears, 1e6);
assert.equal(lookup(989999).nearestAnchor, null);
assert.equal(lookup(2e9).nearestAnchor, null);
assert.match(lookup(2e9).text, /2,000,000,000 years ago/);
assert.match(lookup(26500).text, /Last Glacial Maximum/);
assert.doesNotMatch(lookup(26501).text, /Last Glacial Maximum/);
assert.match(lookup(129000).text, /Middle Pleistocene/);
assert.match(lookup(128999).text, /Late Pleistocene/);
assert.equal(lookup(-1), null);
assert.equal(lookup(NaN), null);
assert.equal(lookup(Infinity), null);

const events = [
  [-6200, /8\.2 kiloyear/],
  [-4500, /Carnac/],
  [-3200, /Skara Brae/],
  [-3100, /Uruk.*tens of thousands/],
  [-3100, /First Dynasty/],
  [600, /history's/]
];
for (const [year, pattern] of events) {
  assert.equal(atYear(year).nearestAnchor.year, year);
  assert.match(atYear(year).text, pattern);
}
assert.match(lookup(8200).text, /6200 BCE.*8\.2 kiloyear/);
assert.match(atYear(-3180).text, /Skara Brae/);
assert.match(atYear(-3200).text, /Newgrange/);
for (const year of [-8200, -5900, -5100, -3800, -3400]) {
  assert.doesNotMatch(atYear(year).text, /8\.2 kiloyear|Carnac|Uruk|Skara Brae|First Dynasty/i);
}
process.stdout.write('PASS: historical dates, supported periods, numerical lookbacks and unsupported intervals.\n');
