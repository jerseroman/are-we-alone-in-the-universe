import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launchBrowser } from './lib/browser-harness.mjs';

// Never silently return to formatting scientific output in the host locale.
for (const file of ['app', 'calculator-core', 'charts', 'share']) {
  const source = readFileSync(new URL('../src/' + file + '.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /(?:toLocaleString|Intl\.NumberFormat)\(\s*(?:undefined|\))/, file);
}
const browser = await launchBrowser();
try {
  for (const locale of ['sl-SI', 'en-US']) {
    const page = await browser.newPage({ locale, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.route(/^https?:/, route => route.abort());
    await page.goto(new URL('../index.html', import.meta.url).href);
    await page.evaluate(() => loadPreset('kepler'));
    await page.locator('#calculateBtn').click();
    await page.waitForFunction(() => simulationCompleted && distanceCalculated && !fullCalculationInProgress);
    const result = await page.evaluate(() => ({
      language: navigator.language,
      deterministic: byId('deterministicResult').textContent,
      raw: buildJSONExportSnapshot().results.deterministic,
      labels: [fmtN(35363.79), fmtN(91.78), fmtConsoleValue(35363.79),
        formatExceedanceThreshold(35363.79), formatExceedanceThreshold(91.78)],
      odds: [1001,1493,3592,12345.6,999999].map(n => fmtHuman(1/n)),
      small: [fmtHuman(0),fmtHuman(0.001),fmtHuman(1/1e6)]
    }));
    assert.equal(result.language, locale);
    assert.match(result.deterministic, /235,759/);
    assert.equal(result.raw, 235758.6);
    assert.deepEqual(result.labels, ['35,364','91.78','35,364','35,364','91.78']);
    assert.deepEqual(result.odds, ['1 in 1,001','1 in 1,493','1 in 3,592','1 in 12,346','1 in 999,999']);
    assert.deepEqual(result.small, ['0','0.001','1 in 1.0 million']);
    assert.deepEqual(errors, []);
    await page.close();
    process.stdout.write('PASS: ' + locale + ' English results, chart labels, reciprocal counts and raw JSON.\n');
  }
} finally {
  await browser.close();
}
