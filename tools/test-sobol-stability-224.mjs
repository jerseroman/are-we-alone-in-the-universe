import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { loadCalculatorHarness } from './vvuq-audit/lib/calculator-vm-harness.mjs';
import { evaluateSobolDesigns } from './vvuq-audit/sensitivity-sobol-audit.mjs';

const { api, context, elements } = loadCalculatorHarness('summarizeSobolRanking, computeReplicatedSobol');
const rank = api.summarizeSobolRanking;
const fixture = (a, b, c = 0, n = 1000) => ({
  N_samples: n, activeIds: ['a', 'b', 'c'], indices: { a: { T: a }, b: { T: b }, c: { T: c } }
});
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-12, `${x} != ${y}`);

// The signs are essential. Sorting each design before subtraction would
// turn -0.1 into +0.1. Shared fluctuations must cancel in the paired SE.
const reversed = rank([fixture(.6, .4), fixture(.3, .4), fixture(.9, .7), fixture(.5, .4)]);
assert.equal(reversed.leader, 'a');
assert.equal(reversed.runnerUp, 'b');
assert.ok(reversed.topChanged && reversed.gap.differences[1] < 0);
assert.equal(reversed.status, 'unresolved');
const se = Math.sqrt(.06 / 12);
near(reversed.gap.estimate, .1);
near(reversed.gap.se, se);
near(reversed.gap.interval95[0], .1 - 3.182446 * se);
near(reversed.gap.interval95[1], .1 + 3.182446 * se);

const clear = [.6, .65, .64, .62].map(a => fixture(a, .3));
assert.equal(rank(clear).status, 'consistent');
assert.equal(rank(clear.slice(0, 3)).status, 'unresolved');
assert.equal(rank(clear.map(run => ({ ...run, N_samples: 999 }))).status, 'unresolved');
assert.equal(rank([clear[0]]).gap.se, null);
assert.equal(rank([clear[0]]).gap.interval95, null);
assert.equal(rank(Array(4).fill(clear[0])).gap.interval95, null);
assert.equal(rank(Array(6).fill(fixture(.1, 0))).gap.interval95, null);
assert.equal(rank(Array(4).fill(fixture(.5, .5))).status, 'unresolved');
assert.throws(() => rank([...clear, fixture(.5, .1, 0, 500)]), /fixed sample size/);
assert.throws(() => rank([fixture(NaN, .2)]), /matching/);
// The mean runner-up looks separated, but a third input is not.
const closeThird = rank([.49, .49, .01, .01].map((c, i) => fixture(.5, .3 + .01 * i, c)));
assert.equal(closeThird.runnerUp, 'b');
assert.ok(closeThird.gap.interval95[0] > 0 && !closeThird.topChanged);
assert.deepEqual([...closeThird.unresolvedAgainst], ['c']);
assert.equal(closeThird.status, 'unresolved');

vm.runInContext(fs.readFileSync(new URL('../src/app.js', import.meta.url), 'utf8'), context);
api.setPreset('pessimist');
const render = (result, reason) => {
  context.window.renderSobolPanel(result, reason);
  return elements.get('sobol-bars').innerHTML;
};
const single = api.computeSobolIndices(128, api.createSeededRng(224));
assert.match(render(single), /Warning:.*unresolved.*One design.*Extended Sobol/);
const repeated = api.computeReplicatedSobol(80, 304, 4, 50);
assert.equal(repeated.ranking.topChanged, true);
assert.match(render(repeated), /Warning:.*changed across designs.*95% paired t interval/);
assert.deepEqual(JSON.parse(JSON.stringify(repeated)).ranking.gap.differences,
  [...repeated.runs].map(r => r.indices[repeated.ranking.leader].T - r.indices[repeated.ranking.runnerUp].T));
let unavailable;
const constant = api.computeSobolIndices(32, () => .5, { onUnavailable: reason => { unavailable = reason; } });
assert.equal(constant, null);
assert.match(unavailable, /zero variance/);
assert.equal(render(constant, unavailable), '');

const audit = evaluateSobolDesigns({ samples: '80,120', designs: 4, seed: 224 });
assert.equal(audit.status, 'PARTIAL');
assert.equal(audit.failures.length, 0);
assert.equal(audit.fixed_n.length, 8);
assert.equal(audit.rows.length, 32);
for (const group of audit.fixed_n) {
  const rows = audit.rows.filter(row => row.preset === group.preset && row.n === group.n);
  assert.equal(new Set(rows.map(r => r.seed)).size, 4);
  assert.equal(rows[0].seed, 224 + group.n);
  assert.deepEqual([...group.gap.differences], rows.map(r => r.indices[group.leader].T - r.indices[group.runnerUp].T));
}
const pessimistic = audit.fixed_n.find(r => r.n === 80 && r.preset === 'pessimist');
assert.deepEqual([...pessimistic.gap.differences], [...repeated.ranking.gap.differences]);
const one = evaluateSobolDesigns({ samples: '64', designs: 1, seed: 0 });
assert.equal(one.seed, 0);
assert.ok(one.stability.every(s => !s.stable));
for (const options of [{ samples: '1' }, { samples: '11,11' }, { designs: 0 }, { designs: 9 }, { seed: -1 }]) {
  assert.throws(() => evaluateSobolDesigns(options));
}
process.stdout.write('PASS: paired Sobol gaps, reversals, ties, uncertainty guards, UI warning, zero variance and fixed-n audit replay.\n');
