#!/usr/bin/env node
// Shared radial controls stay visible with the integrator off. Their edits must update the
// distance and Milky Way detection geometry, invalidate a completed run, and retain the raw
// values in both the schema-3 advanced export path and the new purpose-specific export block.
import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('browser shared geometry');
const fieldIds = ['adv_ghz_inner', 'adv_ghz_outer', 'adv_scale_length', 'adv_met_thresh'];
const { child: server, url } = await startServer();
let browser;

try {
  browser = await launchBrowser();
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.getElementById('distance-observer-note')?.textContent.length > 0,
      null, { timeout: 60000 });

    const initial = await page.evaluate(ids => {
      const advanced = document.getElementById('adv-options');
      const fields = Object.fromEntries(ids.map(id => {
        const el = document.getElementById(id);
        const box = el.getBoundingClientRect();
        return [id, { value: el.value, visible: box.width > 0 && box.height > 0,
          height: box.height,
          outsideAdvanced: !advanced.contains(el), labelled: el.labels.length > 0 }];
      }));
      const metrics = buildDistanceMetrics(1e4);
      return {
        fields,
        moduleOff: !ADV.modules.radialGHZ.enabled,
        galaxy: galaxyName,
        ghzCount: getEffectiveNGHZ().value,
        radialLy: metrics.modelRadial.distance,
        uniformLy: metrics.model2d.distance,
        geometry: getDetectionGeometry(),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    }, fieldIds);
    if (initial.moduleOff && initial.galaxy === 'Milky Way (MW)' &&
        initial.geometry.boundarySource === 'milky_way_radial_boundaries' &&
        fieldIds.every(id => initial.fields[id].visible && initial.fields[id].outsideAdvanced && initial.fields[id].labelled &&
          (width !== 390 || initial.fields[id].height >= 44)) &&
        initial.overflow <= 0) {
      pass(`${width}px: R_in, R_out, R_d and [Fe/H] are visible, labelled, and outside the disabled integrator; no overflow.`);
    } else {
      fail(`${width}px: shared control visibility: ${JSON.stringify(initial)}.`);
    }

    await page.evaluate(() => {
      document.getElementById('monte-carlo-seed-mode').value = 'fixed';
      document.getElementById('monte-carlo-seed').value = '20260928';
      document.getElementById('calculateBtn').click();
    });
    await page.waitForFunction(() => simulationCompleted && lastMonteCarloRunMetadata,
      null, { timeout: 120000 });
    await page.waitForFunction(() => !document.getElementById('calculateBtn').hasAttribute('aria-busy'),
      null, { timeout: 10000 });
    await page.fill('#adv_ghz_inner', '6');
    await page.fill('#adv_ghz_outer', '10');
    const edited = await page.evaluate(() => {
      const metrics = buildDistanceMetrics(1e4);
      return {
        ghzCount: getEffectiveNGHZ().value,
        radialLy: metrics.modelRadial.distance,
        uniformLy: metrics.model2d.distance,
        detection: getDetectionGeometry(),
        completed: simulationCompleted,
        deterministic: hasDeterministicCalculation,
        sampleCount: lastResults.length,
        note: document.getElementById('distance-observer-note').textContent,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    });
    if (edited.ghzCount === initial.ghzCount &&
        edited.radialLy > initial.radialLy && edited.uniformLy > initial.uniformLy &&
        edited.detection.innerKpc === 6 && edited.detection.outerKpc === 10 &&
        edited.detection.boundarySource === 'milky_way_radial_boundaries' &&
        !edited.completed && !edited.deterministic && edited.sampleCount === 0 &&
        /6\.0-10\.0 kpc/.test(edited.note) && edited.overflow <= 0) {
      pass(`${width}px: 7–9 → 6–10 kpc changes distances and detection geometry, leaves manual N_GHZ fixed, and invalidates the old run.`);
    } else {
      fail(`${width}px: shared boundary response: ${JSON.stringify({ initial, edited })}.`);
    }

    await page.fill('#adv_scale_length', '5');
    const scaleLy = await page.evaluate(() => buildDistanceMetrics(1e4).modelRadial.distance);
    await page.fill('#adv_met_thresh', '0');
    const metalLy = await page.evaluate(() => buildDistanceMetrics(1e4).modelRadial.distance);
    if (Math.abs(scaleLy - edited.radialLy) > 0.05 && Math.abs(metalLy - scaleLy) > 0.1) {
      pass(`${width}px: changing R_d and [Fe/H] also changes the radial distance with the integrator off.`);
    } else {
      fail(`${width}px: radial profile controls stayed inert: ${JSON.stringify({ edited: edited.radialLy, scaleLy, metalLy })}.`);
    }

    await page.waitForFunction(() => !document.getElementById('calculateBtn').hasAttribute('aria-busy'),
      null, { timeout: 10000 });
    await page.evaluate(() => document.getElementById('calculateBtn').click());
    await page.waitForFunction(() => simulationCompleted && lastMonteCarloRunMetadata,
      null, { timeout: 120000 });
    const exported = await page.evaluate(() => {
      const json = buildJSONExportSnapshot();
      const ids = ['adv_ghz_inner', 'adv_ghz_outer', 'adv_scale_length', 'adv_met_thresh'];
      return { advanced: Object.fromEntries(ids.map(id => [id, json.advanced.controls[id]])),
        shared: json.shared_radial_geometry.controls,
        liveDetection: getDetectionGeometry(),
        resolvedRadial: json.resolved_model_state.radialDistanceGeometry,
        detectionApplicable: json.results.detection_applicable,
        detection: json.results.detection,
        radialEnabled: json.shared_radial_geometry.radial_module_enabled,
        countSource: json.shared_radial_geometry.count_source,
        affectsCount: json.shared_radial_geometry.affects_N_GHZ };
    });
    const expected = { adv_ghz_inner: '6', adv_ghz_outer: '10', adv_scale_length: '5', adv_met_thresh: '0' };
    if (fieldIds.every(id => exported.advanced[id] === expected[id] && exported.shared[id] === expected[id]) &&
        exported.shared['distance-observer-R'] === '8.0' && !exported.radialEnabled && !exported.affectsCount &&
        exported.countSource === 'manual_raw_N_GHZ' &&
        exported.liveDetection.innerKpc === 6 && exported.liveDetection.outerKpc === 10 &&
        exported.resolvedRadial.innerKpc === 6 && exported.resolvedRadial.outerKpc === 10 &&
        exported.detectionApplicable === false && exported.detection === null) {
      pass(`${width}px: schema-3 JSON keeps the four raw controls in both blocks and the resolved 6–10 kpc radial geometry; host-star stage has no detection result.`);
    } else {
      fail(`${width}px: shared geometry export: ${JSON.stringify(exported)}.`);
    }

    await page.click('#enable-galaxy-settings');
    await page.check('#galaxy-scaling-radial');
    const galaxyRadial = await page.evaluate(() => {
      const before = getEffectiveNGHZ().value;
      const inner = document.getElementById('adv_ghz_inner');
      const saved = inner.value;
      inner.value = '7';
      const after = getEffectiveNGHZ().value;
      inner.value = saved;
      const near = getDetectionGeometry();
      const diameter = document.getElementById('galaxy-diameter');
      const savedDiameter = diameter.value;
      diameter.value = '200000';
      const far = getDetectionGeometry();
      diameter.value = savedDiameter;
      const json = buildJSONExportSnapshot();
      return { galaxy: galaxyName, moduleOff: !ADV.modules.radialGHZ.enabled,
        countSource: getNGHZSource(), before, after,
        detectionSource: near.boundarySource, innerKpc: near.innerKpc, outerKpc: near.outerKpc,
        diameterIndependent: near.innerKpc === far.innerKpc && near.outerKpc === far.outerKpc,
        exported: json.shared_radial_geometry };
    });
    if (galaxyRadial.galaxy === 'Custom Galaxy X' && galaxyRadial.moduleOff &&
        galaxyRadial.countSource === 'radial_ghz_integrator' && galaxyRadial.before !== galaxyRadial.after &&
        galaxyRadial.detectionSource === 'galaxy_radial_count_boundaries' &&
        galaxyRadial.innerKpc === 6 && galaxyRadial.outerKpc === 10 && galaxyRadial.diameterIndependent &&
        galaxyRadial.exported.count_source === 'radial_ghz_integrator' &&
        !galaxyRadial.exported.radial_module_enabled && galaxyRadial.exported.affects_N_GHZ) {
      pass(`${width}px: Galaxy X radial count mode uses shared controls for N_GHZ and detection even with the advanced module off; the transferred radial annulus is independent of the entered diameter and export names its count source.`);
    } else {
      fail(`${width}px: Galaxy X radial scaling branch: ${JSON.stringify(galaxyRadial)}.`);
    }
    await page.evaluate(() => document.querySelector('[data-research-filter="N_GHZ"]').click());
    const excludedCount = await page.evaluate(() => {
      const json = buildJSONExportSnapshot();
      return {
        shared: json.shared_radial_geometry,
        resolvedSource: json.resolved_model_state.N_GHZ_source,
        usedCount: json.resolved_model_state.N_GHZ_used,
        reachRule: json.resolved_model_state.detectionReachRule,
        temporalRule: json.resolved_model_state.detectionTemporalRule
      };
    });
    if (excludedCount.shared.count_source === 'radial_ghz_integrator' &&
        excludedCount.shared.affects_N_GHZ && !excludedCount.shared.research_filter_enabled &&
        excludedCount.shared.equation_count_source === 'excluded_research_filter' &&
        !excludedCount.shared.affects_result_count &&
        excludedCount.resolvedSource === 'excluded_research_filter' && excludedCount.usedCount === 1 &&
        /independent assumed sharp search radius H/.test(excludedCount.reachRule) &&
        /p_arrive\(d\) = max\(0, min\(L, T_gal - d\)\)/.test(excludedCount.temporalRule)) {
      pass(`${width}px: with the N_GHZ research filter off, JSON distinguishes the radial source of an available count from its exclusion in the equation and documents the current H and arrival-time rules.`);
    } else {
      fail(`${width}px: excluded count provenance or model rules: ${JSON.stringify(excludedCount)}.`);
    }
    await page.evaluate(() => document.querySelector('[data-research-filter="N_GHZ"]').click());
    const activeCount = await page.evaluate(() => buildJSONExportSnapshot().shared_radial_geometry);
    if (activeCount.research_filter_enabled && activeCount.equation_count_source === 'radial_ghz_integrator' &&
        activeCount.affects_result_count) {
      pass(`${width}px: restoring N_GHZ reactivates the radial count source in the equation.`);
    } else {
      fail(`${width}px: N_GHZ research filter did not restore the radial equation source: ${JSON.stringify(activeCount)}.`);
    }
    if (width === 390) {
      for (const id of ['N_p_star', 'f_composition', 'f_orbit']) {
        await page.evaluate(filterId => {
          if (!isResearchFilterEnabled(filterId)) document.querySelector(`[data-research-filter="${filterId}"]`).click();
        }, id);
      }
      await page.waitForFunction(() => !document.getElementById('calculateBtn').hasAttribute('aria-busy'),
        null, { timeout: 10000 });
      await page.evaluate(() => document.getElementById('calculateBtn').click());
      await page.waitForFunction(() => simulationCompleted && distanceCalculated && lastMonteCarloRunMetadata,
        null, { timeout: 120000 });
      const displayed = await page.evaluate(() => {
        const json = buildJSONExportSnapshot();
        return {
          quick: document.querySelector('.det-quick-geometry')?.textContent || '',
          caption: document.querySelector('.det-geometry-caption small')?.textContent || '',
          observerNote: document.getElementById('distance-observer-note').textContent,
          distanceRow: document.getElementById('distance').textContent,
          interpretation: document.getElementById('fermi-summary-extra').textContent,
          applicable: json.results.detection_applicable,
          detectionSource: json.results.detection?.detection_geometry?.boundarySource,
          innerKpc: json.results.detection?.detection_geometry?.innerKpc,
          outerKpc: json.results.detection?.detection_geometry?.outerKpc,
          countSource: json.shared_radial_geometry.count_source
        };
      });
      if (displayed.applicable && displayed.detectionSource === 'galaxy_radial_count_boundaries' &&
          displayed.innerKpc === 6 && displayed.outerKpc === 10 &&
          displayed.countSource === 'radial_ghz_integrator' &&
          /Galaxy X radial count mode/.test(displayed.quick) &&
          /transferred Milky Way model/.test(displayed.caption) &&
          /transferred Milky Way model/.test(displayed.observerNote) &&
          /same shared radial annulus/.test(displayed.distanceRow) &&
          /same shared radial annulus/.test(displayed.interpretation)) {
        pass('390px Exo-Earth stage: Galaxy X radial detection geometry agrees in the quick card, diagram, observer note and JSON export.');
      } else {
        fail(`390px Galaxy X radial detection consumers: ${JSON.stringify({
          ...displayed,
          distanceRow: displayed.distanceRow.slice(0, 480),
          interpretation: displayed.interpretation.slice(0, 480)
        })}.`);
      }
      await page.check('#galaxy-scaling-manual');
      const proxyBefore = await page.evaluate(() => getDetectionGeometry());
      await page.fill('#galaxy-diameter', '200000');
      const proxyAfter = await page.evaluate(() => ({
        geometry: getDetectionGeometry(),
        note: document.getElementById('distance-observer-note').textContent,
        completed: simulationCompleted
      }));
      if (proxyBefore.boundarySource === 'galaxy_diameter_fractions' &&
          proxyAfter.geometry.boundarySource === 'galaxy_diameter_fractions' &&
          Math.abs(proxyAfter.geometry.innerKpc / proxyBefore.innerKpc - 2) < 1e-12 &&
          Math.abs(proxyAfter.geometry.outerKpc / proxyBefore.outerKpc - 2) < 1e-12 &&
          proxyAfter.note.includes(`${proxyAfter.geometry.innerKpc.toFixed(1)}-${proxyAfter.geometry.outerKpc.toFixed(1)} kpc`) &&
          /diameter-scaled annulus proxy/.test(proxyAfter.note) && !proxyAfter.completed) {
        pass('390px Galaxy X manual mode: changing diameter updates the proxy boundaries in the observer note and invalidates the previous radial-mode run.');
      } else {
        fail(`390px Galaxy X diameter note: ${JSON.stringify({ proxyBefore, proxyAfter })}.`);
      }
    }
    if (errors.length) fail(`${width}px: browser errors: ${errors.slice(0, 3).join(' | ')}`);
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}

finish();
