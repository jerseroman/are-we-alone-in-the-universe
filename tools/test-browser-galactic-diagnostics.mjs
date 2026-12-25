#!/usr/bin/env node
// Real-browser consistency checks for scientific-scope disclosures and strictly
// non-mutating counterfactuals. Passing does not validate the empirical priors.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createReporter, launchBrowser, root, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('browser galactic diagnostics');
const close = (a, b, tolerance = 1e-10) => Number.isFinite(a) && Number.isFinite(b) &&
  Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));
const check = (condition, message, details) => condition ? pass(message)
  : fail(`${message}${details === undefined ? '' : ': ' + JSON.stringify(details)}`);

async function report(page) {
  return page.evaluate(() => getGalacticModelDiagnostics());
}

async function modelSnapshot(page) {
  return page.evaluate(() => ({
    source: getActiveGalacticDensityProfileId(),
    countSource: getNGHZSource(),
    filters: getResearchFilterState(),
    scenario: getScenarioState(),
    advanced: JSON.stringify(ADV),
    controls: Object.fromEntries([...document.querySelectorAll('input,select')]
      .filter(input => !input.hasAttribute('data-galaxy-diagnostic-control'))
      .map(input => [input.id, { value: input.value, checked: input.checked }])),
    deterministicValid: hasDeterministicCalculation,
    simulationCompleted,
    samples: JSON.stringify(lastResults),
    result: document.getElementById('deterministicResult').textContent,
    value: computePlanetsAdvanced(applyAdvancedModules(getInputs()))
  }));
}

async function fillBound(page, id, value) {
  const input = page.locator('#' + id);
  await input.fill(value);
  await input.dispatchEvent('input');
}

async function calculate(page) {
  await page.evaluate(() => {
    for (const [id, value] of [['iterations', '1000'], ['monte-carlo-seed-mode', 'fixed'],
      ['monte-carlo-seed', '20261105']]) {
      const element = document.getElementById(id);
      element.value = value;
      element.dispatchEvent(new Event(id === 'monte-carlo-seed-mode' ? 'change' : 'input', { bubbles: true }));
    }
  });
  await page.locator('#calculateBtn').click();
  await page.waitForFunction(() => simulationCompleted && hasDeterministicCalculation &&
    lastResults.length === 1000 && !fullCalculationInProgress, null, { timeout: 120000 });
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
    await page.waitForFunction(() => typeof getGalacticModelDiagnostics === 'function' &&
      typeof renderGalacticModelDiagnostics === 'function' &&
      document.querySelectorAll('#galaxy-diagnostics-comparison-rows tr').length === 3,
    null, { timeout: 60000 });

    const startupBefore = await modelSnapshot(page);
    const initial = await report(page);
    await page.locator('#galaxy-model-diagnostics > summary').click();
    const startupAfter = await modelSnapshot(page);
    check(JSON.stringify(startupBefore) === JSON.stringify(startupAfter) &&
      startupAfter.source === null && startupAfter.value === 600000000,
    `${width}px: opening the comparison preserves the 600-million-host startup model and all controls.`);
    check(initial.activeProfileId === null && initial.comparisonRows.every(row => !row.selected) &&
      await page.locator('#galaxy-normalization-low').inputValue() === '' &&
      await page.locator('#galaxy-normalization-high').inputValue() === '',
    `${width}px: startup comparison applies no source and invents no normalization uncertainty.`);

    const semanticUi = await page.evaluate(() => ({
      tableCount: document.querySelectorAll('#galaxy-model-diagnostics table').length,
      headings: document.querySelectorAll('#galaxy-model-diagnostics table th').length,
      text: document.getElementById('galaxy-model-diagnostics').textContent,
      exclusions: document.getElementById('galaxy-diagnostics-excluded').textContent,
      inputLabels: ['galaxy-normalization-low', 'galaxy-normalization-high']
        .map(id => !!document.querySelector(`label[for="${id}"]`)),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    }));
    check(semanticUi.tableCount >= 2 && semanticUi.headings >= 6 && semanticUi.inputLabels.every(Boolean) &&
      semanticUi.overflow <= 1 && /not (?:a |an )?(?:confidence|observational)|not.*confidence interval/i.test(semanticUi.text) &&
      /profile/i.test(semanticUi.exclusions) && /normaliz|total/i.test(semanticUi.text),
    `${width}px: accessible tables and labelled scenario inputs expose excluded uncertainties without page overflow.`, semanticUi);

    await page.locator('#galaxy-data-tab-gaia').click();
    const selected = await report(page);
    const rowsMatch = await page.evaluate(expected => {
      for (const row of expected) {
        const comparison = document.querySelector(`#galaxy-diagnostics-comparison-rows tr[data-profile-id="${row.id}"]`);
        const weights = document.querySelector(`#galaxy-diagnostics-weight-rows tr[data-profile-id="${row.id}"]`);
        if (!comparison || !weights || comparison.dataset.applied !== String(row.selected)) return false;
        for (const key of ['geometricCount', 'weightedCount', 'relativeToSelected']) {
          const cell = comparison.querySelector(`[data-diagnostic-value="${key}"]`);
          if (!cell || (row[key] !== null && Number(cell.dataset.value) !== row[key])) return false;
        }
        for (const key of ['geometricCount', 'metallicityOnlyCount', 'supernovaOnlyCount', 'weightedCount']) {
          if (Number(weights.querySelector(`[data-diagnostic-value="${key}"]`)?.dataset.value) !== row[key]) return false;
        }
      }
      return true;
    }, selected.comparisonRows);
    check(rowsMatch && selected.activeProfileId === 'gaia' &&
      selected.comparisonRows.find(row => row.id === 'gaia').relativeToSelected === 1,
    `${width}px: displayed comparison and all four weight counterfactuals agree with the actual numeric report.`);
    check(/normaliz|total/i.test(selected.uncertaintyBudget.excluded.join(' ')),
      `${width}px: the applied profile explicitly excludes its fixed star-count normalization from Monte Carlo.`);

    await calculate(page);
    const scopeVisible = await page.locator('#result-model-scope').isVisible();
    const scopeText = await page.locator('#result-model-scope').textContent();
    await page.locator('#galaxy-model-diagnostics').evaluate(element => { element.open = false; });
    const beforeScopeLink = await modelSnapshot(page);
    await page.locator('#result-model-scope-link').click();
    const scopeOpensDetails = await page.locator('#galaxy-model-diagnostics').evaluate(element => element.open);
    check(scopeVisible && /conditional|uncertainty|fixed|profile/i.test(scopeText) && scopeOpensDetails &&
      JSON.stringify(await modelSnapshot(page)) === JSON.stringify(beforeScopeLink),
    `${width}px: completed results expose scientific limits; its link opens diagnostics without changing the calculation.`);
    const calculated = await modelSnapshot(page);
    await page.locator('#galaxy-model-diagnostics').evaluate(element => { element.open = true; });
    await page.locator('#galaxy-normalization-low').scrollIntoViewIfNeeded();
    const total = selected.assumedTotalStars;
    await fillBound(page, 'galaxy-normalization-low', String(total / 2));
    await fillBound(page, 'galaxy-normalization-high', String(total * 2));
    const hypothetical = await report(page);
    const afterRange = await modelSnapshot(page);
    check(hypothetical.normalizationSensitivity.status === 'valid' &&
      hypothetical.normalizationSensitivity.rows.every(row => {
        const baseline = selected.comparisonRows.find(value => value.id === row.id);
        return close(row.minCount, baseline.weightedCount / 2) && close(row.maxCount, baseline.weightedCount * 2);
      }) && JSON.stringify(afterRange) === JSON.stringify(calculated),
    `${width}px: a user-entered normalization range computes exact proportional what-if counts and preserves completed results.`);
    const renderedSensitivity = await page.evaluate(expected => expected.every(row => {
      const target = document.querySelector(`#galaxy-normalization-rows tr[data-profile-id="${row.id}"]`);
      return target && ['minCount', 'maxCount'].every(key =>
        Number(target.querySelector(`[data-diagnostic-value="${key}"]`)?.dataset.value) === row[key]);
    }), hypothetical.normalizationSensitivity.rows);
    check(renderedSensitivity, `${width}px: normalization range table matches its exported numbers.`);
    const focus = await page.evaluate(() => ({ focused: document.activeElement.id,
      open: document.getElementById('galaxy-model-diagnostics').open }));
    check(focus.focused === 'galaxy-normalization-high' && focus.open,
      `${width}px: live scenario rendering preserves keyboard focus and disclosure state.`);

    const exported = await page.evaluate(() => {
      const snapshot = buildJSONExportSnapshot();
      return { top: snapshot.galactic_model_diagnostics, resolved: snapshot.resolved_model_state.modelDiagnostics };
    });
    check(exported.top && exported.resolved && exported.top.normalizationSensitivity.status === 'valid' &&
      JSON.stringify(exported.top) === JSON.stringify(exported.resolved) &&
      exported.top.comparisonRows.every(row => close(row.weightedCount,
        hypothetical.comparisonRows.find(value => value.id === row.id).weightedCount)),
    `${width}px: JSON exports carry the same source comparison, exclusions and deterministic what-if range.`, exported);

    await fillBound(page, 'galaxy-normalization-low', String(total * 3));
    const invalid = await report(page);
    check(invalid.normalizationSensitivity.status === 'invalid' && invalid.normalizationSensitivity.rows.length === 0 &&
      await page.locator('#galaxy-normalization-rows tr').count() === 0 &&
      JSON.stringify(await modelSnapshot(page)) === JSON.stringify(calculated),
    `${width}px: invalid hypothetical bounds clear stale range counts without blocking or invalidating the real calculation.`);
    await fillBound(page, 'galaxy-normalization-low', '');
    await fillBound(page, 'galaxy-normalization-high', '');
    check((await report(page)).normalizationSensitivity.status === 'not-configured' &&
      JSON.stringify(await modelSnapshot(page)) === JSON.stringify(calculated),
    `${width}px: clearing both scenario bounds restores fixed-normalization status and preserves the calculation.`);

    if (width === 1280) {
      const firstSamples = calculated.samples;
      await page.evaluate(() => {
        for (let i = 0; i < 10; i++) { getGalacticModelDiagnostics(); renderGalacticModelDiagnostics(); }
      });
      await calculate(page);
      check((await modelSnapshot(page)).samples === firstSamples,
        'Fixed-seed Monte Carlo samples are unchanged by repeatedly viewing or rendering diagnostics.');
    }

    await page.locator('#galaxy-data-tab-apogee').click();
    check(await page.locator('#result-model-scope').isHidden() &&
      !(await modelSnapshot(page)).deterministicValid,
    `${width}px: a real source change hides stale result-scope text and invalidates the previous calculation.`);

    await page.evaluate(() => {
      const outer = document.getElementById('adv_ghz_outer');
      outer.value = '25';
      outer.dispatchEvent(new Event('input', { bubbles: true }));
      renderGalacticDataSourceUi();
    });
    const outside = await report(page);
    check(!outside.available && outside.comparisonRows.length === 0 &&
      await page.locator('#galaxy-diagnostics-comparison-rows tr').count() === 0,
    `${width}px: unsupported annuli display no stale source-comparison numbers.`);
    await page.evaluate(() => {
      const outer = document.getElementById('adv_ghz_outer');
      outer.value = '9';
      outer.dispatchEvent(new Event('input', { bubbles: true }));
      renderGalacticDataSourceUi();
      document.getElementById('galaxy-model-diagnostics').open = true;
    });
    check((await report(page)).available && await page.locator('#galaxy-diagnostics-comparison-rows tr').count() === 3,
      `${width}px: supported bounds restore the comparison without reapplying the source.`);
    for (const [id, restored] of [['adv_ghz_inner', '7'], ['adv_ghz_outer', '9']]) {
      await fillBound(page, id, '');
      const incomplete = await report(page);
      check(!incomplete.available && incomplete.comparisonRows.length === 0 &&
        await page.locator('#galaxy-diagnostics-comparison-rows tr').count() === 0,
      `${width}px: clearing ${id} does not silently compare fallback boundaries or expose invalid numbers.`);
      await fillBound(page, id, restored);
    }
    await page.locator('#galaxy-model-diagnostics').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(root, 'test-results', `galactic-diagnostics-${width}.png`) });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(errors.length === 0 && overflow <= 1,
      `${width}px: no JavaScript errors or horizontal page overflow.`, { errors, overflow });
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}
finish();
