# Calculator v2.18 — three-phase repair matrix

This is a local revision, not a new published release. A passing test validates a specified computational or interface property. It does not validate the priors or turn a scenario into an observation.

## 1. Calculation and interpretation

| Case | Expected behavior | Tests in tools/ |
|---|---|---|
| Default, missing prerequisites, per-star yield | 10¹⁰ × 0.08 × 0.75 = 600 million eligible host stars. Adding Complex Life alone gives an exploratory product, not a population. Without an absolute scale there are no Galactic existence odds or distances. | test-browser-workspace-repairs.mjs, test-distance-applicability.mjs |
| Host mix and spin | Weight each channel by its surviving host fraction, then apply its conditional survival. A disjoint set contributes zero. | test-numerical-repairs.mjs |
| Truncation, fixed inputs, stability and sensitivity | Preserve interval support and fixed values. Do not rank independent Sobol effects for dependent or constant scenarios. Check several checkpoints before reporting stability. | test-numerical-repairs.mjs, test-montecarlo.mjs |
| Annulus and distances | Reject blank or zero-width geometry, disclose reversed radii. Compare projected and finite-thickness results separately; the optional slab is not a measured vertical distribution. | test-radial-ghz.mjs, test-browser-geometry-fermi-repairs.mjs |
| Interpretation | Refresh after detection-control changes. Do not infer signal travel from a projection or a stellar count. Keep the interpretation available when distances are hidden. | test-browser-geometry-fermi-repairs.mjs, test-browser-inpage.mjs |

## 2. Scientific scope

- [Parameter registry](docs/PARAMETER_REGISTRY.md): population, denominator, ranges, scenario defaults, provenance and source keys. Age selection is conditional on a literature model. Atmospheric escape examples are not interpolated population fractions. See test-science-repairs.mjs and test-calibration-markers.mjs.
- [Galactic diagnostics](docs/SCIENTIFIC_DIAGNOSTICS.md): do not interpret a catalogue inventory, tracer count or fitted mass distribution as a direct count of all living stars. See test-galactic-density-profiles.mjs and test-galactic-model-diagnostics.mjs.
- [Monte Carlo](docs/MONTE_CARLO_METHOD.md) and [distance geometry](docs/DISTANCE_MODEL_METHOD.md): intervals depend on input distributions, sampling basis and correlations. Changing the assumed geometry can dominate the inferred separation. The two illustrative time diagrams use separate assumptions and do not multiply the result.

## 3. Workspace and reproduction

Research view is the default. Basic view retains selected modules. Expand the model warnings under the equation to inspect overlaps, and expand the running product in the layer breakdown to trace individual factors. History compares the two latest saved medians only for a common population and galaxy with a positive baseline. It is not a controlled causal comparison.

Use **Export JSON**, then **Import JSON** and **Calculate**. The importer accepts workspace version 1 inside the full JSON export, not older snapshots or raw sample files. A completed random run is replayed with its recorded seed set to fixed. The importer validates form values and restores inputs, not stored results or HTML. Use the same code and source data for exact reproducibility. The raw sample export remains separate. Derived LaTeX terms do not inherit inactive input bounds.

Run from the repository root with installed development dependencies:

1. `npm run test:all` — static checks, model regressions and source consistency.
2. `npm run test:deep` — extended state transitions.
3. `npm run test:absolute` — independent DOM simulation and integration checks.
4. `npm run test:browser` — actual Chromium-family browser, including small viewports and an offline run.

To check standalone build determinism, generate an HTML file outside the source tree with `node tools/generate-standalone-html.mjs --out ../local-check.html`, then run `node tools/test-canonical-sync.mjs --canonical ../local-check.html`. This is a local rebuild check, not comparison with an independently archived publication.
