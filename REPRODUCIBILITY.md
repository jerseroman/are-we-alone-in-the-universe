# Reproducing calculator v2.22.2

The calculator is a static site. Open `index.html` directly or use `npm start` with Node.js. Running the application does not require installing the test dependencies. GitHub Pages serves the root of `main`.

## Choose the revision

Use [tag v2.22.2](https://github.com/jerseroman/are-we-alone-in-the-universe/tree/v2.22.2) or the [Zenodo archive](https://doi.org/10.5281/zenodo.25651834) to reproduce the published software. The default branch also contains subsequent documentation and testing improvements. Record your commit, runtime versions and operating system when reporting new results.

## Install the verification tools

Use Node.js LTS and the committed dependency lockfile. From the repository root:

```sh
npm ci
npx playwright install chromium
```

On Linux the CI job uses `npx playwright install --with-deps chromium`. The browser harness defaults to Microsoft Edge. To use the installed Chromium, set `PLAYWRIGHT_CHANNEL` in the same terminal before testing:

- Bash: `export PLAYWRIGHT_CHANNEL=chromium`
- PowerShell: `$env:PLAYWRIGHT_CHANNEL = 'chromium'`

## Run the checks

```sh
npm run test:all
npm run test:paper
npm run test:browser
```

The standard suite includes static site verification, syntax, numerical, documentation, state and selected browser checks. The paper check verifies source fingerprints and embedded data. The full browser suite runs separately. The [verification record](docs/VERIFICATION_v2.22.2.md) distinguishes checks on the release from earlier development runs.

To compare a separately distributed standalone file, set `CANONICAL_STANDALONE_HTML` to its absolute path or run:

```sh
npm run test:canonical-sync -- --canonical ../calculator-v2.22.2.html
```

Without a reference that comparison reports SKIP. Building a new file from the same source tests packaging consistency, not numerical accuracy.

## Additional checks

```sh
npm run test:deep
npm run test:absolute
npm run audit:vvuq:methodology-governance
npm run audit:vvuq:security-supply-chain
python -B tools/vvuq-audit/oracle/test_numerical.py
```

The last command requires Python 3. Use a fresh output directory for each audit. For simulation replay, save the input JSON, sampling settings, number of draws, deterministic seed and software revision. Import restores inputs; calculate again to reproduce results. The [paper supplement](paper/methods-2222/README.md) contains reference outputs, not importable calculator settings.
