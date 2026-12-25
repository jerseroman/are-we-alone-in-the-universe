#!/usr/bin/env node
// The local neighbourhood pills must use the same finite intersection Lambda(r) as each
// headline comparison distance, including the slab thickness transition and an outside observer.
import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('browser comparison distance');
const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto(url, { waitUntil: 'networkidle' });

  const check = await page.evaluate(() => {
    const count = 1e4;
    const radii = [100, 200, 300, 400, 500, 1000, 2000, 3000];
    const rows = [];
    for (const observerKpc of [8, 8.99, 9.5]) {
      document.getElementById('distance-observer-R').value = String(observerKpc);
      const metrics = buildDistanceMetrics(count);
      const geometry = metrics.comparisonGeometry;
      for (const [key, modelKind] of [['model2d', '2d'], ['model3dDisk', '3d-disk'], ['model3dSphere', '3d-sphere']]) {
        const pills = buildExpectedWithinPills(count, geometry, metrics[key]);
        const container = document.createElement('div');
        container.innerHTML = pills.html;
        const labels = [...container.querySelectorAll('.fermi-pill')];
        for (const radius of [1000, 2000, 3000]) {
          const index = radii.indexOf(radius);
          const lambda = comparisonExpectedWithin(modelKind, count, radius / KPC_TO_LY, geometry);
          const label = labels[index].textContent.trim();
          const expectedLabel = lambda === 0 ? '0' : lambda < 0.001 ? '<0.001' : fmtHuman(lambda);
          rows.push({ observerKpc, modelKind, radius, lambda, label, expectedLabel,
            ok: label.endsWith(expectedLabel) });
        }
      }
    }
    document.getElementById('distance-observer-R').value = '8';
    const metrics = buildDistanceMetrics(count);
    const distanceHtml = renderDistanceHtml(metrics);
    const diskAtThickness = comparisonExpectedWithin('3d-disk', count, 1000 / KPC_TO_LY, metrics.comparisonGeometry);
    const oldCapped = count * Math.PI * 1000 ** 3 / metrics.model3dDisk.geometryValue;
    return { rows, distanceHtml, diskAtThickness, oldCapped };
  });

  const bad = check.rows.filter(row => !row.ok);
  if (!bad.length && check.rows.length === 27) pass('2D, slab and shell pills match the core finite-region Lambda(r) at three radii and three observer positions.');
  else fail(`Pills disagree with the headline model: ${JSON.stringify(bad.slice(0, 5))}.`);

  const outside = check.rows.filter(row => row.observerKpc === 9.5 && row.radius === 1000);
  if (outside.length === 3 && outside.every(row => row.lambda === 0 && row.label.endsWith('0'))) {
    pass('For R0 = 9.5 kpc the 1,000 ly neighbourhood lies inside the empty gap for every model.');
  } else fail(`Empty gap: ${JSON.stringify(outside)}.`);

  if (Math.abs(check.oldCapped / check.diskAtThickness - 1 - 1 / 11) < 1e-10) {
    pass('At r = T = 1,000 ly, the old capped slab approximation is 9.1 % above the displayed exact model.');
  } else fail(`Slab transition: exact ${check.diskAtThickness}, old ${check.oldCapped}.`);

  if (/projected 2D annulus/.test(check.distanceHtml) && !/optimistic lower bound/i.test(check.distanceHtml) &&
    /mean given at least one/.test(check.distanceHtml)) {
    pass('Distance rows describe conditional projected 2D comparisons without calling the 2D model a lower bound.');
  } else fail('Distance rows have a stale model label.');

  const visibleNotes = await page.evaluate(() => {
    const noteFor = (observer, count) => {
      document.getElementById('distance-observer-R').value = String(observer);
      const container = document.createElement('div');
      container.innerHTML = buildDistanceResultHtml(buildDistanceScenario(count), 'test count');
      return container.querySelector('.result-note')?.textContent || '';
    };
    const outside = noteFor(9.5, 1e4);
    const lowCount = noteFor(8, 1.1);
    const disk = document.getElementById('model-3d-disk');
    const selected = disk.checked;
    disk.checked = false;
    const projection = noteFor(8, 1e4);
    disk.checked = selected;
    return { outside, lowCount, projection };
  });
  if (/outside the 7\.0–9\.0 kpc annulus/.test(visibleNotes.outside) &&
    /uniform disk.*thick/.test(visibleNotes.outside) &&
    /projected 2D separation/.test(visibleNotes.projection) &&
    /P\(at least one\)/.test(visibleNotes.lowCount) &&
    /Mean given at least one/.test(visibleNotes.lowCount)) {
    pass('The headline explains disk thickness, projection when selected, an outside observer and the finite-region existence condition.');
  } else fail(`Headline hides a material condition: ${JSON.stringify(visibleNotes)}.`);

  await page.evaluate(() => {
    document.getElementById('monte-carlo-seed-mode').value = 'fixed';
    document.getElementById('monte-carlo-seed').value = '20260928';
  });
  await page.click('#calculateBtn');
  await page.waitForFunction(() => simulationCompleted && distanceCalculated, null, { timeout: 60000 });
  const exported = await page.evaluate(() => {
    const raw = getActiveDistanceSnapshot();
    const snap = buildJSONExportSnapshot();
    return {
      rawRadial: raw.distanceRadial,
      rawDisk: raw.distance3DDisk,
      model: snap.results.active_distance_model,
      jsonRadial: snap.results.distance_radial_ly,
      jsonDisplayed: snap.results.displayed_distance_value_ly,
      geometry: snap.resolved_model_state.distanceComparisonGeometry,
      statistic: snap.resolved_model_state.distanceStatistic
    };
  });
  if (Number.isFinite(exported.rawRadial) && exported.jsonRadial === exported.rawRadial &&
    exported.model === '3D GHZ disk' && exported.jsonDisplayed === exported.rawDisk &&
    exported.jsonDisplayed !== exported.rawRadial &&
    exported.geometry?.observerKpc === 8 && exported.geometry?.innerKpc === 7 && exported.geometry?.outerKpc === 9 &&
    /N >= 1/.test(exported.statistic) && exported.rawRadial !== Math.round(exported.rawRadial)) {
    pass('JSON preserves the computed fractional-light-year distance and records the actual finite comparison geometry and conditional statistic.');
  } else fail(`JSON distance provenance/precision: ${JSON.stringify(exported)}.`);

  if (errors.length) fail(`Page errors: ${errors.slice(0, 3).join(' | ')}`);
  await page.close();
} finally {
  if (browser) await browser.close();
  server.kill();
}
finish();
