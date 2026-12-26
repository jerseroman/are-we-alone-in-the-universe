#!/usr/bin/env node
// Named, card-local overlap notices must describe active pairs without changing the model.
// These checks exercise the real DOM switches, neutral factors, and replacement modules.
import fs from 'node:fs/promises';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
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

// Check endpoints in viewport coordinates, not only the number of paths.
async function checkConnections(page, expected, label) {
  await page.waitForFunction(() => document.querySelector('#equation-latex :is(mjx-menclose,mjx-munder,.equation-overlap)'));
  const ok = await page.evaluate(count => {
    const findings = getFactorOverlapFindings();
    const keys = getActiveResearchEquationState().tokenKeys
      .filter(key => findings.some(f => f.termKeys.includes(key)));
    const row = document.querySelector('#equation-latex');
    const marked = [...row.querySelectorAll('mjx-menclose,mjx-munder,.equation-overlap')];
    if (row.querySelector('.equation-link') || count !== findings.length || keys.length !== marked.length) return false;
    return findings.every(f => {
      byId('overlap-next').click();
      // Narrow layouts pan to bring the current terms into view.
      const boxes = marked.map(e => e.getBoundingClientRect());
      const paths = row.querySelectorAll('.equation-link');
      const path = paths[0];
      if (paths.length !== 1 || path.dataset.pair !== f.code) return false;
      if (!path || !path.hasAttribute('marker-start') || !path.hasAttribute('marker-end')) return false;
      const ends = [0,path.getTotalLength()].map(t => path.getPointAtLength(t).matrixTransform(path.getScreenCTM()));
      const bounds = path.getBoundingClientRect();
      return bounds.bottom <= row.getBoundingClientRect().bottom + 1 &&
        f.termKeys.every(key => {
          const box = boxes[keys.indexOf(key)];
          return box && ends.some(p => p.x >= box.left && p.x <= box.right &&
            Math.abs(p.y - box.bottom) < 4 && bounds.bottom - p.y > 8);
        });
    });
  }, expected);
  await page.locator('#overlap-clear').click();
  if (ok) pass(label + ': both ends of each U point to the correct terms.');
  else fail(label + ': misplaced or missing U connectors.');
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

    const groups = await page.evaluate(() => {
      const ids = selector => [...document.querySelectorAll(selector + ' [data-research-filter]')]
        .map(button => button.dataset.researchFilter);
      const controls = buildJSONExportSnapshot().advanced.controls;
      const rows = [...document.querySelectorAll('#optional-filter-rows > .input-card')];
      return {
        main: ids('#astronomic-filter-grid'), optional: ids('#optional-filter-rows'),
        compact: rows.every(row => row.querySelector('button').offsetHeight >= 32 &&
          row.querySelector('.optional-filter-body').offsetHeight === 0),
        extra: [...document.querySelectorAll('#optional-filter-rows input, #optional-filter-rows select')]
          .filter(field => field.id in controls).map(field => field.id),
        overflow: document.documentElement.scrollWidth > innerWidth
      };
    });
    if (groups.main.join(',') === 'N_GHZ,f_sun_type,f_sun_age,N_p_star,f_orbit,f_complex_life,f_x' &&
        groups.optional.join(',') === 'f_composition,f_stability,f_magnetosphere,f_lunar_stability,f_size,f_rotation,f_tilt,f_H2O,f_CHNOPS' &&
        groups.compact && !groups.extra.length && !groups.overflow) {
      pass(`${width}px: seven main cards, nine compact optional rows, no duplicates in the advanced export.`);
    } else fail(`${width}px: wrong filter layout: ${JSON.stringify(groups)}.`);

    const four = ['f_composition','f_stability','f_magnetosphere','f_lunar_stability'];
    for (const id of four) await setFilter(page, id, true);
    const partners = await page.evaluate(ids => ids.map(id =>
      [...document.querySelectorAll('#card-' + id + ' .filter-pair-hint a')].filter(a => a.offsetHeight)
        .map(a => a.hash)), four);
    if (partners[0].includes('#card-f_size') && partners[0].includes('#card-f_CHNOPS') &&
        partners[1].includes('#adv-binary') && partners[2].includes('#adv-atmRet') &&
        partners[2].includes('#adv-spaceWeather') && partners[3].includes('#card-f_tilt') &&
        (await page.locator('#optional-overlap-status').innerText()).includes('No overlap flagged') &&
        !await page.locator('.filter-overlap-note, .equation-link').count()) {
      pass(width + 'px: four unrelated selections show possible partners without inventing a warning.');
    } else fail('Incorrect potential partners: ' + JSON.stringify(partners));
    await page.locator('#workspace-view').selectOption('basic');
    await page.locator('#card-f_stability .filter-pair-hint a').click();
    if (!await page.evaluate(() => byId('workspace-view').value === 'research' &&
        document.activeElement.closest('#adv-binary') && !ADV.modules.binary.enabled)) {
      fail('A partner link must reveal the switch without applying the filter.');
    }
    for (const id of four) await setFilter(page, id, false);
    await page.locator('#workspace-view').selectOption('basic');
    const bioToggle = page.locator('#CHNOPS-toggle');
    await bioToggle.press('Space');
    const editor = page.locator('#optional-body-f_CHNOPS');
    if (!(await editor.isVisible())) fail('Keyboard activation did not open the optional editor in Basic view.');
    await page.fill('#f_CHNOPS', '0.22');
    await bioToggle.press('Enter');
    if (await editor.isVisible()) fail('Optional editor stayed open after its filter was removed.');
    await page.locator('#workspace-view').selectOption('research');
    await bioToggle.click();
    if (await page.inputValue('#f_CHNOPS') !== '0.22') fail('The optional editor lost its value on reopening.');
    await page.fill('#f_CHNOPS', '0.15');
    await bioToggle.click();

    await setFilter(page, 'f_composition', true);
    await setFilter(page, 'f_size', true);
    await page.waitForSelector('#card-f_size .filter-overlap-note', { state: 'attached' });
    await checkConnections(page, 1, width + 'px rocky/size');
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

    const coverage = await page.evaluate(() => {
      const entries = Object.entries(OVERLAP_EVIDENCE);
      return entries.length === FACTOR_OVERLAP_RULES.length && entries.every(([code, entry]) =>
        FACTOR_OVERLAP_RULES.some(rule => rule.code === code) &&
        entry.mechanism && entry.note && entry.sources.length &&
        entry.sources.every(source => source.label && source.doi.startsWith('10.')));
    });
    if (!coverage) fail('All overlap rules need a traceable source and a mechanism.');
    const reviewRow = code => page.evaluate(code =>
      buildJSONExportSnapshot().overlap_scenarios.review.find(row => row.code === code), code);
    const rockyCode = 'OVERLAP_ROCKY_SIZE';
    const candidate = await reviewRow(rockyCode);
    const directLink = await page.locator('#overlap-review-source a').first().getAttribute('href');
    if (candidate.applied || directLink !== 'https://doi.org/10.1088/0004-637X/801/1/41' ||
        Math.abs(candidate.comparison.change_percent - 100 * (0.12 / (0.25 * 0.55) - 1)) > 1e-10) {
      fail('The Radius-Valley prior must be a cited, optional comparison against the live product.');
    }
    await page.locator('#overlap-review-button').click();
    await page.locator('[data-confirm-overlap="OVERLAP_ROCKY_SIZE"]').click();
    const revised = await reviewRow(rockyCode);
    const modelProduct = () => page.evaluate(() => computePlanetsAdvanced(applyAdvancedModules(getInputs())));
    if (!revised.applied || await modelProduct() !== candidate.comparison.alternative ||
        !(await noPairNotes(page, rockyCode))) fail('Confirmed joint prior differs from the preview.');
    await page.locator('#overlap-review-button').click();
    await page.locator('[data-undo-overlap="OVERLAP_ROCKY_SIZE"]').click();
    if (await modelProduct() !== candidate.comparison.original) fail('Undo did not reproduce the original product.');
    else pass(width + 'px: Radius-Valley uses the live prior exactly once, with DOI, JSON and undo.');

    const tintedRows = () => page.evaluate(() =>
      [...document.querySelectorAll('#optional-filter-rows .research-filter-toggle')]
        .filter(button => getComputedStyle(button).backgroundColor !== 'rgba(0, 0, 0, 0)')
        .map(button => button.dataset.researchFilter));
    if ((await tintedRows()).join(',') !== 'f_composition,f_size') fail('Only the live pair should have tinted rows.');
    const sizeValue = await page.inputValue('#f_size');
    await page.fill('#f_size', '1');
    if (await noPairNotes(page, 'OVERLAP_ROCKY_SIZE') && !(await tintedRows()).length) {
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
    const bioCode = 'OVERLAP_ROCKY_CHNOPS';
    const bioImpact = page.locator('#bioelement-impact');
    await setFilter(page, 'f_CHNOPS', true);
    const bio = await pairState(page, bioCode);
    if (bio.finding && bio.cards.length === 2 && bio.cards.every((card, i) =>
        card.summary.includes(bio.cards[1-i].label)) && bio.overflow <= 0 &&
        bio.equationTitle.includes('Planetary Bioelement Accessibility') &&
        (await bioImpact.innerText()).includes('-85%') && await page.locator('#bioelement-assumption').isVisible()) {
      pass(`${width}px: rocky composition and surface accessibility cross-reference the live -85% assumption.`);
    } else fail(`${width}px: bioelement impact or warning missing: ${JSON.stringify(bio)}.`);
    await page.fill('#f_CHNOPS', '1');
    if (!(await noPairNotes(page, bioCode)) || !(await bioImpact.innerText()).endsWith(': 0%')) {
      fail(`${width}px: neutral bioelement factor retained a penalty.`);
    }
    await page.fill('#f_CHNOPS', '0');
    const zero = (await reviewRow(bioCode)).comparison;
    if (zero.original !== 0 || !(zero.alternative > 0) || zero.change_percent !== null) {
      fail('Removing a zero multiplier must recompute the model without inventing a percentage.');
    }
    if (!(await bioImpact.innerText()).endsWith('-100%')) fail('Zero accessibility needs a -100% impact.');
    await page.fill('#f_composition', '0');
    if (!(await bioImpact.innerText()).includes('already zero')) fail('Undefined percentage at a zero reference.');
    await page.fill('#f_composition', '0.25');
    await page.fill('#f_CHNOPS', '0.15');
    await setModule(page, 'radiusValley', true);
    const replacement = await pairState(page, bioCode);
    if (replacement.cards[0]?.targetId !== 'adv-radiusValley') fail('Bioelement note has the wrong rocky source.');
    await setModule(page, 'radiusValley', false);
    const workspace = () => page.evaluate(() => captureWorkspaceSettings());
    const beforeReview = await workspace();
    await page.evaluate(() => document.querySelector('[data-overlap-fix="f_CHNOPS"]').click());
    const review = page.locator('#overlap-review');
    const fits = await review.evaluate(dialog => {
      const rect = dialog.getBoundingClientRect();
      return dialog.matches(':modal') && rect.left >= 0 && rect.right <= innerWidth &&
        dialog.scrollWidth <= dialog.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth;
    });
    const confirmBio = review.locator(`[data-confirm-overlap="${bioCode}"]`);
    if (!fits || !(await confirmBio.isVisible()) || !isDeepStrictEqual(await workspace(), beforeReview)) {
      fail(`${width}px: overlap review must fit the screen and preview the proposed change without applying it.`);
    }
    await review.locator('#overlap-review-close').click();
    if (!(await review.isHidden()) || !isDeepStrictEqual(await workspace(), beforeReview)) {
      fail(`${width}px: cancelling the overlap review must preserve all settings.`);
    }
    await page.locator('#overlap-review-button').click();
    await confirmBio.click();
    const { filters } = await workspace();
    if (!(await review.isHidden()) || !isDeepStrictEqual(filters, { ...beforeReview.filters, f_CHNOPS: false }) ||
        !(await noPairNotes(page, bioCode)) || !(await bioImpact.innerText()).includes('Not applied')) {
      fail('Removing bioelement accessibility must clear its impact and warnings.');
    } else pass(`${width}px: confirmed removal drops only bioelement accessibility and clears its impact and warnings.`);
    await setFilter(page, 'f_composition', false);

    await setModule(page, 'atmRet', true);
    await setModule(page, 'spaceWeather', true);
    await page.waitForSelector('#adv-atmRet .filter-overlap-note', { state: 'attached' });
    const evidenceOnly = await reviewRow('OVERLAP_ATMOSPHERE_XUV');
    if (evidenceOnly.change || evidenceOnly.comparison || !evidenceOnly.evidence.sources.length) {
      fail('An association alone does not justify removing a fraction.');
    }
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

    // Both pairs in the full preset: boxed moon/tilt and underlined rocky/size.
    await page.evaluate(() => loadPreset('pessimist'));
    const marked = '#equation-latex :is(mjx-menclose, mjx-munder, .equation-overlap)';
    await page.waitForFunction(selector => document.querySelectorAll(selector).length === 4, marked);
    await checkConnections(page, 2, width + 'px preset');
    for (const theme of ['light', 'dark']) {
      await page.evaluate(value => setTheme(value), theme);
      const colours = await page.evaluate(selector => {
        const equation = document.getElementById('equation-latex');
        const ordinary = getComputedStyle(equation).color;
        const red = element => {
          const style = getComputedStyle(element);
          const [r, g, b] = style.color.match(/\d+/g).map(Number);
          return r > g && r > b && style.color !== ordinary && style.backgroundColor !== 'rgba(0, 0, 0, 0)';
        };
        return {
          marked: [...document.querySelectorAll(selector)].filter(red).length,
          boxed: equation.querySelectorAll('mjx-menclose, .equation-overlap.duplicate').length,
          underlined: equation.querySelectorAll('mjx-munder, .equation-overlap.overlap').length
        };
      }, marked);
      if (colours.marked === 4 && colours.boxed === 2 && colours.underlined === 2) {
        pass(`${width}px: boxed and underlined overlaps are red on a tinted background in ${theme} mode.`);
      } else fail(`${width}px: missing overlap colours in ${theme} mode: ${JSON.stringify(colours)}`);
    }

    // Enable all links together. Pairs joined through intermediate filters
    // belong to one group, not a series of independent numerical corrections.
    await page.evaluate(() => loadPreset('kepler'));
    await setFilter(page, 'f_CHNOPS', true);
    for (const id of ['atmRet','spaceWeather','binary','radialGHZ','hostChannels','radiation']) {
      await setModule(page, id, true);
    }
    const graph = await page.evaluate(() => {
      const rows = getOverlapReviewData();
      const groups = connectedOverlapGroups(rows);
      return {
        sizes: groups.map(group => group.length).sort(),
        distinct: new Set(groups.flat().map(pair => pair.code)).size,
        linked: groups.some(group => group.some(row => row.code === 'OVERLAP_HOST_LOCK_ROTATION') &&
          group.some(row => row.code === 'OVERLAP_ATMOSPHERE_WATER')),
        shared: rows.find(row => row.code === 'OVERLAP_RADIAL_GHZ_CHNOPS')?.otherPairs.length,
        measured: rows.some(row => row.empirical_overlap_percent !== null)
      };
    });
    if (graph.distinct !== 12 || graph.sizes.join(',') !== '1,1,4,6' ||
        !graph.linked || graph.shared !== 1 || graph.measured) {
      fail(width + 'px: inconsistent overlap graph: ' + JSON.stringify(graph));
    } else pass(width + 'px: all 12 pairs grouped by shared filters, without inferred empirical percentages.');
    const snapshot = () => page.evaluate(() => buildJSONExportSnapshot().workspace);
    const preNavigation = await snapshot();
    const focusPair = async position => {
      await page.waitForFunction(() => document.querySelectorAll('.equation-link').length === 1);
      return page.evaluate(i => {
        const finding = getFactorOverlapFindings()[i];
        const path = document.querySelector('.equation-link');
        return path.dataset.pair === finding.code &&
          byId('overlap-position').textContent === (i + 1) + ' / 12' &&
          byId('overlap-review-summary').textContent.includes(finding.filterTitle) &&
          byId('overlap-review-source').dataset.code === finding.code &&
          [...document.querySelectorAll('#equation-latex :is(mjx-menclose,mjx-munder,.equation-overlap)')].every(term => {
            const [r,g,b] = getComputedStyle(term).color.match(/\d+/g).map(Number);
            return r > g && r > b;
          });
      }, position);
    };
    if (await page.locator('.equation-link').count()) fail('No U should be visible before navigating.');
    await page.locator('#overlap-next').click();
    if (!await focusPair(0)) fail('Next must initially focus the first pair and keep every term red.');
    await page.locator('#overlap-prev').click();
    if (!await focusPair(11)) fail('Previous should wrap to the last pair with matching source.');
    await page.locator('#overlap-prev').press('ArrowRight');
    if (!await focusPair(0)) fail('Next should wrap to the first pair with matching source.');
    await page.locator('#overlap-prev').press('Escape');
    if (await page.locator('.equation-link').count()) fail('Escape should clear only the connector.');
    if (!isDeepStrictEqual(preNavigation, await snapshot())) fail('Pair browsing changed calculator inputs.');
    await checkConnections(page, 12, width + 'px all active pairs');
    await page.setViewportSize({ width: 1810, height: 900 });
    await page.waitForFunction(() => document.documentElement.dataset.layout === 'wide');
    await checkConnections(page, 12, 'Wide layout after resize');
    await page.evaluate(() => initializePrimaryResearchWorkspace());
    if (await page.locator('.equation-link, .equation-links, .filter-overlap-note').count()) {
      fail('Reset retained obsolete arrows or warnings.');
    }

    if (errors.length) fail(`${width}px: browser errors: ${errors.slice(0, 3).join(' | ')}`);
    else pass(`${width}px: no browser runtime errors.`);
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}

finish();
