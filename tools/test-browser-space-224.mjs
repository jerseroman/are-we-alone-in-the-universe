// Regression checks against the actual, isolated browser application, not a mock DOM.
import assert from 'node:assert/strict';
import { launchBrowser } from './lib/browser-harness.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'en-US', reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../index.html', import.meta.url).href);
  const calculate = async () => {
    await page.evaluate(() => {
      byId('iterations').value = '1000';
      byId('monte-carlo-seed-mode').value = 'fixed';
      byId('monte-carlo-seed').value = '224';
      byId('calculateBtn').click();
    });
    await page.waitForFunction(() => simulationCompleted && distanceCalculated && !fullCalculationInProgress);
  };
  await page.evaluate(() => {
    byId('enable-galaxy-settings').click();
    for (const id of ['N_p_star','f_composition','f_orbit']) {
      document.querySelector('[data-research-filter="' + id + '"]').click();
    }
    byId('galaxy-data-tab-gaia').click();
  });
  for (const id of ['gaia','twomass','apogee']) {
    const status = await page.evaluate(key => {
      byId('galaxy-data-tab-' + key).click();
      const read = () => byId('galaxy-data-panel-' + key).querySelector('[data-galaxy-data-uncertainty]').textContent;
      const fixed = read();
      byId('mc-radial-total').click();
      const sampled = read();
      byId('mc-radial-total').click();
      return { fixed, sampled, reverted: read(), radial: byId('galaxy-scaling-radial').checked,
        disabled: byId('galaxy-total-stars').disabled && byId('galaxy-ghz-fraction').disabled };
    }, id);
    assert.ok(status.radial && status.disabled);
    assert.match(status.fixed, /normalization are fixed/);
    assert.match(status.sampled, /sample the disk star-count normalization/);
    assert.equal(status.reverted, status.fixed);
  }
  await page.evaluate(() => byId('galaxy-data-tab-gaia').click());
  await calculate();
  const formulas = await page.evaluate(() => byId('calc-console').textContent);
  assert.ok(formulas.includes('N_{\\mathrm{tot}} &=') && formulas.split('N_{\\mathrm{GHZ}} &=').length >= 3);
  const source = await page.evaluate(() => {
    byId('galaxy-scaling-simple').click();
    for (const [id,value] of [['galaxy-total-stars',10000],['galaxy-ghz-fraction',.1]]) {
      byId(id).value = value;
      byId(id).dispatchEvent(new Event('input',{bubbles:true}));
    }
    const snapshot = buildJSONExportSnapshot();
    return [getEffectiveNGHZ().value,getNGHZSource(),ADV.modules.radialGHZ.enabled,
      getActiveGalacticDensityProfileId(),byId('galaxy-scaling-simple').checked,byId('galaxy-total-stars').disabled,
      getUniverseDenominatorPlan().stars,snapshot.workspace.scaling,snapshot.workspace.modules.radialGHZ];
  });
  assert.deepEqual(source,[1000,'simple_galaxy_scaling',false,null,true,false,10000,'simple',false]);
  process.stdout.write('PASS: selected source, profile uncertainty, radial trace and normalization.\n');

  const invalid = await page.evaluate(() => {
    byId('galaxy-scaling-radial').click();
    const fixed = getRobustEnvelopeCoverageDescriptor().fixedActiveAdvancedControls;
    const invalid = [501,1000000000,20.5,19,'',-1].map(n => {
      byId('adv_radial_bins').value = n;
      return !!getGalacticDensityConfigurationError() && getPopulationInputError()?.id === 'adv_radial_bins' &&
        !computeRadialGHZDetails().valid && !buildRadialGHZDensityProfile() && !getGalacticModelDiagnostics().available;
    });
    byId('adv_radial_bins').value = 100;
    return { fixed, invalid, valid: !getPopulationInputError() && !getGalacticDensityConfigurationError() };
  });
  assert.ok(invalid.fixed.includes('adv_radial_bins') && invalid.invalid.every(Boolean) && invalid.valid);
  const thickness = await page.evaluate(() => {
    byId('galaxy-scaling-simple').click();
    byId('detection-geometry').value = 'radial3d';
    const thickness = byId('galaxy-thickness');
    const change = value => {
      thickness.value = value;
      thickness.dispatchEvent(new Event('input',{bubbles:true}));
    };
    const bad = [0,'',-100].map(value => {
      change(value);
      return !thickness.validity.valid && !getDistanceApplicability().applicable && !!getDetectionConfigurationError() &&
        buildDistanceScenario(1e7).fermiDistance === null &&
        !Number.isFinite(comparisonNearestDistanceLy('3d-disk',1e7)) &&
        Number.isFinite(comparisonNearestDistanceLy('2d',1e7)) && getPopulationApplicability().applicable;
    });
    byId('model-3d-disk').checked = false;
    byId('detection-geometry').value = 'uniform2d';
    const independent = getDistanceApplicability().applicable && !getDetectionConfigurationError();
    byId('model-3d-disk').checked = true;
    byId('detection-geometry').value = 'radial3d';
    change(1000);
    return { bad, independent, valid: thickness.validity.valid && getDistanceApplicability().applicable && !getDetectionConfigurationError() };
  });
  assert.ok(thickness.bad.every(Boolean) && thickness.independent && thickness.valid);
  process.stdout.write('PASS: radial resolution bounds before integration; thickness scoped to 3D geometry.\n');

  await page.evaluate(() => {
    byId('galaxy-diameter').value = 55000;
    byId('detection-geometry').value = 'uniform2d';
  });
  await calculate();
  const odds = await page.evaluate(() => {
    const run = runMonteCarloSimulation({ samples: 64, seed: 224 });
    return { count: deterministicPlanets, distance: getDistanceApplicability().applicable,
      signals: getDetectionApplicability().applicable, summary: byId('fermi-box').textContent,
      marginal: run.marginalExistenceProbability, expected: run.results.reduce((sum,n) => sum - Math.expm1(-n),0)/run.n };
  });
  assert.ok(Math.abs(odds.count - 5.04) < 1e-10 && !odds.distance && odds.signals);
  assert.ok(Math.abs(odds.marginal - odds.expected) < 1e-12 && odds.marginal > 0);
  assert.match(odds.summary, /Existence odds/i);
  await page.evaluate(() => {
    byId('galaxy-diameter').value = 100000;
    byId('galaxy-total-stars').value = 2e11;
    byId('detection-H').value = 100000;
  });
  await calculate();
  const reach = await page.evaluate(() => {
    const old = lastResults;
    const flat = byId('distance').textContent;
    byId('detection-geometry').value = 'radial3d';
    byId('detection-geometry').dispatchEvent(new Event('change', { bubbles:true }));
    return { flat, volume: byId('distance').textContent, same: old === lastResults && simulationCompleted,
      narrative: byId('fermi-box').textContent, trace: byId('calc-console').textContent,
      diagram: byId('det-geometry-desc')?.textContent };
  });
  assert.ok(reach.same);
  assert.match(reach.flat, /diameter-scaled annulus proxy/);
  assert.match(reach.volume, /SETI uses the shared radial density/);
  assert.doesNotMatch(reach.volume, /diameter-scaled annulus proxy/);
  for (const text of [reach.narrative,reach.trace,reach.diagram]) assert.match(text, /100,000.{0,100}effective radius within the model/i);
  assert.deepEqual(await page.evaluate(() => {
    const read = () => [galaxyScalingMode, getNGHZSource()];
    byId('toggle-radialGHZ').click();
    const enabled = read();
    byId('toggle-radialGHZ').click();
    return [enabled,read()];
  }), [['radial','radial_ghz_integrator'],['manual','manual_raw_N_GHZ']]);
  assert.deepEqual(errors,[]);
  process.stdout.write('PASS: count-only Poisson odds and independent SETI geometry, entered H vs clipped reach.\n');
} finally {
  await browser.close();
}
