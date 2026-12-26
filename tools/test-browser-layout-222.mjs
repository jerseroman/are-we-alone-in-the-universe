import assert from 'node:assert/strict';
import { launchBrowser } from './lib/browser-harness.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 920 }, locale: 'sl-SI' });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../index.html', import.meta.url).href);
  const layout = async (width, mode, columns) => {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForFunction(mode => document.documentElement.dataset.layout === mode, mode);
    const info = await page.evaluate(() => {
      const rail = document.querySelector('#workspace-rail');
      const main = document.querySelector('.workspace-main');
      const grid = document.querySelector('#astronomic-filter-grid');
      const alerts = document.querySelector('#equation-alerts-disclosure');
      return {
        columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
        mainWidth: main.clientWidth,
        offscreen: document.documentElement.scrollWidth > innerWidth,
        overlap: !rail.hidden && main.getBoundingClientRect().right > rail.getBoundingClientRect().left,
        alertsInRail: rail.contains(alerts),
        unique: document.querySelectorAll('#equation-alerts-disclosure').length,
        navInRail: rail.contains(document.querySelector('.workspace-nav'))
      };
    });
    assert.equal(info.offscreen || info.overlap, false, JSON.stringify({ width, ...info }));
    assert.equal(info.unique, 1);
    assert.equal(info.alertsInRail, mode === 'wide');
    assert.equal(info.navInRail, mode === 'wide');
    if (columns) assert.equal(info.columns, columns, String(width));
    if (mode === 'standard') assert.ok(info.mainWidth <= 1016);
    return info.mainWidth;
  };
  const select = name => page.locator('[data-layout-choice="' + name + '"]').click();
  const snapshot = () => page.evaluate(() => ({
    settings: captureWorkspaceSettings(), deterministicPlanets, mcMedianQ50,
    simulationCompleted, distanceCalculated, runs: readHistoryStore().items.length
  }));
  const mainWidth = await layout(1920, 'wide', 5);
  assert.ok(mainWidth > 1300);
  assert.match(await page.locator('#insights-headline').textContent(), /eligible host stars/);
  await page.locator('#calculateBtn').click();
  await page.waitForFunction(() => simulationCompleted && distanceCalculated && !fullCalculationInProgress);
  const baseline = await snapshot();
  assert.equal(baseline.deterministicPlanets, 600000000);
  const [dt, mc] = await page.evaluate(() => ['deterministicResult','monteCarloResult']
    .map(id => document.getElementById(id).getBoundingClientRect().toJSON()));
  assert.ok(Math.abs(dt.y - mc.y) < 1 && dt.x + dt.width < mc.x, JSON.stringify({ dt, mc }));
  await select('standard');
  await layout(1920, 'standard', 4);
  await select('wide');
  await page.locator('#theme-opt-black').click();
  await page.locator('#workspace-view').selectOption('basic');
  for (const [width, columns] of [[3840,6],[2560,6],[1920,5],[1600,4],[1440,4],[1366,4],[820,2],[390,1],[320,1]]) {
    await layout(width, width >= 1440 ? 'wide' : 'standard', columns);
  }
  await layout(1920, 'wide', 5);
  assert.equal(await page.locator('#workspace-view').inputValue(), 'basic');
  assert.deepEqual(await snapshot(), baseline);
  process.stdout.write('PASS: responsive columns and unchanged inputs, results and history across view changes.\n');

  await page.locator('#workspace-view').selectOption('research');
  await page.locator('#theme-opt-white').click();
  await page.locator('.workspace-nav a[href="#astronomic-filter-grid"]').click();
  for (const id of ['N_p_star','f_orbit','f_lunar_stability','f_tilt']) {
    await page.locator('[data-research-filter="' + id + '"]').click();
  }
  assert.match(await page.locator('#model-gap-reason').textContent(), /Rocky planets/);
  assert.ok(await page.locator('#model-insights .overlap-fix-btn').first().isVisible());
  const before = await snapshot();
  await layout(1280, 'standard', 4);
  await layout(1920, 'wide', 5);
  assert.deepEqual(await snapshot(), before);
  await page.locator('#complete-model').click();
  assert.ok(await page.locator('#model-gap').isHidden());
  const beforeReview = await snapshot();
  const review = page.locator('#overlap-review');
  const undoMoon = review.locator('[data-undo-overlap="OVERLAP_MOON_TILT"]');
  await page.locator('#model-insights [data-overlap-code="OVERLAP_MOON_TILT"] [data-overlap-fix="f_lunar_stability"]').click();
  assert.ok(await review.evaluate(dialog => dialog.matches(':modal')));
  assert.ok(await review.locator('[data-review-code="OVERLAP_MOON_TILT"] a[href^="https://doi.org/"]').first().isVisible());
  assert.deepEqual(await snapshot(), beforeReview, 'Opening the review must not alter the model or history.');
  await review.locator('[data-confirm-overlap="OVERLAP_MOON_TILT"]').click();
  assert.ok(await review.isHidden());
  const removed = (await snapshot()).settings;
  assert.deepEqual(removed.filters, { ...beforeReview.settings.filters, f_lunar_stability: false });

  await page.locator('#overlap-review-button').click();
  await undoMoon.click();
  assert.ok(await review.isHidden());
  assert.deepEqual((await snapshot()).settings.filters, beforeReview.settings.filters);

  // Reload the confirmed decision from a JSON snapshot after undoing it in the live workspace.
  await page.evaluate(json => restoreWorkspaceSettings(JSON.parse(json)), JSON.stringify(removed));
  assert.deepEqual((await snapshot()).settings.filters, removed.filters);
  await page.locator('#overlap-review-button').click();
  await undoMoon.click();
  assert.ok(await review.isHidden());
  assert.deepEqual((await snapshot()).settings.filters, beforeReview.settings.filters);
  process.stdout.write('PASS: cited moon-tilt review requires confirmation and remains reversible after JSON restore.\n');
  await page.locator('.workspace-nav a[href="#galaxy-annulus-selector"]').click();
  await page.waitForFunction(() => {
    const rect = selector => document.querySelector(selector).getBoundingClientRect();
    const sticky = rect('.static-research-shell');
    return sticky.top === 0 && rect('#workspace-rail').top >= sticky.bottom &&
      rect('#galaxy-annulus-selector').top >= sticky.bottom && rect('#galaxy-annulus-selector').top < innerHeight;
  });
  process.stdout.write('PASS: sticky navigation, incomplete-model repairs and overlap controls survive switching.\n');

  await select('standard');
  await page.reload();
  await layout(1920, 'standard', 4);
  const fullscreen = page.locator('#fullscreen-toggle');
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await fullscreen.click();
    await page.waitForFunction(() => document.fullscreenElement === document.documentElement);
    assert.equal((await fullscreen.textContent()).trim(), 'Exit fullscreen');
    await fullscreen.click();
    await page.waitForFunction(() => !document.fullscreenElement);
  }
  await page.addInitScript(() => {
    Object.defineProperty(document, 'fullscreenEnabled', { value: false });
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
  });
  await page.reload();
  await layout(1920, 'wide', 5);
  assert.ok(await fullscreen.isHidden());
  await select('standard');
  await layout(1920, 'standard', 4);
  assert.deepEqual(errors, []);
  process.stdout.write('PASS: saved preference, fullscreen support and storage-disabled fallback.\n');
} finally {
  await browser.close();
}
