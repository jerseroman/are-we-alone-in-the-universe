import assert from 'node:assert/strict';
import { launchBrowser } from './lib/browser-harness.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../index.html', import.meta.url).href);
  const scope = async () => {
    await page.locator('#calculateBtn').click();
    await page.waitForFunction(() => simulationCompleted && distanceCalculated && !fullCalculationInProgress);
    const result = await page.evaluate(() => ({
      json: buildJSONExportSnapshot().population_scope,
      mc: buildMonteCarloDataExportSnapshot().population_scope,
      text: buildInterpretationHtml('dt')
    }));
    assert.deepEqual(result.json, result.mc);
    assert.match(result.text, /Population and assumptions/);
    for (const note of Object.values(result.json)) assert.ok(result.text.includes(note), note);
    return result.json;
  };
  const stars = await scope();
  assert.match(stars.age, /twice/);
  assert.match(stars.hosts, /G-type/);
  assert.ok(!stars.signals && !stars.occurrence && !stars.hz);
  await page.evaluate(() => {
    for (const id of ['N_p_star','f_composition','f_orbit','f_complex_life']) {
      document.querySelector('[data-research-filter="' + id + '"]').click();
    }
  });
  const planets = await scope();
  assert.match(planets.occurrence, /0.5-10 au/);
  assert.match(planets.hz, /conditional/);
  assert.match(planets.signals, /telescope/);
  assert.match(planets.life, /speculative/);
  const replaced = await page.evaluate(() => {
    byId('toggle-radiusValley').click();
    byId('toggle-hostChannels').click();
    setResearchFilterEnabled('N_GHZ', false);
    return getPopulationScope();
  });
  assert.match(replaced.size, /replaces/);
  assert.match(replaced.hosts, /G\/K\/M/);
  assert.ok(!replaced.chance && !replaced.signals);
  assert.deepEqual(errors, []);
  process.stdout.write('PASS: v2.22.2 population scope, interpretation and both export formats.\n');
} finally {
  await browser.close();
}
