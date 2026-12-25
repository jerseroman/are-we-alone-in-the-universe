// Shared setup for the Playwright browser tests: a local server on a free port and a
// Chromium-family browser. PLAYWRIGHT_CHANNEL selects the browser (default msedge;
// "chromium" uses Playwright's own build).
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CHANNEL = process.env.PLAYWRIGHT_CHANNEL || 'msedge';

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

export async function startServer() {
  const port = await freePort();
  const child = spawn(process.execPath, [path.join(root, 'tools', 'local-server.mjs'), '--port', String(port), '--no-open'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return { child, url };
    } catch (_) { /* not up yet */ }
    await new Promise(r => setTimeout(r, 100));
  }
  child.kill();
  throw new Error('local server did not start');
}

export async function launchBrowser() {
  try {
    return await chromium.launch(CHANNEL === 'chromium' ? {} : { channel: CHANNEL });
  } catch (err) {
    throw new Error(`Could not launch browser channel "${CHANNEL}" (set PLAYWRIGHT_CHANNEL): ${err.message}`);
  }
}

export function createReporter(name) {
  let failures = 0;
  return {
    fail: message => { failures += 1; process.stderr.write(`FAIL: ${message}\n`); },
    pass: message => process.stdout.write(`PASS: ${message}\n`),
    info: message => process.stdout.write(`INFO: ${message}\n`),
    finish() {
      if (failures) {
        process.stderr.write(`\n${failures} ${name} check(s) failed.\n`);
        process.exit(1);
      }
      process.stdout.write(`\nAll ${name} checks passed.\n`);
    }
  };
}
