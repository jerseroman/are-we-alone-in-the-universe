# Reproducibility

This repository is a static, client-side calculator. There is no build step required to use the public page; `index.html` can be served directly by GitHub Pages or opened in a modern browser.

## Runtime

Use Node.js LTS for repository verification. The CI workflow uses `actions/setup-node` with `node-version: lts/*`.

## Install

Install verification dependencies with npm:

```bash
if [ -f package-lock.json ]; then
  npm ci
else
  npm install
fi
```

The current repository does not require a build process.

## Verify

Run:

```bash
npm run test:all
node tools/verify-static-site.mjs
node tools/check-syntax.mjs
```

The stable suite includes browser checks. The browser harness defaults to Microsoft Edge. On a machine without Edge, run `npx playwright install chromium` after installing the locked dependencies and set `PLAYWRIGHT_CHANNEL=chromium` in the test environment. On Linux, GitHub Actions uses `npx playwright install --with-deps chromium`. Run `npm run test:browser` separately for the full interactive suite.

For comparison against a separately distributed standalone HTML, set `CANONICAL_STANDALONE_HTML` to its absolute path or run `node tools/test-canonical-sync.mjs --canonical /path/to/calculator-v2.22.2.html`. Without a path that particular comparison reports SKIP, not PASS. See the [verification record](docs/VERIFICATION_v2.22.2.md) for the release checks and the [paper instructions](paper/methods-2222/README.md) for replicating the numerical supplement.

`npm run test:all` uses the bounded core state-transition regression suite intended for CI and release checks. The slower exhaustive state-transition roundtrip audit and the absolute deep audit remain available with:

```bash
npm run test:deep
npm run test:absolute
```

Monte Carlo outputs can depend on seed and configuration. Use deterministic seed mode when exact Monte Carlo reproducibility is required.
