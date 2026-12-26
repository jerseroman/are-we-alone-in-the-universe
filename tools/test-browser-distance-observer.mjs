#!/usr/bin/env node
// Browser regression for the observer radius R0 of the radial distance model (390 px):
//   - the R0 control is visible in the default Milky Way scenario, without enabling custom
//     galaxy settings (which would switch to Galaxy X);
//   - Milky Way R0 8 → 9.5 → 8 without Galaxy settings: the note and the radial profile caption
//     follow it, 9.5 kpc is flagged outside the 7–9 kpc annulus in the note, the result row and the
//     resolved model state (radialDistanceGeometry), and 8 restores the default distance;
//   - Galaxy settings off → on → off leaves R0, the note and the distance unchanged;
//   - the Temporal Habitability Window radius does not change the radial distance;
//   - no page errors and no horizontal overflow.
import { createReporter, launchBrowser, startServer } from './lib/browser-harness.mjs';

const { fail, pass, finish } = createReporter('browser distance observer');

const { child: server, url } = await startServer();
let browser;
try {
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(String(e)));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.getElementById('distance-observer-note')?.textContent.length > 0, null, { timeout: 60000 });
  await page.evaluate(() => document.getElementById('toggle-radialGHZ').closest('.adv-module-header').click());
  await page.waitForTimeout(400);

  const read = () => page.evaluate(() => {
    const note = document.getElementById('distance-observer-note');
    const field = document.getElementById('distance-observer-R');
    const r = field.getBoundingClientRect();
    return {
      note: note.textContent,
      warning: note.classList.contains('distance-observer-warning'),
      caption: document.getElementById('ghz-profile-caption').textContent,
      field: field.value,
      visible: r.width > 0 && r.height > 0,
      settingsOn: isGalaxySettingsEnabled,
      galaxy: galaxyName,
      distance: buildDistanceMetrics(1e4).modelRadial.distance
    };
  });
  const setR0 = async v => { await page.fill('#distance-observer-R', v); await page.waitForTimeout(200); };

  const start = await read();
  await setR0('9.5');
  const moved = await read();
  await setR0('8');
  const back = await read();
  const ok =
    start.visible && !start.settingsOn && start.galaxy === 'Milky Way (MW)' && /R0 = 8\.0 kpc/.test(start.note) && /7\.0-9\.0 kpc/.test(start.note) && !start.warning &&
    /R0 = 8\.0 kpc from the visible distance observer control/.test(start.caption) &&
    !moved.settingsOn && moved.galaxy === 'Milky Way (MW)' && /R0 = 9\.5 kpc/.test(moved.note) && moved.warning && /Warning: R0 lies outside at least one annulus/.test(moved.note) &&
    /R0 = 9\.5 kpc from the visible distance observer control/.test(moved.caption) && moved.distance > 5 * start.distance &&
    /R0 = 8\.0 kpc/.test(back.note) && !back.warning && /R0 = 8\.0 kpc/.test(back.caption) && back.distance === start.distance && back.galaxy === 'Milky Way (MW)';
  if (ok) pass(`Milky Way without Galaxy settings: the visible R0 control moves 8 → 9.5 → 8 kpc; the note and profile caption follow, 9.5 kpc is flagged outside the annulus (${start.distance.toFixed(1)} → ${moved.distance.toFixed(0)} ly), and 8 restores ${back.distance.toFixed(1)} ly; the scenario stays "Milky Way (MW)".`);
  else fail(`Milky Way R0 8 → 9.5 → 8: ${JSON.stringify({ start, moved, back })}.`);

  // Galaxy settings off → on → off does not touch R0.
  await setR0('9.5');
  const before = await read();
  await page.click('#enable-galaxy-settings'); await page.waitForTimeout(200);
  const on = await read();
  await page.click('#enable-galaxy-settings'); await page.waitForTimeout(200);
  const off = await read();
  if (on.settingsOn && !off.settingsOn && [on, off].every(s => s.field === '9.5' && s.warning && s.distance === before.distance && /R0 = 9\.5 kpc/.test(s.note))) {
    pass('Galaxy settings off → on → off leaves R0 = 9.5 kpc, its warning and the radial distance unchanged.');
  } else {
    fail(`Galaxy settings toggle: ${JSON.stringify({ before, on, off })}.`);
  }

  // R0 outside the annulus after a calculation: result row and resolved state.
  await page.evaluate(() => {
    document.getElementById('monte-carlo-seed-mode').value = 'fixed';
    document.getElementById('monte-carlo-seed').value = '20260928';
  });
  await page.click('#calculateBtn');
  await page.waitForFunction(() => /observer R0 = /.test(document.getElementById('distance')?.textContent || ''), null, { timeout: 60000 });
  const result = await page.evaluate(() => ({
    row: document.getElementById('distance').textContent.replace(/\s+/g, ' '),
    geometry: buildResolvedModelState().radialDistanceGeometry
  }));
  if (/observer R0 = 9\.5 kpc, annulus 7\.0-9\.0 kpc/.test(result.row) && /R0 lies outside the annulus/.test(result.row) &&
    result.geometry.observerKpc === 9.5 && result.geometry.observerOutsideAnnulus && !result.geometry.observerIsDefault) {
    pass('R0 = 9.5 kpc: the radial result row states R0 and the annulus with the outside warning, and the resolved model state exports radialDistanceGeometry.');
  } else {
    fail(`Result row / state: ${JSON.stringify(result)}.`);
  }

  // Temporal radius does not affect the radial distance.
  await setR0('8');
  const temporal = await page.evaluate(() => {
    const before = buildDistanceMetrics(1e4).modelRadial.distance;
    document.getElementById('adv_temporal_R').value = '12';
    const after = buildDistanceMetrics(1e4).modelRadial.distance;
    document.getElementById('adv_temporal_R').value = '8.0';
    return { before, after, state: buildResolvedModelState().radialDistanceGeometry };
  });
  if (temporal.before === temporal.after && temporal.state.observerKpc === 8 && temporal.state.observerIsDefault) {
    pass(`The Temporal Habitability Window radius (12 kpc) leaves the radial distance at ${temporal.before.toFixed(1)} ly; the exported geometry reports the 8.0 kpc default.`);
  } else {
    fail(`Temporal radius coupling: ${JSON.stringify(temporal)}.`);
  }

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow <= 0) pass('390px: no horizontal overflow.');
  else fail(`390px: horizontal overflow ${overflow}px.`);
  if (pageErrors.length) fail(`Page errors: ${pageErrors.slice(0, 3).join(' | ')}`);
  await page.close();
} finally {
  if (browser) await browser.close();
  server.kill();
}

finish();
