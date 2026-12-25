#!/usr/bin/env node
// End-to-end check for the optional moon–tilt joint scenario.
import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('browser moon–tilt dependence');
const close = (a, b, tolerance = 1e-10) =>
  Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));

async function current(page) {
  return page.evaluate(() => {
    const full = applyAdvancedModules(getInputs());
    const s = getMoonTiltJointDetails(full.f_lunar_stability, full.f_tilt, getMoonTiltDependencePercent());
    const alert = document.querySelector('[data-overlap-code="OVERLAP_MOON_TILT"]');
    const equation = getActiveEquationTerms(full);
    return {
      percent: getMoonTiltDependencePercent(),
      joint: s?.selectedJoint,
      independent: s?.independentJoint,
      count: computePlanetsAdvanced(full),
      equationProduct: equation.reduce((product, term) => product * term.value, 1),
      badge: alert?.querySelector('.overlap-alert-badge')?.textContent?.trim(),
      inputValue: alert?.querySelector('[data-moon-tilt-dependence]')?.value,
      disclosureOpen: alert?.querySelector('details.moon-tilt-dependence')?.open,
      conditionalTerm: equation.find(term => term.key === 'f_lunar_stability')?.latex || '',
      completed: simulationCompleted,
      hasDeterministicCalculation,
      renderedResult: document.getElementById('deterministicResult')?.textContent?.trim() || '',
      mcMedian: mcMedianQ50,
      mcMean: mcArithmeticMean,
      mcSamples: lastResults.slice(),
      mcConfigPercent: lastMonteCarloRunMetadata?.mcConfig?.moonTiltDependencePercent,
      scenarioState: getScenarioState(),
      historyEntry: readHistoryStore().items.at(-1) || null,
      snapshot: buildJSONExportSnapshot()
    };
  });
}

async function setPercent(page, value) {
  const warnings = page.locator('#equation-alerts-disclosure');
  if (!await warnings.evaluate(el => el.open)) await warnings.locator(':scope > summary').click();
  const disclosure = page.locator('[data-overlap-code="OVERLAP_MOON_TILT"] details.moon-tilt-dependence');
  if (!(await disclosure.evaluate(element => element.open))) await disclosure.locator('summary').click();
  const field = page.locator('[data-overlap-code="OVERLAP_MOON_TILT"] [data-moon-tilt-dependence]');
  await field.fill(value);
  await field.press('Tab');
  await page.waitForFunction(expected => {
    const value = getMoonTiltDependencePercent();
    return value === expected;
  }, value === '' ? null : Number(value));
}

async function calculate(page) {
  await page.waitForFunction(() => !fullCalculationInProgress, null, { timeout: 3000 });
  await page.evaluate(() => {
    document.getElementById('monte-carlo-seed-mode').value = 'fixed';
    document.getElementById('monte-carlo-seed-mode').dispatchEvent(new Event('change', { bubbles: true }));
    document.getElementById('monte-carlo-seed').value = '20260929';
    document.getElementById('monte-carlo-seed').dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('iterations').value = '1000';
    document.getElementById('iterations').dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('calculateBtn').click();
  });
  try {
    // History is written by the deferred distance step, after samples are ready.
    await page.waitForFunction(() => simulationCompleted && distanceCalculated && lastResults.length === 1000,
      null, { timeout: 120000 });
  } catch (error) {
    const diagnostic = await page.evaluate(() => ({
      simulationCompleted,
      sampleCount: lastResults.length,
      iterationValue: document.getElementById('iterations').value,
      calculationStatus: document.getElementById('calculation-status')?.textContent,
      numberValid: document.getElementById('moon-tilt-dependence-input')?.validity.valid,
      numberValue: document.getElementById('moon-tilt-dependence-input')?.value,
      lastError: lastMonteCarloRunMetadata?.error || null
    }));
    throw new Error(`Calculate failed to produce 1000 samples: ${JSON.stringify(diagnostic)} (${error.message})`);
  }
}

const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(String(error)));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof getMoonTiltJointDetails === 'function' &&
    typeof buildJSONExportSnapshot === 'function', null, { timeout: 60000 });

  // Both cards are selected through their actual switches; other selection state is untouched.
  await page.evaluate(() => {
    for (const id of ['f_lunar_stability', 'f_tilt']) {
      if (!isResearchFilterEnabled(id)) document.querySelector(`[data-research-filter="${id}"]`).click();
    }
  });
  await page.waitForSelector('[data-overlap-code="OVERLAP_MOON_TILT"] [data-moon-tilt-dependence]', { state: 'attached' });
  await page.locator('#equation-alerts-disclosure > summary').click();
  await page.locator('[data-overlap-code="OVERLAP_MOON_TILT"] details > summary').click();
  const baseline = await current(page);
  if (baseline.percent === null && close(baseline.joint, 0.42) &&
      close(baseline.equationProduct, baseline.count) &&
      baseline.inputValue === '' && baseline.badge === 'Possible double counting') {
    pass('Blank warning field preserves the original product and displayed equation.');
  } else fail(`Blank state: ${JSON.stringify({ percent: baseline.percent, joint: baseline.joint,
    equationProduct: baseline.equationProduct, count: baseline.count, inputValue: baseline.inputValue,
    badge: baseline.badge })}.`);

  const mobile = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    inputHeight: document.querySelector('[data-moon-tilt-dependence]').getBoundingClientRect().height,
    disclosureHeight: document.querySelector('.moon-tilt-dependence > summary').getBoundingClientRect().height
  }));
  if (mobile.overflow <= 0 && mobile.inputHeight >= 44 && mobile.disclosureHeight >= 44) {
    pass('390 px warning has no horizontal overflow and both controls are at least 44 px high.');
  } else fail(`390 px warning layout: ${JSON.stringify(mobile)}.`);

  await calculate(page);
  const baselineRun = await current(page);

  await setPercent(page, '50');
  const half = await current(page);
  if (close(half.joint, 0.51) && close(half.count / baseline.count, 0.51 / 0.42) &&
      close(half.equationProduct, half.count) && half.badge === 'Joint scenario active' &&
      half.conditionalTerm.includes('mid') && half.disclosureOpen &&
      !half.completed && !half.hasDeterministicCalculation && half.renderedResult === '' &&
      half.scenarioState.state === 'modified') {
    pass('50% updates the joint and equation, marks the preset modified, and clears stale results.');
  } else fail(`50% state: ${JSON.stringify({ joint: half.joint, ratio: half.count / baseline.count,
    equationProduct: half.equationProduct, count: half.count, badge: half.badge,
    conditionalTerm: half.conditionalTerm, disclosureOpen: half.disclosureOpen,
    completed: half.completed, hasDeterministicCalculation: half.hasDeterministicCalculation,
    renderedResult: half.renderedResult, scenarioState: half.scenarioState })}.`);

  const openedLayout = await page.evaluate(() => {
    const scroller = document.getElementById('equation-action-alerts');
    const sourceLine = document.querySelector('.moon-tilt-dependence-sources');
    return {
      clipped: scroller.scrollHeight > scroller.clientHeight + 1 ||
        sourceLine.getBoundingClientRect().bottom > scroller.getBoundingClientRect().bottom + 1,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
  });
  if (!openedLayout.clipped && openedLayout.overflow <= 0) {
    pass('390 px open warning shows the result and sources without clipping or horizontal overflow.');
  } else fail(`390 px open warning layout: ${JSON.stringify(openedLayout)}.`);

  await page.setViewportSize({ width: 390, height: 667 });
  const shortMobile = await page.evaluate(() => {
    const scroller = document.querySelector('.equation-alert-body');
    const sourceLine = document.querySelector('.moon-tilt-dependence-sources');
    scroller.scrollTop += sourceLine.getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom;
    return {
      shellHeight: document.querySelector('.static-research-shell').getBoundingClientRect().height,
      sourceReachable: sourceLine.getBoundingClientRect().top >= scroller.getBoundingClientRect().top - 1 &&
        sourceLine.getBoundingClientRect().bottom <= scroller.getBoundingClientRect().bottom + 1,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
  });
  if (shortMobile.shellHeight < 667 && shortMobile.sourceReachable && shortMobile.overflow <= 0) {
    pass('390 × 667 px: the open panel fits on screen and the full warning remains reachable by scrolling.');
  } else fail(`Short mobile warning layout: ${JSON.stringify(shortMobile)}.`);
  await page.setViewportSize({ width: 390, height: 844 });

  const invalidField = page.locator('[data-overlap-code="OVERLAP_MOON_TILT"] [data-moon-tilt-dependence]');
  await invalidField.fill('101');
  await invalidField.press('Tab');
  const invalid = await current(page);
  const errorVisible = await page.locator('.moon-tilt-dependence-error').isVisible();
  if (invalid.percent === 50 && invalid.inputValue === '50' && close(invalid.count, half.count) && errorVisible) {
    pass('Out-of-range input visibly rejects the edit and keeps the previous calculated scenario.');
  } else fail(`Invalid input state: ${JSON.stringify({ percent: invalid.percent,
    inputValue: invalid.inputValue, count: invalid.count, previousCount: half.count, errorVisible })}.`);

  await calculate(page);
  const halfRun = await current(page);
  const samplesRise = halfRun.mcSamples.length === baselineRun.mcSamples.length &&
    halfRun.mcSamples.every((value, index) => value + Math.abs(value) * 1e-12 >= baselineRun.mcSamples[index]);
  if (halfRun.completed && close(halfRun.count, halfRun.snapshot.results.deterministic) &&
      halfRun.mcMedian > baselineRun.mcMedian && halfRun.mcMean > baselineRun.mcMean && samplesRise &&
      halfRun.mcConfigPercent === 50 &&
      halfRun.historyEntry?.moonTiltDependencePercent === 50 &&
      halfRun.snapshot.overlap_scenarios.moon_tilt.enteredPercent === 50 &&
      close(halfRun.snapshot.overlap_scenarios.moon_tilt.selectedJoint, 0.51)) {
    pass('Fixed-seed Monte Carlo, deterministic output, and JSON export all use the 50% joint scenario.');
  } else fail(`50% run: ${JSON.stringify({ count: halfRun.count,
    exportDeterministic: halfRun.snapshot.results.deterministic, median: halfRun.mcMedian,
    baselineMedian: baselineRun.mcMedian, mean: halfRun.mcMean, baselineMean: baselineRun.mcMean,
    samplesRise, mcConfigPercent: halfRun.mcConfigPercent,
    historyPercent: halfRun.historyEntry?.moonTiltDependencePercent,
    exportScenario: halfRun.snapshot.overlap_scenarios })}.`);
  const historyLabel = await page.evaluate(() => {
    document.getElementById('showHistory').click();
    return document.querySelector('#history-body tr:first-child td:nth-child(2)')?.textContent || '';
  });
  if (historyLabel.includes('Moon–tilt dependence: 50% assumed')) {
    pass('The saved run visibly labels its moon–tilt assumption in local history.');
  } else fail(`History scenario label omits the assumption: ${historyLabel}.`);

  await setPercent(page, '100');
  const max = await current(page);
  if (close(max.joint, 0.6) && close(max.count / baseline.count, 0.6 / 0.42)) {
    pass('100% uses the mathematical upper joint min(0.70, 0.60), not an arbitrary result multiplier.');
  } else fail(`100% state: ${JSON.stringify({ joint: max.joint, ratio: max.count / baseline.count })}.`);

  await setPercent(page, '');
  const restored = await current(page);
  if (restored.percent === null && close(restored.count, baseline.count) &&
      restored.inputValue === '' && restored.badge === 'Possible double counting') {
    pass('Clearing the field restores the original calculation exactly.');
  } else fail(`Restored state: ${JSON.stringify({ percent: restored.percent,
    count: restored.count, baselineCount: baseline.count, inputValue: restored.inputValue,
    badge: restored.badge })}.`);

  await setPercent(page, '0');
  const explicitZero = await current(page);
  if (explicitZero.percent === 0 && close(explicitZero.count, baseline.count) &&
      explicitZero.snapshot.overlap_scenarios.moon_tilt.enteredPercent === 0) {
    pass('Explicit 0% keeps the baseline number while remaining distinguishable from blank in JSON.');
  } else fail(`0% state: ${JSON.stringify({ percent: explicitZero.percent,
    count: explicitZero.count, baselineCount: baseline.count,
    exported: explicitZero.snapshot.overlap_scenarios })}.`);

  await setPercent(page, '50');
  await page.evaluate(() => loadPreset('consensus'));
  const preset = await current(page);
  if (preset.percent === null && preset.snapshot.overlap_scenarios.moon_tilt.enteredPercent === null) {
    pass('Loading a preset clears the scenario and records the default in JSON.');
  } else fail(`Preset reset: ${JSON.stringify({ percent: preset.percent,
    exported: preset.snapshot.overlap_scenarios })}.`);

  if (pageErrors.length) fail(`Page errors: ${pageErrors.join(' | ')}`);
  else pass('No JavaScript page errors.');
  await page.close();
} finally {
  if (browser) await browser.close();
  server.kill();
}
finish();
