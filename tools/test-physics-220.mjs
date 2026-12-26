// Browser checks use the same local build and input handlers as the researcher.
import assert from 'node:assert/strict';
import { launchBrowser } from './lib/browser-harness.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../index.html', import.meta.url).href);
  await page.evaluate(async () => {
    const test = (ok, label) => { if (!ok) throw new Error(label); };
    const close = (x, y) => Math.abs(x - y) <= 1e-11 * Math.max(1, Math.abs(y));
    const set = (id, value) => {
      byId(id).value = String(value);
      byId(id).dispatchEvent(new Event('change', { bubbles: true }));
    };
    const choose = (id, value) => set('parameter-calibration-' + id, value);
    const count = () => {
      const full = applyAdvancedModules(getInputs());
      const shown = getActiveEquationTerms(full).reduce((p, term) => p * term.value, 1);
      test(close(shown, computePlanetsAdvanced(full)), 'Displayed equation and product disagree');
      return shown;
    };
    const has = code => getFactorOverlapFindings().some(item => item.code === code);
    test(count() === 600000000, 'Three original starting cards');
    loadPreset('kepler');
    const keplerCount = 235758.6;
    test(close(count(), keplerCount) && has('OVERLAP_MOON_TILT'), 'Full Kepler/Gaia scenario');
    setBayesian('pre');
    test(byId('parameter-calibration-f_composition').value === 'overlay', 'Overlay is not the preset calibration');
    choose('f_composition', 'scenario');
    test(astronomyOverrideMode === null && close(count(), keplerCount), 'Scenario calibration cancels overlay');
    byId('conditional-atmosphere').click();
    byId('conditional-tilt').click();
    const expected = keplerCount * (0.55 / 0.5) * (0.61 / (0.7 * 0.6));
    test(close(count(), expected), 'Branch-weighted terms');
    byId('toggle-atmRet').click();
    setMoonTiltDependencePercent(90);
    test(close(count(), expected), 'No repeated penalty from the older controls');
    test(!has('OVERLAP_ATMOSPHERE_MAGNETOSPHERE') && !has('OVERLAP_MOON_TILT'), 'No false overlap');
    const ids = getMonteCarloSampledParameterIds();
    test(ids.includes('f_magnetosphere') && ids.includes('f_lunar_stability') &&
      !ids.includes('f_tilt') && !ids.includes('adv_f_atm_ret'), 'Sampling: prevalence only');
    const sample = applyAdvancedModules({ ...getInputs(), f_lunar_stability: 0, f_magnetosphere: 1 }, { _f_atm_ret: 0 });
    test(sample.f_tilt === 0.4 && sample._f_atm_ret === 0.6, 'Extreme weights and stale draw');
    byId('toggle-spinObliquity').click();
    test(getConditionalStatus('tilt') === 'paused_by_spin', 'Spin precedence');
    const spin = count();
    set('f_tilt_without_moon', 0.95);
    test(count() === spin, 'Paused branch must not affect Spin');
    byId('toggle-spinObliquity').click();
    set('f_tilt_without_moon', 0.4);
    set('f_atm_with_magnetosphere', '');
    await runFullResearchCalculation();
    test(!simulationCompleted && getConditionalPhysicsSnapshot().atmosphere.invalidId === 'f_atm_with_magnetosphere', 'Invalid probabilities block calculation');
    set('f_atm_with_magnetosphere', 0.6);
    byId('filter-toggle-f_lunar_stability').click();
    test(getConditionalStatus('tilt') === 'requires_tilt_and_moon', 'Unselected weight pauses branch');
    byId('filter-toggle-f_lunar_stability').click();
    choose('f_sun_type', 'reyle_10pc');
    test(close(count(), expected * (18 / 317) / 0.08), 'Local reference transfer');
    const state = getParamSamplingState('f_sun_type');
    test(state.lo === state.hi && close(state.lo, 18 / 317), 'No invented uncertainty for comparison point');
    const settings = captureWorkspaceSettings();
    const saved = count();
    set('f_sun_type', 0.08);
    const edited = serializeParameterCalibrations().f_sun_type;
    test(edited.selection_id === 'custom' && !edited.source_keys.length &&
      edited.origin_source_keys.includes('Reylé et al. 2021'), 'Remove scientific attribution after manual edit');
    loadPreset('kepler');
    test(close(count(), keplerCount) && getConditionalStatus('tilt') === 'off', 'Preset resets branch state');
    const bad = structuredClone(settings);
    bad.controls.f_sun_type = '0.99';
    let rejected = false;
    try { restoreWorkspaceSettings(bad); } catch { rejected = true; }
    test(rejected && close(count(), keplerCount), 'Reject false attribution before mutation');
    restoreWorkspaceSettings(settings);
    test(close(count(), saved) && serializeParameterCalibrations().f_sun_type.selection_id === 'reyle_10pc', 'Calibration replay');
    choose('N_p_star', 'lower');
    test(rawNumber('N_p_star') === 1, 'Lower sensitivity');
    choose('N_p_star', 'upper');
    test(rawNumber('N_p_star') === 2.5, 'Upper sensitivity');
    choose('N_p_star', 'reference');
    test(rawNumber('N_p_star') === 1.5, 'Registry reference');
    choose('N_p_star', 'scenario');
    test(rawNumber('N_p_star') === 1.6, 'Scenario reset');
    set('monte-carlo-seed-mode', 'fixed');
    set('monte-carlo-seed', 22042);
    set('iterations', 1000);
  });
  await page.locator('#calculateBtn').click();
  await page.waitForFunction(() => simulationCompleted && !fullCalculationInProgress, null, { timeout: 30000 });
  const record = await page.evaluate(() => {
    const s = buildJSONExportSnapshot();
    return [s.parameter_calibrations.f_sun_type.selection_id, s.conditional_physics.atmosphere.effective,
      s.conditional_physics.tilt.effective, lastResults.length, lastResults.every(Number.isFinite)];
  });
  assert.deepEqual(record, ['reyle_10pc', 0.55, 0.61, 1000, true]);
  assert.deepEqual(errors, []);
  process.stdout.write('PASS: conditional physics, calibration provenance, replay and sampled export.\n');
} finally {
  await browser.close();
}
