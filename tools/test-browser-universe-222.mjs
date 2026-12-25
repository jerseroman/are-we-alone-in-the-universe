import assert from 'node:assert/strict';
import { launchBrowser } from './lib/browser-harness.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 980 }, locale: 'sl-SI', reducedMotion: 'reduce' });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../index.html', import.meta.url).href);
  await page.evaluate(() => {
    byId('iterations').value = '1000';
    byId('monte-carlo-seed-mode').value = 'fixed';
    byId('monte-carlo-seed').value = '222';
  });
  const run = async () => {
    await page.locator('#calculateBtn').click();
    await page.waitForFunction(() => simulationCompleted && distanceCalculated && !fullCalculationInProgress);
  };
  const editor = page.locator('#universe-card-stars');
  const output = page.locator('#universe-scale-result');
  const read = () => page.evaluate(() => {
    const snapshot = buildJSONExportSnapshot();
    validateWorkspaceSettings(snapshot.workspace);
    return {
      data: snapshot.universe_scaling, saved: snapshot.workspace.controls['universe-total-stars'],
      duplicate: 'universe-card-stars' in snapshot.workspace.controls,
      dt: getUniverseScaleBasis('dt'), galactic: deterministicPlanets,
      draws: lastResults.slice(), history: readHistoryStore().items.length
    };
  });
  await run();
  assert.equal(await editor.count(), 1);
  assert.equal(await output.count(), 1);
  const base = await read();
  assert.equal(base.galactic, 600000000);
  assert.equal(base.duplicate, false);
  assert.equal(base.dt.perStarYield, 0.003);
  assert.equal(base.data.denominator.stars, 2e11);
  assert.equal(base.data.available, true);
  assert.equal(await editor.inputValue(), '200000000000');
  await editor.fill('400000000000');
  const next = await read();
  assert.deepEqual(next.draws, base.draws);
  assert.equal(next.history, base.history);
  assert.equal(next.galactic, base.galactic);
  assert.equal(next.saved, '400000000000');
  assert.equal(next.dt.perStarYield, base.dt.perStarYield / 2);
  assert.equal(next.data.scale.min, base.data.scale.min / 2);
  assert.equal(next.data.yieldInterval.scaleP975.max, base.data.yieldInterval.scaleP975.max / 2);
  assert.equal(next.data.yieldInterval.denominator.stars, 4e11);
  assert.match(await output.innerText(), /400,000,000,000/);
  assert.ok(await editor.evaluate(el => document.activeElement === el));
  await page.locator('#fermi-mode-dt').click();
  assert.equal((await read()).data.perStarYield, 0.0015);
  await page.locator('#fermi-mode-mc').click();
  for (const draft of ['', '0', '999', '1e31']) {
    await editor.fill(draft);
    const invalid = await read();
    assert.equal(invalid.data.available, false);
    assert.equal(invalid.data.scale, null);
    assert.match(await output.innerText(), /unavailable/);
  }
  await editor.fill('10000000000');
  const tooSmall = await read();
  assert.ok(tooSmall.dt.available && !tooSmall.data.available);
  assert.match(tooSmall.data.note, /draws/);
  await page.locator('#universe-card-reset').click();
  assert.deepEqual((await read()).data, base.data);
  await page.locator('#universe-total-stars').fill('300000000000');
  assert.equal(await editor.inputValue(), '300000000000');
  const restored = await page.evaluate(() => {
    const w = captureWorkspaceSettings();
    byId('universe-total-stars').value = '999';
    restoreWorkspaceSettings(w);
    return getUniverseDenominatorPlan();
  });
  assert.equal(restored.stars, 3e11);
  process.stdout.write('PASS: default Universe scale, live DT/MC scaling, validation, recovery, no resampling, JSON replay.\n');

  await page.locator('#universe-denominator').selectOption('ghz');
  await page.locator('#galaxy-annulus-count').check();
  await page.evaluate(() => {
    byId('adv_N_total_stars').value = '240000000000';
    byId('adv_N_total_stars').dispatchEvent(new Event('input',{bubbles:true}));
  });
  await run();
  const disk = await read();
  assert.equal(disk.data.denominator.source, 'disk');
  assert.equal(disk.data.denominator.stars, 2.4e11);
  assert.equal(disk.dt.perStarYield, disk.galactic / 2.4e11);
  assert.equal(await editor.count(), 0);
  assert.ok(await page.locator('#universe-denominator').isDisabled());
  assert.match(await output.innerText(), /Full modelled disk: 240,000,000,000/);
  await page.locator('#galaxy-annulus-count').uncheck();
  assert.equal(await page.locator('#universe-denominator').inputValue(), 'ghz');
  assert.equal(await page.evaluate(() => getUniverseDenominatorPlan().source), 'ghz');
  await page.locator('#universe-denominator').selectOption('auto');
  await page.setViewportSize({ width: 390, height: 844 });
  await run();
  assert.equal(await editor.inputValue(), '300000000000');
  assert.ok(await editor.evaluate(el => el.getBoundingClientRect().right <= innerWidth));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  process.stdout.write('PASS: full disk overrides GHZ-only transfer, restoration and narrow-screen layout.\n');
} finally { await browser.close(); }
