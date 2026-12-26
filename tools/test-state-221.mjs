// Browser regressions for the v2.20 audit, using the same events as real edits.
import assert from 'node:assert/strict';
import { launchBrowser } from './lib/browser-harness.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../index.html', import.meta.url).href);
  const checks = await page.evaluate(async () => {
    let n = 0;
    const check = (v, msg) => { if (!v) throw new Error(msg); n++; };
    const near = (x, y, msg) => check(Number.isFinite(x) && Math.abs(x - y) < 1e-10 * Math.max(1, Math.abs(y)), msg + ': ' + x);
    const set = (id, value) => {
      const el = byId(id);
      el.value = String(value);
      for (const event of ['input', 'change']) el.dispatchEvent(new Event(event, { bubbles: true }));
    };
    const snapshot = () => JSON.parse(JSON.stringify(buildJSONExportSnapshot())).workspace;
    const dt = () => getCurrentDeterministicPlanets();
    const mc = () => runMonteCarloSimulation({ samples: 32, seed: 123 });
    const stars = buildJSONExportSnapshot().astronomy_prior_model;
    near(dt(), 600000000, 'Startup stars');
    check(!stars.active_occurrence_terms.length && stars.active_occurrence_term === null &&
      stars.eta_earth_factorized_proxy === null && stars.host_age_weighted_proxy === null, 'No active planet metadata');
    near(stars.configured_base_occurrence_proxy, 0.084, 'Potential not active');
    setResearchFilterEnabled('N_p_star', true);
    const partial = getAstronomyPriorExportSnapshot();
    check(partial.active_occurrence_term === 'N_p_star' && partial.eta_earth_factorized_proxy === null, 'Partial equation');
    setResearchFilterEnabled('f_composition', true);
    setResearchFilterEnabled('f_orbit', true);
    byId('toggle-radiusValley').click();
    const replacement = getAstronomyPriorExportSnapshot();
    check(replacement.active_occurrence_terms.join() === 'N_p_star,adv_P_rocky,f_orbit', 'Resolved replacement');
    near(replacement.eta_earth_factorized_proxy, 1.6 * rawNumber('adv_P_rocky') * .21, 'Replacement proxy');
    set('f_composition', '');
    near(dt(), 600000000 * replacement.eta_earth_factorized_proxy, 'Ignore blank replaced input');

    loadPreset('kepler');
    setBayesian('pre');
    set('f_sun_type', .16);
    set('f_sun_type_max', .18);
    setBayesian('post');
    near(dt(), 471517.2, 'Edited host retained');
    restoreWorkspaceSettings(snapshot());
    clearAstronomyOverride();
    near(dt(), 471517.2, 'Edited host retained after replay and clear');
    near(rawNumber('f_sun_type_max'), .18, 'Host bound retained');
    setBayesian('pre');
    set('parameter-calibration-f_sun_type', 'reyle_10pc');
    setBayesian('post');
    restoreWorkspaceSettings(snapshot());
    near(rawNumber('f_sun_type'), 18 / 317, 'Reylé retained after replay');
    check(serializeParameterCalibrations().f_sun_type.selection_id === 'reyle_10pc', 'Source attribution');

    loadPreset('kepler');
    set('f_composition', '');
    await runFullResearchCalculation();
    check(!hasDeterministicCalculation && !simulationCompleted && /blank/i.test(byId('calculation-status').textContent), 'Block blank through Calculate');
    check(/blank/i.test(buildJSONExportSnapshot().population_input_error), 'Flag blank in programmatic snapshot');
    check(dt() === null && mc() === null && monteCarloCalculate({ samples: 32, updateUi: false }) === null, 'No blank-as-zero fallback');
    setBayesian('pre');
    restoreWorkspaceSettings(snapshot());
    clearAstronomyOverride();
    check(byId('f_composition').value === '' && dt() === null, 'Blank overlay baseline preserved');
    set('f_composition', .25);
    set('f_composition_min', '');
    check(dt() > 0 && mc() === null && getMonteCarloBoundsBlockingErrors().some(e => e.kind === 'missing-bound'), 'Blank sampling limit blocks only Monte Carlo');
    for (const suffix of ['', '_min', '_max']) set('f_composition' + suffix, 0);
    check(dt() === 0 && mc().results.every(x => x === 0), 'Explicit zero is valid');

    loadPreset('kepler');
    set('mc-scale-min', '');
    set('adv_f_xuv', '');
    set('detection-H', '');
    set('detection-f_tx', 2);
    const unfinished = snapshot();
    restoreWorkspaceSettings(unfinished);
    check(['mc-scale-min', 'adv_f_xuv', 'detection-H', 'detection-f_tx'].every(id =>
      unfinished.draftFields.includes(id) && byId(id).value === unfinished.controls[id]), 'Preserve drafts verbatim');
    near(dt(), 235758.6, 'Independent population');
    check(!buildJSONExportSnapshot().population_input_error && !!getDetectionInputError(), 'Signal draft blocks signals only');
    check(mc().results.length === 32, 'Valid population sampling with unfinished secondary controls');
    const bad = structuredClone(unfinished);
    bad.controls['detection-H'] = 'bad';
    let rejected = false;
    try { restoreWorkspaceSettings(bad); } catch { rejected = true; }
    check(rejected && byId('detection-H').value === '', 'Reject non-numeric draft before mutation');
    byId('toggle-spaceWeather').click();
    check(dt() === null && mc() === null, 'Blank advanced input blocks when activated');

    loadPreset('kepler');
    byId('enable-galaxy-settings').click();
    byId('galaxy-scaling-simple').click();
    set('galaxy-ghz-fraction', .2);
    const cycle = () => {
      byId('galaxy-scaling-radial').click();
      byId('galaxy-scaling-simple').click();
      near(dt(), 943034.4, 'Preserved Galaxy X fraction');
    };
    cycle();
    const galaxy = snapshot();
    restoreWorkspaceSettings(galaxy);
    cycle();
    delete galaxy.galaxyGhzFractionTouched;
    delete galaxy.controls['mc-replicate-precision'];
    restoreWorkspaceSettings(galaxy);
    cycle();

    const presets = Object.keys(PRESETS);
    for (const from of presets) for (const to of presets) {
      loadPreset(from);
      check(!isResearchFilterEnabled('f_CHNOPS') && !getMonteCarloSampledParameterIds().includes('f_CHNOPS'),
        from + ': optional bioelement filter starts inactive and unsampled');
      const base = dt();
      byId('CHNOPS-toggle').click();
      near(dt(), base * rawNumber('f_CHNOPS'), from + ': opt-in applies once');
      const saved = snapshot();
      loadPreset(to);
      check(!isResearchFilterEnabled('f_CHNOPS'), to + ': reloading a preset resets bioelements');
      restoreWorkspaceSettings(saved);
      check(isResearchFilterEnabled('f_CHNOPS') && getMonteCarloSampledParameterIds().includes('f_CHNOPS'),
        from + ': replay preserves opt-in and sampling');
      near(dt(), base * rawNumber('f_CHNOPS'), from + ': replay applies bioelement filter once');
      byId('toggle-radialGHZ').click();
      byId('mc-radial-total').click();
      byId('mc-radial-scale').click();
      set('mc-total-min', 17);
      set('mc-scale-max', 8);
      byId('sobol-extended').click();
      loadPreset(to);
      check([...document.querySelectorAll('[data-statistics-control]')].every(el => {
        if (el.type === 'checkbox') return el.checked === el.defaultChecked;
        if (el.type === 'select-one') return el.value === ([...el.options].find(o => o.defaultSelected) || el.options[0]).value;
        return el.value === el.defaultValue;
      }) && !getMonteCarloBoundsBlockingErrors().length && mc().results.length === 32, from + ' → ' + to);
    }

    for (const id of Object.keys(getResearchFilterState())) setResearchFilterEnabled(id, false);
    check(dt() === null && calculateDeterministic() === null && mc() === null &&
      getUniverseDenominatorPlan().source === 'unavailable', 'Empty product has no scientific yield');
    byId('toggle-temporal').click();
    check(dt() === null && mc() === null, 'Diagnostics alone do not define a population');
    return n;
  });
  assert.deepEqual(errors, []);
  process.stdout.write('PASS: ' + checks + ' checks for model transitions, effective inputs, replay and occurrence reporting.\n');
} finally {
  await browser.close();
}
