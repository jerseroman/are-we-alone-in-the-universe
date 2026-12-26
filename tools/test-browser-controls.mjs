#!/usr/bin/env node
// Browser regression for input-control usability on narrow screens (390 px):
//   - tap targets: filter switches, interval (±) buttons and number fields at least 44 px high,
//     ± buttons and share links at least 44 × 44 px, calibration badges at least 24 × 24 px with
//     11 px text;
//   - keyboard: filter switches toggle with Space and Enter; ± buttons toggle their min/max row
//     and aria-expanded with Enter and Space and carry a parameter-specific name;
//   - calibration badges: a tap opens the explanation, a tap elsewhere or Escape closes it, and
//     the explanation is exposed as the badge's description;
//   - no horizontal overflow with every interval row open and with a badge explanation open,
//     at 390 px and at 1280 px;
//   - after a calculation at 390 px: no visible interactive element below 24 × 24 px except links
//     inside running text and MathJax formulas (WCAG 2.5.8 inline exception); the card
//     information (i) and source (↗) icons at least 44 × 44 px, detection presets and the copy
//     button at least 44 px high; "Choose filters" at least 32 px high with a visible focus ring;
//     source links at least 24 px high; every ↗ icon named after its source; the enlarged card
//     icons cover no card text or control; the copy button works from the keyboard.
import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('browser controls');

async function sizes(page) {
  return page.evaluate(() => {
    const boxes = sel => [...document.querySelectorAll(sel)]
      .map(el => el.getBoundingClientRect())
      .filter(r => r.width > 0 && r.height > 0);
    const min = (list, key) => (list.length ? Math.min(...list.map(r => r[key])) : NaN);
    const filter = boxes('.research-filter-toggle');
    const interval = boxes('.interval-toggle');
    const inputs = boxes('.param-mean-row input, .interval-row input, .adv-field input[type="number"]');
    const badges = boxes('.calibration-badge');
    const share = boxes('#share-buttons a');
    const badgeFont = Math.min(...[...document.querySelectorAll('.calibration-badge')].filter(b => b.getBoundingClientRect().width > 0).map(b => parseFloat(getComputedStyle(b).fontSize)));
    return {
      filter: { n: filter.length, minH: min(filter, 'height') },
      interval: { n: interval.length, minW: min(interval, 'width'), minH: min(interval, 'height') },
      inputs: { n: inputs.length, minH: min(inputs, 'height') },
      badges: { n: badges.length, minW: min(badges, 'width'), minH: min(badges, 'height'), minFont: badgeFont },
      share: { n: share.length, minW: min(share, 'width'), minH: min(share, 'height') }
    };
  });
}

const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// Every visible interactive element below 24 × 24 px, except links inside running text and
// MathJax formulas, plus the sizes of the controls with a stricter target.
async function targetAudit(page) {
  return page.evaluate(() => {
    const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
    const inlineText = el => el.tagName === 'A' && getComputedStyle(el).display === 'inline' &&
      el.parentElement.textContent.trim().length > el.textContent.trim().length + 3;
    const small = [...document.querySelectorAll('a[href], button, input, select, summary, [tabindex="0"], [role="button"], [onclick]')]
      .filter(el => visible(el) && !inlineText(el) && !el.closest('mjx-container'))
      .map(el => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width < 24 || r.height < 24)
      .map(({ el, r }) => `${el.tagName.toLowerCase()}.${el.className || ''} "${(el.getAttribute('aria-label') || el.textContent).trim().slice(0, 30)}" ${Math.round(r.width)}×${Math.round(r.height)}`);
    const boxes = sel => [...document.querySelectorAll(sel)].filter(visible).map(el => el.getBoundingClientRect());
    const min = (list, key) => (list.length ? Math.min(...list.map(r => r[key])) : NaN);
    const group = sel => { const b = boxes(sel); return { n: b.length, minW: min(b, 'width'), minH: min(b, 'height') }; };
    const icons = [...document.querySelectorAll('.card-icons > a[href]')];
    const unnamed = icons.filter(a => !/^Open source: \S.* \(opens in a new tab\)$/.test(a.getAttribute('aria-label') || '') ||
      [...a.querySelectorAll('img')].some(img => img.alt !== '')).map(a => a.closest('.input-card')?.id || a.href);
    // Text lines and controls of a card that fall under its icon row.
    const covered = [];
    document.querySelectorAll('.card-icons').forEach(row => {
      const r = row.getBoundingClientRect();
      if (!r.width) return;
      const card = row.parentElement;
      const rects = [];
      const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (row.contains(node) || !node.textContent.trim() || node.parentElement.closest('.tooltiptext')) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        [...range.getClientRects()].forEach(q => rects.push([q, node.textContent.trim().slice(0, 20)]));
      }
      card.querySelectorAll('input, select, button').forEach(el => { if (!row.contains(el)) rects.push([el.getBoundingClientRect(), el.id || el.tagName]); });
      rects.forEach(([q, what]) => {
        if (q.width && !(q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom)) covered.push(`${card.id}: ${what}`);
      });
    });
    return {
      small,
      info: group('.card-icons > .tooltip'),
      source: group('.card-icons > a[href]'),
      presets: group('.det-mini-btn'),
      copy: group('.fermi-copy-link'),
      jump: group('#choose-filters-link'),
      sourceLinks: group('a.source-link, a.universe-source-link'),
      iconCount: icons.length,
      unnamed,
      covered
    };
  });
}

const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    const pageErrors = [];
    page.on('pageerror', e => pageErrors.push(String(e)));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelectorAll('.calibration-badge[aria-description]').length > 0, null, { timeout: 60000 });
    // Lay out every control: open disclosures and every interval row.
    await page.evaluate(() => {
      document.querySelectorAll('#optional-filter-rows [aria-checked="false"][data-research-filter]')
        .forEach(toggle => toggle.click());
      document.querySelectorAll('details').forEach(d => { d.open = true; });
      document.querySelectorAll('.interval-row').forEach(r => r.classList.add('visible'));
    });
    await page.waitForTimeout(300);

    if (width === 390) {
      const s = await sizes(page);
      const problems = [];
      if (!(s.filter.minH >= 44)) problems.push(`filter switch ${s.filter.minH}px high`);
      if (!(s.interval.minW >= 44 && s.interval.minH >= 44)) problems.push(`± ${s.interval.minW}×${s.interval.minH}px`);
      if (!(s.inputs.minH >= 44)) problems.push(`number field ${s.inputs.minH}px high`);
      if (!(s.badges.minW >= 24 && s.badges.minH >= 24 && s.badges.minFont >= 11)) problems.push(`badge ${s.badges.minW}×${s.badges.minH}px, ${s.badges.minFont}px text`);
      if (!(s.share.minW >= 44 && s.share.minH >= 44)) problems.push(`share link ${s.share.minW}×${s.share.minH}px`);
      if (problems.length) fail(`390px tap targets: ${problems.join('; ')}.`);
      else pass(`390px tap targets: ${s.filter.n} filter switches ≥ ${Math.round(s.filter.minH)}px, ${s.interval.n} ± buttons ≥ ${Math.round(s.interval.minW)}×${Math.round(s.interval.minH)}px, ${s.inputs.n} number fields ≥ ${Math.round(s.inputs.minH)}px, ${s.badges.n} badges ≥ ${Math.round(s.badges.minW)}×${Math.round(s.badges.minH)}px with ${s.badges.minFont}px text, ${s.share.n} share links ≥ ${Math.round(s.share.minW)}×${Math.round(s.share.minH)}px.`);
    }

    // Keyboard: filter switch.
    const filterSel = '[data-research-filter="f_orbit"]';
    const readChecked = () => page.evaluate(s => document.querySelector(s).getAttribute('aria-checked'), filterSel);
    const start = await readChecked();
    await page.focus(filterSel);
    await page.keyboard.press('Space');
    const afterSpace = await readChecked();
    await page.keyboard.press('Enter');
    const afterEnter = await readChecked();
    if (afterSpace !== start && afterEnter === start) pass(`${width}px: a filter switch toggles with Space and back with Enter (aria-checked ${start} → ${afterSpace} → ${afterEnter}).`);
    else fail(`${width}px: filter switch aria-checked ${start} → ${afterSpace} → ${afterEnter}.`);

    // Keyboard: ± button.
    await page.evaluate(() => document.querySelectorAll('.interval-row').forEach(r => r.classList.remove('visible')));
    const intervalSel = '#card-f_orbit .interval-toggle';
    const readInterval = () => page.evaluate(s => {
      const b = document.querySelector(s);
      return { expanded: b.getAttribute('aria-expanded'), visible: document.getElementById(b.getAttribute('aria-controls')).classList.contains('visible'), label: b.getAttribute('aria-label') };
    }, intervalSel);
    await page.focus(intervalSel);
    await page.keyboard.press('Enter');
    const opened = await readInterval();
    await page.keyboard.press('Space');
    const closed = await readInterval();
    if (opened.expanded === 'true' && opened.visible && closed.expanded === 'false' && !closed.visible && /Sampling interval \(min and max\) for Habitable Zone/.test(opened.label)) {
      pass(`${width}px: the ± button opens and closes its min/max row with Enter and Space, reports aria-expanded, and is named "${opened.label}".`);
    } else {
      fail(`${width}px: ± button ${JSON.stringify({ opened, closed })}.`);
    }

    // Calibration badge: tap opens, tap elsewhere closes, Escape closes; description exposed.
    const badgeSel = '#card-f_orbit .calibration-badge';
    const afterOpacity = () => page.evaluate(s => getComputedStyle(document.querySelector(s), '::after').opacity, badgeSel);
    await page.click(badgeSel);
    await page.waitForTimeout(250);
    const openOpacity = await afterOpacity();
    const overflowBadgeOpen = await overflow(page);
    await page.mouse.click(5, 400);
    await page.waitForTimeout(250);
    const closedByOutside = await afterOpacity();
    await page.click(badgeSel);
    await page.keyboard.press('Escape');
    await page.mouse.move(5, 5);
    await page.waitForTimeout(250);
    const closedByEscape = await afterOpacity();
    const described = await page.evaluate(s => {
      const b = document.querySelector(s);
      return b.getAttribute('aria-description') === b.dataset.tooltip && b.dataset.tooltip.length > 20;
    }, badgeSel);
    if (openOpacity === '1' && closedByOutside === '0' && closedByEscape === '0' && described) {
      pass(`${width}px: a tapped calibration badge shows its explanation, which closes on a tap elsewhere and on Escape; the explanation is the badge's accessible description.`);
    } else {
      fail(`${width}px: badge opacity open ${openOpacity}, after outside tap ${closedByOutside}, after Escape ${closedByEscape}, described ${described}.`);
    }

    // Overflow with every interval row open and with a badge explanation open.
    await page.evaluate(() => document.querySelectorAll('.interval-row').forEach(r => r.classList.add('visible')));
    await page.waitForTimeout(200);
    const overflowRows = await overflow(page);
    if (overflowRows <= 0 && overflowBadgeOpen <= 0) pass(`${width}px: no horizontal overflow with every interval row open or a badge explanation open.`);
    else fail(`${width}px: horizontal overflow ${overflowRows}px (rows open), ${overflowBadgeOpen}px (badge open).`);

    if (width === 390) {
      await page.evaluate(() => {
        document.getElementById('monte-carlo-seed-mode').value = 'fixed';
        document.getElementById('monte-carlo-seed').value = '20260928';
      });
      await page.click('#calculateBtn');
      await page.waitForSelector('.fermi-copy-link', { state: 'attached', timeout: 60000 });
      await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
      await page.waitForTimeout(1500);
      const t = await targetAudit(page);
      if (t.small.length) fail(`390px: interactive elements below 24 × 24 px: ${t.small.slice(0, 8).join('; ')}${t.small.length > 8 ? ` (+${t.small.length - 8})` : ''}.`);
      else pass('390px: after a calculation, no visible interactive element is below 24 × 24 px apart from links inside running text and MathJax formulas.');
      const problems = [];
      if (!(t.info.n >= 10 && t.info.minW >= 44 && t.info.minH >= 44)) problems.push(`${t.info.n} (i) icons ${t.info.minW}×${t.info.minH}px`);
      if (!(t.source.n >= 10 && t.source.minW >= 44 && t.source.minH >= 44)) problems.push(`${t.source.n} ↗ icons ${t.source.minW}×${t.source.minH}px`);
      if (!(t.presets.n === 2 && t.presets.minH >= 44)) problems.push(`${t.presets.n} detection presets ${t.presets.minH}px high`);
      if (!(t.copy.n === 1 && t.copy.minH >= 44)) problems.push(`${t.copy.n} copy button ${t.copy.minH}px high`);
      if (!(t.jump.n === 1 && t.jump.minH >= 32)) problems.push(`Choose filters ${t.jump.minH}px high`);
      if (!(t.sourceLinks.n >= 20 && t.sourceLinks.minH >= 24)) problems.push(`${t.sourceLinks.n} source links ${t.sourceLinks.minH}px high`);
      if (problems.length) fail(`390px targets: ${problems.join('; ')}.`);
      else pass(`390px targets: ${t.info.n} (i) and ${t.source.n} ↗ icons ≥ ${Math.round(Math.min(t.info.minW, t.source.minW))}×${Math.round(Math.min(t.info.minH, t.source.minH))}px, detection presets ≥ ${Math.round(t.presets.minH)}px, copy button ${Math.round(t.copy.minH)}px, Choose filters ${Math.round(t.jump.minH)}px, ${t.sourceLinks.n} source links ≥ ${Math.round(t.sourceLinks.minH)}px high.`);
      if (!t.unnamed.length && t.iconCount >= 10) pass(`390px: all ${t.iconCount} ↗ icons are named "Open source: … (opens in a new tab)" and their image is decorative.`);
      else fail(`390px: ↗ icons without a source name: ${t.unnamed.join(', ') || `only ${t.iconCount} icons`}.`);
      if (!t.covered.length) pass('390px: the enlarged card icons cover no card text or control.');
      else fail(`390px: card icons cover ${t.covered.slice(0, 6).join('; ')}.`);

      // Reach the link from the keyboard: after the mouse click above, programmatic focus alone
      // does not match :focus-visible.
      await page.focus('#choose-filters-link');
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      const ring = await page.evaluate(() => {
        const el = document.getElementById('choose-filters-link');
        const cs = getComputedStyle(el);
        return { focusVisible: el.matches(':focus-visible'), style: cs.outlineStyle, width: parseFloat(cs.outlineWidth) };
      });
      if (ring.focusVisible && ring.style !== 'none' && ring.width >= 2) pass(`390px: Choose filters shows a ${ring.width}px ${ring.style} focus ring.`);
      else fail(`390px: Choose filters focus ring ${JSON.stringify(ring)}.`);

      await page.focus('.fermi-copy-link');
      // The Interpretation staggers its reveal animations. Measuring a fixed notice
      // against a button still translating makes the old 150 ms check timing-dependent.
      // Finish the button's finite animation before the real keyboard activation;
      // keep the exact 10 px / -30 px positioning assertion below unchanged.
      await page.locator('.fermi-copy-link').evaluate(async button => {
        await Promise.all(button.getAnimations().map(animation => animation.finished.catch(() => {})));
        button.scrollIntoView({ behavior: 'instant', block: 'center' });
        button.focus({ preventScroll: true });
      });
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.getElementById('copy-tooltip')?.style.opacity === '1');
      const notice = await page.evaluate(() => {
        const button = document.querySelector('.fermi-copy-link');
        const tt = document.getElementById('copy-tooltip');
        const b = button.getBoundingClientRect();
        return { tag: button.tagName, opacity: tt.style.opacity, dx: parseFloat(tt.style.left) - b.left, dy: parseFloat(tt.style.top) - b.top };
      });
      if (notice.tag === 'BUTTON' && notice.opacity === '1' && Math.abs(notice.dx - 10) < 1 && Math.abs(notice.dy + 30) < 1) pass('390px: the copy button is a keyboard-operable button, and its notice appears next to it after Enter.');
      else fail(`390px: copy button from the keyboard ${JSON.stringify(notice)}.`);

      const overflowAfter = await overflow(page);
      if (overflowAfter <= 0) pass('390px: no horizontal overflow after a calculation with every disclosure open.');
      else fail(`390px: horizontal overflow ${overflowAfter}px after a calculation.`);
    }

    if (pageErrors.length) fail(`${width}px: page errors ${pageErrors.slice(0, 3).join(' | ')}`);
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}

finish();
