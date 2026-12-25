#!/usr/bin/env node
// Named, card-local overlap notices must describe active pairs without changing the model.
// These checks exercise the real DOM switches, neutral factors, and replacement modules.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createReporter, launchBrowser, root, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('browser filter overlaps');

async function setFilter(page, id, enabled) {
  await page.evaluate(({ id, enabled }) => {
    if (isResearchFilterEnabled(id) !== enabled) {
      document.querySelector(`[data-research-filter="${id}"]`).click();
    }
  }, { id, enabled });
}

async function setModule(page, key, enabled) {
  await page.evaluate(({ key, enabled }) => {
    if (ADV.modules[key].enabled !== enabled) {
      document.querySelector(`#adv-${key} .adv-module-header`).click();
    }
  }, { key, enabled });
}

async function pairState(page, code) {
  return page.evaluate(code => {
    const finding = getFactorOverlapFindings().find(item => item.code === code);
    const cards = (finding?.filters || []).map(filter => {
      const card = document.getElementById(filter.targetId);
      const note = card?.querySelector('.filter-overlap-note');
      const summary = note?.querySelector('summary');
      const reason = note?.querySelector(`.filter-overlap-reason[data-overlap-code="${code}"]`);
      return {
        id: filter.id,
        label: filter.label,
        targetId: filter.targetId,
        summary: summary?.textContent?.trim() || '',
        summaryHeight: summary?.getBoundingClientRect().height || 0,
        explanation: reason?.textContent?.trim() || '',
        open: !!note?.open,
        reasonVisible: !!reason && reason.getBoundingClientRect().height > 0 &&
          getComputedStyle(reason).display !== 'none'
      };
    });
    return {
      finding: !!finding,
      cards,
      equationTitle: document.querySelector(
        `#equation-action-alerts [data-overlap-code="${code}"] .overlap-alert-title`
      )?.textContent?.trim() || '',
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
  }, code);
}

async function noPairNotes(page, code) {
  return page.evaluate(code => !getFactorOverlapFindings().some(item => item.code === code) &&
    !document.querySelector(`.filter-overlap-reason[data-overlap-code="${code}"]`), code);
}

async function openCardReason(page, targetId) {
  const note = page.locator(`#${targetId} .filter-overlap-note`);
  if (!(await note.evaluate(element => element.open))) {
    await note.locator('summary').focus();
    await page.keyboard.press('Enter');
  }
}

const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof getFactorOverlapFindings === 'function' &&
      typeof buildJSONExportSnapshot === 'function' &&
      document.querySelector('[data-research-filter="f_size"]'), null, { timeout: 60000 });

    const initial = await page.evaluate(() => ({
      selected: Object.keys(getResearchFilterState()).filter(id => isResearchFilterEnabled(id)),
      findings: getFactorOverlapFindings().length,
      notes: document.querySelectorAll('.filter-overlap-note').length,
      count: computePlanetsAdvanced(applyAdvancedModules(getInputs()))
    }));
    if (initial.findings === 0 && initial.notes === 0 && initial.selected.length === 3 &&
        initial.count === 600000000) {
      pass(`${width}px: the three startup stellar filters remain selected, with no irrelevant overlap notice.`);
    } else fail(`${width}px: startup state: ${JSON.stringify(initial)}.`);

    await setFilter(page, 'f_composition', true);
    await setFilter(page, 'f_size', true);
    await page.waitForSelector('#card-f_size .filter-overlap-note', { state: 'attached' });
    let rocky = await pairState(page, 'OVERLAP_ROCKY_SIZE');
    if (rocky.finding && rocky.cards.length === 2 && rocky.cards.every((card, index) =>
      card.summary.includes(rocky.cards[1 - index].label) && card.summaryHeight >= 44 &&
      card.explanation.length > 50) &&
      rocky.equationTitle.includes('Rocky planets') && rocky.equationTitle.includes('Suitable size') &&
      rocky.overflow <= 0) {
      pass(`${width}px: both rocky/size cards name their partner; the equation uses full names and accessible 44px summaries.`);
    } else fail(`${width}px: named rocky/size notices: ${JSON.stringify(rocky)}.`);

    await openCardReason(page, 'card-f_size');
    rocky = await pairState(page, 'OVERLAP_ROCKY_SIZE');
    const opened = rocky.cards.find(card => card.id === 'f_size');
    if (opened?.open && opened.reasonVisible && /rocky|size|radius/i.test(opened.explanation)) {
      pass(`${width}px: keyboard opens the card explanation; the reason remains visible, including on mobile.`);
    } else fail(`${width}px: expandable explanation: ${JSON.stringify(rocky)}.`);

    const untouched = await page.evaluate(() => {
      const scientificState = () => {
        const snapshot = buildJSONExportSnapshot();
        return JSON.stringify({
          count: computePlanetsAdvanced(applyAdvancedModules(getInputs())),
          filters: snapshot.enabled_research_filters,
          inputs: snapshot.final_effective_calculation_input_values,
          advanced: snapshot.advanced
        });
      };
      const before = scientificState();
      renderResearchEquation();
      renderResearchEquation();
      return {
        unchanged: before === scientificState(),
        selected: isResearchFilterEnabled('f_composition') && isResearchFilterEnabled('f_size'),
        noteCount: document.querySelectorAll('#card-f_size > .filter-overlap-note').length
      };
    });
    if (untouched.unchanged && untouched.selected && untouched.noteCount === 1) {
      pass(`${width}px: repeated warning rendering does not deselect cards, alter counts/exported inputs, or duplicate notices.`);
    } else fail(`${width}px: rendering side effects: ${JSON.stringify(untouched)}.`);

    const sizeValue = await page.inputValue('#f_size');
    await page.fill('#f_size', '1');
    if (await noPairNotes(page, 'OVERLAP_ROCKY_SIZE')) {
      pass(`${width}px: setting size to the neutral factor 1 clears both inactive-pair notices.`);
    } else fail(`${width}px: neutral size retained an overlap notice.`);
    await page.fill('#f_size', sizeValue);
    await setFilter(page, 'f_size', false);
    if (await noPairNotes(page, 'OVERLAP_ROCKY_SIZE')) {
      pass(`${width}px: removing one partner clears notices on both cards.`);
    } else fail(`${width}px: removing size retained a stale pair notice.`);
    await setFilter(page, 'f_size', true);
    await setModule(page, 'radiusValley', true);
    if (await noPairNotes(page, 'OVERLAP_ROCKY_SIZE')) {
      pass(`${width}px: Radius-Valley replacement silences the replaced rocky/size pair.`);
    } else fail(`${width}px: Radius-Valley replacement retained a stale pair notice.`);
    await setModule(page, 'radiusValley', false);
    await setFilter(page, 'f_size', false);
    await setFilter(page, 'f_composition', false);

    await setModule(page, 'atmRet', true);
    await setModule(page, 'spaceWeather', true);
    await page.waitForSelector('#adv-atmRet .filter-overlap-note', { state: 'attached' });
    const atmosphere = await pairState(page, 'OVERLAP_ATMOSPHERE_XUV');
    if (atmosphere.finding && atmosphere.cards.length === 2 && atmosphere.cards.every((card, index) =>
      card.summary.includes(atmosphere.cards[1 - index].label) && card.summaryHeight >= 44) &&
      atmosphere.equationTitle.includes('Atmospheric Retention') &&
      atmosphere.equationTitle.includes('Space Weather') && atmosphere.overflow <= 0) {
      pass(`${width}px: Atmospheric Retention and Space Weather name each other without automatically removing either module.`);
    } else fail(`${width}px: atmospheric/XUV pair: ${JSON.stringify(atmosphere)}.`);

    await openCardReason(page, 'adv-atmRet');
    const atmosphereOpen = await pairState(page, 'OVERLAP_ATMOSPHERE_XUV');
    const atmReason = atmosphereOpen.cards.find(card => card.id === 'atmRet');
    if (atmReason?.open && atmReason.reasonVisible && /XUV|atmospher|escape/i.test(atmReason.explanation)) {
      pass(`${width}px: the atmospheric-loss overlap explanation is accessible beside the affected module.`);
    } else fail(`${width}px: atmospheric/XUV explanation: ${JSON.stringify(atmosphereOpen)}.`);
    await page.locator('#adv-atmRet').scrollIntoViewIfNeeded();
    await fs.mkdir(path.join(root, 'test-results'), { recursive: true });
    await page.screenshot({ path: path.join(root, 'test-results', `filter-overlaps-${width}.png`) });

    await setModule(page, 'spaceWeather', false);
    if (await noPairNotes(page, 'OVERLAP_ATMOSPHERE_XUV')) {
      pass(`${width}px: switching Space Weather off removes the stale atmospheric/XUV notices.`);
    } else fail(`${width}px: module-off retained atmospheric/XUV notices.`);
    await setModule(page, 'atmRet', false);

    // Galaxy X can use the radial count source while the optional radial module is off.
    // Notices must follow the actual source, not just the module checkbox.
    await setFilter(page, 'f_CHNOPS', true);
    await setModule(page, 'radiation', true);
    await page.evaluate(() => {
      document.getElementById('enable-galaxy-settings').click();
      document.getElementById('galaxy-scaling-radial').click();
    });
    const radialCodes = ['OVERLAP_RADIAL_GHZ_RADIATION', 'OVERLAP_RADIAL_GHZ_CHNOPS'];
    const galaxyRadial = await page.evaluate(codes => ({
      source: getNGHZSource(),
      radialModule: ADV.modules.radialGHZ.enabled,
      pairs: getFactorOverlapFindings().filter(finding => codes.includes(finding.code))
        .map(finding => ({ code: finding.code, filters: finding.filters })),
      sharedReasons: document.querySelectorAll('#distance-geometry-controls .filter-overlap-reason').length,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    }), radialCodes);
    if (galaxyRadial.source === 'radial_ghz_integrator' && !galaxyRadial.radialModule &&
        galaxyRadial.pairs.length === 2 && galaxyRadial.pairs.every(pair =>
          pair.filters.find(filter => filter.id === 'radialGHZ')?.targetId === 'distance-geometry-controls') &&
        galaxyRadial.sharedReasons === 2 && galaxyRadial.overflow <= 0) {
      pass(`${width}px: Galaxy X radial scaling warns for radiation and CHNOPS at shared geometry even with the radial module off.`);
    } else fail(`${width}px: Galaxy X radial-source notices: ${JSON.stringify(galaxyRadial)}.`);

    await setModule(page, 'radialGHZ', true);
    const movedRadial = await page.evaluate(codes => ({
      pairs: getFactorOverlapFindings().filter(finding => codes.includes(finding.code))
        .map(finding => ({ code: finding.code, target: finding.filters.find(filter => filter.id === 'radialGHZ')?.targetId })),
      moduleReasons: document.querySelectorAll('#adv-radialGHZ .filter-overlap-reason').length,
      staleSharedNote: !!document.querySelector('#distance-geometry-controls > .filter-overlap-note')
    }), radialCodes);
    if (movedRadial.pairs.length === 2 && movedRadial.pairs.every(pair => pair.target === 'adv-radialGHZ') &&
        movedRadial.moduleReasons === 2 && !movedRadial.staleSharedNote) {
      pass(`${width}px: enabling the radial module transfers its two notices to that card and cleans the previous source location.`);
    } else fail(`${width}px: radial source target transfer: ${JSON.stringify(movedRadial)}.`);

    await setModule(page, 'radialGHZ', false);
    await setFilter(page, 'N_GHZ', false);
    if (await noPairNotes(page, radialCodes[0]) && await noPairNotes(page, radialCodes[1])) {
      pass(`${width}px: excluding the radial star-count factor silences both pairs despite radial count remaining available.`);
    } else fail(`${width}px: excluded radial count retained a stale warning.`);

    if (errors.length) fail(`${width}px: browser errors: ${errors.slice(0, 3).join(' | ')}`);
    else pass(`${width}px: no browser runtime errors.`);
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}

finish();
