# Calculator v2.22 - verification record

This record covers the calculator and the methods manuscript in the v2.22 source tree. It separates checks of software behaviour from evaluations of scientific assumptions. A numerical match does not establish that the Galaxy has the assumed stellar population, that a planet is inhabited or that a transmission would be detected.

## Release checks

The release candidate was prepared from a clean checkout of the previous public main branch at [a20db33](https://github.com/jerseroman/are-we-alone-in-the-universe/commit/a20db335d1325c259295bfec353b3f512018dc84). Verification used the committed dependency lock on Windows with Node.js 26.5.0, npm 11.17.0 and Microsoft Edge via Playwright. [GitHub Actions](https://github.com/jerseroman/are-we-alone-in-the-universe/actions/workflows/ci.yml) runs a separate Linux check with Chromium. The status of a specific commit is recorded in its Actions run.

| Check run locally | Result | What was examined |
| --- | --- | --- |
| `npm ci`, `npm audit --include=dev` | Pass | Clean locked install. No known dependency vulnerabilities reported at the time of this check. This is not a source security review. |
| `npm run test:all` | Pass | Static files and syntax, metadata, input validation, calibration, source links, preset coherence, equation and layer consistency, numerical and statistical checks, detection and distance geometry, export and documentation regressions. |
| `npm run test:deep` | Pass | Extended scenario changes and state round trips, boundaries, clamping, stale results and warning resets. |
| `npm run test:browser` | Pass, 20 of 20 suites | Real browser checks of controls, results, errors, charts, galaxy selection and data sources, geometry, filters, state restoration, narrow and wide layouts, and Universe Scale. |
| `node tools/test-doc-consistency.mjs` | Pass | Includes recomputation of the full Kepler/Gaia projected comparison for a fixed population and for a population derived from the radial profile. |
| `node tools/vvuq-audit/run-oracle.mjs --out audit-output/v222-oracle` | Pass, 20 comparisons | Python formulas were compared with the JavaScript snapshot generator for four deterministic preset products and sixteen signal quantities in four cases including zero intensity and a reach cut. This is a limited cross-implementation check, not an independent replication of the entire model. |
| `npm run test:absolute` | Pass, 1,537 assertions, no failures | Static integrity, runtime initialization, preset products, Monte Carlo reproducibility, geometry, exports, documentation, cache invalidation and performance. |
| `node tools/test-methods-paper.mjs` | Pass | Internal navigation, data download, six reference records, replicate structure, source fingerprints and headline formatting. |
| `node tools/vvuq-audit/static-scan.mjs --out audit-output/v222-static` | Pass | 56 files checked. No blocking findings. Checks include high-signal secret patterns, insecure links and integrity attributes. This is a bounded scan, not proof of security. |

## Scientific and numerical coverage

- **Astronomy and geometry.** Tests cover the radial annulus, density profiles, observer position, integration and normalization, empty populations, the distinction between projected and three-dimensional distances, finite propagation time and signal reach. Profile tests verify the implementation of the chosen inputs. They do not fit new survey data.
- **Model logic.** Tests distinguish a host-star population, yield per star, a planetary count and an exploratory product. They exercise overlapping filters and replacements. The direct occurrence mode is absent. Literature comparisons are not additional multipliers.
- **Uncertainty.** Checks include fixed seeds, bounds, quantiles, exceedance probabilities, sensitivity diagnostics, scenario-dependent sampling and transitions between models. The simulated interval is conditional on the selected input distributions.
- **Universe Scale.** The default manual parent total is editable. In radial mode each absolute population draw is paired with its full disk denominator. A separate local comparison used 1,000 radial draws with no invalid denominators. Altering the manual reference total changes the extrapolation, not the Galactic result.
- **Methods supplement.** [Six reference runs and replicate statistics](../paper/methods-222/examples.json) include source fingerprints. The six baseline summaries were unchanged during revision of the paper. The [replication experiment](../paper/methods-222/07c-experiment.md) used two laws, two sample sizes and eight seeds (32 runs, 352,000 draws). It includes an analytical moment and sensitivity benchmark for the independent local uniform product. One run repeats a reference example.
- **Publication checks.** The anonymous methods page was checked at 320, 390, 1,440 and 1,920 CSS pixels, with internal navigation, print layout and embedded JSON. The repository HTML links back to the calculator. The companion HTML beside a separate standalone export differs only in the return link.

## Reproducing the checks

See [environment and browser setup](../REPRODUCIBILITY.md) and [paper instructions](../paper/methods-222/README.md). Python 3 is required for the formula comparison. Use a disposable checkout when regenerating numerical output. The project does not need a server-side database.

```sh
npm ci
npm audit --include=dev
npm run test:all
npm run test:browser
npm run test:deep
npm run test:absolute
node tools/test-methods-paper.mjs
node tools/vvuq-audit/static-scan.mjs --out audit-output/v222-static
node tools/vvuq-audit/run-oracle.mjs --out audit-output/v222-oracle
```

The optional standalone comparison in the stable suite was run locally with a separately generated reference file. It matched byte for byte (4,200,978 bytes; SHA-256 `a8eca59c29b75bfa8d99ab54e02de60ba58080bf828909d5c80605f0558004fc`). The reference is not committed as a duplicate of the static site. Without the reference, that comparison reports SKIP. A missing Python interpreter likewise does not constitute a passing formula comparison.

## Findings resolved before publication

The original static audit expected the editable Universe Scale input and result to be present in the initial document. They are generated when results become available. The final audit checks the markup declarations and the browser test verifies that each appears exactly once. A documentation regression now recomputes the projected distances for the stated Kepler/Gaia preset instead of using unrelated registry defaults. The application formulas were not changed during packaging.

## Historical evidence and limits

The [earlier VVUQ campaigns](../VVUQ_CODE_AUDIT.md) and the [earlier repair matrix](../CODE_AUDIT_MATRIX.md) are retained for traceability. The 24-hour and 72-hour campaigns were not rerun for v2.22. They are not release certificates for this code. These checks do not constitute a new literature audit, empirical identification of the priors, a formal proof, or peer review.
