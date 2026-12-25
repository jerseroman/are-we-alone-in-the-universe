#!/usr/bin/env node
// Exercise the real event handlers, both narrative modes and the JSON export.
import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('geometry and signal regression');
const check = (ok, message, details) => ok ? pass(message) : fail(`${message} ${JSON.stringify(details)}`);
const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && /NaN|Infinity|<svg>|attribute/i.test(m.text())) errors.push(m.text()); });
  await page.goto(url, { waitUntil: 'networkidle' });
  const click = id => page.locator('#' + id).evaluate(el => el.click());
  const write = (id, value) => page.locator('#' + id).evaluate((el, next) => {
    el.value = String(next);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
  const calculate = async () => {
    await click('calculateBtn');
    await page.waitForFunction(() => simulationCompleted && distanceCalculated && hasDeterministicCalculation &&
      !fullCalculationInProgress, null, { timeout: 60000 });
  };
  const measure = () => page.evaluate(() => {
    const json = buildJSONExportSnapshot();
    const results = json.results;
    const probability = results.detection?.probability_at_least_one_signal_arriving_pct;
    const str = Number.isFinite(probability) ? fmtPct(probability) : '';
    const rendered = id => document.getElementById(id)?.textContent || '';
    const summary = rendered('fermi-summary');
    const technical = rendered('fermi-content');
    return {
      context: results.fermi_context, probability, str,
      visible: document.getElementById('fermi-box').classList.contains('visible') && !!summary,
      quick: document.querySelector('.det-quick-cell:nth-child(2) strong')?.textContent,
      summaryCurrent: summary.includes('search reach H is ' + str + '.'),
      technicalCurrent: technical.includes('timing window: ' + str + '.'),
      distance: results.displayed_distance_value_ly, displayed: rendered('distance'),
      radial: results.distance_radial_ly, model: results.active_distance_model,
      staleOdds: /1 in Infinity|NaN|Fermi-paradox tension is/.test(summary + technical + rendered('detection-quick-result')),
      count: deterministicPlanets, median: mcMedianQ50,
      slab: results.radial_3d_comparison,
      savedModels: json.galaxy_settings.controls, role: json.galaxy_settings.earth_distance_role
    };
  });

  await write('iterations', 1000);
  await page.selectOption('#monte-carlo-seed-mode', 'fixed');
  await write('monte-carlo-seed', 138);
  await calculate();
  const stars = await measure();
  check(stars.count === 600000000 && stars.model === '3D GHZ disk' &&
    stars.distance > 6.5 && stars.distance < 7 && stars.radial > 0.6 && stars.radial < 0.75 &&
    stars.visible && !stars.staleOdds &&
    stars.context.signal_travel_years === null && stars.context.round_trip_years === null &&
    stars.context.tension === null && stars.context.historical_context === null,
    'Startup shows a modelled 3D disk distance near 6.7 ly, retains the radial projection near 0.67 ly, and infers no radio travel time.', stars);
  await page.locator('#radial-slab-comparison summary').click();
  await page.waitForFunction(() => getActiveDistanceSnapshot().radialSlabComparison !== null);
  const withSlab = await measure();
  check(stars.slab === null && withSlab.slab.count === stars.median && withSlab.slab.thickness_ly === 1000 &&
    withSlab.slab.distance_ly > stars.radial && withSlab.slab.projected_distance_ly === stars.radial &&
    withSlab.distance === stars.distance && withSlab.context.signal_travel_years === null &&
    /ly in 3D/.test(withSlab.displayed), 'Opt-in radial 3D comparison uses the primary count and does not replace the headline or signal basis.', withSlab);

  await page.evaluate(() => {
    for (const id of ['N_p_star', 'f_composition', 'f_orbit']) {
      if (!isResearchFilterEnabled(id)) document.querySelector(`[data-research-filter="${id}"]`).click();
    }
  });
  await calculate();
  const planets = await measure();
  check(planets.slab === null && planets.probability > 0 && planets.distance > 0 &&
    planets.context.signal_travel_years === planets.distance && !!planets.context.historical_context,
    'An eligible population uses the 3D reference for hypothetical travel time and context.', planets);
  await click('model-3d-disk');
  await calculate();
  const projected = await measure();
  check(projected.model === 'radial GHZ density' && projected.distance === projected.radial &&
    projected.context.signal_travel_years === null && projected.context.historical_context === null &&
    /projected 2D/i.test(projected.context.historical_context_omitted_reason) &&
    projected.probability === planets.probability,
    'Disabling the disk selects the projected radial comparison without a travel time or any change to SETI probability.', projected);
  await click('model-3d-disk');
  await calculate();
  await click('fermi-mode-dt');
  for (const [field, restore] of [['detection-f_tx', 0.01], ['detection-L', 30000], ['detection-H', 30000]]) {
    await write(field, 0);
    for (const mode of ['dt', 'mc']) {
      if (mode === 'mc') await click('fermi-mode-mc');
      const s = await measure();
      check(s.context.fermi_mode === mode && s.probability === 0 && s.quick === '0%' && s.summaryCurrent &&
        s.technicalCurrent && !s.staleOdds && s.median === planets.median && s.count === planets.count,
        `${field} = 0: ${mode} quick result, interpretation, diagnostics and JSON agree without resampling.`, s);
    }
    await write(field, restore);
    await click('fermi-mode-dt');
    const s = await measure();
    check(s.probability > 0 && s.quick === s.str && s.summaryCurrent && s.technicalCurrent,
      `Restoring ${field} updates both rendered probabilities.`, s);
  }
  await click('det-preset-optimistic');
  const preset = await measure();
  check(preset.probability > 0 && preset.quick === preset.str && preset.summaryCurrent && preset.technicalCurrent,
    'The transmitter preset also refreshes the current interpretation.', preset);

  await click('model-radial');
  await calculate();
  const spatial = await measure();
  check(spatial.context.signal_travel_years > 0 && spatial.context.round_trip_years === 2 * spatial.context.signal_travel_years &&
    spatial.context.tension === null && spatial.savedModels['model-radial'] === false && spatial.savedModels['model-3d-disk'] === true,
    'An eligible 3D reference gives explicitly hypothetical times, no tension bucket; model switches stay in JSON.', spatial);
  await click('model-3d-disk');
  await click('model-3d-sphere');
  await calculate();
  const disk = await measure();
  check(disk.distance > 0 && disk.context.signal_travel_years === null,
    'A uniform projected disk is also ineligible for light-travel estimates.', disk);
  await click('model-2d');
  await calculate();
  const none = await measure();
  check(none.visible && none.count === planets.count && none.distance === null && none.context.signal_travel_years === null &&
    none.summaryCurrent && none.technicalCurrent && /No geometric distance model/i.test(none.displayed),
    'All distance models off retains the count, interpretation and independent detection scenario.', none);

  await click('model-radial');
  await click('enable-galaxy-settings');
  await calculate();
  const custom = await measure();
  await write('galaxy-earth-distance', 1500000);
  const withMetadata = await measure();
  check(withMetadata.role === 'metadata_only_internal_observer' && withMetadata.savedModels['galaxy-earth-distance'] === '1500000' &&
    withMetadata.distance === custom.distance && withMetadata.probability === custom.probability && withMetadata.visible,
    'Galaxy X exports the optional Earth distance without invalidating the internal-observer calculation.', withMetadata);
  await click('enable-galaxy-settings');
  await click('galaxy-annulus-count');
  for (const [inner, outer] of [['', 9], [7, ''], [9, 9], [-1, 9], [7, 31]]) {
    await write('adv_ghz_inner', inner);
    await write('adv_ghz_outer', outer);
    await click('calculateBtn');
    const invalid = await page.evaluate(() => ({
      blocked: !simulationCompleted && !distanceCalculated && !hasDeterministicCalculation && !fullCalculationInProgress,
      error: getGalacticDensityConfigurationError(), visible: !document.getElementById('radial-boundary-warning').hidden,
      geometry: buildDistanceScenario(100).kind, detection: computeDetectionEstimateForCount(100),
      invalidCount: !computeRadialGHZDetails().valid, profile: buildRadialGHZDensityProfile() === null,
      blockedOverlay: document.getElementById('galaxy-annulus-band').getAttribute('visibility') === 'hidden',
      reason: getActiveDistanceSnapshot().displayedDistanceLabel
    }));
    check(invalid.blocked && invalid.error && invalid.visible && invalid.invalidCount && invalid.profile &&
      invalid.geometry === 'not-applicable' && invalid.detection === null && invalid.blockedOverlay && !/per-star/.test(invalid.reason),
      `Invalid interval ${JSON.stringify([inner, outer])} is rejected in every consumer.`, invalid);
  }
  await write('adv_ghz_inner', 7);
  await write('adv_ghz_outer', 9);
  for (const [id, value] of [['adv_scale_length', 2.6], ['adv_met_thresh', -1]]) {
    await write(id, '');
    await click('calculateBtn');
    const invalid = await page.evaluate(() => !simulationCompleted && !distanceCalculated &&
      !!getGalacticDensityConfigurationError() && !computeRadialGHZDetails().valid &&
      buildRadialGHZDensityProfile() === null && computeDetectionEstimateForCount(100) === null);
    check(invalid, `A blank ${id} cannot silently switch the radial shape.`);
    await write(id, value);
  }
  await calculate();
  const restored = await measure();
  check(restored.distance > 0 && restored.visible && await page.locator('#radial-boundary-warning').isHidden(),
    'Valid bounds restore both geometry and calculation.', restored);
  check(!errors.length, 'No browser exceptions or invalid SVG coordinates.', errors);
} finally {
  if (browser) await browser.close();
  server.kill();
}
finish();
