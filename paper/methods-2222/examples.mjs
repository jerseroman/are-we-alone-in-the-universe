// Run from the repository with development dependencies installed.
// Each example uses a fresh browser context with no network or stored state.
import { launchBrowser } from '../../tools/lib/browser-harness.mjs';
import { writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { repeatExperiment } from './experiment.mjs';

const base = new URL('../../', import.meta.url);
const seed = 218042;
const files = ['index.html', 'src/app.js', 'src/calculator-core.js', 'src/share.js',
  'src/styles.css', 'src/accessibility.js', 'src/charts.js', 'src/galaxy-observations.js',
  'src/scientific-parameters.js', 'src/galactic-density-profiles.js', 'src/apogee-imig2025-data.js'];
const fingerprints = {};
for (const f of files) {
  fingerprints[f] = createHash('sha256').update(await readFile(new URL(f, base))).digest('hex');
}
const runs = {};
const bioelementChecks = {};
const presetFactors = {kepler:0.15, consensus:0.10, optimist:0.50, pessimist:0.05};
let experiment;
const browser = await launchBrowser();
try {
  for (const name of ['startup', 'rockyHz', 'kepler', 'consensus', 'optimist', 'pessimist']) {
    const page = await browser.newPage({locale:'en-US', reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:/, route => route.abort());
    await page.goto(new URL('index.html', base).href);
    await page.evaluate(({name, seed}) => {
      if (name === 'rockyHz') {
        for (const id of ['N_p_star','f_composition','f_orbit']) {
          if (!isResearchFilterEnabled(id)) document.querySelector('[data-research-filter="' + id + '"]').click();
        }
      } else if (name !== 'startup') loadPreset(name);
      const change = (id, value, event) => {
        byId(id).value = String(value);
        byId(id).dispatchEvent(new Event(event, {bubbles:true}));
      };
      change('monte-carlo-seed-mode','fixed','change');
      change('monte-carlo-seed',seed,'input');
      change('iterations',2000,'input');
      byId('calculateBtn').click();
    }, {name, seed});
    await page.waitForFunction(() => simulationCompleted && distanceCalculated && !fullCalculationInProgress);
    runs[name] = await page.evaluate(() => {
      const dt = getDetectionApplicability().applicable ? computeDetectionEstimateForCount(deterministicPlanets) : null;
      const mc = computeDetectionFilter();
      const mixture = computeDetectionMixtureForCurrentRun();
      return {
        label: getScenarioState().label, stage:getCurrentResultSemantics().key,
        terms: Object.fromEntries(getActiveEquationTerms(getResearchEquationFullInputs()).map(t=>[t.key,t.value])),
        basis: monteCarloBoundsMode, seed: lastMonteCarloRunMetadata.seed, draws:lastResults.length,
        distribution:byId('distribution').value, engine:byId('simulation-engine').value,
        profile:byId('uncertainty-profile').value, uncertainty:byId('sampling_uncertainty').value,
        correlation:byId('correlation-model').value,
        deterministic:deterministicPlanets, median:mcMedianQ50, mean:mcArithmeticMean,
        q025:mcQ025, q975:mcQ975, medianYield:monteCarloYieldStats?.median ?? null,
        universeDenominator:getUniverseDenominatorPlan(),
        fractionAboveOne:lastResults.filter(n=>n>=1).length/lastResults.length,
        pExistDt:-Math.expm1(-deterministicPlanets),
        signal:dt && {L:dt.L,H:dt.H,tx:dt.f_tx,areaFraction:dt.horizon_fraction,
          joint:dt.arriving_share_within_reach, expected:dt.N_det,pDt:dt.p_detect_pct/100,
          pAtMedian:mc?.p_detect_pct/100,pMixture:mixture?.p_at_least_one_mc_mixture,
          upper:mixture?.jensen_upper_bound,nearestAnywhere:dt.d_nearest_arriving}
      };
    });
    const data = runs[name];
    assert.ok(!Object.hasOwn(data.terms, 'f_CHNOPS'), 'The bioelement card must be opt-in: ' + name);
    if (Object.hasOwn(presetFactors, name)) {
      // Capture the reference run first. This matched comparison changes only
      // one card, keeps the full numerical precision and does not resample.
      const comparison = await page.evaluate(() => {
        const toggle = document.querySelector('[data-research-filter="f_CHNOPS"]');
        const count = () => computePlanetsAdvanced(getResearchEquationFullInputs());
        const without = count();
        toggle.click();
        const factor = getResearchEquationFullInputs().f_CHNOPS;
        const withCard = count();
        const rockyWarning = getFactorOverlapFindings().some(item => item.code === 'OVERLAP_ROCKY_CHNOPS');
        toggle.click();
        return { without, factor, withCard, rockyWarning, restored: count() };
      });
      assert.equal(comparison.without, data.deterministic);
      assert.equal(comparison.factor, presetFactors[name]);
      assert.equal(comparison.rockyWarning, true);
      assert.equal(comparison.restored, comparison.without);
      assert.ok(Math.abs(comparison.withCard / comparison.without - comparison.factor) < 1e-12);
      bioelementChecks[name] = comparison;
    }
    assert.deepEqual(errors, []);
    assert.equal(data.draws, 2000);
    assert.equal(data.seed, seed);
    // The assumed parent population is constant across draws for these examples.
    assert.equal(data.universeDenominator.source, 'manual_total');
    assert.equal(data.universeDenominator.stars, 2e11);
    assert.ok(Math.abs(data.medianYield * 2e11 - data.median) <= 1e-12 * data.median);
    const product = Object.values(data.terms).reduce((a,b) => a*b,1);
    assert.ok(Math.abs(product - data.deterministic) < 1e-12 * product);
    assert.ok(data.q025 <= data.median && data.median <= data.q975);
    if (data.signal) assert.ok(data.signal.pMixture <= data.signal.upper + 1e-14);
    if (name === 'rockyHz') experiment = await repeatExperiment(page, data);
    await page.close();
  }
} finally { await browser.close(); }
assert.equal(runs.startup.deterministic, 600000000);
assert.equal(runs.rockyHz.deterministic, 50400000);
assert.ok(Math.abs(bioelementChecks.kepler.without - 235758.6) < 1e-8);
assert.ok(Math.abs(bioelementChecks.kepler.withCard - 35363.79) < 1e-8);
await writeFile(new URL('examples.json', import.meta.url), JSON.stringify({fingerprints, runs, bioelementChecks, experiment}, null, 2) + '\n');
process.stdout.write('Reference examples, matched bioelement scenarios, replicated designs and analytic control checked.\n');
