import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';
const { fail, pass, finish } = createReporter('workspace repairs');
const check = (v, label, details) => v ? pass(label) : fail(label + ': ' + JSON.stringify(details));
const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', locale: 'sl-SI' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto(url, { waitUntil: 'load' });
  const calc = async () => {
    await page.locator('#calculateBtn').click();
    await page.waitForFunction(() => simulationCompleted && distanceCalculated && hasDeterministicCalculation &&
      !fullCalculationInProgress, null, { timeout: 35000 });
  };
  await calc();
  const first = await page.evaluate(() => {
    const snapshot = buildJSONExportSnapshot();
    const tex = buildLatexExportText();
    const bib = buildBibliographyText();
    const unnamed = [...document.querySelectorAll('input:not([type=hidden]),select')].filter(el =>
      !el.labels.length && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')).map(el => el.id);
    return {
      offline: typeof ApexCharts === 'undefined' && !globalThis.MathJax?.typesetPromise,
      count: deterministicPlanets, median: mcMedianQ50, workspace: snapshot.workspace,
      stage: snapshot.result_semantics.key, galaxy: snapshot.galaxy_settings.galaxy_model_type,
      tex: tex.includes('Host-star fraction') && !tex.includes('Rocky planets') && !tex.includes('f_{\\mathrm{rocky}}'),
      coverage: Object.values(SOURCE_LINKS).every(s => bib.includes(s.url) || (s.doi && bib.includes(s.doi))),
      unnamed, timeline: getComputedStyle(byId('temporal-nt-panel')).display
    };
  });
  check(first.offline && first.count === 600000000 && first.stage === 'eligible-host-stars' && first.galaxy === 'milky_way',
    'No remote dependencies: default output is 600 million eligible host stars in the Milky Way.', first.stage);
  check(first.tex && first.coverage && first.timeline === 'none', 'Only active terms in LaTeX, registry in BibTeX, no planet timeline for stars.', first.tex);
  check(!first.unnamed.length, 'All inputs have accessible names.', first.unnamed);
  await page.evaluate(() => {
    setResearchFilterEnabled('f_complex_life', true);
    syncResearchFilterUi();
    invalidateScenarioResults();
  });
  await calc();
  const incomplete = await page.evaluate(() => ({
    count: deterministicPlanets, stage: getCurrentResultSemantics(),
    distance: getDistanceApplicability(), detection: getDetectionApplicability(),
    universe: buildUniverseScaleHtml(), history: readHistoryStore().items.at(-1)?.resultStage
  }));
  check(incomplete.count === 6000000 && incomplete.stage.incompleteModel && !incomplete.distance.applicable &&
    !incomplete.detection.applicable && !incomplete.universe && incomplete.history === incomplete.stage.key,
    'Complex life without planetary prerequisites is exploratory, without distances, signals or universe extrapolation.', incomplete);
  await page.locator('#complete-model').click();
  check(await page.evaluate(() => getCurrentResultSemantics().exoEarthStage && isResearchFilterEnabled('f_complex_life') &&
    !simulationCompleted && byId('model-gap').hidden), 'One click adds only prerequisites and clears stale results.');
  const importButton = page.locator('#workspace-import-button.export-btn');
  const filename = page.locator('#workspace-import-name');
  check(await importButton.isVisible() && (await importButton.innerText()).trim() === 'Import JSON' &&
    await page.locator('#workspace-import').isHidden() && await filename.isVisible() &&
    (await filename.innerText()).trim() === 'No file selected',
    'Slovenian browser shows English import controls with the shared export button style.');
  const upload = async workspace => {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), importButton.click()]);
    await chooser.setFiles({
      name: 'replay.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ workspace }))
    });
  };
  const bad = structuredClone(first.workspace);
  bad.controls.iterations = '9999999999';
  await upload(bad);
  await page.waitForFunction(() => byId('workspace-import-status').textContent.startsWith('Cannot'));
  check(await page.evaluate(() => isResearchFilterEnabled('f_complex_life')), 'Invalid snapshot leaves model intact.');
  await upload(first.workspace);
  await page.waitForFunction(() => byId('workspace-import-status').textContent.startsWith('Settings restored'));
  check((await filename.innerText()).trim() === 'replay.json', 'Import shows the selected filename after restoring settings.');
  await calc();
  check(await page.evaluate(m => mcMedianQ50 === m && getScenarioState().isPreset && deterministicPlanets === 600000000,
    first.median), 'Restoring JSON reproduces the random run with its seed and preserves scenario provenance.');
  await page.evaluate(() => {
    loadPreset('kepler');
    byId('toggle-temporal').closest('.adv-module-header').click();
  });
  await page.selectOption('#workspace-view', 'basic');
  check(await page.locator('#adv-temporal').isVisible() && !await page.locator('#adv-radiusValley').isVisible(),
    'Basic view keeps enabled modules visible and hides unused modules.');
  await page.setViewportSize({ width: 844, height: 390 });
  await calc();
  const layout = await page.evaluate(() => {
    const shell = document.querySelector('.static-research-shell').getBoundingClientRect();
    const top = byId('deterministicResult').getBoundingClientRect().top;
    byId('detection-panel').scrollIntoView();
    const btn = byId('calculateBtn').getBoundingClientRect();
    return { top, bottom: shell.bottom, h: shell.height, usable: !!document.elementFromPoint(btn.x + 5, btn.y + 5)?.closest('#calculateBtn') };
  });
  check(layout.usable && layout.top >= layout.bottom - 1 && layout.top < 300 && layout.h < 195,
    'Landscape equation uses under half the height; results land below it; detection does not cover Calculate.', layout);
  const replay = await page.evaluate(() => Object.keys(PRESETS).map(name => {
    loadPreset(name);
    setBayesian('post');
    selectGalacticDataSource('apogee');
    for (const id of ['spinObliquity', 'hostChannels']) byId('toggle-' + id).closest('.adv-module-header').click();
    const before = captureWorkspaceSettings();
    const n = computePlanetsAdvanced(getResearchEquationFullInputs());
    restoreWorkspaceSettings(JSON.parse(JSON.stringify(before)));
    const after = captureWorkspaceSettings();
    return after.profile === 'apogee' && n === computePlanetsAdvanced(getResearchEquationFullInputs()) &&
      Object.keys(before.controls).every(id => before.controls[id] === after.controls[id]);
  }));
  check(replay.length === 4 && replay.every(Boolean), 'Four presets replay with APOGEE, host channels, spin and the occurrence overlay.', replay);
  check(!errors.length, 'No runtime errors without remote scripts.', errors);
} finally {
  await browser?.close();
  server.kill();
}
finish();
