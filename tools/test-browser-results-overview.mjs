#!/usr/bin/env node
// Browser regression for the results overview and complete visible interpretation.
//
// After a seeded Calculate at 390 px and 1280 px:
//   - the overview (deterministic estimate, q50, sampled interval, headline distance) is visible
//     and not inside a disclosure, and its numbers equal the calculation;
//   - Monte Carlo detail and the full distance list start collapsed, while the complete Fermi
//     interpretation is visible after Calculate and MC/DT changes; all can toggle by keyboard;
//   - copying the interpretation still includes the collapsed content;
//   - on narrow screens, visible reading text is at least 11 px, result lines at least 14 px and
//     secondary text at least 13 px (math and chart glyphs excluded), also with everything open;
//   - no horizontal overflow; invalidating the results hides the disclosures again.
import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';

const SEED = 20260928;
const { fail, pass, finish } = createReporter('browser results overview');

async function calculate(page) {
  await page.evaluate(seed => {
    const mode = document.getElementById('monte-carlo-seed-mode');
    mode.value = 'fixed'; mode.dispatchEvent(new Event('change', { bubbles: true }));
    const input = document.getElementById('monte-carlo-seed');
    input.value = String(seed); input.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('calculateBtn').click();
  }, SEED);
  await page.waitForFunction(() => simulationCompleted && lastResults.length > 0 && document.getElementById('distance').textContent.trim() !== '', null, { timeout: 120000 });
  await page.waitForTimeout(2500);
}

// Font sizes of visible reading text in the results area (math and SVG glyphs excluded).
function readingSizes() {
  const items = [];
  document.querySelectorAll('#result-summary-box *, #layer-breakdown *, #fermi-box *, #result-reality-check *').forEach(el => {
    if (el.closest('svg, mjx-container')) return;
    if (el.closest('details:not([open])') && !el.matches('summary') ) return;
    if (el.matches('summary') && el.parentElement && el.parentElement.closest('details:not([open])')) return;
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    items.push({
      size: parseFloat(getComputedStyle(el).fontSize),
      script: el.matches('sub, sup'),
      resultLine: el.matches('#result-summary-box .result-line') ,
      secondary: el.matches('.result-description, .result-note, .fermi-subnote, .layer-breakdown-intro, .layer-breakdown-hypothetical, .layer-breakdown-end'),
      text: el.textContent.trim().slice(0, 40)
    });
  });
  return items;
}

const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
    const pageErrors = [];
    page.on('pageerror', e => pageErrors.push(String(e)));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof calculateDistanceToNearestPlanet === 'function', null, { timeout: 60000 });

    const before = await page.evaluate(() => ({
      mcMore: document.getElementById('result-mc-more').hidden,
      fermiMore: document.getElementById('fermi-more').hidden
    }));
    if (before.mcMore && before.fermiMore) pass(`${width}px: before Calculate, the result disclosures are hidden.`);
    else fail(`${width}px: disclosures visible before Calculate (${JSON.stringify(before)}).`);

    await calculate(page);

    const retiredMode = await page.evaluate(() => {
      const snapshot = () => JSON.stringify({
        inputs: getInputs(), prior: getAstronomyPriorExportSnapshot(),
        completed: simulationCompleted, samples: lastResults,
        deterministic: deterministicPlanets,
        interpretation: document.getElementById('fermi-copy-source').textContent
      });
      const before = snapshot();
      const rejected = ['setBayesian', 'setAstronomyOverride', 'switchOccurrenceMode']
        .every(name => window[name]('bryson_eta_direct') === false);
      return rejected && before === snapshot() && getActiveOccurrenceMode() === 'factorized' &&
        !document.getElementById('bayes-eta');
    });
    if (retiredMode) pass(`${width}px: all public mode actions reject Bryson direct and preserve the completed calculation and Interpretation.`);
    else fail(`${width}px: retired Bryson activation changed the completed calculation or remains selectable.`);

    const overview = await page.evaluate(() => {
      const visible = id => {
        const el = document.getElementById(id);
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.height > 0 && !el.closest('details:not([open])') && el.textContent.trim() !== '';
      };
      const text = id => document.getElementById(id).textContent.replace(/\s+/g, ' ');
      const distanceHeadline = document.querySelector('#distance > .result-label');
      return {
        deterministic: visible('deterministicResult') && text('deterministicResult').includes(fmtN(deterministicPlanets)),
        q50: visible('monteCarloResult') && text('monteCarloResult').includes(fmtN(mcMedianQ50)),
        interval: visible('stats') && text('stats').includes(`[${fmtN(mcQ025)}, ${fmtN(mcQ975)}]`) && /not an observational confidence interval/.test(text('stats')),
        distance: visible('distance') && !!distanceHeadline && /NEAREST-NEIGHBOUR DISTANCE/.test(distanceHeadline.textContent) &&
          text('distance').includes(fmtN(getActiveDistanceSnapshot().displayedDistanceValue)),
        realityOutsideDisclosure: !document.getElementById('result-reality-check').closest('details'),
        primaryInference: /Primary inference/.test(text('fermi-summary')) && !/Local neighbourhood/.test(text('fermi-summary'))
      };
    });
    const missing = Object.entries(overview).filter(([, ok]) => !ok).map(([k]) => k);
    if (!missing.length) pass(`${width}px: overview shows the deterministic estimate, q50, the sampled interval with its caveat, the headline distance and the primary inference; the Earth Reality Check stays outside the disclosures; numbers equal the calculation.`);
    else fail(`${width}px: overview items missing or wrong: ${missing.join(', ')}.`);

    const disclosures = await page.evaluate(() => ['result-mc-more', 'fermi-more'].map(id => {
      const d = document.getElementById(id);
      return { id, hidden: d.hidden, open: d.open, summary: d.querySelector('summary').textContent.replace(/\s+/g, ' ').trim() };
    }).concat([...document.querySelectorAll('#distance details')].map(d => ({ id: d.id || 'distance-more', hidden: d.hidden, open: d.open, summary: d.querySelector('summary').textContent.trim() }))));
    const initialDisclosureStateOk = disclosures.length === 4 &&
      disclosures.some(d => d.id === 'radial-slab-comparison' && /3D/.test(d.summary)) && disclosures.every(d =>
      !d.hidden && d.open === (d.id === 'fermi-more') && d.summary.length > 10);
    const fermiSummary = (disclosures.find(d => d.id === 'fermi-more') || {}).summary || '';
    if (initialDisclosureStateOk && /Local neighbourhood/.test(fermiSummary) && /Fermi communication context/.test(fermiSummary) && /universe scale/.test(fermiSummary)) {
      pass(`${width}px: complete Interpretation is expanded after Calculate; Monte Carlo and distance details start collapsed with descriptive summaries.`);
    } else {
      fail(`${width}px: disclosures ${JSON.stringify(disclosures)}.`);
    }

    for (const mode of ['dt', 'mc']) {
      const interpretation = await page.evaluate(selectedMode => {
        document.getElementById(`fermi-mode-${selectedMode}`).click();
        const visible = el => {
          if (!el || el.closest('details:not([open])')) return false;
          const box = el.getBoundingClientRect();
          return box.width > 0 && box.height > 0 && getComputedStyle(el).visibility !== 'hidden';
        };
        const label = text => [...document.querySelectorAll('#fermi-box .fermi-summary-label')]
          .find(el => el.textContent.trim() === text);
        const primary = label('Primary inference')?.parentElement.textContent || '';
        const basis = getInterpretationBasis(selectedMode);
        const expanded = document.getElementById('fermi-more').open;
        return {
          expanded,
          mode: basis.mode,
          countMatches: primary.includes(fmtN(basis.count)) && primary.includes(basis.label),
          // A default manual GHZ count uses a labelled parent-population assumption.
          detailsVisible: ['Result summary', 'Local neighbourhood', 'Distance frame', 'Top uncertainty drivers', 'Universe scale']
            .every(text => visible(label(text))) &&
            visible(document.getElementById('universe-card-stars')) &&
            document.getElementById('universe-scale-result').textContent.includes('Assumed parent population: 200,000,000,000 stars') &&
            getUniverseScaleBasis(selectedMode).available,
          communicationVisible: visible(document.querySelector('#fermi-content .fermi-context-label'))
        };
      }, mode);
      if (interpretation.expanded && interpretation.mode === mode && interpretation.countMatches && interpretation.detailsVisible && interpretation.communicationVisible) {
        pass(`${width}px: ${mode.toUpperCase()} view shows the matching count and full Interpretation, including local counts, distances, drivers, Fermi context and universe scale.`);
      } else {
        fail(`${width}px: ${mode.toUpperCase()} interpretation missing or inconsistent: ${JSON.stringify(interpretation)}.`);
      }
    }

    // Keyboard: normalize each disclosure to closed, then Enter opens and Space closes it.
    const keyboard = [];
    for (const selector of ['#result-mc-more > summary', '#distance .distance-more > summary', '#radial-slab-comparison > summary', '#fermi-more > summary']) {
      await page.evaluate(s => { document.querySelector(s).parentElement.open = false; }, selector);
      await page.focus(selector);
      await page.keyboard.press('Enter');
      const opened = await page.evaluate(s => document.querySelector(s).parentElement.open, selector);
      await page.keyboard.press('Space');
      const closed = await page.evaluate(s => !document.querySelector(s).parentElement.open, selector);
      keyboard.push({ selector, opened, closed });
    }
    if (keyboard.every(k => k.opened && k.closed)) pass(`${width}px: every disclosure opens with Enter and closes with Space.`);
    else fail(`${width}px: keyboard toggling failed: ${JSON.stringify(keyboard)}.`);

    // Copy includes collapsed interpretation (copyToClipboard reads a detached clone).
    const copied = await page.evaluate(() => document.getElementById('fermi-copy-source').cloneNode(true).innerText);
    if (/Primary inference/.test(copied) && /Local neighbourhood/.test(copied) && /Fermi communication context/.test(copied)) {
      pass(`${width}px: copying the interpretation includes the collapsed groups (${copied.length} characters).`);
    } else {
      fail(`${width}px: copied text lacks collapsed content (${copied.length} characters).`);
    }

    // A fresh calculation restores the complete interpretation even after a manual collapse.
    await calculate(page);
    const expandedAfterRecalculation = await page.evaluate(() => document.getElementById('fermi-more').open);
    if (expandedAfterRecalculation) pass(`${width}px: a new Calculate restores the expanded Interpretation after a manual collapse.`);
    else fail(`${width}px: Interpretation stayed collapsed after recalculation.`);

    await page.evaluate(() => document.querySelectorAll('#result-summary-box details, #fermi-box details')
      .forEach(d => { d.open = false; }));
    const overflowClosed = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (width === 390) {
      for (const state of ['closed', 'open']) {
        if (state === 'open') {
          await page.evaluate(() => document.querySelectorAll('#result-summary-box details, #fermi-box details').forEach(d => { d.open = true; }));
          await page.waitForTimeout(300);
        }
        const sizes = await page.evaluate(readingSizes);
        const tooSmall = sizes.filter(s => !s.script && s.size < 11 - 1e-6);
        const smallLines = sizes.filter(s => s.resultLine && s.size < 14 - 1e-6);
        const smallSecondary = sizes.filter(s => s.secondary && s.size < 13 - 1e-6);
        const smallScript = sizes.filter(s => s.script && s.size < 9.5);
        if (!tooSmall.length && !smallLines.length && !smallSecondary.length && !smallScript.length) {
          pass(`390px, disclosures ${state}: ${sizes.length} visible reading-text elements; minimum ${Math.min(...sizes.filter(s => !s.script).map(s => s.size))} px, result lines ≥ 14 px, secondary text ≥ 13 px.`);
        } else {
          fail(`390px, disclosures ${state}: below 11 px ${JSON.stringify(tooSmall.slice(0, 3))}; result lines < 14 ${smallLines.length}; secondary < 13 ${JSON.stringify(smallSecondary.slice(0, 3))}; scripts < 9.5 ${smallScript.length}.`);
        }
      }
      const overflowOpen = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflowClosed <= 0 && overflowOpen <= 0) pass('390px: no horizontal overflow with disclosures closed or open.');
      else fail(`390px: horizontal overflow ${overflowClosed}px closed, ${overflowOpen}px open.`);
    } else if (overflowClosed <= 0) {
      pass(`${width}px: no horizontal overflow.`);
    } else {
      fail(`${width}px: horizontal overflow ${overflowClosed}px.`);
    }

    // Invalidating the results clears and hides the disclosures.
    await page.evaluate(() => document.querySelector('[data-research-filter="f_x"]').click());
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => ({
      mcMore: document.getElementById('result-mc-more').hidden,
      fermiMore: document.getElementById('fermi-more').hidden,
      extraEmpty: document.getElementById('fermi-summary-extra').textContent.trim() === ''
    }));
    if (after.mcMore && after.fermiMore && after.extraEmpty) pass(`${width}px: invalidating the results hides and clears the disclosures.`);
    else fail(`${width}px: after invalidation ${JSON.stringify(after)}.`);

    // The three startup filters do not exercise the SETI grid. Check the
    // full planet scenario on either side of the wide workspace breakpoint.
    if (width === 1280) {
      await page.evaluate(() => loadPreset('kepler'));
      await calculate(page);
      for (const w of [1920, 1440, 1439, 1280, 390, 320]) {
        await page.setViewportSize({ width:w, height:900 });
        await page.waitForFunction(w => document.documentElement.dataset.layout ===
          (w >= 1440 ? 'wide' : 'standard'), w);
        const failures = await page.evaluate(() => ['mc','dt'].flatMap(mode => {
          document.getElementById('fermi-mode-' + mode).click();
          const box = document.getElementById('fermi-box');
          const grid = box.querySelector('.fermi-seti-grid');
          const cards = [...box.querySelectorAll('.fermi-seti-item')];
          const blocks = [...box.querySelectorAll('.fermi-group, .fermi-diagnostics, .fermi-summary-block, .fermi-seti-item')];
          const problems = [];
          if (!box.querySelector('#fermi-more').open || !grid || cards.length !== 3 ||
              blocks.some(el => !el.offsetHeight || el.scrollWidth > el.clientWidth + 1)) problems.push('hidden or clipped');
          if (grid && grid.offsetWidth < box.clientWidth * .85) problems.push('SETI trapped in half of the page');
          const tops = new Set(cards.map(el => el.offsetTop));
          if (tops.size !== (innerWidth >= 1280 ? 1 : 3)) problems.push('wrong SETI column layout');
          if (cards.some(el => parseFloat(getComputedStyle(el).fontSize) < 13)) problems.push('small SETI text');
          return problems.map(problem => mode + ': ' + problem);
        }));
        if (failures.length) fail(w + 'px: ' + failures.join(', '));
        else pass(w + 'px: immediately visible MC and DT interpretation; full-width SETI section and no clipped groups.');
      }
    }

    if (pageErrors.length) fail(`${width}px: page errors ${pageErrors.slice(0, 3).join(' | ')}`);
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}

finish();
