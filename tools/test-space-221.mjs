// Regression cases from the independent 2.20 audit, run against the public page.
import assert from 'node:assert/strict';
import { launchBrowser } from './lib/browser-harness.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'en-US', reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../index.html', import.meta.url).href);
  const close = (x, y, tol = 1e-10) => assert.ok(Number.isFinite(x) && Math.abs(x - y) <= tol * Math.abs(y), x + ' vs ' + y);
  const finish = () => page.waitForFunction(() => simulationCompleted && distanceCalculated && !fullCalculationInProgress);

  const simple = await page.evaluate(() => {
    byId('enable-galaxy-settings').click();
    byId('galaxy-scaling-simple').click();
    const invalid = ['', '0', '-1'].map(total => {
      byId('galaxy-total-stars').value = total;
      byId('calculateBtn').click();
      const { source, value } = getEffectiveNGHZ();
      return source === 'simple_galaxy_scaling' && Number.isNaN(value) &&
        !hasDeterministicCalculation && !simulationCompleted && !!byId('calculation-status').textContent;
    });
    byId('galaxy-total-stars').value = '1';
    byId('galaxy-ghz-fraction').value = '0.05';
    const tiny = getEffectiveNGHZ().value;
    byId('galaxy-ghz-fraction').value = '0';
    const zero = getEffectiveNGHZ().value;
    byId('galaxy-ghz-fraction').value = '';
    return { invalid, tiny, zero, blank: !!getGalacticDensityConfigurationError() };
  });
  assert.deepEqual(simple, { invalid: [true, true, true], tiny: .05, zero: 0, blank: true });

  const checks = await page.evaluate(() => {
    byId('galaxy-ghz-fraction').value = '0.05';
    byId('galaxy-total-stars').value = '200000000000';
    byId('galaxy-scaling-radial').click();
    return [[100000,9],[20000,9],[20000,10],[100000,10],[100000,10.1],[100000,10]].map(([diameter, outer]) => {
      byId('galaxy-diameter').value = diameter;
      byId('adv_ghz_outer').value = outer;
      const d = getGalacticModelDiagnostics();
      return [d.available, d.comparisonRows.length];
    });
  });
  assert.deepEqual(checks, [[true,3],[false,0],[false,0],[true,3],[true,3],[true,3]]);

  await page.evaluate(() => {
    byId('galaxy-scaling-simple').click();
    for (const id of ['N_p_star','f_composition','f_orbit']) setResearchFilterEnabled(id,true);
    byId('adv_ghz_outer').value = '9';
    byId('galaxy-diameter').value = '20000';
    byId('detection-geometry').value = 'radial3d';
    byId('iterations').value = '1000';
    byId('calculateBtn').click();
  });
  await finish();
  const small = await page.evaluate(() => {
    const snapshot = buildJSONExportSnapshot().results;
    const weighted = computeDetectionEstimateForCount(deterministicPlanets);
    const issue = byId('detection-results').textContent;
    const distances = ['2d','3d-disk','3d-sphere'].map(m => comparisonNearestDistanceLy(m,10));
    distances.push(expectedRadialNearestDistanceLy(10), expectedRadialSlabNearestDistanceLy(10));
    const change = value => {
      byId('detection-geometry').value = value;
      byId('detection-geometry').dispatchEvent(new Event('change', { bubbles: true }));
      return computeDetectionEstimateForCount(deterministicPlanets);
    };
    const flat = change('uniform2d')?.N_det;
    const switched = change('radial3d');
    return { count: deterministicPlanets, weighted, issue, noDistance: distances.every(d => !Number.isFinite(d)),
      distance: getDistanceApplicability().applicable, exported: snapshot.detection,
      flat, switched };
  });
  close(small.count, 50400000);
  assert.ok(small.noDistance && !small.distance && small.weighted === null && small.exported === null && small.flat > 0);
  assert.match(small.issue, /Galaxy X radius/);
  assert.match(small.issue, /observer outside the Galaxy X disk/);
  assert.equal(small.switched, null);

  await page.reload();
  const profile = await page.evaluate(() => {
    const ref = computeRadialGHZDetails();
    const rings = [0.5, 2.6, 10].map(adv_scale_length => {
      const ring = (adv_ghz_inner, adv_ghz_outer) => computeRadialGHZDetails({ adv_ghz_inner, adv_ghz_outer, adv_scale_length, adv_met_thresh: 0 });
      return [ring(7,13),ring(13,30),ring(7,30)];
    });
    ADV.enabled = ADV.modules.radialGHZ.enabled = true;
    byId('adv_ghz_inner').value = '19';
    byId('adv_ghz_outer').value = '20';
    byId('adv_met_thresh').value = '0.2';
    const rare = computeRadialGHZDetails();
    const run = runMonteCarloSimulation({ samples: 32, seed: 221 });
    byId('mc-radial-total').checked = true;
    const evaluate = makeRadialCountEvaluator();
    const sampled = evaluate({ adv_N_total_stars: 1e11 }).N_GHZ;
    const crossings = [.49, .51].map(expected => {
      const inputs = { adv_N_total_stars: expected * rare.N_total / rare.N_weighted };
      return [expected, computeRadialGHZDetails(inputs).N_GHZ, evaluate(inputs).N_GHZ];
    });
    return { ref, rings, rare, sampled, crossings, consistent: run.sampledN_GHZ.every(x => x === rare.N_weighted) };
  });
  for (const [a,b,c] of profile.rings) {
    assert.ok([a,b,c].every(x => x.supportKpc === 30 && x.valid));
    assert.ok(c.N_GHZ >= a.N_GHZ);
    close(a.N_GHZ + b.N_GHZ, c.N_GHZ, 1e-8);
    close(a.N_geometric + b.N_geometric, c.N_geometric);
  }
  assert.ok(profile.rare.N_GHZ > 0 && profile.rare.N_GHZ < .5 && profile.consistent);
  close(profile.sampled, profile.rare.N_weighted / 2);
  for (const [expected,dt,mc] of profile.crossings) { close(dt,expected); close(mc,expected); }
  process.stdout.write(['Reference geometric, weighted and rare weighted means:', profile.ref.N_geometric, profile.ref.N_GHZ, profile.rare.N_GHZ].join(' ') + '\n');

  await page.reload();
  await page.evaluate(() => {
    for (const id of ['N_p_star','f_composition','f_orbit']) setResearchFilterEnabled(id,true);
    for (const id of ['f_orbit','f_orbit_min','f_orbit_max']) byId(id).value = '0';
    byId('iterations').value = '1000';
    byId('calculateBtn').click();
  });
  await finish();
  const zero = await page.evaluate(() => {
    const snap = buildJSONExportSnapshot().results;
    const ui = byId('detection-results').textContent;
    const invalid = [];
    for (const id of ['detection-H','detection-L','detection-f_tx']) {
      const control = byId(id), old = control.value;
      for (const v of ['', '-1', String(Number(control.max) + 1)]) {
        control.value = v;
        control.dispatchEvent(new Event('input',{bubbles:true}));
        invalid.push(!!getDetectionInputError() && !getDetectionApplicability().applicable &&
          !computeDetectionFilter(10) && !computeDetectionEstimateForCount(10) && !computeDetectionMixtureForCurrentRun() &&
          byId('detection-results').textContent.includes('unavailable') && simulationCompleted && hasDeterministicCalculation);
      }
      control.value = old;
      control.dispatchEvent(new Event('input',{bubbles:true}));
    }
    return { ui, dt: deterministicPlanets, mc: mcMedianQ50, d: snap.detection, invalid, restored: computeDetectionFilter()?.N_det };
  });
  assert.equal(zero.dt, 0);
  assert.equal(zero.mc, 0);
  assert.doesNotMatch(zero.ui, /Click Calculate|Infinity|NaN/);
  assert.equal(zero.d.expected_arriving_signal_sources_within_H, 0);
  assert.equal(zero.d.probability_at_least_one_signal_arriving_pct, 0);
  assert.equal(zero.d.mc_mixture.probability_at_least_one_signal_arriving_pct, 0);
  assert.equal(zero.d.nearest_arrival_source_conditional_ly, null);
  assert.ok(zero.invalid.every(Boolean));
  assert.equal(zero.restored, 0);
  assert.deepEqual(errors, []);
  process.stdout.write(['PASS: Galaxy X validation, diagnostic cache, fixed disk normalization, fractional DT/MC means, invalid SETI controls and zero signal outputs.'].join(' ') + '\n');
} finally {
  await browser.close();
}
