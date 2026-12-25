# v2.21.1 — local review build

1. English results, chart labels, diagnostics and export captions use commas to group thousands and a decimal point, independent of the computer's locale. Numeric JSON and machine-readable data remain numbers.
2. Reciprocal labels below one million round the denominator to the nearest integer: **1 in 1,493**, not 1 in 1,000. Larger denominators retain compact units.
3. The **finite 3D disk** takes precedence whenever selected. The two projections are still available for comparison. The displayed distance is an estimate based on a model and a specified population, not a measured distance to an identified star. This preference does not change the separate signal-arrival geometry. A restored workspace with both disk and radial models selected now uses the disk as its reference.
4. Historical context checks that the nearest dated entry is sufficiently close. Long light-travel times outside the timeline use approximate elapsed years and, where supported, a broad geological period.
5. The 8.2 ka climate event, Carnac, Uruk, Skara Brae and the start of Egypt's First Dynasty have revised dates and descriptions. See the [methods paper](paper/methods-222/Paper-v2.22.html) for references and uncertainty.
6. The description around 600 CE now uses the correct English possessive.
7. The narrow-screen control test waits for the relevant transition before measuring the target. Browser suites run sequentially and all are attempted; a failed suite still produces a nonzero exit status.

The occurrence model remains factorized. No population prior was changed in this patch. Run `npm run test:2211` for focused formatting and historical checks. Run `npm run test:browser` for all browser programs. The [v2.21 release notes](RELEASE_NOTES_v2.21.md) describe the earlier model changes.
