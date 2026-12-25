#!/usr/bin/env node
// Runs the in-page test suites that share.js exposes and checks their `passed` flags (the
// suites return results rather than throwing, so a console check alone misses failures), and
// checks that the exceedance chart's empty state shows a visible message after a curve.
import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('browser in-page');
const SUITES = ['runAllOccurrenceTests', 'runGalaxySettingsTests', 'runHistoricalContextTests', 'runMonteCarloDisplayConfigTests', 'runExceedanceChartTests'];

// Visible no-data text inside the exceedance chart: rendered with a non-zero box and not hidden.
async function visibleEmptyMessage(page) {
  await page.waitForTimeout(600);
  return page.evaluate(() => {
    const el = document.getElementById('exceedanceChart');
    const hit = [...el.querySelectorAll('text')].find(t => {
      if (!/Click Calculate|Exceedance chart unavailable/.test(t.textContent)) return false;
      const box = t.getBBox();
      const cs = getComputedStyle(t);
      return box.width > 0 && box.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0;
    });
    return hit ? hit.textContent : null;
  });
}

const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(String(e)));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof exceedanceChart !== 'undefined' && exceedanceChart && typeof runExceedanceChartTests === 'function', null, { timeout: 60000 });

  // Empty state after a curve, through both code paths, and on first load.
  const initial = await visibleEmptyMessage(page);
  const showCurve = () => page.evaluate(() => updateExceedanceChart(Array.from({ length: 500 }, (_, i) => 1 + i)));
  await showCurve();
  await page.evaluate(() => updateExceedanceChart([]));
  const afterInvalid = await visibleEmptyMessage(page);
  await showCurve();
  await page.evaluate(() => clearCharts());
  const afterClear = await visibleEmptyMessage(page);
  const cases = [['on first load', initial, /Click Calculate/], ['after a curve, updateExceedanceChart([])', afterInvalid, /Exceedance chart unavailable/], ['after a curve, clearCharts()', afterClear, /Click Calculate/]];
  cases.forEach(([label, text, expected]) => {
    if (text && expected.test(text)) pass(`Empty exceedance chart ${label} shows a visible message: "${text}".`);
    else fail(`Empty exceedance chart ${label} shows no visible message (got ${JSON.stringify(text)}).`);
  });

  // Tooltips at two nearby non-integer sample values must show distinct, non-rounded thresholds.
  const nearby = await page.evaluate(() => {
    updateExceedanceChart(Array.from({ length: 400 }, (_, i) => (i < 150 ? 1.49 : i < 300 ? 1.51 : 3.7)));
    const find = t => exceedanceState.points.findIndex(p => p.threshold === t);
    const html = t => { const k = find(t); return k < 0 ? '' : exceedanceTooltip({ dataPointIndex: k }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
    return { a: html(1.49), b: html(1.51) };
  });
  if (/Threshold: 1[.,]49 /.test(nearby.a) && /Threshold: 1[.,]51 /.test(nearby.b)) {
    pass(`Tooltips at nearby thresholds 1.49 and 1.51 read "${nearby.a.trim().slice(0, 40)}" and "${nearby.b.trim().slice(0, 40)}".`);
  } else {
    fail(`Tooltips at 1.49 / 1.51: "${nearby.a}" / "${nearby.b}".`);
  }

  for (const name of SUITES) {
    const result = await page.evaluate(n => {
      const r = window[n]();
      if (Array.isArray(r)) return { total: r.length, failed: r.filter(x => !x.passed).map(x => `${x.name}: ${x.detail}`) };
      if (r && Array.isArray(r.failed)) return { total: r.total, failed: r.failed.map(x => (typeof x === 'string' ? x : `${x.name}: ${x.detail}`)) };
      return { total: 0, failed: [`unexpected result ${JSON.stringify(r).slice(0, 120)}`] };
    }, name);
    if (result.total > 0 && result.failed.length === 0) pass(`${name}: ${result.total}/${result.total} passed.`);
    else fail(`${name}: ${result.failed.length}/${result.total} failed. First: ${String(result.failed[0]).slice(0, 200)}`);
  }

  if (pageErrors.length) fail(`Page errors: ${pageErrors.slice(0, 3).join(' | ')}`);
} finally {
  if (browser) await browser.close();
  server.kill();
}

finish();
