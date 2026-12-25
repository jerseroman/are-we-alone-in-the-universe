#!/usr/bin/env node
// The rate/yield branch must never turn a per-star value into a Galactic Poisson
// mean, a local object count, or a nearest-neighbour distance.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createReporter, launchBrowser, root, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('browser distance applicability');
const check = (condition, message, details) => condition ? pass(message) :
  fail(`${message}${details === undefined ? '' : ': ' + JSON.stringify(details)}`);
const close = (a, b, tolerance = 1e-10) => Number.isFinite(a) && Number.isFinite(b) &&
  Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));

async function toggle(page, id, enabled) {
  await page.evaluate(({ id, enabled }) => {
    if (isResearchFilterEnabled(id) !== enabled) document.querySelector(`[data-research-filter="${id}"]`).click();
  }, { id, enabled });
}
async function calculate(page) {
  await page.evaluate(() => {
    for (const [id, value] of [['iterations', '1000'], ['monte-carlo-seed-mode', 'fixed'], ['monte-carlo-seed', '20261105']]) {
      const el = document.getElementById(id); el.value = value;
      el.dispatchEvent(new Event(id === 'monte-carlo-seed-mode' ? 'change' : 'input', { bubbles: true }));
    }
  });
  await page.locator('#calculateBtn').click();
  await page.waitForFunction(() => simulationCompleted && hasDeterministicCalculation && distanceCalculated &&
    lastResults.length === 1000 && !fullCalculationInProgress, null, { timeout: 120000 });
}
async function state(page) {
  return page.evaluate(() => {
    renderCalculationConsole();
    const text = id => document.getElementById(id)?.textContent.replace(/\s+/g, ' ').trim() || '';
    const exported = buildJSONExportSnapshot();
    return {
      semantics: getCurrentResultSemantics(), applicability: getDistanceApplicability(),
      deterministic: deterministicPlanets, samples: [...lastResults],
      median: mcMedianQ50, simulationCompleted,
      distanceText: text('distance'), result: text('deterministicResult'), mcText: text('monteCarloResult'),
      summary: text('fermi-summary'), interpretation: text('fermi-content'), console: text('calc-console'),
      distanceSnapshot: getActiveDistanceSnapshot(), results: exported.results,
      resolved: exported.resolved_model_state,
      history: readHistoryStore().items.slice(-1)[0] || null,
      localPillCount: document.querySelectorAll('#fermi-summary .fermi-pill-row, #fermi-content .fermi-pill-row').length,
      histogramExists: document.querySelector('#monteCarloChart svg, #monte-carlo-chart svg, #histogramChart svg') !== null,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
  });
}
function verifyUnavailable(s, label) {
  check(s.applicability.applicable === false && !s.semantics.galaxyScoped &&
    /star|normaliz|absolute/i.test(s.distanceText) &&
    !/P\(at least one modelled candidate\)\s*=|5[.,]82\s*%/i.test(s.distanceText),
  `${label}: the distance panel explains missing normalization without a fabricated Galactic probability.`,
  { applicability: s.applicability, distanceText: s.distanceText });
  const numericalDistanceKeys = ['displayed_distance_value_ly', 'distance_radial_ly', 'distance_2d_ly',
    'distance_3d_disk_ly', 'distance_3d_sphere_ly'];
  check(s.results.distance_applicable === false && /star|normaliz|absolute/i.test(s.results.distance_not_applicable_reason || '') &&
    numericalDistanceKeys.every(key => s.results[key] === null) &&
    s.results.fermi_context?.distance_applicable === false &&
    s.results.fermi_context.signal_travel_years === null && s.results.fermi_context.round_trip_years === null &&
    s.results.fermi_context.tension === null && s.resolved.distanceApplicability?.applicable === false,
  `${label}: JSON states distance non-applicability and exports no stale numerical distances.`, s.results);
  check(s.distanceSnapshot.displayedDistanceValue === null &&
    ['distanceRadial', 'distance2D', 'distance3DDisk', 'distance3DSphere'].every(key => s.distanceSnapshot[key] === null),
  `${label}: the active snapshot clears every previous geometric distance.`);
  check(!/Poisson probability of at least one object|existence probability:\s*[\d.,]|5[.,]82\s*%/i.test(s.summary + s.interpretation) &&
    !/a nearest GHZ-style reference distance of roughly|Technical SETI diagnostics|Fermi-paradox tension is/i.test(s.summary + s.interpretation) &&
    s.localPillCount === 0,
  `${label}: Interpretation contains neither Galactic existence odds nor local-count/SETI distance claims.`,
  { summary: s.summary, interpretation: s.interpretation, localPillCount: s.localPillCount });
  check(!/P\(N >= 1\) = .*%|P\(at least one modelled candidate\)\s*=|5[.,]82\s*%/i.test(s.console) &&
    /star|normaliz|absolute/i.test(s.console),
  `${label}: the calculation console also treats the result as a yield, not a Galactic count.`);
  if (s.history) {
    const keys = ['distanceRadial', 'distance2D', 'distance3DDisk', 'distance3DSphere'];
    check(keys.every(key => s.history[key] === null) && s.history.distanceApplicable === false &&
      /star|normaliz|absolute/i.test(s.history.distanceNotApplicableReason || ''),
      `${label}: local history stores no numerical Galactic distance for the yield.`, s.history);
  }
}

const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  await fs.mkdir(path.join(root, 'test-results'), { recursive: true });
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 } });
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof getDistanceApplicability === 'function' &&
      typeof buildJSONExportSnapshot === 'function', null, { timeout: 60000 });
    await page.locator('.intro-dropdown > summary').click();
    await page.locator('.intro-dropdown .read-more-btn').evaluateAll(buttons => buttons.forEach(button => button.click()));
    const introState = await page.evaluate(() => ({
      open: document.querySelectorAll('.intro-dropdown .collapsible-body.open').length,
      references: document.querySelectorAll('.intro-references li[id]').length,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    }));
    check(introState.open === 6 && introState.references === 22 && introState.overflow <= 1,
      `${width}px: all six corrected Read more sections open with 22 references and no page overflow.`, introState);
    await page.locator('.intro-dropdown .read-more-btn').evaluateAll(buttons => buttons.forEach(button => button.click()));
    await page.locator('.intro-dropdown > summary').click();
    await calculate(page);
    const absolute = await state(page);
    check(absolute.deterministic === 600000000 && absolute.applicability.applicable &&
      Number.isFinite(absolute.results.displayed_distance_value_ly) && absolute.results.displayed_distance_value_ly > 0,
    `${width}px: the startup host-star population retains its valid absolute distance.`);

    await toggle(page, 'N_GHZ', false);
    await calculate(page);
    const perStar = await state(page);
    check(close(perStar.deterministic, 0.06) && /per (?:selected )?star|per-star/i.test(perStar.result) &&
      perStar.simulationCompleted && perStar.samples.length === 1000 && perStar.mcText.length > 0 && perStar.histogramExists,
    `${width}px: Calculate preserves the 0.06 per-star estimate and its Monte Carlo distribution.`);
    verifyUnavailable(perStar, `${width}px / MC basis`);
    await page.locator('#distance').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(root, 'test-results', `per-star-result-${width}.png`) });
    const perStarUniverse = await page.evaluate(() => getUniverseScaleBasis('dt'));
    check(close(perStarUniverse.perStarYield, 0.06),
      `${width}px: deterministic universe scaling does not divide a per-star yield by an inactive N_GHZ again.`, perStarUniverse);
    const projectedUniverse = await page.evaluate(() => buildUniverseScaleHtml('dt'));
    const projectedObjects = (perStar.semantics.objectPlural || perStar.semantics.nounPlural).replace(/ per selected star$/, '');
    check(!projectedUniverse.includes(perStar.semantics.objectPlural + ' in the observable universe') &&
      projectedUniverse.includes(projectedObjects + ' in the observable universe'),
    `${width}px: universe-projected totals have absolute object units, not per-star yield units.`);
    const inappropriateEarthCheck = await page.evaluate(() => {
      const wasEnabled = isResearchFilterEnabled('f_complex_life');
      try {
        setResearchFilterEnabled('f_complex_life', true);
        renderResultRealityCheck();
        const el = document.getElementById('result-reality-check');
        return el && getComputedStyle(el).display !== 'none';
      } finally {
        setResearchFilterEnabled('f_complex_life', wasEnabled);
        renderResultRealityCheck();
      }
    });
    check(!inappropriateEarthCheck,
      `${width}px: a per-star value below one does not trigger the Milky-Way Earth-count reality check.`);
    await page.evaluate(() => renderFermiBox('dt'));
    verifyUnavailable(await state(page), `${width}px / deterministic basis`);
    if (width === 1280) {
      await calculate(page);
      const repeated = await state(page);
      check(JSON.stringify(repeated.samples) === JSON.stringify(perStar.samples),
        'The per-star path preserves exact fixed-seed Monte Carlo reproducibility.');
    }

    await toggle(page, 'N_p_star', true);
    await page.evaluate(() => {
      for (const id of ['f_sun_type', 'f_sun_age']) {
        if (isResearchFilterEnabled(id)) document.querySelector(`[data-research-filter="${id}"]`).click();
      }
      const el = document.getElementById('N_p_star');
      el.value = '2'; el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await calculate(page);
    const highYield = await state(page);
    check(highYield.deterministic > 1 && highYield.samples.length === 1000,
      `${width}px: a per-star yield above one still calculates normally.`);
    verifyUnavailable(highYield, `${width}px / yield above one`);

    await toggle(page, 'N_p_star', false);
    await toggle(page, 'f_sun_type', true);
    await toggle(page, 'f_sun_age', true);
    await toggle(page, 'N_GHZ', true);
    await calculate(page);
    const restored = await state(page);
    check(restored.deterministic === 600000000 && restored.applicability.applicable &&
      close(restored.results.displayed_distance_value_ly, absolute.results.displayed_distance_value_ly),
    `${width}px: restoring stellar normalization restores the original seeded distance.`);

    await toggle(page, 'N_GHZ', false);
    await page.evaluate(() => {
      ADV.enabled = true; ADV.modules.radialGHZ.enabled = true;
      invalidateScenarioResults();
    });
    await calculate(page);
    const replacement = await state(page);
    check(replacement.applicability.applicable && replacement.semantics.galaxyScoped && replacement.deterministic > 1 &&
      Number.isFinite(replacement.results.displayed_distance_value_ly),
    `${width}px: the active radial replacement supplies normalization despite the excluded base star-count card.`);
    check(errors.length === 0 && replacement.overflow <= 1,
      `${width}px: no runtime errors or page overflow across applicability transitions.`, { errors, overflow: replacement.overflow });
    await page.screenshot({ path: path.join(root, 'test-results', `distance-applicability-${width}.png`) });
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}
finish();
