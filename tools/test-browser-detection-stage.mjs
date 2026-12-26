#!/usr/bin/env node
// Browser regression: the transmitter/detection filter applies f_tx (a prior per modelled
// Earth-like candidate) only when the active result counts such candidates as an absolute
// number. Checked through the primary inference, the detection panel, the calculation
// console and the JSON export at three stages:
//   - startup filters (eligible host stars): no transmitter probability, reason shown;
//   - Exo-Earth stage (occurrence, rocky and habitable-zone terms added): probability shown and
//     labelled as a conditional model output, not an empirical probability;
//   - Exo-Earth stage without the N_GHZ star count (per-star yield): no probability, reason shown.
import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('browser detection stage');

async function calculate(page) {
  // Keep the actual page object, not a detached copy that always compares unequal.
  const prev = await page.evaluateHandle(() => lastMonteCarloRunMetadata);
  await page.evaluate(() => {
    const mode = document.getElementById('monte-carlo-seed-mode');
    mode.value = 'fixed'; mode.dispatchEvent(new Event('change', { bubbles: true }));
    const input = document.getElementById('monte-carlo-seed');
    input.value = '20260928'; input.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('calculateBtn').click();
  });
  await page.waitForFunction(p => !fullCalculationInProgress && simulationCompleted && distanceCalculated &&
    lastMonteCarloRunMetadata && lastMonteCarloRunMetadata !== p &&
    document.getElementById('fermi-summary').textContent.trim() !== '', prev, { timeout: 120000 });
  await prev.dispose();
}

async function readState(page) {
  return page.evaluate(() => {
    if (typeof renderDetectionPanel === 'function') renderDetectionPanel();
    if (typeof renderCalculationConsole === 'function') renderCalculationConsole();
    const text = id => (document.getElementById(id) || { textContent: '' }).textContent.replace(/\s+/g, ' ');
    const exported = buildJSONExportSnapshot();
    return {
      stage: getCurrentResultSemantics().key,
      primary: text('fermi-summary'),
      quick: text('detection-quick-result'),
      fermiContext: text('fermi-content'),
      panel: text('detection-results'),
      console: text('calc-console'),
      applicable: exported.results ? exported.results.detection_applicable : undefined,
      reason: exported.results ? exported.results.detection_not_applicable_reason : undefined,
      detection: exported.results ? exported.results.detection : undefined
    };
  });
}

const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(String(e)));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof getDetectionApplicability === 'function', null, { timeout: 60000 });

  const probabilityPhrase = /conditional chance of at least one modelled signal arriving now/;
  const reasonPhrase = /No transmitter probability is computed/;

  // 1) Startup filters: eligible host stars.
  await calculate(page);
  let s = await readState(page);
  if (/eligible-host-stars/.test(s.stage) && !probabilityPhrase.test(s.primary) && reasonPhrase.test(s.primary) &&
      /defined per modelled Earth-like candidate/.test(s.primary) && reasonPhrase.test(s.panel) && reasonPhrase.test(s.console) &&
      !/Technical SETI diagnostics/.test(s.fermiContext) && !s.quick &&
      s.applicable === false && s.detection === null && reasonPhrase.test(s.reason || '')) {
    pass('Host-star stage: no transmitter probability in the primary inference, Fermi context, detection panel, console or export; each states why.');
  } else {
    fail(`Host-star stage: ${JSON.stringify({ stage: s.stage, primary: s.primary.slice(0, 220), panel: s.panel.slice(0, 120), applicable: s.applicable, detection: s.detection })}`);
  }

  // 2) Exo-Earth stage.
  for (const id of ['N_p_star', 'f_composition', 'f_orbit']) {
    await page.evaluate(filterId => { if (!isResearchFilterEnabled(filterId)) document.querySelector(`[data-research-filter="${filterId}"]`).click(); }, id);
  }
  await calculate(page);
  s = await readState(page);
  if (/exo-earth-candidates/.test(s.stage) && probabilityPhrase.test(s.primary) &&
      /conditional model output under the assumed f_tx, L and H, not an empirical survey-detection probability/.test(s.primary) &&
      !reasonPhrase.test(s.primary) && s.applicable === true && s.detection && Number.isFinite(s.detection.probability_at_least_one_signal_arriving_pct)) {
    pass(`Exo-Earth stage: the signal-arrival probability (${s.detection.probability_at_least_one_signal_arriving_pct.toFixed(4)} %) is shown and labelled as a conditional model output; the export carries it.`);
  } else {
    fail(`Exo-Earth stage: ${JSON.stringify({ stage: s.stage, primary: s.primary.slice(0, 260), applicable: s.applicable, detection: !!s.detection })}`);
  }

  const geometryAgreement = await page.evaluate(() => {
    const core = computeDetectionFilter();
    const trace = buildConsoleDetectionTrace(core.N_planets);
    const exported = buildJSONExportSnapshot().results.detection;
    const consoleText = document.getElementById('calc-console').textContent;
    const panelText = document.getElementById('detection-results').textContent;
    return {
      coreFraction: core.horizon_fraction,
      traceFraction: trace.area_fraction,
      exportFraction: exported.horizon_fraction,
      coreAnnulusArea: core.detection_geometry.areaKpc2 * KPC_TO_LY * KPC_TO_LY,
      traceAnnulusArea: trace.geom_area,
      traceCoveredArea: trace.area_det,
      coreExpected: core.N_det,
      traceExpected: trace.N_det,
      exportExpected: exported.expected_arriving_signal_sources_within_H,
      coreNearest: core.d_nearest_arriving,
      traceNearest: trace.d_nearest_arriving,
      exportNearest: exported.nearest_arrival_source_conditional_ly,
      schemaVersion: exported.schema_version,
      obsoleteNearestPresent: ['nearest_detectable_ly', 'nearest_detectable_distance_scale_ly', 'nearest_detectable_beyond_horizon', 'nearest_active_conditional_ly'].some(key => key in exported),
      probabilityArriving: exported.probability_arriving_source_on_full_annulus,
      searchReach: exported.assumed_search_reach_H_ly,
      duration: exported.assumed_emission_duration_L_years,
      geometry: exported.detection_geometry,
      distanceNote: document.getElementById('distance-observer-note')?.textContent || '',
      quickGeometry: document.querySelector('.det-quick-geometry')?.textContent || '',
      diagramSource: document.querySelector('.det-geometry-caption small')?.textContent || '',
      consoleExact: /Exact observer-centred annulus intersection/.test(consoleText),
      panelExact: /exact overlap fraction/.test(panelText),
      diagramPct: document.querySelector('.det-geometry-caption strong')?.textContent.trim(),
      diagramDesc: document.getElementById('det-geometry-desc')?.textContent || ''
    };
  });
  const close = (x, y) => Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= 1e-12 * Math.max(1, Math.abs(x), Math.abs(y));
  if (close(geometryAgreement.coreFraction, geometryAgreement.traceFraction) &&
      close(geometryAgreement.coreFraction, geometryAgreement.exportFraction) &&
      close(geometryAgreement.coreAnnulusArea, geometryAgreement.traceAnnulusArea) &&
      close(geometryAgreement.traceCoveredArea,
        geometryAgreement.coreFraction * geometryAgreement.coreAnnulusArea) &&
      close(geometryAgreement.coreExpected, geometryAgreement.traceExpected) &&
      close(geometryAgreement.coreExpected, geometryAgreement.exportExpected) &&
      close(geometryAgreement.coreNearest, geometryAgreement.traceNearest) &&
      close(geometryAgreement.coreNearest, geometryAgreement.exportNearest) &&
      geometryAgreement.schemaVersion === 3 && !geometryAgreement.obsoleteNearestPresent &&
      geometryAgreement.probabilityArriving > 0 && geometryAgreement.searchReach === 30000 && geometryAgreement.duration === 30000 &&
      geometryAgreement.geometry?.observerKpc === 8 &&
      geometryAgreement.geometry?.boundarySource === 'milky_way_radial_boundaries' &&
      close(geometryAgreement.geometry?.innerKpc, 7) &&
      close(geometryAgreement.geometry?.outerKpc, 9) &&
      /radial annulus 7\.00-9\.00 kpc \(defaults 7-9\)/.test(geometryAgreement.quickGeometry) &&
      /Milky Way radial GHZ reference boundaries/.test(geometryAgreement.diagramSource) &&
      /Detection uses 7\.0-9\.0 kpc \(Milky Way radial GHZ reference boundaries\)/.test(geometryAgreement.distanceNote) &&
      close(s.detection.probability_at_least_one_signal_arriving_pct, 34.69354045209286) &&
      geometryAgreement.consoleExact && geometryAgreement.panelExact &&
      geometryAgreement.diagramPct === `${(100 * geometryAgreement.coreFraction).toFixed(1)}%` &&
      /Uniform projected 2D annulus/.test(geometryAgreement.diagramDesc)) {
    pass('At the Exo-Earth stage the core, calculation console, detection panel and JSON export agree on the exact H overlap, Poisson mean and finite conditional nearest arriving-signal source distance.');
  } else {
    fail(`Detection geometry differs across consumers: ${JSON.stringify(geometryAgreement)}.`);
  }

  const editedAnnulus = await page.evaluate(() => {
    const inner = document.getElementById('adv_ghz_inner');
    const outer = document.getElementById('adv_ghz_outer');
    const previous = [inner.value, outer.value];
    const moduleOff = !ADV.modules.radialGHZ.enabled;
    inner.value = '6';
    outer.value = '10';
    renderDetectionPanel();
    renderDistanceObserverNote();
    const detection = getDetectionGeometry();
    const radial = getRadialDistanceGeometry();
    const quickText = document.querySelector('.det-quick-geometry')?.textContent || '';
    inner.value = previous[0];
    outer.value = previous[1];
    renderDetectionPanel();
    renderDistanceObserverNote();
    return { moduleOff, detection, radial, quickText };
  });
  if (editedAnnulus.moduleOff &&
      editedAnnulus.detection.boundarySource === 'milky_way_radial_boundaries' &&
      editedAnnulus.detection.innerKpc === 6 && editedAnnulus.detection.outerKpc === 10 &&
      editedAnnulus.radial.innerKpc === 6 && editedAnnulus.radial.outerKpc === 10 &&
      /radial annulus 6\.00-10\.00 kpc \(defaults 7-9\)/.test(editedAnnulus.quickText)) {
    pass('Edited MW radial boundaries also define detection when the integrator is off; the quick summary reports the current 6–10 kpc annulus rather than claiming it is always 7–9.');
  } else {
    fail(`Edited MW detection boundaries are inconsistent: ${JSON.stringify(editedAnnulus)}.`);
  }

  const mixtureAgreement = await page.evaluate(() => {
    const mixed = computeDetectionMixtureForCurrentRun();
    const selected = computeDetectionFilter(getDetectionPanelBasis().count);
    const exported = buildJSONExportSnapshot().results.detection?.mc_mixture;
    const card = document.querySelector('.det-mixture-card');
    const q025 = mixed.probability_quantiles.find(q => q.level === 0.025);
    const q500 = mixed.probability_quantiles.find(q => q.level === 0.5);
    const q975 = mixed.probability_quantiles.find(q => q.level === 0.975);
    return {
      mixed, exported,
      q025, q500, q975,
      inputSamples: lastResults.length,
      validSamples: lastResults.filter(n => Number.isFinite(n) && n >= 0).length,
      selectedProbability: selected.p_detect_pct,
      selectedDisplayed: card?.querySelectorAll('strong')[0]?.textContent,
      mixedDisplayed: card?.querySelectorAll('strong')[1]?.textContent,
      quickNumbers: Array.from(document.querySelectorAll('.det-quick-cell strong'), el => el.textContent),
      quickText: document.getElementById('detection-quick-result')?.textContent || '',
      expectedSelectedDisplay: fmtPct(selected.p_detect_pct),
      expectedMixedDisplay: mixed ? fmtPct(100 * mixed.p_at_least_one_mc_mixture) : null,
      expectedRangeDisplay: fmtPct(100 * q025.probability) + '-' + fmtPct(100 * q975.probability),
      cardText: card?.textContent || '',
      expectedSelectedLabel: getDetectionPanelBasis().label
    };
  });
  if (mixtureAgreement.mixed && mixtureAgreement.exported &&
      mixtureAgreement.mixed.sample_count === mixtureAgreement.validSamples &&
      mixtureAgreement.mixed.sample_count > 0 &&
      mixtureAgreement.exported.input_count === mixtureAgreement.inputSamples &&
      mixtureAgreement.exported.sample_count === mixtureAgreement.validSamples &&
      mixtureAgreement.exported.skipped_count === mixtureAgreement.inputSamples - mixtureAgreement.validSamples &&
      close(mixtureAgreement.exported.probability_at_least_one_signal_arriving_pct,
        100 * mixtureAgreement.mixed.p_at_least_one_mc_mixture) &&
      close(mixtureAgreement.exported.jensen_upper_bound_pct,
        100 * mixtureAgreement.mixed.jensen_upper_bound) &&
      mixtureAgreement.exported.probability_quantile_convention ===
        mixtureAgreement.mixed.probability_quantile_convention &&
      mixtureAgreement.exported.sampled_model_probability_quantiles?.length === 3 &&
      close(mixtureAgreement.exported.sampled_model_probability_quantiles[0].probability_at_least_one_signal_arriving_pct,
        100 * mixtureAgreement.q025.probability) &&
      close(mixtureAgreement.exported.sampled_model_probability_quantiles[2].probability_at_least_one_signal_arriving_pct,
        100 * mixtureAgreement.q975.probability) &&
      mixtureAgreement.q025.probability <= mixtureAgreement.q500.probability &&
      mixtureAgreement.q500.probability <= mixtureAgreement.q975.probability &&
      close(mixtureAgreement.q500.probability, mixtureAgreement.selectedProbability / 100) &&
      mixtureAgreement.mixed.p_at_least_one_mc_mixture <= mixtureAgreement.mixed.jensen_upper_bound + 1e-12 &&
      mixtureAgreement.selectedDisplayed === mixtureAgreement.expectedSelectedDisplay &&
      mixtureAgreement.mixedDisplayed === mixtureAgreement.expectedMixedDisplay &&
      mixtureAgreement.quickNumbers[1] === mixtureAgreement.expectedSelectedDisplay &&
      mixtureAgreement.quickNumbers[2] === mixtureAgreement.expectedMixedDisplay &&
      mixtureAgreement.quickText.includes(mixtureAgreement.expectedSelectedLabel) &&
      mixtureAgreement.quickText.includes(mixtureAgreement.expectedRangeDisplay) &&
      mixtureAgreement.cardText.includes(mixtureAgreement.expectedRangeDisplay) &&
      /not a confidence interval from observations/.test(mixtureAgreement.cardText) &&
      /Conditional on user-supplied/.test(mixtureAgreement.quickText) &&
      /current Monte Carlo run/.test(mixtureAgreement.quickText) &&
      mixtureAgreement.cardText.includes(mixtureAgreement.expectedSelectedLabel) &&
      /model assumptions, not an observational posterior/.test(mixtureAgreement.cardText)) {
    pass('MC mixture and sampled range: card, quick summary and JSON agree with the pure mean and transformed count quantiles; MC q50 matches the selected-count probability, and Jensen bounds the mixture.');
  } else {
    fail(`MC mixture panel/export mismatch: ${JSON.stringify(mixtureAgreement)}.`);
  }

  const deterministicView = await page.evaluate(() => {
    const mixedBefore = computeDetectionMixtureForCurrentRun();
    setFermiMode('dt');
    const basis = getDetectionPanelBasis();
    const selected = computeDetectionFilter(basis.count);
    const quick = document.getElementById('detection-quick-result');
    const shown = Array.from(quick.querySelectorAll('.det-quick-cell strong'), el => el.textContent);
    const exported = buildJSONExportSnapshot().results.detection;
    const mixedAfter = computeDetectionMixtureForCurrentRun();
    const result = {
      basisMode: basis.mode, label: basis.label, quickText: quick.textContent,
      selectedShown: shown[1], mixedShown: shown[2],
      selectedProbability: selected.p_detect_pct,
      selectedExpected: fmtPct(selected.p_detect_pct),
      mixedExpected: fmtPct(100 * mixedBefore.p_at_least_one_mc_mixture),
      exportBasis: exported.detection_count_basis,
      exportSelected: exported.probability_at_least_one_signal_arriving_pct,
      exportMixed: exported.mc_mixture?.probability_at_least_one_signal_arriving_pct,
      mixedBefore: mixedBefore.p_at_least_one_mc_mixture,
      mixedAfter: mixedAfter.p_at_least_one_mc_mixture
    };
    setFermiMode('mc');
    return result;
  });
  if (deterministicView.basisMode === 'dt' && deterministicView.label === 'deterministic result' &&
      /P at selected DT count/.test(deterministicView.quickText) &&
      /current Monte Carlo run/.test(deterministicView.quickText) &&
      deterministicView.selectedShown === deterministicView.selectedExpected &&
      deterministicView.mixedShown === deterministicView.mixedExpected &&
      deterministicView.exportBasis === deterministicView.label &&
      close(deterministicView.exportSelected, deterministicView.selectedProbability) &&
      close(deterministicView.exportMixed, 100 * deterministicView.mixedBefore) &&
      close(deterministicView.mixedBefore, deterministicView.mixedAfter)) {
    pass('Switching to the deterministic Fermi basis changes only the selected-count probability; the separately labelled MC mixture still uses the current MC run.');
  } else {
    fail(`DT/MC detection comparison is inconsistent: ${JSON.stringify(deterministicView)}.`);
  }

  const outsideDiagram = await page.evaluate(() => {
    const observer = document.getElementById('distance-observer-R');
    const reach = document.getElementById('detection-H');
    const oldObserver = observer.value;
    const oldReach = reach.value;
    observer.value = '2';
    reach.value = '1000';
    renderDetectionPanel();
    const fraction = computeDetectionFilter().horizon_fraction;
    const diagram = document.querySelector('.det-geometry-caption')?.textContent || '';
    const description = document.getElementById('det-geometry-desc')?.textContent || '';
    observer.value = oldObserver;
    reach.value = oldReach;
    renderDetectionPanel();
    return { fraction, diagram, description };
  });
  if (outsideDiagram.fraction === 0 && /0\.0%/.test(outsideDiagram.diagram) && /observer at 2\.00 kiloparsecs/.test(outsideDiagram.description)) {
    pass('The reach diagram updates to zero overlap when the observer is outside the annulus and the assumed reach is shorter than the empty gap.');
  } else {
    fail(`Outside-observer reach diagram is inconsistent: ${JSON.stringify(outsideDiagram)}.`);
  }

  const separatedControls = await page.evaluate(() => {
    const lifetime = document.getElementById('detection-L');
    const reach = document.getElementById('detection-H');
    const baseline = computeDetectionFilter();
    lifetime.value = '60000';
    const doubledL = computeDetectionFilter();
    lifetime.value = '30000';
    reach.value = '15000';
    const reducedH = computeDetectionFilter();
    reach.value = '30000';
    renderDetectionPanel();
    return {
      baseExpected: baseline.N_det, baseFraction: baseline.horizon_fraction, baseTime: baseline.p_temporal_pct,
      doubledExpected: doubledL.N_det, doubledFraction: doubledL.horizon_fraction,
      reducedFraction: reducedH.horizon_fraction, reducedTime: reducedH.p_temporal_pct
    };
  });
  if (close(separatedControls.doubledExpected, 2 * separatedControls.baseExpected) &&
      close(separatedControls.doubledFraction, separatedControls.baseFraction) &&
      separatedControls.reducedFraction < separatedControls.baseFraction &&
      close(separatedControls.reducedTime, separatedControls.baseTime)) {
    pass('Changing L at fixed H changes only timing; changing H at fixed L changes only the exact search-area fraction.');
  } else {
    fail(`The L and H controls are still coupled: ${JSON.stringify(separatedControls)}.`);
  }

  const weightedDisplay = await page.evaluate(() => {
    const oldName = galaxyName;
    const oldSettings = isGalaxySettingsEnabled;
    const fields = ['galaxy-diameter', 'detection-L', 'detection-H'];
    const oldValues = Object.fromEntries(fields.map(id => [id, document.getElementById(id).value]));
    galaxyName = 'Custom Galaxy X';
    isGalaxySettingsEnabled = true;
    document.getElementById('galaxy-diameter').value = '30000000000';
    document.getElementById('detection-L').value = '5000000000';
    document.getElementById('detection-H').value = '10000000000';
    renderDetectionPanel();
    renderCalculationConsole();
    const core = computeDetectionFilter();
    const trace = buildConsoleDetectionTrace(core.N_planets);
    const exported = buildJSONExportSnapshot().results.detection;
    const panel = document.getElementById('detection-results').textContent;
    const result = {
      constant: core.timing_factor_constant,
      baseline: core.p_temporal_pct,
      effective: core.N_within > 0 ? 100 * core.N_det / core.N_within : null,
      traceExpected: trace.N_det,
      coreExpected: core.N_det,
      exportExpected: exported.expected_arriving_signal_sources_within_H,
      exportConstant: exported.timing_factor_constant_across_full_annulus,
      exportBaseline: exported.baseline_L_over_Tgal_pct,
      exportEffective: exported.mean_arrival_probability_within_H_pct,
      panelWeighted: /mean p_arrive\(d\) inside H/.test(panel),
      panelIntegral: /∫/.test(panel),
      boundarySource: core.detection_geometry?.boundarySource,
      quickProxy: /diameter-scaled annulus proxy/.test(document.querySelector('.det-quick-geometry')?.textContent || '')
    };
    galaxyName = oldName;
    isGalaxySettingsEnabled = oldSettings;
    for (const id of fields) document.getElementById(id).value = oldValues[id];
    renderDetectionPanel();
    renderCalculationConsole();
    return result;
  });
  if (weightedDisplay.constant === false && weightedDisplay.exportConstant === false &&
      weightedDisplay.effective < weightedDisplay.baseline - 1 &&
      close(weightedDisplay.coreExpected, weightedDisplay.traceExpected) &&
      close(weightedDisplay.coreExpected, weightedDisplay.exportExpected) &&
      close(weightedDisplay.baseline, weightedDisplay.exportBaseline) &&
      close(weightedDisplay.effective, weightedDisplay.exportEffective) &&
      weightedDisplay.panelWeighted && weightedDisplay.panelIntegral &&
      weightedDisplay.boundarySource === 'galaxy_diameter_fractions' && weightedDisplay.quickProxy) {
    pass('Large Galaxy X: the panel, console and JSON use the distance-weighted arrival factor rather than displaying L/T as the result.');
  } else {
    fail(`Large Galaxy X display/export mismatch: ${JSON.stringify(weightedDisplay)}.`);
  }

  const zeroPrior = await page.evaluate(() => {
    const fraction = document.getElementById('detection-f_tx');
    const reach = document.getElementById('detection-H');
    const oldFraction = fraction.value;
    const oldReach = reach.value;
    fraction.value = '0';
    renderDetectionPanel();
    const core = computeDetectionFilter();
    const exported = buildJSONExportSnapshot().results.detection;
    const panel = document.getElementById('detection-results').textContent;
    const stepTwo = document.querySelector('.det-step-grid > div:nth-child(3) > div:nth-child(2)')?.textContent;
    reach.value = '0';
    renderDetectionPanel();
    const noOverlap = computeDetectionFilter();
    renderCalculationConsole();
    const noOverlapTrace = buildConsoleDetectionTrace(noOverlap.N_planets);
    const consoleExplainsUndefined = /average arrival factor within reach is undefined/.test(document.getElementById('calc-console').textContent);
    const noOverlapExport = buildJSONExportSnapshot().results.detection;
    const noOverlapStep = document.querySelector('.det-step-grid > div:nth-child(3) > div:nth-child(2)')?.textContent;
    const noOverlapMixture = computeDetectionMixtureForCurrentRun();
    fraction.value = oldFraction;
    reach.value = oldReach;
    renderDetectionPanel();
    renderCalculationConsole();
    return {
      expected: core.N_det,
      geometricFraction: core.horizon_fraction,
      averageArrival: core.mean_arrival_probability_within_H,
      exportAverage: exported.mean_arrival_probability_within_H_pct,
      panelShowsGeometry: panel.includes(fmtPct(100 * core.horizon_fraction)),
      stepTwo,
      noOverlapAverage: noOverlap.mean_arrival_probability_within_H,
      noOverlapTraceAverage: noOverlapTrace.effective_arrival_factor_within_H,
      consoleExplainsUndefined,
      noOverlapExportAverage: noOverlapExport.mean_arrival_probability_within_H_pct,
      noOverlapStep,
      noOverlapMixture
    };
  });
  if (zeroPrior.expected === 0 && zeroPrior.geometricFraction > 0 &&
      zeroPrior.averageArrival > 0 && close(zeroPrior.exportAverage, 100 * zeroPrior.averageArrival) &&
      zeroPrior.panelShowsGeometry && zeroPrior.stepTwo !== '0%' &&
      zeroPrior.noOverlapAverage === null && zeroPrior.noOverlapTraceAverage === null &&
      zeroPrior.consoleExplainsUndefined && zeroPrior.noOverlapExportAverage === null &&
      zeroPrior.noOverlapMixture?.p_at_least_one_mc_mixture === 0 &&
      /N\/A/.test(zeroPrior.noOverlapStep || '')) {
    pass('Zero f_tx retains the independent geometric and arrival factors; zero H makes the within-reach average undefined, not a fabricated zero.');
  } else {
    fail(`Zero-prior/zero-reach display is inconsistent: ${JSON.stringify(zeroPrior)}.`);
  }

  await page.setViewportSize({ width: 390, height: 900 });
  // Resolve the new media query before collecting transitions. Wait for the
  // button to settle, not for a passing height: a too-small button must fail.
  await page.locator('#recomputeDetBtn').evaluate(async button => {
    button.getBoundingClientRect();
    const resizing = button.getAnimations().filter(a => a.transitionProperty === 'min-height');
    await Promise.all(resizing.map(a => a.finished));
  });
  const narrowLayout = await page.evaluate(() => ({
    controlHeights: ['detection-L', 'detection-H', 'detection-f_tx', 'recomputeDetBtn']
      .map(id => document.getElementById(id).getBoundingClientRect().height),
    columns: getComputedStyle(document.querySelector('.det-step-grid')).gridTemplateColumns.split(' ').length,
    noOverflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    assumptionNotesCollapsed: !document.querySelector('.det-method-notes').open,
    quickColumns: getComputedStyle(document.querySelector('.det-quick-grid')).gridTemplateColumns.split(' ').length,
    quickBeforeDetails: document.getElementById('detection-quick-result').getBoundingClientRect().top <
      document.querySelector('.det-geometry-figure').getBoundingClientRect().top
  }));
  await page.setViewportSize({ width: 1280, height: 900 });
  if (narrowLayout.controlHeights.every(h => h >= 44) && narrowLayout.columns === 1 &&
      narrowLayout.noOverflow && narrowLayout.assumptionNotesCollapsed &&
      narrowLayout.quickColumns === 2 && narrowLayout.quickBeforeDetails) {
    pass('At 390 px the L, H, f_tx and update controls are at least 44 px high, the concise result precedes the full calculation, detailed steps use one column, and method notes stay in a closed disclosure.');
  } else {
    fail(`Narrow detection layout: ${JSON.stringify(narrowLayout)}.`);
  }

  // 3) Exo-Earth stage without the star count: per-star yield.
  await page.evaluate(() => { if (isResearchFilterEnabled('N_GHZ')) document.querySelector('[data-research-filter="N_GHZ"]').click(); });
  await calculate(page);
  s = await readState(page);
  const perStarMixture = await page.evaluate(() => ({
    core: computeDetectionMixtureForCurrentRun(),
    card: !!document.querySelector('.det-mixture-card')
  }));
  if (/per-star-yield/.test(s.stage) && !probabilityPhrase.test(s.primary) && /per-star yield/.test(s.reason || '') &&
      s.applicable === false && s.detection === null && !s.quick &&
      perStarMixture.core === null && !perStarMixture.card) {
    pass('Per-star yield: no transmitter probability; the reason names the missing star count.');
  } else {
    fail(`Per-star yield: ${JSON.stringify({ stage: s.stage, primary: s.primary.slice(0, 220), reason: s.reason, applicable: s.applicable })}`);
  }

  if (pageErrors.length) fail(`Page errors: ${pageErrors.slice(0, 3).join(' | ')}`);
} finally {
  if (browser) await browser.close();
  server.kill();
}

finish();
