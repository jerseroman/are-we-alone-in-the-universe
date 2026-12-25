// Replays the public controls without network access or stored state.
import assert from 'node:assert/strict';
import { launchBrowser } from './lib/browser-harness.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'en-US', reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../index.html', import.meta.url).href);
  const check = (v, ref, tol = 1e-10) =>
    assert.ok(Number.isFinite(v) && Math.abs(v - ref) <= tol * Math.max(1e-16, Math.abs(ref)), v + ' vs ' + ref);

  const galaxy = await page.evaluate(() => {
    byId('enable-galaxy-settings').click();
    byId('galaxy-scaling-radial').click();
    const read = () => ({ error: getGalacticDensityConfigurationError(), n: getEffectiveNGHZ().value });
    byId('galaxy-diameter').value = '20000';
    const small = read();
    byId('calculateBtn').click();
    const blocked = !hasDeterministicCalculation && !simulationCompleted && !!byId('calculation-status').textContent;
    byId('galaxy-scaling-simple').click();
    const simple = read();
    ADV.enabled = ADV.modules.radialGHZ.enabled = true;
    const advanced = read();
    byId('galaxy-diameter').value = '60000';
    const large = read();
    return { small, blocked, simple, advanced, large };
  });
  assert.ok(galaxy.small.error && Number.isNaN(galaxy.small.n) && galaxy.blocked);
  assert.ok(!galaxy.simple.error && galaxy.advanced.error && Number.isNaN(galaxy.advanced.n));
  assert.ok(!galaxy.large.error && galaxy.large.n > 0);

  await page.reload();
  const universe = await page.evaluate(() => {
    for (const id of ['N_p_star','f_composition','f_orbit']) setResearchFilterEnabled(id, true);
    const run = () => runMonteCarloSimulation({ samples: 64, seed: 220 });
    const automatic = getUniverseDenominatorPlan();
    byId('universe-denominator').value = 'manual';
    byId('universe-total-stars').value = '200000000000';
    const manual = run();
    byId('universe-total-stars').value = '999';
    const invalid = getUniverseDenominatorPlan();
    byId('universe-denominator').value = 'ghz';
    const ghz = run();
    byId('universe-denominator').value = 'auto';
    setResearchFilterEnabled('N_GHZ', false);
    const perStar = run();
    setResearchFilterEnabled('N_GHZ', true);
    ADV.enabled = ADV.modules.radialGHZ.enabled = true;
    byId('mc-radial-total').checked = true;
    const radial = run();
    const first = radial.sampledN_GHZ[0];
    const expected = computeRadialGHZDetails();
    // Population results are sorted for quantiles; yields and star counts retain draw order.
    const matches = (out, denominator, tolerance = 1e-12) => {
      const sorted = out.yieldSamples.map((y,i) => y * denominator(i)).sort((a,b) => a - b);
      return out.results.every((n,i) => Math.abs(n - sorted[i]) <= tolerance * n);
    };
    return {
      automatic, invalid, n: manual.n,
      manual: matches(manual, () => 2e11),
      ghz: matches(ghz, i => ghz.sampledN_GHZ[i]),
      perStar: matches(perStar, () => 1),
      varying: radial.sampledN_GHZ.some(n => n !== first),
      paired: matches(radial, i => radial.sampledN_GHZ[i] * expected.N_total / expected.N_weighted, 1e-9)
    };
  });
  assert.equal(universe.automatic.source,'manual_total');
  assert.equal(universe.automatic.stars, 2e11);
  assert.equal(universe.invalid.source,'unavailable');
  assert.ok(universe.n && universe.manual && universe.ghz && universe.perStar && universe.varying && universe.paired, JSON.stringify(universe));

  await page.reload();
  await page.evaluate(() => {
    for (const id of ['N_p_star','f_composition','f_orbit']) setResearchFilterEnabled(id, true);
    byId('universe-denominator').value = 'manual';
    byId('iterations').value = '1000';
    byId('monte-carlo-seed-mode').value = 'fixed';
    byId('monte-carlo-seed').value = '220';
    byId('detection-H').value = '100';
    byId('calculateBtn').click();
  });
  await page.waitForFunction(() => simulationCompleted && distanceCalculated && !fullCalculationInProgress);
  const flat = await page.evaluate(() => computeDetectionEstimateForCount(deterministicPlanets));
  check(flat.horizon_fraction, Math.PI * (100 / 3261.56) ** 2 / (32 * Math.PI));
  await page.selectOption('#detection-geometry','radial3d', {force:true});
  const current = await page.evaluate(() => {
    const sig = computeDetectionEstimateForCount(deterministicPlanets);
    const mixture = computeDetectionMixtureForCurrentRun();
    const snapshot = buildJSONExportSnapshot();
    const g = sig.detection_geometry;
    const c = sig.f_tx * sig.arriving_share_within_reach;
    const probe = .75 * g.maxDistanceKpc * KPC_TO_LY;
    const x = probe / 2;
    const exact = arrivingFractionWithin(probe, x, probe, g);
    let quadrature = 0, prev = 0;
    for (let i = 1; i <= 800; i++) {
      const d = probe * i / 800;
      const F = detectionHorizonFraction(d, g);
      quadrature += (F - prev) * arrivalProbabilityAtDistance(d - probe / 1600, x, probe);
      prev = F;
    }
    return {
      sig, exact, quadrature,
      radialMean: expectedRadialSlabNearestDistanceLy(sig.mu_arriving),
      full: detectionHorizonFraction(g.maxDistanceKpc * KPC_TO_LY * 1.01, g),
      zero: detectionHorizonFraction(0, g),
      boot: getUniverseScaleBasis('dt').perStarYield,
      mcScale: getUniverseScaleBasis('mc').scale,
      mcMedianYield: monteCarloYieldStats.median,
      mixture,
      pCheck: lastResults.reduce((a,n)=>a-Math.expm1(-n*c),0) / lastResults.length,
      pAtMedian: -Math.expm1(-mcMedianQ50*c),
      exported: snapshot.results.detection,
      denominator: snapshot.universe_scaling?.denominator?.source
    };
  });
  assert.ok(current.sig.horizon_fraction > 0 && current.sig.horizon_fraction < flat.horizon_fraction);
  check(current.zero, 0); check(current.full, 1);
  check(current.sig.d_nearest_arriving,current.radialMean,1e-8);
  check(current.exact,current.quadrature,2e-5);
  check(current.boot, 50400000 / 2e11);
  check(current.mcScale.min,current.mcMedianYield*1e22);
  check(current.mixture.p_at_least_one_mc_mixture,current.pCheck);
  check(current.mixture.probability_quantiles[1].probability,current.pAtMedian);
  assert.equal(current.exported.detection_geometry.source,'detection_radial_3d');
  assert.equal(current.denominator,'manual_total');
  check(current.exported.mc_mixture.probability_at_least_one_signal_arriving_pct, current.pCheck * 100);
  await page.selectOption('#detection-geometry','uniform2d', {force:true});
  check(await page.evaluate(()=>computeDetectionEstimateForCount(deterministicPlanets).N_det), flat.N_det);
  assert.deepEqual(errors, []);
  process.stdout.write('PASS: Galaxy X limits, paired Universe denominators, 3D arrival CDF, timing, Monte Carlo mixture, quantiles and export.\n');
} finally {
  await browser.close();
}
