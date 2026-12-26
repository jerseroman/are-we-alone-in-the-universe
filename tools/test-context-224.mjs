import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { loadCalculatorHarness } from './vvuq-audit/lib/calculator-vm-harness.mjs';

function workspace() {
  const { api, context: c, elements } = loadCalculatorHarness();
  const run = script => vm.runInContext(script, c);
  for (const name of ['apogee-imig2025-data', 'galactic-density-profiles', 'app']) {
    const filename = fileURLToPath(new URL('../src/' + name + '.js', import.meta.url));
    vm.runInContext(fs.readFileSync(filename, 'utf8'), c, { filename });
  }
  const set = (id, value) => {
    if (!elements.has(id)) elements.set(id, {});
    elements.get(id).value = String(value);
  };
  return { api, c, run, elements, set };
}

{
  const { c, elements } = workspace();
  assert.equal(c.fmtN(35364), '35,364');
  assert.equal(c.fmtN(91.78), '91.78');
  assert.equal(c.fmtN(1e-8), '1.00e-8');
  assert.equal(c.fmtN(0.123456), '0.1235');
  for (const n of [1493, 3592]) assert.equal(c.fmtHuman(1 / n), '1 in ' + n.toLocaleString('en-US'));
  for (const [n, unit] of [[1e6,'million'], [1e9,'billion'], [1e12,'trillion']]) {
    assert.equal(c.fmtHuman(-2 * n), '−2 ' + unit);
    assert.ok(c.fmtHuman(0.5 / n).endsWith(unit));
    assert.ok(c.fmtPct(50 / n).endsWith(unit));
    assert.ok(c.fmtExistencePct(0.5 / n).endsWith(unit));
  }
  assert.equal(c.fmtPct(0), '0%');
  assert.equal(c.fmtExistencePct(1), '100%');
  assert.equal(c.fmtExistencePct(0.00005), '≈ 0.005% / about 1 in 20,000');
  assert.equal(c.getNearestStar(4.24).name, 'Proxima Centauri');
  assert.equal(c.getHistoricalContextForLookback(8200, 2026).nearestAnchor.year, -6200);
  assert.match(c.getHistoricalContext(400000).text, /Middle Pleistocene/);
  assert.equal(c.getHistoricalContextForLookback(-1, 2026), null);
  const fields = [{type:'checkbox',id:'check',checked:false}, {type:'radio',id:'skip',checked:false},
    {type:'radio',id:'yes',checked:true,value:'1'}, {type:'number',id:'field',value:'0'}];
  elements.set('controls', {querySelectorAll: () => fields});
  assert.deepEqual({...c.serializeControlTree('controls')}, {check:false,yes:'1',field:'0'});
  assert.deepEqual({...c.serializeControlTree('missing')}, {});
}

{
  const { c, api, set, run } = workspace();
  c.applyPresetParameterState(api.PRESETS.kepler);
  const kept = ['N_GHZ','f_sun_type','f_sun_age','N_p_star'];
  const values = () => kept.map(id => c.rawNumber(id));
  set('N_GHZ', 42e9);
  const before = values();
  for (const [mode, composition, orbit] of [['pre',0.2,0.18],['post',0.25,0.21]]) {
    c.applyAstronomyPriorModel(mode);
    assert.deepEqual(values(), before);
    assert.equal(c.rawNumber('f_composition'), composition);
    assert.equal(c.rawNumber('f_orbit'), orbit);
    assert.equal(c.rawNumber('f_orbit_min'), 0.1);
    assert.equal(c.rawNumber('f_orbit_max'), 0.21);
  }
  for (const invalid of [-1, 101, NaN, '35']) assert.throws(() => c.setMoonTiltDependencePercent(invalid), /0 to 100/);
  for (const x of [0,50,100,null]) {
    c.setMoonTiltDependencePercent(x);
    assert.equal(c.getMoonTiltDependencePercent(), x);
  }
  for (const id of Object.keys(c.getResearchFilterState())) c.setResearchFilterEnabled(id, kept.slice(0,3).includes(id));
  const scope = c.getPopulationScope();
  assert.ok(scope.chance && !scope.occurrence && !scope.signals);
  assert.match(c.formatSemanticResultValue(6e8), /600,000,000 eligible host stars in Milky Way/i);
  assert.doesNotMatch(c.renderSemanticResultLine('DT',6e8), /Exo-Earth/i);
  c.setResearchFilterEnabled('f_composition', true);
  assert.equal(c.buildDistanceScenario(100).incompleteModel, true);
  assert.match(c.buildFermiContext(1).html, /Incomplete model/);
  c.setResearchFilterEnabled('N_p_star', true);
  c.setResearchFilterEnabled('f_orbit', true);
  c.setResearchFilterEnabled('f_CHNOPS', true);
  c.setResearchFilterEnabled('f_complex_life', true);
  assert.match(c.getPopulationScope().life, /speculative/);
  assert.match(c.getPopulationScope().bioelements, /CHNOPS/);
  c.setResearchFilterEnabled('N_GHZ', false);
  assert.match(c.getPopulationScope().population, /Per-star/);
  const perStar = c.buildDistanceScenario(0.05);
  c.updateActiveDistanceSnapshot(perStar, 'count');
  assert.match(c.buildDistanceResultHtml(perStar, 'count'), /absolute population normalization/);
  assert.equal(c.getActiveDistanceSnapshot().displayedDistanceValue, null);
  assert.match(c.buildSparseFermiContext(0.05).html, /normalization required/i);
  api.setAdvancedModule('radialGHZ', true);
  assert.match(c.getPopulationScope().population, /Exponential/);
  assert.equal(c.getGalacticDataSourceState().status, 'overview-only');
  run("selectedGalacticDataSource = 'vvv'");
  assert.equal(c.getGalacticDataSourceState().status, 'unsupported-source');
  for (const source of ['gaia','twomass','apogee']) {
    run("selectedGalacticDataSource = appliedGalacticDensitySource = '" + source + "'");
    const result = c.getGalacticDataSourceState();
    assert.equal(result.status, 'applied-profile', source);
    assert.ok(result.count > 0 && result.count <= result.unweightedCount && result.unweightedCount <= 2e11);
    assert.match(c.getPopulationScope().population, /not a census/);
  }
  set('adv_ghz_inner', 2);
  assert.equal(c.getGalacticDataSourceState().status, 'outside-profile-support');
  assert.match(c.getGalacticDensityConfigurationError(), /3-20/);
  c.resetGalacticDataSourceSelection();
  assert.equal(c.getActiveGalacticDensityProfileId(), null);
  run('isGalaxySettingsEnabled = true');
  set('galaxy-diameter', 0);
  assert.match(c.getGalaxyXDiskError(13), /positive/);
  set('galaxy-diameter', 1000);
  assert.match(c.getGalaxyXDiskError(13), /must fit/);
  set('galaxy-diameter', 100000);
  assert.equal(c.getGalaxyXDiskError(13), '');
}

{
  const { c, elements, run, set } = workspace();
  const models = ids => {
    for (const id of ['3d-disk','radial','2d','3d-sphere']) elements.get('model-' + id).checked = ids.includes(id);
  };
  const full = c.buildDistanceScenario(50000, 20000, 80000);
  assert.equal(full.refModel.comparisonModel, '3d-disk');
  assert.ok(full.refModel.ciLow < full.fermiDistance && full.fermiDistance < full.refModel.ciHigh);
  const html = c.buildDistanceResultHtml(full, 'median');
  assert.match(html, /95% sampled model interval/);
  assert.match(html, /all 4 geometric models/);
  assert.equal(c.makeFermiContext(full, 'dt', 50000).signalTravelYears, null);
  run('simulationCompleted = true');
  const fermi = c.makeFermiContext(full, 'mc', 50000);
  assert.equal(fermi.signalTravelYears, full.fermiDistance);
  assert.match(fermi.html, /Temporal Poisson view/);
  assert.match(fermi.html, /Mean below one/);
  assert.ok(!/NaN|undefined/.test(fermi.html));
  let toggle;
  const output = {};
  const view = {isConnected:true,open:true,querySelector:()=>output,addEventListener:(name, fn)=>{toggle=fn;}};
  elements.set('radial-slab-comparison', view);
  run('distanceCalculated = true');
  c.attachRadialSlabComparison(full, 50000, 'mc');
  toggle();
  const slab = c.getActiveDistanceSnapshot().radialSlabComparison;
  assert.ok(slab.distance_ly >= slab.projected_distance_ly);
  c.resetActiveDistanceSnapshot();
  assert.equal(c.getActiveDistanceSnapshot().radialSlabComparison, null);
  models(['2d']);
  const projected = c.buildDistanceScenario(20);
  assert.match(c.buildDistanceResultHtml(projected,'dt'), /projected 2D/);
  assert.equal(c.makeFermiContext(projected, 'dt', 20).signalTravelYears, null);
  assert.match(c.makeFermiContext(projected, 'dt', 20).travelOmittedReason, /projected/);
  for (const [field, value] of [['detection-L',0],['detection-f_tx',0],['detection-H',0]]) {
    set(field, value);
    assert.equal(c.makeFermiContext(full, 'mc', 50000).signalTravelYears, null);
    elements.delete(field);
  }
  models([]);
  const none = c.buildDistanceScenario(10);
  assert.equal(none.kind, 'no-model');
  assert.equal(c.makeFermiContext(none, 'dt', 10).distLy, null);
  assert.match(c.getDistanceBasisHtml(none, 'DT'), /no nearest-neighbour/);
  for (const count of [0,0.2,0.999]) {
    const sparse = c.buildDistanceScenario(count);
    assert.equal(sparse.kind,'sparse');
    assert.equal(sparse.fermiDistance,null);
    assert.ok(c.buildSparseFermiContext(count).html.includes(c.fmtExistencePct(-Math.expm1(-count))));
  }
  models(['3d-disk']);
  // A fresh run must replace the prior interval; no MC values survive a DT-only run.
  Object.assign(c, { renderFermiBox(){}, renderDetectionPanel(){}, renderConfigurationWarnings(){},
    runSobolAnalysis(){}, saveHistoryEntry(){}, updateShareButtons(){} });
  run('hasDeterministicCalculation=true; mcMedianQ50=50000; mcQ025=20000; mcQ975=80000');
  c.calculateDistanceToNearestPlanet();
  const mc = c.getActiveDistanceSnapshot();
  assert.equal(mc.displayedDistanceValue, full.fermiDistance);
  assert.ok(mc.minDistance3DDisk < mc.displayedDistanceValue && mc.maxDistance3DDisk > mc.displayedDistanceValue);
  run('simulationCompleted=false');
  c.calculateDistanceToNearestPlanet();
  const dt = c.getActiveDistanceSnapshot();
  assert.match(dt.activeDistanceCountBasis, /deterministic/);
  assert.equal(dt.minDistance3DDisk, null);
  assert.equal(dt.maxDistance3DDisk, null);
  assert.equal(run('fermiContexts.mc'), null);
  assert.ok(dt.displayedDistanceValue > 0);
}

process.stdout.write('PASS: formatting, filters, population scope, source support, geometry, Fermi narratives and MC/DT transitions.\n');
