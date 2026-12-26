#!/usr/bin/env node
// Real browser integration for source-shaped stellar estimates. These checks do
// not replace source-parameter / scientific-validity audits of the fitted shapes.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createReporter, launchBrowser, root, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('browser galaxy data sources');
const close = (a, b, tolerance = 1e-6) => Number.isFinite(a) && Number.isFinite(b) &&
  Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));
const check = (condition, message, details) => condition ? pass(message)
  : fail(`${message}${details === undefined ? '' : ': ' + JSON.stringify(details)}`);

async function snapshot(page) {
  return page.evaluate(() => {
    const state = getGalacticDataSourceState();
    const details = computeRadialGHZDetails();
    const full = applyAdvancedModules(getInputs());
    const terms = getActiveEquationTerms(full);
    const panel = document.getElementById('galaxy-data-panel-' + state.selectedId);
    return {
      state, details, source: getNGHZSource(), effective: getEffectiveNGHZ().value,
      effectiveMetadata: getEffectiveNGHZ().metadata,
      diskSupport: getStellarDiskSupport(),
      normalizationLabel: document.getElementById('galactic-normalization-label')?.textContent,
      normalizationLabelHeight: document.getElementById('galactic-normalization-label')?.getBoundingClientRect().height,
      equationCount: terms.find(term => term.key === 'N_GHZ')?.value,
      equationProduct: terms.reduce((product, term) => product * term.value, 1),
      calculation: computePlanetsAdvanced(full), normalization: Number(document.getElementById('adv_N_total_stars').value),
      filters: getResearchFilterState(), module: ADV.modules.radialGHZ.enabled,
      completed: simulationCompleted, deterministicValid: hasDeterministicCalculation,
      resultText: document.getElementById('deterministicResult').textContent.trim(),
      samples: lastResults.length, currentScenario: getScenarioState(),
      displayedCount: panel?.querySelector('[data-galaxy-data-result]')?.dataset.count,
      displayedUnweighted: panel?.querySelector('[data-galaxy-data-unweighted]')?.dataset.count,
      panelText: panel?.textContent || '', statusText: document.getElementById('galaxy-data-state').textContent,
      openPanels: [...document.querySelectorAll('.galaxy-data-panel')].filter(element => !element.hidden).length,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      scaleDisabled: document.getElementById('adv_scale_length').disabled
    };
  });
}

async function independentWeightedReference(page, id) {
  return page.evaluate(sourceId => {
    const lower = Number(document.getElementById('adv_ghz_inner').value);
    const upper = Number(document.getElementById('adv_ghz_outer').value);
    const total = Number(document.getElementById('adv_N_total_stars').value);
    const metallicity = Number(document.getElementById('adv_met_thresh').value);
    const steps = 4000;
    const step = (upper - lower) / steps;
    const integrand = radius => 2 * Math.PI * radius * GalacticDensityProfiles.surfaceDensity(sourceId, radius) *
      radialGHZMetallicityWeight(radius, metallicity) * radialGHZSupernovaSurvival(radius);
    let sum = integrand(lower) + integrand(upper);
    for (let i = 1; i < steps; i++) sum += (i % 2 ? 4 : 2) * integrand(lower + i * step);
    const support = GalacticDensityProfiles.integral(sourceId, 3, 20);
    return {
      weighted: total * sum * step / (3 * support),
      unweighted: total * GalacticDensityProfiles.integral(sourceId, lower, upper) / support
    };
  }, id);
}

async function calculate(page) {
  await page.waitForFunction(() => !fullCalculationInProgress);
  await page.evaluate(() => {
    for (const [id, value] of [['monte-carlo-seed-mode', 'fixed'], ['monte-carlo-seed', '20261105'], ['iterations', '1000']]) {
      const input = document.getElementById(id);
      input.value = value;
      input.dispatchEvent(new Event(id === 'monte-carlo-seed-mode' ? 'change' : 'input', { bubbles: true }));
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
    await page.waitForFunction(() => typeof selectGalacticDataSource === 'function' &&
      typeof restoreGalacticReferenceDensity === 'function' &&
      GalacticDensityProfiles.getAvailableIds().includes('apogee') &&
      document.getElementById('galaxy-data-state').textContent.length > 0, null, { timeout: 60000 });

    const initial = await snapshot(page);
    const enabled = Object.entries(initial.filters).filter(([, value]) => value).map(([id]) => id).sort();
    check(initial.state.selectedId === 'gaia' && initial.state.appliedId === null &&
      initial.source === 'manual_raw_N_GHZ' && initial.effective === 1e10 && initial.calculation === 6e8 &&
      enabled.join(',') === ['N_GHZ', 'f_sun_age', 'f_sun_type'].sort().join(',') && !initial.module,
    `${width}px: startup remains the three selected stellar cards and 600 million eligible hosts; no source is silently applied.`,
    { state: initial.state.status, source: initial.source, count: initial.calculation, enabled });

    await page.evaluate(() => {
      globalThis.__galaxyDataSelectionCalls = [];
      const select = globalThis.selectGalacticDataSource;
      globalThis.selectGalacticDataSource = function (id) {
        globalThis.__galaxyDataSelectionCalls.push(id);
        return select(id);
      };
    });
    await page.focus('#galaxy-data-tab-gaia');
    await page.keyboard.press('ArrowRight');
    const focusOnly = await page.evaluate(() => ({ focus: document.activeElement.id,
      calls: __galaxyDataSelectionCalls.length, applied: getGalacticDataSourceState().appliedId }));
    await page.keyboard.press('Home');
    await page.keyboard.press('Enter');
    const activated = await page.evaluate(() => __galaxyDataSelectionCalls.slice());
    check(focusOnly.focus === 'galaxy-data-tab-vvv' && focusOnly.calls === 0 && focusOnly.applied === null &&
      activated.join(',') === 'gaia',
    `${width}px: arrows move focus without editing the model; Enter explicitly applies a supported source once.`,
    { focusOnly, activated });

    const sourceCounts = [];
    const sourceCountRecords = [];
    for (const id of ['gaia', 'twomass', 'apogee']) {
      await page.locator('#galaxy-data-tab-' + id).click();
      const selected = await snapshot(page);
      const reference = await independentWeightedReference(page, id);
      sourceCounts.push(selected.state.count);
      sourceCountRecords.push({ source: id, weighted: selected.state.count, unweighted: selected.state.unweightedCount });
      check(selected.state.selectedId === id && selected.state.appliedId === id && selected.state.supported &&
        selected.module && selected.source === 'radial_ghz_integrator' && selected.details.densitySource === id &&
        selected.normalization === initial.normalization && selected.effective === selected.state.count &&
        selected.effectiveMetadata.supportInnerKpc === 3 && selected.diskSupport.minKpc === 3 && selected.diskSupport.maxKpc === 20 &&
        selected.equationCount === selected.state.count && close(selected.equationProduct, selected.calculation, 1e-12) &&
        close(selected.state.count, reference.weighted) && close(selected.state.unweightedCount, reference.unweighted) &&
        Number(selected.displayedCount) === selected.state.count &&
        Number(selected.displayedUnweighted) === selected.state.unweightedCount && selected.openPanels === 1,
      `${width}px: ${id} drives the real equation and both displayed counts, with the unchanged user normalization and independently integrated regional weights.`,
      { selected: selected.state.selectedId, applied: selected.state.appliedId, count: selected.state.count,
        weightedReference: reference.weighted, unweighted: selected.state.unweightedCount,
        unweightedReference: reference.unweighted, normalization: selected.normalization });
      check(selected.scaleDisabled && /3-20 kpc/.test(selected.panelText) &&
        /Assumed stars on the 3-20 kpc disk/.test(selected.normalizationLabel) && selected.normalizationLabelHeight > 0 &&
        /user assumption|adopted total|supplied independently|user-supplied/i.test(selected.panelText) &&
        /not a full observational uncertainty interval|not propagated|not sampled/i.test(selected.panelText),
      `${width}px: ${id} labels its 3–20 kpc conditional normalization and omitted uncertainty; inactive R_d is disabled.`);
    }
    check(sourceCounts.every(count => Number.isFinite(count) && count > 0 && count < initial.normalization) && new Set(sourceCounts).size === 3,
      `${width}px: Gaia, 2MASS and APOGEE produce three distinct finite counts rather than substituting catalogue inventories.`, sourceCounts);
    process.stdout.write(`INFO: ${width}px real 7–9 kpc estimates at adopted N_total=${initial.normalization}: ${JSON.stringify(sourceCountRecords)}\n`);

    const assumptions = page.locator('#galaxy-data-panel-apogee [data-galaxy-data-profile-details]');
    await assumptions.locator('summary').focus();
    await page.keyboard.press('Enter');
    const openAssumptions = await assumptions.evaluate(element => ({ open: element.open,
      height: element.querySelector('summary').getBoundingClientRect().height,
      notesVisible: element.querySelector('ul').getBoundingClientRect().height > 0,
      text: element.textContent }));
    check(openAssumptions.open && openAssumptions.height >= 44 && openAssumptions.notesVisible && /SMD_0/.test(openAssumptions.text),
      `${width}px: detailed population-fit limitations remain keyboard-accessible in a 44px disclosure.`,
      { open: openAssumptions.open, height: openAssumptions.height, notesVisible: openAssumptions.notesVisible });
    await page.keyboard.press('Enter');

    const beforeNormalization = await snapshot(page);
    await page.locator('[data-galaxy-data-normalization-link]').click();
    const editTarget = await page.evaluate(() => ({
      focused: document.activeElement.id,
      top: document.getElementById('adv_N_total_stars').getBoundingClientRect().top,
      stickyBottom: document.querySelector('.static-research-shell').getBoundingClientRect().bottom,
      count: getGalacticDataSourceState().count
    }));
    check(editTarget.focused === 'adv_N_total_stars' && editTarget.top >= editTarget.stickyBottom &&
      editTarget.count === beforeNormalization.state.count,
    `${width}px: Edit assumed total stars focuses the existing control below the sticky equation without changing the model.`, editTarget);
    await page.locator('#adv_N_total_stars').fill(String(initial.normalization / 2));
    const halvedNormalization = await snapshot(page);
    const halfExportNormalization = await page.evaluate(() => buildJSONExportSnapshot().resolved_model_state.galacticDensitySource.normalization_stars);
    check(halvedNormalization.state.appliedId === 'apogee' &&
      Math.abs(halvedNormalization.state.count - beforeNormalization.state.count / 2) <= 1 &&
      Math.abs(halvedNormalization.state.unweightedCount - beforeNormalization.state.unweightedCount / 2) <= 1 &&
      halfExportNormalization === initial.normalization / 2,
    `${width}px: changing the explicit user total scales weighted and unweighted estimates, not the catalogue inventory.`);
    await page.locator('#adv_N_total_stars').fill(String(initial.normalization));
    const beforeUnusedScale = await snapshot(page);
    await page.evaluate(() => {
      const scale = document.getElementById('adv_scale_length');
      scale.value = '4.9';
      scale.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const changedUnusedScale = await snapshot(page);
    check(changedUnusedScale.state.count === beforeUnusedScale.state.count &&
      changedUnusedScale.state.unweightedCount === beforeUnusedScale.state.unweightedCount,
    `${width}px: even a programmatic edit of disabled reference R_d cannot change the source-defined density profile.`);
    await page.evaluate(() => {
      const scale = document.getElementById('adv_scale_length');
      scale.value = '2.6';
      scale.dispatchEvent(new Event('input', { bubbles: true }));
    });

    const distanceConsistency = await page.evaluate(() => {
      const profile = buildRadialGHZDensityProfile();
      const details = computeRadialGHZDetails();
      const geometry = getRadialDistanceGeometry();
      const metallicity = Number(document.getElementById('adv_met_thresh').value);
      return {
        local: profile?.localWeight,
        expectedLocal: GalacticDensityProfiles.surfaceDensity('apogee', geometry.observerKpc) *
          radialGHZMetallicityWeight(geometry.observerKpc, metallicity) * radialGHZSupernovaSurvival(geometry.observerKpc),
        total: profile?.totalWeight,
        expectedTotal: details.N_weighted / details.N_total * GalacticDensityProfiles.integral('apogee', 3, 20)
      };
    });
    check(close(distanceConsistency.local, distanceConsistency.expectedLocal, 1e-10) &&
      close(distanceConsistency.total, distanceConsistency.expectedTotal),
    `${width}px: the radial nearest-distance intensity uses the same selected APOGEE profile as the star-count integral.`, distanceConsistency);

    await calculate(page);
    const completed = await snapshot(page);
    const exported = await page.evaluate(() => {
      const json = buildJSONExportSnapshot();
      return { source: json.resolved_model_state.galacticDensitySource,
        radialSupport: json.resolved_model_state.radialGHZ.disk_support_kpc,
        effectiveCount: json.final_effective_calculation_input_values.N_GHZ,
        result: json.results.deterministic,
        completed: simulationCompleted, samples: lastResults.length,
        mcSource: lastMonteCarloRunMetadata?.resolvedModelState?.galacticDensitySource || null };
    });
    check(exported.completed && exported.samples === 1000 && exported.source?.applied_source === 'apogee' &&
      exported.source.normalization_stars === initial.normalization &&
      exported.source.normalization_support_kpc?.join(',') === '3,20' &&
      exported.radialSupport?.join(',') === '3,20' &&
      exported.source.normalization_is_user_assumption === true && exported.source.profile_uncertainty_propagated === false &&
      exported.source.profile?.components?.populationRows > 0 &&
      /mass-shape/.test(exported.source.profile?.profileKind || '') &&
      exported.effectiveCount === completed.state.count && close(exported.result, completed.calculation, 1e-12),
    `${width}px: a fixed-seed 1,000-sample Calculate exports the actual APOGEE provenance, user total, support and mass-shape/uncertainty limitations.`,
    { applied: exported.source?.applied_source, support: exported.source?.normalization_support_kpc,
      rows: exported.source?.profile?.components?.populationRows, samples: exported.samples,
      effective: exported.effectiveCount, expected: completed.state.count, result: exported.result });

    await page.locator('#galaxy-data-tab-gaia').click();
    const changed = await snapshot(page);
    check(!changed.completed && !changed.deterministicValid && changed.samples === 0 && changed.resultText === '' &&
      changed.currentScenario.state === 'modified',
    `${width}px: a source change invalidates completed Monte Carlo and deterministic results and marks the scenario modified.`);

    const beforeRadius = changed.state.count;
    await page.locator('#adv_ghz_outer').fill('10');
    const afterRadius = await snapshot(page);
    check(afterRadius.state.count !== beforeRadius && afterRadius.state.appliedId === 'gaia' &&
      Number(afterRadius.displayedCount) === afterRadius.state.count && !afterRadius.completed,
    `${width}px: editing the annulus recalculates the active source count and its visible value.`);

    const priorVvv = afterRadius.state.count;
    await page.locator('#galaxy-data-tab-vvv').click();
    const unsupported = await snapshot(page);
    check(unsupported.state.selectedId === 'vvv' && unsupported.state.appliedId === 'gaia' &&
      !unsupported.state.supported && unsupported.state.count === null && unsupported.displayedCount === undefined &&
      unsupported.effective === priorVvv && /Gaia DR3/.test(unsupported.statusText) &&
      /No count from this source/.test(unsupported.panelText) && /No full-disc number-density calibration/.test(unsupported.panelText),
    `${width}px: VVV remains an honest unsupported overview and never replaces the previous profile with its catalogue total.`);

    await page.locator('#galaxy-data-tab-gaia').click();
    await page.locator('#adv_ghz_outer').fill('25');
    const outside = await snapshot(page);
    await page.locator('#calculateBtn').click();
    const blocked = await page.evaluate(() => ({ running: fullCalculationInProgress, completed: simulationCompleted,
      deterministic: hasDeterministicCalculation, samples: lastResults.length,
      status: document.getElementById('calculation-status').textContent,
      visibleReason: document.querySelector('#galaxy-data-panel-gaia [data-galaxy-data-support]').textContent,
      note: document.getElementById('galaxy-annulus-source-note').textContent }));
    check(!outside.state.supported && outside.state.count === null && outside.displayedCount === undefined &&
      Number.isNaN(outside.details.N_GHZ) && !blocked.running && !blocked.completed && !blocked.deterministic && blocked.samples === 0 &&
      /Calculation is blocked/.test(outside.statusText) && /Regional estimate unavailable/.test(outside.panelText) &&
      /3-20 kpc/.test(blocked.status) && /3-20 kpc/.test(blocked.visibleReason) && /3-20 kpc/.test(blocked.note),
    `${width}px: an annulus beyond the 3–20 kpc support blocks Calculate and shows the reason without a fabricated partial count.`,
    { supported: outside.state.supported, count: outside.state.count, detailsCount: outside.details.N_GHZ, blocked });

    await page.locator('#adv_ghz_outer').fill('9');
    const restoredBounds = await snapshot(page);
    check(restoredBounds.state.supported && Number.isFinite(restoredBounds.state.count),
      `${width}px: returning within support restores the selected source estimate.`);

    await page.evaluate(() => document.querySelector('[data-research-filter="N_p_star"]').click());
    const beforeReference = await snapshot(page);
    await page.locator('#galaxy-data-reference').click();
    const referenceDisk = await snapshot(page);
    check(referenceDisk.state.appliedId === null && referenceDisk.module &&
      referenceDisk.source === 'radial_ghz_integrator' && Number.isFinite(referenceDisk.effective) &&
      JSON.stringify(referenceDisk.filters) === JSON.stringify(beforeReference.filters) &&
      referenceDisk.details.innerKpc === beforeReference.details.innerKpc && referenceDisk.details.outerKpc === beforeReference.details.outerKpc &&
      !referenceDisk.scaleDisabled,
    `${width}px: Use reference disk restores the exponential profile without resetting chosen cards or geometry.`);

    await page.locator('#galaxy-data-tab-apogee').click();
    await page.locator('#galactic-data-sources').screenshot({
      path: path.join(root, 'test-results', `galaxy-data-sources-${width}.png`),
      style: '.static-research-shell, #research-equation-panel, #calculateBtn { opacity: 0 !important; visibility: hidden !important; }'
    });
    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      tabHeights: [...document.querySelectorAll('.galaxy-data-tab')].map(element => element.getBoundingClientRect().height),
      editLink: document.querySelector('[data-galaxy-data-normalization-link]')?.getAttribute('href'),
      citationLinks: document.querySelectorAll('#galaxy-data-panel-gaia a[href*="202452798"], #galaxy-data-panel-twomass a[href*="740/1/34"]').length
    }));
    check(layout.overflow <= 0 && layout.tabHeights.every(height => height >= 44) &&
      layout.editLink === '#adv_N_total_stars' && layout.citationLinks === 2,
    `${width}px: source controls fit the viewport, tabs reach 44 px, and normalization/profile citations remain accessible.`, layout);
    await page.evaluate(() => setTheme('dark'));
    const darkOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(darkOverflow <= 0, `${width}px: source controls remain within the viewport in the dark theme.`, darkOverflow);
    await page.evaluate(() => setTheme('light'));

    await page.evaluate(() => loadPreset('kepler'));
    const reset = await snapshot(page);
    check(reset.state.appliedId === null && reset.source === 'manual_raw_N_GHZ' && reset.effective === 1e10 &&
      !reset.module && reset.details.innerKpc === 7 && reset.details.outerKpc === 9,
    `${width}px: loading a preset clears the observational shape and restores the reference source and geometry.`);
    check(errors.length === 0, `${width}px: no browser runtime errors.`, errors.slice(0, 4));
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}
finish();
