import assert from 'node:assert/strict';
import { launchBrowser } from './lib/browser-harness.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1389, height: 900 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../index.html', import.meta.url).href);
  const state = () => page.evaluate(() => {
    const full = applyAdvancedModules(getInputs());
    return { stage: getCurrentResultSemantics(), terms: getActiveEquationTerms(full), n: computePlanetsAdvanced(full) };
  });
  const toggle = id => page.evaluate(id => document.querySelector('[data-research-filter="' + id + '"]').click(), id);
  const checkSeparators = async stage => {
    const violations = await page.evaluate(() => {
      // Check displayed copy, including generated text, and accessible names.
      // MathJax multiplication (U+22C5) and the minus sign are not prose separators.
      const labels = [...document.querySelectorAll('[aria-label], [title], [alt]')]
        .flatMap(el => ['aria-label', 'title', 'alt'].map(attr => el.getAttribute(attr)));
      return [document.body.innerText, ...labels].join('\n')
        .match(/.{0,45}[\u00b7\u2010-\u2015].{0,45}/g) || [];
    });
    assert.deepEqual(violations, [], stage + ': ' + JSON.stringify(violations.slice(0, 5)));
  };
  await checkSeparators('Initial calculator');
  assert.equal(await page.locator('#config-alerts').isVisible(), false);
  assert.equal(await page.evaluate(() => getConfigurationWarnings().length), 0);
  assert.equal((await state()).n, 600000000);
  await toggle('f_x');
  await page.evaluate(() => {
    byId('f_x').value = '0.1';
    byId('f_x').dispatchEvent(new Event('input', { bubbles: true }));
  });
  const wildcard = await state();
  assert.equal(wildcard.n, 60000000);
  assert.match(wildcard.stage.nounPlural, /user-defined filtering/);
  assert.equal(wildcard.stage.exoEarthStage, false);
  await toggle('f_x');
  for (const id of ['N_p_star','f_composition','f_orbit','f_size']) await toggle(id);
  assert.equal((await state()).stage.key, 'probable-exo-earth-candidates');
  await page.evaluate(() => byId('toggle-radiusValley').click());
  const joint = await state();
  await toggle('f_size');
  assert.deepEqual(await state(), joint);
  await toggle('f_H2O');
  assert.match((await state()).stage.nounPlural, /surface-water/);
  assert.doesNotMatch((await state()).stage.nounPlural, /bioelement|geochemically suitable/);
  await toggle('f_CHNOPS');
  assert.match((await state()).stage.nounPlural, /bioelement-accessibility/);
  await page.evaluate(() => loadPreset('kepler'));
  assert.match(await page.locator('#equation-alerts-count').innerText(), / - view details$/);
  await checkSeparators('Kepler warnings');
  await page.locator('#overlap-review-button').click();
  await checkSeparators('Overlap review');
  await page.locator('[data-confirm-overlap="OVERLAP_MOON_TILT"]').click();
  const receipts = () => page.evaluate(() => buildJSONExportSnapshot().overlap_scenarios.review.filter(row => row.applied).map(row => row.code));
  assert.deepEqual(await receipts(), ['OVERLAP_MOON_TILT']);
  await toggle('f_tilt');
  assert.deepEqual(await receipts(), []);
  assert.equal(await page.evaluate(() => currentOverlapDecisions().length), 0);
  await toggle('f_CHNOPS');
  await page.locator('#overlap-review-button').click();
  await page.locator('[data-confirm-overlap="OVERLAP_ROCKY_CHNOPS"]').click();
  assert.deepEqual(await receipts(), ['OVERLAP_ROCKY_CHNOPS']);
  await page.evaluate(() => byId('toggle-radiusValley').click());
  assert.deepEqual(await receipts(), []);
  for (const width of [320,390,680,681,820,821,1024,1389,1440,1920]) {
    await page.setViewportSize({width,height:900});
    const layout = await page.evaluate(() => {
      const visibleSizes = selector => [...new Set([...document.querySelectorAll(selector)]
        .filter(el => el.getClientRects().length)
        .map(el => parseFloat(getComputedStyle(el).fontSize)))];
      const map = byId('galaxy-annulus-map').getBoundingClientRect();
      const controls = document.querySelector('.galaxy-annulus-controls').getBoundingClientRect();
      return {
        sizes: visibleSizes(`#optional-filters > p, .adv-module-title, .adv-module-status,
          .research-filter-toggle .toggle-label-text, #optional-filter-rows label,
          #optional-filter-rows .input-note, #optional-filter-rows .source-link, .galaxy-annulus-controls > label,
          .galaxy-data-tab, .galaxy-data-intro, .galaxy-data-state, .galaxy-annulus-source-note`),
        fields: visibleSizes('#optional-filter-rows input[type=number], #optional-filter-rows select'),
        width: map.width, height: map.height, stacked: controls.top >= map.bottom,
        overflow: document.documentElement.scrollWidth - innerWidth
      };
    });
    assert.deepEqual(layout.sizes, [width <= 820 ? 14 : 13], JSON.stringify({width, layout}));
    assert.deepEqual(layout.fields, [width <= 820 ? 16 : 13]);
    assert.ok(layout.overflow <= 1 && layout.width >= 240 && layout.width <= 336 &&
      Math.abs(layout.width - layout.height) < 1 && layout.stacked === (width <= 680), JSON.stringify({width, layout}));
    if (width === 390 || width === 1920) {
      await page.waitForFunction(() => Math.abs(parseFloat(document.documentElement.style.getPropertyValue('--shell-height')) -
        document.querySelector('.static-research-shell').getBoundingClientRect().height) <= 1);
      await page.evaluate(() => document.querySelector('.galaxy-annulus-jump').click());
      await page.waitForFunction(() => {
        const title = document.querySelector('#galaxy-annulus-title').getBoundingClientRect();
        return title.top >= document.querySelector('.static-research-shell').getBoundingClientRect().bottom &&
          title.bottom < innerHeight;
      });
    }
    const v = await page.evaluate(() => {
      const row = document.querySelector('.layer-row');
      const panel = byId('layer-breakdown');
      return { overflow: panel.scrollWidth - panel.clientWidth, label: panel.querySelector('.layer-basis').innerText,
        size:parseFloat(getComputedStyle(row).fontSize), badge:parseFloat(getComputedStyle(panel.querySelector('.layer-evidence')).fontSize) };
    });
    assert.ok(v.overflow <= 1 && v.size >= 12.5 && v.badge >= 11, JSON.stringify({width,...v}));
    assert.match(v.label,/Deterministic product/i);
  }
  await page.evaluate(() => {
    loadPreset('kepler');
    byId('galaxy-data-tab-gaia').click();
    byId('monte-carlo-seed-mode').value = 'fixed';
    byId('monte-carlo-seed').value = '224';
    byId('calculateBtn').click();
  });
  await page.waitForFunction(() => !fullCalculationInProgress && simulationCompleted);
  await checkSeparators('Gaia profile and calculated results');
  assert.deepEqual(errors, []);
  process.stdout.write('PASS: ASCII hyphens in calculator text, accessible labels, overlap alerts and results.\n');
  process.stdout.write('PASS: startup alerts, population stages, overlap invalidation, layer labels, filter text and galaxy layout.\n');
} finally { await browser.close(); }
