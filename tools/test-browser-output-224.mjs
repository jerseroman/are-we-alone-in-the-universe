// Output contracts for the five replay/export regressions in the pre-release audit.
import assert from 'node:assert/strict';
import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';

const { pass } = createReporter('output regressions');
const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  const page = await browser.newPage({ reducedMotion: 'reduce', locale: 'sl-SI' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(() => {
    window.edit = (id, value) => {
      const field = document.getElementById(id);
      field.value = value;
      for (const type of ['input', 'change']) field.dispatchEvent(new Event(type, { bubbles: true }));
    };
  });
  const calculate = async (count = 2000) => {
    await page.evaluate(n => {
      edit('monte-carlo-seed-mode', 'fixed');
      edit('monte-carlo-seed', 218042);
      edit('iterations', n);
      byId('calculateBtn').click();
    }, count);
    await page.waitForFunction(n => !fullCalculationInProgress && distanceCalculated &&
      simulationCompleted && lastResults.length === n, count, { timeout: 90000 });
  };

  await page.goto(url);
  await page.evaluate(() => { loadPreset('kepler'); byId('toggle-atmRet').click(); });
  await calculate();
  const dt = await page.evaluate(() => {
    const before = buildJSONExportSnapshot().results.deterministic;
    byId('adv_f_atm_ret').value = '0.1'; // no event: export guard must still reject the old product
    const blocked = buildJSONExportSnapshot().population_input_error;
    edit('adv_f_atm_ret', .1);
    const edited = buildJSONExportSnapshot();
    return [before, !!blocked, edited.results.deterministic, edited.results.mcState,
      edited.final_effective_calculation_input_values._f_atm_ret, byId('deterministicResult').textContent,
      buildMonteCarloDataExportSnapshot(), buildLatexExportText().includes('Deterministic central & $N_{\\mathrm{det}}$ & --')];
  });
  assert.ok(Math.abs(dt[0] - 117879.3) < 1e-8);
  assert.deepEqual(dt.slice(1), [true, null, 'stale', .1, '', null, true]);
  await calculate();
  assert.ok(Math.abs(await page.evaluate(() => buildJSONExportSnapshot().results.deterministic) - 23575.86) < 1e-8);
  const lingering = await page.evaluate(() => {
    loadPreset('kepler');
    for (const id of ['hostChannels', 'atmRet', 'spinObliquity', 'radiusValley', 'spaceWeather',
        'prebioticUV', 'binary', 'radiation', 'volatileSplit', 'longterm']) byId('toggle-' + id).click();
    const wrong = [];
    for (const id of ADVANCED_DEFAULT_CONTROL_IDS.filter(id => !/_(min|max)$|^adv_(ard|temporal)/.test(id))) {
      calculateDeterministic();
      if (!hasDeterministicCalculation) throw new Error('No baseline before ' + id);
      const original = byId(id).value;
      edit(id, Number(original) * .9);
      if (hasDeterministicCalculation || buildJSONExportSnapshot().results.deterministic !== null) wrong.push(id);
      edit(id, original);
    }
    return wrong;
  });
  assert.deepEqual(lingering, []);
  pass('Advanced central edits clear DT and MC before recalculation, even across module combinations.');

  const latex = await page.evaluate(() => {
    loadPreset('kepler');
    edit('f_size', '');
    exportLatex();
    const missing = buildLatexExportText();
    const message = byId('workspace-import-status').textContent;
    edit('f_size', 0);
    return [missing, message, buildLatexExportText()];
  });
  assert.equal(latex[0], null);
  assert.match(latex[1], /Cannot export LaTeX.*blank/i);
  assert.match(latex[2], /Earth-size window[^\n]*& 0 &/);
  pass('LaTeX distinguishes a blank active factor from an explicit zero.');

  await page.evaluate(() => {
    loadPreset('kepler');
    document.querySelector('[data-research-filter="N_GHZ"]').click();
    byId('toggle-radialGHZ').click();
    edit('galaxy-normalization-low', 1e11);
    edit('galaxy-normalization-high', 3e11);
  });
  await calculate();
  const saved = await page.evaluate(() => {
    byId('fermi-mode-dt').click();
    const s = buildJSONExportSnapshot();
    const mc = buildMonteCarloDataExportSnapshot();
    const g = s.shared_radial_geometry;
    return {
      sources: [g.research_filter_enabled, g.affects_result_count, g.equation_count_source,
        s.resolved_model_state.N_GHZ_source, mc.resolved_model_state.N_GHZ_source, mc.N_GHZ_resolved.N_GHZ_source],
      workspace: s.workspace, dt: s.results.deterministic, median: s.results.mc_median_q50,
      count: s.results.detection_count
    };
  });
  assert.deepEqual(saved.sources, [false, true, ...Array(4).fill('radial_ghz_integrator')]);
  assert.equal(saved.count, saved.dt);
  assert.equal(saved.workspace.fermiMode, 'dt');
  pass('The advanced radial module supplies N_GHZ in both JSON formats with the base card off.');

  const restored = await page.evaluate(w => {
    const legacy = structuredClone(w);
    delete legacy.fermiMode;
    delete legacy.controls['galaxy-normalization-low'];
    delete legacy.controls['galaxy-normalization-high'];
    restoreWorkspaceSettings(legacy);
    const defaults = [fermiMode, byId('galaxy-normalization-low').value, byId('galaxy-normalization-high').value];
    edit('galaxy-normalization-low', 5e10);
    edit('galaxy-normalization-high', 9e11);
    restoreWorkspaceSettings(w);
    return [...defaults, hasDeterministicCalculation, simulationCompleted,
      byId('galaxy-normalization-low').value, byId('galaxy-normalization-high').value];
  }, saved.workspace);
  assert.deepEqual(restored, ['mc', '', '', false, false, '100000000000', '300000000000']);
  await calculate();
  const actual = await page.evaluate(() => {
    const r = buildJSONExportSnapshot().results;
    return [r.fermi_mode, r.detection_count, r.deterministic, r.mc_median_q50];
  });
  assert.deepEqual(actual, ['dt', saved.count, saved.dt, saved.median]);
  pass('Replayed settings restore DT/MC interpretation and diagnostic limits without importing results.');

  await page.goto(url);
  await calculate(200000);
  const exported = await page.evaluate(async () => {
    const { snapshot, zipBlob } = await exportMonteCarloPackage();
    const spec = buildMonteCarloChartSpec(snapshot);
    const data = new DataView(await zipBlob.arrayBuffer());
    const files = {};
    let offset = 0;
    while (data.getUint32(offset, true) === 0x04034b50) {
      const size = data.getUint32(offset + 18, true);
      const nameLength = data.getUint16(offset + 26, true);
      const name = new TextDecoder().decode(new Uint8Array(data.buffer, offset + 30, nameLength));
      offset += 30 + nameLength + data.getUint16(offset + 28, true);
      files[name] = Array.from(new Uint8Array(data.buffer, offset, 4));
      offset += size;
    }
    return { n: spec.bins.reduce((sum, b) => sum + b.count, 0), files };
  });
  assert.equal(exported.n, 200000);
  assert.deepEqual(exported.files['chart.png'], [137, 80, 78, 71]);
  assert.deepEqual(exported.files['chart.pdf'], [37, 80, 68, 70]);
  assert.deepEqual(exported.files['chart.svg'], [60, 63, 120, 109]);
  assert.ok(exported.files['monte-carlo-data.json'] && exported.files['readme.txt']);
  assert.deepEqual(errors, []);
  pass('200,000 real draws: histogram conserves all samples and ZIP contains PNG, SVG, PDF, JSON and README.');
} finally {
  await browser?.close();
  server.kill();
}
