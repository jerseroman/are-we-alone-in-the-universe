#!/usr/bin/env node
// Browser regression for the Monte Carlo exceedance chart.
//
// Normal Calculate flow (fixed seed, 1280x900, two runs):
//   - no SVG path is ever written with NaN / Infinity / undefined (ApexCharts path morphing
//     used to produce these while the curve animated);
//   - the plotted series equals the step vertices of the samples, and the drawn SVG path stays
//     within the step tolerance of the exact empirical P(N >= t), measured from the path itself;
//   - tooltip values equal exact counts of P(N >= t) and P(N > t) at the vertex threshold;
//   - the same seed reproduces the same curve.
// Synthetic samples: the caption states the zero share, and 200,000 samples render within the
// tolerance with a bounded number of vertices at 1280 and 390 px (time and SVG size reported).
//
// Needs network access for the page's CDN scripts (MathJax, ApexCharts) and a local Chromium:
// PLAYWRIGHT_CHANNEL selects it (default msedge; "chromium" uses Playwright's own build).
import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';

const SEED = 20260928;
const VIEWPORT = { width: 1280, height: 900 };
const { fail, pass, info, finish } = createReporter('browser exceedance');

async function waitForRun(page, previousRunId) {
  await page.waitForFunction(
    prev => typeof simulationCompleted !== 'undefined' && simulationCompleted &&
      Array.isArray(lastResults) && lastResults.length > 0 &&
      lastMonteCarloRunMetadata && lastMonteCarloRunMetadata !== prev,
    previousRunId,
    { timeout: 120000 }
  );
  await page.waitForTimeout(1500);
}

// Measures the drawn curve against the exact empirical curve of `samples` (defaults to the
// Monte Carlo samples). Runs in the page.
function measureInPage(samplesArg) {
  const raw = samplesArg === 'big' ? window.__big : (samplesArg || lastResults);
  const series = buildExceedanceSeries(raw);
  const sorted = series.samples;
  const n = sorted.length;
  const lower = x => { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] < x) lo = m + 1; else hi = m; } return lo; };
  const upper = x => { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] <= x) lo = m + 1; else hi = m; } return lo; };
  const pGE = t => (100 * (n - lower(t))) / n;
  const pGT = t => (100 * (n - upper(t))) / n;

  const expected = buildExceedanceStepVertices(sorted, series.range.lo, series.range.hi,
    EXCEEDANCE_STEP_TOLERANCE_PP, series.refMarkers.map(m => m.threshold));
  const w = exceedanceChart.w.globals;
  const plotted = w.series[0] || [];
  const plottedX = w.seriesX[0] || [];
  const sameAsVertices = plotted.length === expected.vertices.length &&
    expected.vertices.every((v, k) => Math.abs(plotted[k] - v.y) < 1e-9 && Math.abs(plottedX[k] - v.x) < 1e-9);

  const line = document.querySelector('#exceedanceChart path.apexcharts-line');
  const d = line ? line.getAttribute('d') || '' : '';
  const svg = document.querySelector('#exceedanceChart svg');
  let maxDev = 0, rises = 0, outOfBand = 0;
  if (line) {
    const total = line.getTotalLength();
    const S = 8000;
    let prevY = -Infinity;
    const yPerPx = (w.maxY - w.minY) / w.gridHeight;
    for (let s = 0; s <= S; s++) {
      const pt = line.getPointAtLength((total * s) / S);
      const x = w.minX + (pt.x / w.gridWidth) * (w.maxX - w.minX);
      const y = w.maxY - pt.y * yPerPx;
      if (y < w.minY - 1e-6 || y > w.maxY + 1e-6) outOfBand++;
      if (pt.y < prevY - 0.5) rises++;
      prevY = Math.max(prevY, pt.y);
      const t = Math.pow(10, x);
      const hiLim = pGE(t), loLim = pGT(t);
      // A drawn value between the one-sided limits lies on a jump and is exact.
      const err = y >= loLim - 1e-9 && y <= hiLim + 1e-9 ? 0 : Math.min(Math.abs(y - hiLim), Math.abs(y - loLim));
      if (err > maxDev) maxDev = err;
    }
  }

  // Tooltip content at every vertex versus exact counts at its threshold.
  let tooltipMismatches = 0;
  exceedanceState.points.forEach((p, k) => {
    const html = exceedanceTooltip({ dataPointIndex: k });
    const ge = parseFloat(pGE(p.threshold).toFixed(2));
    const gt = parseFloat(pGT(p.threshold).toFixed(2));
    const geOk = html.includes(`P(N &ge; threshold):</strong> ${ge}%`);
    const gtOk = ge === gt ? !html.includes('P(N &gt; threshold)') : html.includes(`P(N &gt; threshold):</strong> ${gt}%`);
    if (!geOk || !gtOk) tooltipMismatches++;
  });

  return {
    n, vertices: expected.vertices.length, sameAsVertices, maxDev, rises, outOfBand,
    tolerance: EXCEEDANCE_STEP_TOLERANCE_PP, pathBytes: d.length, svgBytes: svg ? svg.outerHTML.length : 0,
    pathHasBadToken: /NaN|Infinity|undefined/.test(d), tooltipMismatches, tooltipCount: exceedanceState.points.length,
    curveY: expected.vertices.map(v => v.y),
    seed: lastMonteCarloRunMetadata && (lastMonteCarloRunMetadata.seed ?? (lastMonteCarloRunMetadata.mcConfig || {}).seed)
  };
}

// Allowance for floating-point path coordinates. The path keeps sub-pixel coordinates, so the
// measured deviation must stay within the step tolerance itself, not within a pixel.
const MEASUREMENT_SLACK_PP = 0.005;
async function pixelTolerance(page) {
  const halfPixel = await page.evaluate(() => (0.5 * (exceedanceChart.w.globals.maxY - exceedanceChart.w.globals.minY)) / exceedanceChart.w.globals.gridHeight);
  info(`Half a screen pixel of the plot height is ${halfPixel.toFixed(3)} pp; the limit uses a ${MEASUREMENT_SLACK_PP} pp floating-point allowance instead.`);
  return MEASUREMENT_SLACK_PP;
}

async function hoverTooltip(page) {
  const box = await page.evaluate(() => {
    const g = document.querySelector('#exceedanceChart .apexcharts-grid');
    g.scrollIntoView({ block: 'center' });
    const r = g.getBoundingClientRect();
    return { x0: r.left + 2, x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
  });
  await page.mouse.move(box.x0, box.y);
  await page.mouse.move(box.x, box.y, { steps: 25 });
  await page.waitForTimeout(500);
  return page.evaluate(() => {
    const tip = document.querySelector('#exceedanceChart .apexcharts-tooltip');
    return tip ? tip.textContent.replace(/\s+/g, ' ').trim() : '';
  });
}

const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  const page = await context.newPage();

  await page.addInitScript(() => {
    window.__badPathWrites = [];
    const bad = v => typeof v === 'string' && /NaN|Infinity|undefined/.test(v);
    const note = (el, v) => {
      let host = el.closest('[id]');
      while (host && /^(apexcharts|Svgjs)/i.test(host.id)) host = host.parentElement && host.parentElement.closest('[id]');
      window.__badPathWrites.push({ chart: host ? host.id : '?', excerpt: v.slice(0, 120) });
    };
    const set = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (name, value) {
      if (name === 'd' && this instanceof SVGElement && bad(value)) note(this, value);
      return set.call(this, name, value);
    };
    const setNS = Element.prototype.setAttributeNS;
    Element.prototype.setAttributeNS = function (ns, name, value) {
      if (name === 'd' && this instanceof SVGElement && bad(value)) note(this, value);
      return setNS.call(this, ns, name, value);
    };
  });
  const pathConsoleErrors = [];
  page.on('console', m => { if (m.type() === 'error' && /attribute d/i.test(m.text())) pathConsoleErrors.push(m.text()); });
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(String(e)));

  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof exceedanceChart !== 'undefined' && exceedanceChart && typeof buildExceedanceStepVertices === 'function', null, { timeout: 60000 });

  await page.evaluate(seed => {
    const mode = document.getElementById('monte-carlo-seed-mode');
    if (mode) { mode.value = 'fixed'; mode.dispatchEvent(new Event('change', { bubbles: true })); }
    const input = document.getElementById('monte-carlo-seed');
    if (input) { input.value = String(seed); input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); }
  }, SEED);

  const runs = [];
  for (let i = 0; i < 2; i++) {
    const prev = await page.evaluate(() => (typeof lastMonteCarloRunMetadata !== 'undefined' ? lastMonteCarloRunMetadata : null));
    await page.evaluate(() => document.getElementById('calculateBtn').click());
    await waitForRun(page, prev);
    runs.push(await page.evaluate(measureInPage, null));
  }
  const pxTol = await pixelTolerance(page);

  const badWrites = await page.evaluate(() => window.__badPathWrites);
  if (badWrites.length || pathConsoleErrors.length) {
    const charts = [...new Set(badWrites.map(b => b.chart))].join(', ');
    fail(`${badWrites.length} SVG path writes with NaN/Infinity/undefined (charts: ${charts || '?'}), ${pathConsoleErrors.length} browser path errors. First: ${badWrites[0] ? badWrites[0].excerpt : pathConsoleErrors[0]}`);
  } else {
    pass('Two seeded Calculate runs wrote no SVG path containing NaN, Infinity or undefined.');
  }

  runs.forEach((r, i) => {
    const label = `Run ${i + 1}`;
    if (r.seed !== SEED) fail(`${label}: Monte Carlo seed was ${r.seed}, expected ${SEED}.`);
    const ok = r.sameAsVertices && r.maxDev <= r.tolerance + pxTol && r.rises === 0 && r.outOfBand === 0 && !r.pathHasBadToken;
    if (ok) {
      pass(`${label}: plotted series equals the ${r.vertices} step vertices of ${r.n} samples; drawn path deviates at most ${r.maxDev.toFixed(3)} pp from the exact P(N ≥ t) (limit ${r.tolerance} pp + ${pxTol} pp floating-point allowance), monotone, within 0–100 %.`);
    } else {
      fail(`${label}: sameAsVertices ${r.sameAsVertices}, maxDev ${r.maxDev} pp (limit ${r.tolerance + pxTol}), rises ${r.rises}, outOfBand ${r.outOfBand}, badToken ${r.pathHasBadToken}.`);
    }
    if (r.tooltipMismatches === 0) pass(`${label}: tooltip values equal exact P(N ≥ t) and P(N > t) at all ${r.tooltipCount} vertex thresholds.`);
    else fail(`${label}: ${r.tooltipMismatches}/${r.tooltipCount} tooltips differ from exact counts.`);
  });

  if (runs.length === 2 && runs[0].curveY.length === runs[1].curveY.length && runs[0].curveY.every((y, k) => y === runs[1].curveY[k])) {
    pass(`Fixed seed ${SEED} reproduces the identical curve on a second Calculate.`);
  } else {
    fail(`Fixed seed ${SEED} produced different curves on two Calculate runs.`);
  }

  const hovered = await hoverTooltip(page);
  if (/Threshold:.*P\(N ≥ threshold\): [\d.]+%/.test(hovered)) pass(`A real hover shows the threshold and P(N ≥ threshold): "${hovered.slice(0, 90)}…"`);
  else fail(`Hover tooltip text: "${hovered}".`);

  // Coverage note: zeros cannot be drawn on the log axis and must be stated in the caption.
  const caption = await page.evaluate(() => {
    const samples = Array.from({ length: 1000 }, (_, i) => (i < 300 ? 0 : 10 ** (1 + (i % 50) / 10)));
    updateExceedanceChart(samples);
    return document.getElementById('exceedance-caption').textContent;
  });
  if (/30\.0% of samples are exactly 0/.test(caption)) pass('Caption states the share of zero samples that the logarithmic axis cannot show.');
  else fail(`Caption does not state the zero share: "${caption}".`);

  // Performance and accuracy at the maximum sample count, at desktop and narrow width.
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.waitForTimeout(500);
    const timing = await page.evaluate(async () => {
      let s = 7;
      const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
      const samples = Array.from({ length: 200000 }, () => {
        const u1 = Math.max(rnd(), 1e-12), u2 = rnd();
        return Math.exp(Math.log(3e4) + 1.5 * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2));
      });
      window.__big = samples;
      const t0 = performance.now();
      updateExceedanceChart(samples);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return performance.now() - t0;
    });
    const r = await page.evaluate(measureInPage, 'big');
    const pxTolNow = await pixelTolerance(page);
    const overflow = await page.evaluate(() => { const el = document.getElementById('exceedanceChart'); return el.scrollWidth - el.clientWidth; });
    const within = r.maxDev <= r.tolerance + pxTolNow && r.rises === 0 && r.outOfBand === 0 && r.sameAsVertices && overflow <= 0;
    const bounded = r.vertices <= 2 * Math.ceil(100 / r.tolerance) + 16;
    if (within && bounded) {
      pass(`200,000 samples at ${width} px: ${r.vertices} vertices, max deviation ${r.maxDev.toFixed(3)} pp, update + draw ${timing.toFixed(0)} ms, path ${(r.pathBytes / 1024).toFixed(0)} KB, SVG ${(r.svgBytes / 1024).toFixed(0)} KB, no overflow.`);
    } else {
      fail(`200,000 samples at ${width} px: vertices ${r.vertices}, maxDev ${r.maxDev}, rises ${r.rises}, out ${r.outOfBand}, same ${r.sameAsVertices}, overflow ${overflow}.`);
    }
    info(`200,000 samples at ${width} px: tooltip mismatches ${r.tooltipMismatches}/${r.tooltipCount}.`);
    if (r.tooltipMismatches) fail(`200,000 samples at ${width} px: ${r.tooltipMismatches} tooltips differ from exact counts.`);
  }

  if (pageErrors.length) fail(`Page errors during the run: ${pageErrors.slice(0, 3).join(' | ')}`);
} finally {
  if (browser) await browser.close();
  server.kill();
}

finish();
