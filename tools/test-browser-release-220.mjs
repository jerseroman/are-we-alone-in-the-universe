import assert from 'node:assert/strict';
import { launchBrowser } from './lib/browser-harness.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'sl-SI', reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../index.html#astronomic-filter-grid', import.meta.url).href);
  assert.match(await page.title(), /2\.22\.2$/);
  const run = async () => {
    await page.locator('#calculateBtn').click();
    await page.waitForFunction(() => simulationCompleted && distanceCalculated && !fullCalculationInProgress);
  };
  const initial = await page.evaluate(() => captureWorkspaceSettings());
  assert.equal(initial.version, 2);
  assert.equal(Object.values(initial.filters).filter(Boolean).length, 3);
  assert.equal(await page.locator('.parameter-calibration select').count(), 16);
  await run();
  const hist = () => page.evaluate(() => readHistoryStore().items.length);
  const before = await hist();
  assert.equal(await page.evaluate(() => deterministicPlanets), 600000000);
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#calibrationCsvBtn').click()]);
  assert.equal(download.suggestedFilename(), 'exoearth-calibrations-v2.22.2.csv');
  const chunks = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  const csv = Buffer.concat(chunks).toString('utf8').trim().split(/\r?\n/);
  assert.equal(csv.length, 17);
  assert.match(csv[1], /"2\.22\.2","N_GHZ","true","active","10000000000"/);
  assert.equal(csv.filter(row => row.includes('"true"')).length, 3);
  process.stdout.write('PASS: all 16 calibration rows, current values, selection flags and version.\n');

  await page.evaluate(() => {
    byId('iterations').value = '200000';
    byId('iterations').dispatchEvent(new Event('input',{bubbles:true}));
  });
  await page.locator('#calculateBtn').click();
  await page.waitForFunction(() => byId('simulation-progress').value > 0);
  await page.locator('#cancelMonteCarloBtn').click();
  await page.waitForFunction(() => !fullCalculationInProgress);
  assert.equal(await hist(), before);
  assert.ok(await page.evaluate(() => !simulationCompleted && !distanceCalculated && !lastResults.length &&
    !lastMonteCarloRunMetadata && !byId('simulation-dialog').open && byId('simulation-notice').textContent.includes('cancelled')));
  process.stdout.write('PASS: interrupted 200,000-draw job has no partial sample or history record.\n');
  const migration = await page.evaluate(snapshot => {
    const old = structuredClone(snapshot);
    old.version = 1;
    delete old.calibrationChoices;
    const added = ['detection-geometry','universe-denominator','universe-total-stars',
      ...Array.from(document.querySelectorAll('[data-statistics-control],.conditional-physics input'),e=>e.id)];
    for (const id of added) {
      delete old.controls[id];
      const el = byId(id);
      if (el.type === 'checkbox') el.checked = true;
      else if (el.type === 'select-one') el.selectedIndex = 1;
      else el.value = '1';
    }
    restoreWorkspaceSettings(old);
    const restored = captureWorkspaceSettings();
    const wrong = added.filter(id => restored.controls[id] !== snapshot.controls[id]);
    const bad = structuredClone(restored);
    delete bad.controls['mc-total-min'];
    let rejected = false;
    try { restoreWorkspaceSettings(bad); } catch { rejected = true; }
    return { wrong, rejected };
  },initial);
  assert.deepEqual(migration, {wrong:[], rejected:true});
  await run();
  assert.equal(await page.evaluate(() => deterministicPlanets), 600000000);
  process.stdout.write('PASS: v1 snapshot receives only legacy-compatible defaults; incomplete v2 is rejected.\n');

  const saved = await hist();
  await page.evaluate(() => loadPreset('pessimist'));
  await page.locator('#resetAllBtn').click();
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => activePreset), 'pessimist');
  await page.locator('#resetAllBtn').click();
  await Promise.all([page.waitForEvent('load'),page.locator('#reset-confirm').click()]);
  assert.equal(await hist(), saved);
  const reset = await page.evaluate(() => captureWorkspaceSettings());
  assert.deepEqual(reset, initial);
  assert.deepEqual(errors, []);
  process.stdout.write('PASS: Reset All respects dismissal, restores default controls and keeps history.\n');
} finally { await browser.close(); }
