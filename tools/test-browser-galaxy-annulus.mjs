#!/usr/bin/env node
import fs from 'node:fs';
import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('browser galaxy annulus');
const { child: server, url } = await startServer();
let browser;

async function pointAtRadius(page, kpc, sign = 1) {
  return page.evaluate(({ kpc, sign }) => {
    const svg = document.getElementById('galaxy-annulus-map');
    const offset = sign * kpc * 5 / Math.sqrt(2);
    const p = svg.createSVGPoint();
    p.x = 180 + offset; p.y = 180 + offset;
    const client = p.matrixTransform(svg.getScreenCTM());
    return { x: client.x, y: client.y };
  }, { kpc, sign });
}

try {
  browser = await launchBrowser();
  fs.mkdirSync('test-results', { recursive: true });
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, hasTouch: width === 390 });
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.getElementById('galaxy-annulus-source-note')?.textContent.length > 0);
    const initial = await page.evaluate(() => {
      const map = document.getElementById('galaxy-annulus-map');
      return {
        visible: map.getBoundingClientRect().width > 0 && !map.closest('#galaxy-options'),
        checked: document.getElementById('galaxy-annulus-count').checked,
        source: getNGHZSource(), count: getEffectiveNGHZ().value,
        deterministic: computePlanetsAdvanced(applyAdvancedModules(getInputs())),
        geometry: getRadialDistanceGeometry(),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        targets: [...document.querySelectorAll('.galaxy-annulus-hit')].map(el => el.getBoundingClientRect().width)
      };
    });
    if (initial.visible && !initial.checked && initial.source === 'manual_raw_N_GHZ' &&
        initial.count === 1e10 && initial.deterministic === 6e8 && initial.geometry.innerKpc === 7 &&
        initial.geometry.outerKpc === 9 && initial.overflow <= 0 && initial.targets.every(w => w >= 44)) {
      pass(`${width}px: visible face-on map, initial 7–9 kpc and manual count unchanged; handle targets at least44px and no overflow.`);
    } else fail(`${width}px: startup mismatch ${JSON.stringify(initial)}.`);

    const illustrationAsset = await page.evaluate(async () => {
      const artwork = document.getElementById('galaxy-annulus-artwork');
      if (!artwork) return { decoded: false };
      const image = new Image();
      image.src = artwork.href.baseVal;
      await image.decode();
      return { decoded: true, width: image.naturalWidth, height: image.naturalHeight,
        x: artwork.getAttribute('x'), y: artwork.getAttribute('y'),
        svgWidth: artwork.getAttribute('width'), svgHeight: artwork.getAttribute('height'),
        caption: document.querySelector('.galaxy-annulus-caption').textContent,
        syntheticNodes: document.querySelectorAll('#galaxy-annulus-illustration circle, #galaxy-annulus-illustration path').length };
    });
    if (illustrationAsset.decoded && illustrationAsset.width >= 512 && illustrationAsset.width === illustrationAsset.height &&
        illustrationAsset.x === '0' && illustrationAsset.y === '0' &&
        illustrationAsset.svgWidth === '360' && illustrationAsset.svgHeight === '360' &&
        illustrationAsset.syntheticNodes === 0 && /illustrat|not observed/i.test(illustrationAsset.caption)) {
      pass(`${width}px: the local raster decodes at full size, aligns with the existing overlay, and is labelled as illustration.`);
    } else fail(`${width}px: galaxy asset/overlay alignment ${JSON.stringify(illustrationAsset)}.`);
    await page.locator('#galaxy-annulus-map').screenshot({ path: `test-results/galaxy-raster-map-${width}.png`, style: '.static-research-shell { visibility: hidden !important; }' });

    const provenance = await page.evaluate(() => {
      const details = document.getElementById('galaxy-observation-notes');
      return { open: details.open, height: details.querySelector('summary').getBoundingClientRect().height,
        text: details.textContent, links: [...details.querySelectorAll('a')].map(a => ({ href: a.href, rel: a.rel })) };
    });
    if (!provenance.open && provenance.height >= 44 && provenance.links.length === 4 &&
        provenance.links.every(link => link.href.startsWith('https://') && /noopener/.test(link.rel)) &&
        /not a catalogue census/.test(provenance.text) && /186 imported APOGEE population-fit rows/.test(provenance.text) && /separately assumed star-count normalization/.test(provenance.text)) {
      pass(`${width}px: closed data disclosure separates the current model from four traceable observational/data links.`);
    } else fail(`${width}px: provenance disclosure ${JSON.stringify(provenance)}.`);
    await page.focus('#galaxy-observation-notes > summary');
    await page.keyboard.press('Enter');
    const openData = await page.evaluate(() => ({ open: document.getElementById('galaxy-observation-notes').open,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      count: computePlanetsAdvanced(applyAdvancedModules(getInputs())) }));
    if (openData.open && openData.overflow <= 0 && openData.count === initial.deterministic) {
      pass(`${width}px: keyboard opens observational limits without changing the calculation or overflowing.`);
    } else fail(`${width}px: opened provenance disclosure ${JSON.stringify(openData)}.`);
    await page.keyboard.press('Enter');
    const illustrationBefore = await page.locator('#galaxy-annulus-illustration').innerHTML();

    await page.fill('#adv_ghz_inner', '6');
    await page.fill('#adv_ghz_outer', '11');
    const synced = await page.evaluate(() => ({
      inner: document.getElementById('galaxy-annulus-inner-range').value,
      outer: document.getElementById('galaxy-annulus-outer-range').value,
      radius: document.getElementById('galaxy-annulus-outer-edge').getAttribute('r'),
      readout: document.getElementById('galaxy-annulus-readout').textContent
    }));
    if (Number(synced.inner) === 6 && Number(synced.outer) === 11 && Number(synced.radius) === 55 && /6\.0–11\.0 kpc/.test(synced.readout)) {
      pass(`${width}px: numeric source controls immediately update both sliders, band and readout.`);
    } else fail(`${width}px: numeric controls not synchronized ${JSON.stringify(synced)}.`);

    await page.evaluate(() => document.getElementById('galaxy-annulus-map').scrollIntoView({ behavior: 'instant', block: 'center' }));
    const from = await pointAtRadius(page, 11);
    const to = await pointAtRadius(page, 13);
    if (width === 390) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
      for (let i = 1; i <= 6; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + (to.x - from.x) * i / 6, y: from.y + (to.y - from.y) * i / 6 }] });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    } else {
      await page.mouse.move(from.x, from.y); await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 8 }); await page.mouse.up();
    }
    const dragged = await page.evaluate(() => ({ outer: Number(document.getElementById('adv_ghz_outer').value), count: getEffectiveNGHZ().value }));
    if (Math.abs(dragged.outer - 13) <= 0.1 && dragged.count === 1e10) pass(`${width}px: real ${width === 390 ? 'touch' : 'mouse'} drag moves the outer source boundary while manual N_GHZ stays fixed.`);
    else fail(`${width}px: drag failed ${JSON.stringify(dragged)}.`);
    if (illustrationBefore === await page.locator('#galaxy-annulus-illustration').innerHTML() &&
        !/NaN|Infinity/.test(illustrationBefore)) {
      pass(`${width}px: moving the annulus preserves the deterministic galaxy illustration instead of regenerating its stars.`);
    } else fail(`${width}px: annulus movement changed or invalidated the illustrative galaxy.`);

    await page.focus('#galaxy-annulus-inner-handle');
    await page.keyboard.press('ArrowRight');
    await page.focus('#galaxy-annulus-outer-range');
    await page.keyboard.press('ArrowRight');
    const keyboard = await page.evaluate(() => ({ inner: Number(document.getElementById('adv_ghz_inner').value), outer: Number(document.getElementById('adv_ghz_outer').value) }));
    if (Math.abs(keyboard.inner - 6.1) < 1e-8 && Math.abs(keyboard.outer - 13.1) < 1e-8) pass(`${width}px: SVG handles and native sliders update the same numeric boundaries from the keyboard.`);
    else fail(`${width}px: keyboard sync ${JSON.stringify(keyboard)}.`);

    await page.check('#galaxy-annulus-count');
    const radial = await page.evaluate(() => ({ source: getNGHZSource(), count: getEffectiveNGHZ().value,
      expected: computeRadialGHZDetails().N_GHZ, module: ADV.modules.radialGHZ.enabled,
      note: document.getElementById('galaxy-annulus-source-note').textContent }));
    if (radial.source === 'radial_ghz_integrator' && radial.module && radial.count === radial.expected && /This annulus supplies/.test(radial.note)) {
      pass(`${width}px: explicit count option selects the existing integrator and reports the actual computed count.`);
    } else fail(`${width}px: count option mismatch ${JSON.stringify(radial)}.`);

    await page.evaluate(() => document.querySelector('[data-research-filter="N_GHZ"]').click());
    const moduleSuppliesCount = await page.evaluate(() => ({
      selected: isResearchFilterEnabled('N_GHZ'),
      term: getActiveEquationTerms(applyAdvancedModules(getInputs())).some(term => term.key === 'N_GHZ'),
      note: document.getElementById('galaxy-annulus-source-note').textContent
    }));
    if (!moduleSuppliesCount.selected && moduleSuppliesCount.term &&
        /Integrator supplies the star-count term/.test(moduleSuppliesCount.note) &&
        !/not currently multiplied/.test(moduleSuppliesCount.note)) {
      pass(`${width}px: source note correctly reports the radial module supplying the count even with the base star-count card excluded.`);
    } else fail(`${width}px: excluded base card mislabels the supplied count ${JSON.stringify(moduleSuppliesCount)}.`);
    await page.evaluate(() => document.querySelector('[data-research-filter="N_GHZ"]').click());

    await page.evaluate(() => document.getElementById('calculateBtn').click());
    await page.waitForFunction(() => simulationCompleted && distanceCalculated && !document.getElementById('calculateBtn').hasAttribute('aria-busy'), null, { timeout: 120000 });
    await page.fill('#adv_ghz_inner', '7');
    const exported = await page.evaluate(() => {
      const json = buildJSONExportSnapshot();
      return { completed: simulationCompleted, deterministic: hasDeterministicCalculation,
        raw: json.shared_radial_geometry.controls.adv_ghz_inner,
        source: json.shared_radial_geometry.count_source,
        inner: getRadialDistanceGeometry().innerKpc, count: getEffectiveNGHZ().value };
    });
    if (!exported.completed && !exported.deterministic && exported.raw === '7' && exported.inner === 7 &&
        exported.source === 'radial_ghz_integrator' && exported.count !== radial.count) {
      pass(`${width}px: boundary edit invalidates completed results, changes integrated count, and exports the actual shared controls.`);
    } else fail(`${width}px: stale result/export mismatch ${JSON.stringify(exported)}.`);

    await page.locator('#galaxy-annulus-selector').screenshot({ path: `test-results/galaxy-annulus-${width}.png`, style: '.static-research-shell { visibility: hidden !important; }' });
    await page.evaluate(() => loadPreset('kepler'));
    const reset = await page.evaluate(() => ({ readout: document.getElementById('galaxy-annulus-readout').textContent,
      checked: document.getElementById('galaxy-annulus-count').checked, source: getNGHZSource(), count: getEffectiveNGHZ().value }));
    if (/7\.0–9\.0 kpc/.test(reset.readout) && !reset.checked && reset.source === 'manual_raw_N_GHZ' && reset.count === 1e10) pass(`${width}px: loading a preset resets ring, checkbox and count source together.`);
    else fail(`${width}px: reset mismatch ${JSON.stringify(reset)}.`);
    await page.evaluate(() => setTheme('dark'));
    const darkOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (darkOverflow <= 0) pass(`${width}px: dark theme keeps the galaxy and data controls within the viewport.`);
    else fail(`${width}px: dark-theme horizontal overflow ${darkOverflow}px.`);
    if (errors.length) fail(`${width}px: page errors ${errors.join(' | ')}.`);
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}
finish();
