// Independent analytic benchmark plus repeated runs of the production sampler.
// No new parameter distributions are introduced into the calculator itself.
import assert from 'node:assert/strict';

const average = xs => xs.reduce((sum, x) => sum + x, 0) / xs.length;
const product = xs => xs.reduce((p, x) => p * x, 1);
const scatter = xs => {
  const centre = average(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - centre) ** 2, 0) / (xs.length - 1));
};

function control(terms, bounds) {
  // Integrate local uniform distributions analytically on their declared scales.
  const factors = bounds.map(({id, basis, central, low, high}) => {
    assert.equal(basis, 'scenario-local');
    assert.equal(terms[id], central);
    const scale = ['N_GHZ','N_p_star'].includes(id);
    const z = x => scale ? Math.log(x) : Math.log(x / (1 - x));
    assert.ok(Math.abs(z(low) + z(high) - 2*z(central)) < 1e-12);
    const width = z(high) - z(low);
    const mean = scale ? (high-low)/width : Math.log((1-low)/(1-high))/width;
    const second = scale ? (high**2-low**2)/(2*width) : mean - (high-low)/width;
    return {id, low, high, mean, second, relativeVariance: second / mean**2 - 1};
  });
  assert.equal(factors.length, 6);
  assert.deepEqual(factors.map(f => f.id).sort(), Object.keys(terms).sort());
  const mean = product(factors.map(f => f.mean));
  const relativeVariance = product(factors.map(f => 1 + f.relativeVariance)) - 1;
  for (const f of factors) {
    f.first = f.relativeVariance / relativeVariance;
    f.total = f.first * (1 + relativeVariance) / (1 + f.relativeVariance);
  }
  return {mean, sd: mean * Math.sqrt(relativeVariance), factors};
}

export async function repeatExperiment(page, reference) {
  const seeds = Array.from({length:8}, (_,j) => reference.seed + 7919 * j);
  const groups = [];
  let bounds;
  for (const distribution of ['lognormal','uniform']) {
    for (const samples of [2000,20000]) {
      const trials = [];
      for (const seed of seeds) {
        const run = await page.evaluate(options => {
          const s = runMonteCarloSimulation(options);
          return {seed:s.seed, n:s.n, centre:s.deterministic, engine:s.simulationOptions.engine,
            dependence:s.simulationOptions.correlation, mode:s.boundsMode, distribution:s.distribution,
            mean:s.mean, sd:s.stdDev, q025:s.p025, median:s.median, q975:s.p975,
            bounds:s.inputDiagnostics.map(({id, basis, central, low, high}) =>
              ({id, basis, central, low, high}))};
        }, {samples, seed, distribution});
        assert.equal(run.n, samples);
        assert.equal(run.seed, seed);
        assert.equal(run.distribution, distribution);
        assert.equal(run.centre, reference.deterministic);
        assert.equal(run.mode, reference.basis);
        assert.equal(run.engine, reference.engine);
        assert.equal(run.dependence, 'independent');
        bounds ??= run.bounds;
        assert.deepEqual(run.bounds, bounds);
        if (distribution === reference.distribution && seed === reference.seed && samples === reference.draws) {
          for (const key of ['mean','q025','median','q975']) assert.equal(run[key], reference[key]);
        }
        const {mean,sd,q025,median,q975} = run;
        assert.ok(0 < q025 && q025 <= median && median <= q975 && Number.isFinite(q975));
        trials.push({seed,mean,sd,q025,median,q975});
      }
      const statistics = {};
      for (const key of ['mean','q025','median','q975']) {
        const values = trials.map(t => t[key]);
        const centre = average(values);
        const sd = scatter(values);
        statistics[key] = {centre, sd, relativeSD:sd/centre};
      }
      groups.push({distribution,samples,statistics,trials});
    }
  }
  return {scenario:'rockyHz', bounds, groups, uniformControl:control(reference.terms,bounds)};
}
