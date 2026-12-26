// A single long-lived tab exercises the real UI. The built-in rotating suite
// starts fresh Node processes and cannot measure retained browser state.
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { launchBrowser } from '../lib/browser-harness.mjs';
import { appendJsonl, ensureDir, parseArgs, repoRoot, timestampId, writeJson } from './lib/audit-utils.mjs';

const args = parseArgs();
const out = path.resolve(repoRoot, args.out || path.join('audit-output', timestampId('browser-soak')));
const seconds = Number(args.seconds ?? 36000);
const period = Number(args.period ?? 30);
assert.ok(seconds > 0 && seconds <= 86400 && period >= 0 && period <= 60);
const presets = ['kepler', 'pessimist', 'consensus', 'optimist'];
const start = Date.now();
const errors = [], samples = [], baseline = new Map();
let busy = 0, active = 0, paused = 0, large = 0;
const report = async (status, extra = {}) => {
  const ordinary = samples.filter(row => row.n !== 200000);
  const mean = rows => rows.reduce((a,b) => a + b.heap, 0) / rows.length;
  // Compare full cycles of the same four presets; exclude warm-up and large runs.
  const windowSize = 24;
  const settled = ordinary.slice(12);
  const growth = settled.length >= 2 * windowSize
    ? mean(settled.slice(-windowSize)) - mean(settled.slice(0, windowSize)) : null;
  await writeJson(path.join(out,'browser-soak-summary.json'), {
    status, pid: process.pid, started: new Date(start).toISOString(), updated: new Date().toISOString(),
    requestedSeconds: seconds, accountedSeconds: active / 1000, suspendedSeconds: paused / 1000,
    calculationSeconds: busy / 1000, cycles: samples.length, largeRuns: large,
    postGcHeapGrowthBytes: growth, reviewMemory: growth !== null && growth > 32 * 1024 * 1024,
    last: samples.at(-1), errors, ...extra
  });
};
await ensureDir(out);
let browser;
try {
  await report('STARTING');
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'sl-SI', reducedMotion: 'reduce' });
  page.on('pageerror', e => errors.push(String(e)));
  page.on('crash', () => errors.push('Renderer crashed'));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(pathToFileURL(path.join(repoRoot, 'index.html')).href);
  const client = await page.context().newCDPSession(page);
  await client.send('Performance.enable');
  let previous = Date.now();
  do {
    const i = samples.length;
    const preset = presets[i % presets.length];
    // Coprime with four presets: large runs visit every preset in turn.
    const n = i % 61 === 0 ? 200000 : 2000;
    const tick = Date.now();
    const seed = 224 + i % presets.length;
    await page.evaluate(({preset,n,seed}) => {
      loadPreset(preset);
      const edit = (id, value) => {
        const input = byId(id);
        input.value = String(value);
        for (const type of ['input','change']) input.dispatchEvent(new Event(type, { bubbles:true }));
      };
      edit('monte-carlo-seed-mode','fixed');
      edit('monte-carlo-seed',seed);
      edit('iterations',n);
      byId('calculateBtn').click();
    }, { preset,n,seed });
    await page.waitForFunction(count => !fullCalculationInProgress && distanceCalculated &&
      simulationCompleted && lastResults.length === count, n, {timeout: 150000});
    const result = await page.evaluate(() => {
      const snapshot = JSON.parse(JSON.stringify(buildJSONExportSnapshot()));
      const { deterministic:dt, mc_median_q50:median } = snapshot.results;
      const low = mcQ025, high = mcQ975;
      const warning = !!document.querySelector('#sobol-bars [data-sobol-order="unresolved"]');
      restoreWorkspaceSettings(snapshot.workspace);
      const reset = !simulationCompleted && !hasDeterministicCalculation &&
        buildJSONExportSnapshot().results.deterministic === null;
      return {dt,median,low,high,reset,warning};
    });
    const {dt,median,low,high,reset} = result;
    assert.ok([dt,median,low,high].every(x => Number.isFinite(x) && x >= 0));
    assert.ok(low <= median && median <= high);
    assert.ok(result.warning, 'Single-design warning missing from Sobol panel');
    assert.ok(reset, 'Restoring JSON inputs left a stale result');
    if (preset === 'kepler') assert.ok(Math.abs(dt - 235758.6) < 1e-8);
    const key = preset + ':' + n;
    if (baseline.has(key)) assert.deepEqual(result, baseline.get(key), 'Fixed seed replay: ' + key);
    else baseline.set(key, result);
    assert.deepEqual(errors, []);
    if (n === 200000) large++;
    await client.send('HeapProfiler.collectGarbage');
    const {metrics} = await client.send('Performance.getMetrics');
    const metric = name => metrics.find(m => m.name === name).value;
    const now = Date.now();
    const dtMs = now - previous;
    const gap = dtMs > period * 1000 + 180000 ? dtMs : 0;
    active += dtMs - gap;
    paused += gap;
    previous = now;
    busy += gap ? 0 : now - tick;
    const row = { cycle:i+1, at:new Date(now).toISOString(), preset, n, seed, ...result,
      elapsedMs:now-tick, heap:metric('JSHeapUsedSize'), nodes:metric('Nodes'), listeners:metric('JSEventListeners') };
    samples.push(row);
    await appendJsonl(path.join(out,'cycles.jsonl'),row);
    await report('RUNNING');
    if (active < seconds*1000) await delay(Math.min(Math.max(0, period*1000 - row.elapsedMs), seconds*1000-active));
  } while (active < seconds*1000);
  assert.deepEqual(errors, []);
  await report('PASS', { completed: true });
} catch(error) {
  errors.push(error.stack || String(error));
  await report('FAIL');
  throw error;
} finally {
  await browser?.close();
}
