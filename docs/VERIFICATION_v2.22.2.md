# Version 2.22.2 - verification record

Scope: regression cases from the 24-item pre-release review, numerical consistency, state transitions, browser layout, replay and release checks. Automated checks test implementations, not the empirical truth of the model's priors.

## Release checks, 26 December 2026

The public baseline was [v2.22](https://github.com/jerseroman/are-we-alone-in-the-universe/releases/tag/v2.22). The following checks were run locally for v2.22.2, separately from the historical campaigns below.

| Check | Result and scope |
| --- | --- |
| `npm run test:all` | Passed the standard suite, including numeric, state, selection, documentation and export checks. |
| `npm run test:browser` | All 23 suites passed, including a 200,000-draw export and narrow and wide layouts. |
| `npm run test:canonical-sync -- --canonical ../calculator-v2.22.2.html` | Matched the separately generated HTML byte for byte. This checks build consistency, not an independent numerical implementation. |
| `python -B tools/vvuq-audit/oracle/test_numerical.py` | Four numerical reference tests passed. |
| `npm run test:paper` | Source digests, embedded data, links, version labels and replication structure passed. Six scenarios, four bioelement comparisons and 32 design runs matched the pre-release numerical records. |
| `npm run audit:vvuq:methodology-governance` | 17 requirements and seven documented release transitions checked. |
| `node tools/vvuq-audit/static-scan.mjs --out audit-output/static-release` | 76 files checked, no blocking findings. |
| `npm audit --include=dev` | No known vulnerabilities reported at the time of the check. |

Standalone SHA-256: `77476e3b8d127a676dba592000b2008ca5c61dc8c526bba291738577dfff1387`. The updated calculator keeps all flagged terms red and draws one optional connector when browsing pairs. The browser tests cover inactive partner hints, all 12 active pairs, a switch to the wide layout, keyboard navigation, the source label, the absence of input changes and clearing a connector. Universe scale displays the rounded mantissa expanded in parentheses, not an exact census. The six article examples, four matched cases and replicated experiment were regenerated and matched the previous records. Targeted UI, numerical, documentation and export tests passed. The earlier eight-hour run and coverage figures refer to a development build. They were not repeated as part of the final release checks.

## Earlier development checks before the final presentation changes

The local standalone SHA-256 after the Sobol and interface revision is `427ea2429e5c3275e4b80abcbb3eb093aee4fb58b0f04714c4be76377ea302e6`. The six article examples, four matched checks and replicated experiment were regenerated and compared with the prior build. Their numerical records did not change.

- New Python comparisons cover advanced count factors, finite distance geometries, Monte Carlo quantiles and per-draw Universe Scale normalization. The historical inventory now has checks for eight of ten areas, including all eight numerical areas. A passing fixture is not a full implementation of the corresponding subsystem. UI transitions and export parity have separate tests.
- Node coverage for calculator-core.js is 95.75% of lines, 78.96% of branches and 98.95% of functions. The 90% core line target passed. The larger aggregate including tools is 69.12% of lines and remains below the project-wide target. It is not directly comparable to the prior aggregate: VM paths now also identify app, charts, accessibility and sharing code. Browser execution is not counted by c8.
- Eight designs at each of five sample sizes for four presets gave 160 Sobol runs with zero execution failures. At 20,000 pairs the pessimistic preset still changed leaders in one of eight designs. The calculator reports unresolved ordering separately from calculation errors. See Section 4 of the methods paper for assumptions and limitations.
- The 23 browser suites passed. For long-running results, consult the specific run's REPORT.md and soak/browser-soak-summary.json, not this static note. A running or interrupted test is not a pass.

Run `npm run audit:vvuq:validate -- --hours 10` in a fresh local copy to keep a single browser tab open through repeated calculations, restoration of JSON settings, stale-output checks and post-collection heap measurements. The target cadence is one cycle per five seconds; every 61st cycle requests 200,000 draws instead of 2,000. The load test is not ten hours of continuous CPU saturation. A gap above 185 seconds is excluded from elapsed test time. Mean retained JS heap growth above 32 MiB across two 24-cycle windows triggers review, not proof of a leak. Consider a 24-hour follow-up only for unresolved drift or intermittent behaviour after diagnosis. The default without --hours runs just the bounded verification suites. Each run writes an isolated audit-output folder. The runner compares source fingerprints before and after the soak and final suites.

## Historical checks before the follow-up revision

The compared standalone is 4,235,942 bytes, SHA-256 `f6d65ab3bccf73e4f43bf9ef9d4c0e96ef12aa9651a6346c5b6bed260aac9aea`.

- 23/23 browser suites passed. Tests include 320 px layouts, stale-result handling, 200,000 samples and real ZIP generation. All six browser/viewport checks (Chromium, Firefox and WebKit at wide and narrow viewport widths) displayed the result with zero recorded console errors. There is no automated reference-image comparison.
- A sweep of 65,535 nonempty basic selections at stored inputs found no difference above relative tolerance 10⁻¹² between the expected product, calculation, equation and layer total. Three sweeps of the 14 module switches had 49,136 nonempty products and 16 empty selections. The largest relative discrepancy across the nonempty cases was below 6.4 × 10⁻¹⁶. These are configuration samples, not all continuous inputs.
- All 42 core and 11 UI invariants, 3 export checks, 24 independent reference checks and 1,200 Python comparisons of resolved input states passed. A separate 600-case run also passed. These runs can overlap and should not be added as independent evidence. The Python checks cover four of ten model areas, not independent implementations of every physical submodel.
- 3,198,385 random products and 319 sampled Python comparisons passed. Seeded replay matched 180/180 rows. The short rotation exceeded the outer budget on the boundary profile. A separate run with the same seed 4260 passed 220 edge cases, 55 oracle checks, seven MC interface checks and three nested suites. The 41 state-soak checks and the integrity audit passed.
- The mutation tests caught all 15 deliberate faults in isolated copies, none by timeout. The source matrix identified 3 of 64 preset values as direct quotes. This is a check of provenance and internal consistency, not a fresh literature review.
- Four preset designs at 1,000, 3,000, 10,000, 30,000 and 100,000 draws passed the convergence check. The largest relative mean difference from the finite 100,000-draw reference was 6.62% (Pessimist at 1,000). With seed setting 224 the leading total-order Sobol factor changed for that preset at low sample sizes. It was N_GHZ in all four presets at 5,000, 10,000 and 20,000 pairs. No unique ranking or astronomical confidence interval is inferred.
- The article, source fingerprints, embedded data, six reference calculations, four matched bioelement checks and 32 repeated numerical designs passed verification. The companion HTML links back to the standalone file.

## Historical limits and status

- Expanded V&V/UQ: **PASS for software behaviour, PARTIAL for formal scope**. The instrumented standard suite returned exit code 0. Measured line/statement coverage was 76.38%, branch coverage 70.12% and function coverage 69.52%. Targets remain 90% except 85% for branches; they were not lowered.
- The safety and supply-chain scripts reported zero known npm vulnerabilities and no blocking findings. GitHub Actions use version tags, not immutable commit pins.
- The early standalone and interim tests caught a build that preceded the last geometry changes and a legacy assertion that expected invalid intervals to expand. The HTML was rebuilt and the assertion replaced by rejection plus successful recovery. The standard test suite then exceeded its outer 240-second budget under load; the smoke runner accepts an explicit longer command budget without changing its assertions or defaults.

- The standard suite completed all 32 commands with the canonical standalone supplied. The deep state-transition test passed. The separate boundary audit also ran 1,548 absolute assertions successfully.

## What changed and how to reproduce the checks

| Review item | Behaviour required by the regression | Test |
| --- | --- | --- |
| 01 | Editing an advanced multiplier invalidates the previously calculated population before export. | output |
| 02 | Auto respects visible bounds on all 11 sampled advanced factors, including fixed fields. | statistics |
| 03 | Selecting Simple after Gaia uses the entered total and fraction. | space |
| 04 | Invalid disk thickness rejects a spatial estimate, not the independent population. | space |
| 05 | The bounded normal law retains its shape under changes of scale, without fallback draws at the center. | statistics |
| 06 | The mode estimate of a point mass equals its value, independent of the plot axis. | statistics |
| 07 | Tornado uses sampled inputs before derived conditional terms. | statistics |
| 08 | No unrelated configuration warnings at initial load. | labels |
| 09 | The effective population is independent of a replaced size checkbox. Water alone is not general geochemical suitability. | labels |
| 10 | Both removal of the partner and replacement of the rocky prior invalidate a stale overlap receipt. | labels |
| 11 | Profile uncertainty text follows disk sampling for Gaia, 2MASS and APOGEE. | space |
| 12 | The formula labels total disk and weighted annulus separately. | space |
| 13 | Entered signal reach, clipped reach and 2D/3D descriptions stay distinct. | space |
| 14 | A valid population mean can support a count-only Poisson calculation without a valid local distance. | space |
| 15 | Both JSON exports identify the actual radial source when the basic card is off. | output |
| 16 | At 200,000 draws, ZIP contains the JSON and all three graph formats. | output |
| 17 | LaTeX does not invent a zero for missing data. | output |
| 18 | Replay restores the interpretation basis and diagnostic normalization bounds, not saved results. | output |
| 19 | The same radial-bin limits apply with either route to radial integration. | space |
| 20 | The out-of-interval check remains meaningful at tiny scales. | statistics |
| 21 | A positive log-normal prior below 10⁻¹² is not forced onto its upper bound. | statistics |
| 22 | Programmatic MC and Sobol reject inconsistent limits as the UI does. | statistics |
| 23 | A wildcard qualifies stellar or planet counts, not just Exo-Earth results. | labels |
| 24 | Readable evidence labels and distinct deterministic and MC summaries; seven layer layout widths. | labels |

Test names under `tools/`: `test-statistics-224.mjs`, `test-browser-labels-224.mjs`, `test-browser-space-224.mjs`, `test-browser-output-224.mjs`. They are included in the standard and browser suites. The Universe Scale regression now checks rejection and recovery, not the superseded silent interval expansion. The two mock environments include the evidence registry or switch label needed by the actual UI.

## Reproduction

Use the locked development dependencies and the browser setup described in REPRODUCIBILITY.md. Set CANONICAL_STANDALONE_HTML to the absolute path of the distributed HTML, and PLAYWRIGHT_BROWSERS_PATH to the installed engines for the optional cross-engine audit. The generic smoke runner invokes both test:all and test:absolute. For slow hosts, run component commands separately to distinguish time limits from assertion failures.

```sh
node tools/generate-standalone-html.mjs --out ../calculator-v2.22.2.html
npm run audit:vvuq:smoke -- --timeout-ms 600000
npm run test:browser
npm run test:deep
npm run test:paper
npm audit --include=dev
npm run audit:vvuq:cross-oracle -- --cases 600 --seed 224 --oracle-batch-size 40
npm run audit:vvuq:mutation
npm run audit:vvuq:uq-convergence -- --samples 1000,3000,10000,30000,100000 --seed 224
npm run audit:vvuq:sobol -- --samples 1000,3000,5000 --seed 224
npm run audit:vvuq:sobol -- --samples 5000,10000,20000 --seed 224
node tools/vvuq-audit/run-extended-rotating-24h.mjs --hours 0.1 --slice-minutes 0.45 --max-slices 5 --seed 224 --out audit-output/v224-ext
npm run audit:vvuq:boundary -- --steps 220 --seed 4260
npm run audit:vvuq:report-integrity -- --run-dir audit-output/v224-ext
npm run audit:vvuq:literature
node tools/vvuq-audit/performance-runner.mjs --seconds 10
npm run audit:vvuq:next-suite:full -- --run-browser --seed 224 --run-dir audit-output/v224-ext
```

The example generator and paper build are documented in [the paper instructions](../paper/methods-2222/README.md). Run each audit with a fresh output directory. The original performance run was a brief functional check, not a benchmark of hardware or a memory-leak study.
