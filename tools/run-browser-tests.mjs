#!/usr/bin/env node
// Each suite owns a browser and a local server. Run them in order and collect
// failures so that a broken suite does not suppress diagnostics from later ones.
import { spawnSync } from 'node:child_process';

const suites = process.argv.slice(2);
if (!suites.length || suites.some(file => !/^tools\/test-browser-[a-z0-9-]+\.mjs$/.test(file))) {
  throw new Error('Expected browser suite paths, e.g. tools/test-browser-controls.mjs');
}

const failures = [];
for (const file of suites) {
  process.stdout.write(`\nRunning ${file}\n`);
  const { status, signal, error } = spawnSync(process.execPath, [file], { stdio: 'inherit' });
  if (status !== 0 || error) {
    failures.push(`${file}: ${error?.message || signal || 'exit ' + status}`);
  }
}
process.stdout.write(`\nBrowser suites: ${suites.length - failures.length}/${suites.length} passed.\n`);
if (failures.length) {
  process.stderr.write(`Failed browser suites:\n${failures.join('\n')}\n`);
  process.exitCode = 1;
}
