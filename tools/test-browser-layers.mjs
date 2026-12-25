#!/usr/bin/env node
// Browser regression for the "Result by layer" section.
//
// Drives the page through the filter toggles and inputs and checks the rendered text:
//   - startup (three filters) states where the active equation ends instead of repeating
//     empty layers;
//   - the last cumulative value equals the calculated N, and the MS/MP = 1 comparison is
//     labelled as a hypothetical sensitivity analysis;
//   - a zero term reads "N = 0" with a star count and "N/N⋆ = 0" without one (never
//     "N = 0 per star"), with no NaN or Infinity anywhere in the section;
//   - the section does not overflow horizontally at 390 px.
import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('browser layer');

async function readSection(page) {
  await page.waitForTimeout(800);
  return page.evaluate(() => {
    const section = document.getElementById('layer-breakdown');
    const rows = [...section.querySelectorAll('.layer-row')].map(row => ({
      name: row.querySelector('.layer-name').textContent.trim(),
      factor: row.querySelector('.layer-factor').textContent.replace(/\s+/g, ' ').trim(),
      cumulative: row.querySelector('.layer-cumulative').textContent.trim()
    }));
    const end = [...section.querySelectorAll('.layer-breakdown-end')].map(p => p.textContent.replace(/\s+/g, ' ').trim());
    const expected = computePlanetsAdvanced(applyAdvancedModules(getInputs()));
    return {
      hidden: section.hidden,
      rows,
      end,
      hypothetical: document.getElementById('layer-breakdown-hypothetical').textContent,
      text: section.textContent.replace(/\s+/g, ' '),
      expected: fmtN(expected),
      expectedValue: expected,
      overflow: section.scrollWidth - section.clientWidth
    };
  });
}

async function toggleFilter(page, id, on) {
  await page.evaluate(({ id, on }) => {
    if (isResearchFilterEnabled(id) !== on) document.querySelector(`[data-research-filter="${id}"]`).click();
  }, { id, on });
}

async function setInput(page, id, value) {
  await page.evaluate(({ id, value }) => {
    const el = document.getElementById(id);
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, { id, value });
}

const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(String(e)));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof getEquationLayerBreakdown === 'function' && !document.getElementById('layer-breakdown').hidden, null, { timeout: 60000 });

  // Startup: N_GHZ, f_sun_type, f_sun_age only.
  {
    const s = await readSection(page);
    const names = s.rows.map(r => r.name);
    const sentence = s.end.find(t => /The active equation ends at/.test(t)) || '';
    if (names.join('|') === 'Stellar base|Host selection' && /“Host selection”/.test(sentence) &&
        /Not selected: planet occurrence, physical and planetary assumptions and speculative terms\./.test(sentence) &&
        /The result is the number of eligible host stars, not planets\./.test(sentence) &&
        !/term is selected/.test(sentence)) {
      pass('Startup shows two layers and one sentence: the equation ends at host selection and the result is the number of eligible host stars.');
    } else {
      fail(`Startup rows ${JSON.stringify(names)}, end sentence "${sentence}".`);
    }
  }

  // The end sentence follows the star-count state: a fraction or yield per star without N_GHZ.
  {
    const endSentence = async () => ((await readSection(page)).end.find(t => /The active equation ends at/.test(t)) || '');
    await toggleFilter(page, 'N_GHZ', false);
    const hostPerStar = await endSentence();
    if (/The result is the fraction of stars that are eligible hosts, not planets\./.test(hostPerStar) && !/number of eligible host stars/.test(hostPerStar)) {
      pass('Without N_GHZ, host selection is described as a fraction of stars, not a count of host stars.');
    } else {
      fail(`Per-star host sentence: "${hostPerStar}".`);
    }

    for (const id of ['N_p_star', 'f_composition', 'f_orbit']) await toggleFilter(page, id, true);
    const occurrencePerStar = await endSentence();
    if (/“Planet occurrence”/.test(occurrencePerStar) && /The result is planets per star from the occurrence terms/.test(occurrencePerStar)) {
      pass('Without N_GHZ, the occurrence layer is described as planets per star.');
    } else {
      fail(`Per-star occurrence sentence: "${occurrencePerStar}".`);
    }

    await toggleFilter(page, 'N_GHZ', true);
    const occurrenceCount = await endSentence();
    if (/The result is the number of planets from the occurrence terms/.test(occurrenceCount) && !/per star/.test(occurrenceCount)) {
      pass('With N_GHZ, the occurrence layer is described as a number of planets.');
    } else {
      fail(`Count occurrence sentence: "${occurrenceCount}".`);
    }
  }

  // All default filters: product and hypothetical wording.
  {
    const ids = await page.evaluate(() => RESEARCH_FILTER_DEFINITIONS.filter(d => d.defaultEnabled).map(d => d.id));
    for (const id of ids) await toggleFilter(page, id, true);
    const s = await readSection(page);
    const last = s.rows[s.rows.length - 1];
    if (last && last.cumulative === s.expected) pass(`Last cumulative value ${last.cumulative} equals the calculated N.`);
    else fail(`Last cumulative value ${last && last.cumulative} differs from the calculated N ${s.expected}.`);
    if (/Hypothetical sensitivity analysis, not an empirical estimate and not an upper bound/.test(s.hypothetical) && /LC\/LI terms also contain model choices/.test(s.hypothetical)) {
      pass('MS/MP = 1 comparison is labelled as a hypothetical sensitivity analysis, not an estimate or upper bound.');
    } else {
      fail(`Hypothetical comparison wording: "${s.hypothetical}".`);
    }
  }

  // Zero term with a star count: N = 0.
  {
    await toggleFilter(page, 'f_x', true);
    await setInput(page, 'f_x', 0);
    const s = await readSection(page);
    const last = s.rows[s.rows.length - 1];
    if (s.expectedValue === 0 && last.cumulative === 'N = 0' && /×0 \(f_x = 0\)/.test(last.factor) && !/NaN|Infinity/.test(s.text)) {
      pass('Zero term with a star count reads "N = 0" with the responsible term and no NaN/Infinity.');
    } else {
      fail(`Zero term with star count: last row ${JSON.stringify(last)}, expected N ${s.expectedValue}.`);
    }
  }

  // Zero term without a star count: N/N⋆ = 0, never "N = 0 per star".
  {
    await toggleFilter(page, 'N_GHZ', false);
    const s = await readSection(page);
    const last = s.rows[s.rows.length - 1];
    if (last.cumulative === 'N/N⋆ = 0' && !/N = 0 per star/.test(s.text) && !/\bN = 0\b/.test(s.text) && !/NaN|Infinity/.test(s.text)) {
      pass('Zero term without a star count reads "N/N⋆ = 0", matching the equation, and never "N = 0 per star".');
    } else {
      fail(`Per-star zero: last row ${JSON.stringify(last)}; section text "${s.text.slice(0, 300)}".`);
    }
  }

  // Per-star yield without a zero term.
  {
    await setInput(page, 'f_x', 1);
    const s = await readSection(page);
    const last = s.rows[s.rows.length - 1];
    if (last.cumulative === `${s.expected} per star`) pass(`Per-star result reads "${last.cumulative}".`);
    else fail(`Per-star result reads "${last.cumulative}", expected "${s.expected} per star".`);
  }

  // Narrow screen: no horizontal overflow.
  {
    await page.setViewportSize({ width: 390, height: 844 });
    const s = await readSection(page);
    if (s.overflow <= 0) pass('Result by layer has no horizontal overflow at 390 px.');
    else fail(`Result by layer overflows by ${s.overflow}px at 390 px.`);
  }

  if (pageErrors.length) fail(`Page errors: ${pageErrors.slice(0, 3).join(' | ')}`);
} finally {
  if (browser) await browser.close();
  server.kill();
}

finish();
