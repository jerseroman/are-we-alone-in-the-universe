### 7.4 Which file is needed?

| Control | Contents and intended use |
|---|---|
| **Export JSON** | Full calculator snapshot: inputs, selected filters, module settings, galaxy and signal choices, sampling metadata and numerical summaries. Keep this for replay. |
| **Export calibration CSV** | One row per base card, including inactive cards. Compare values, bounds, sources and roles. A stored input need not be an effective multiplier. Use the full snapshot to inspect replacements or replay a run. |
| **Import JSON** | Validates a supported full snapshot and restores input settings. It does not adopt saved scientific results as a new calculation. Choose Calculate afterwards. New snapshots include the selected interpretation basis and normalization sensitivity settings. Replaying a different software version may give different samples. |
| **Export Monte Carlo data** | Numerical draws and summary data for independent quantiles, plots or threshold calculations. This is not a settings file. |
| **Export Monte Carlo package** | ZIP containing the sample JSON, chart files and a readme with run metadata. Keep it alongside the full snapshot. |
| **Chart downloads** | PNG, SVG or PDF figures. A picture preserves the displayed distribution, not the controls needed to generate it. |
| **LaTeX** | Compact table for a manuscript. Check the effective sampling limits and include separate spatial and SETI assumptions in the caption or text. |
| **BibTeX** | A starting bibliography for the model. Read the underlying studies and cite the ones relevant to the specific run. |

New snapshots contain a version 2 `workspace` object. Compatible version 1 snapshots are also accepted. Controls added after the original format use startup defaults, not the values of a previous experiment. Older version 2 files without a replicate check start with that check off. When a legacy file has Galaxy X enabled but does not record whether its GHZ fraction was edited, the importer preserves the saved fraction on a later switch back to Simple. New files record this choice as `galaxyGhzFractionTouched`.

The importer restores inputs; it does not emulate an earlier computation engine. The same field checks run before download and on import. The importer checks required fields, supported options and numerical limits, rejects files over 8,000,000 bytes and will not replace controls during an active calculation. An older JSON file containing results but no compatible workspace is not an importable run. Save the current configuration before loading a different one. To reproduce a previously random run, check the recorded numeric seed and explicitly use Fixed mode. A shared headline, a social link or a chart is not a complete research record.

An empty field is not a measured zero. A missing active multiplier blocks the population calculation. Empty inactive fields and unfinished signal inputs can be retained as `workspace.draftFields`. An invalid signal input blocks the signal estimate, not the population. Correct unfinished inputs before using the corresponding controls. Loading a named preset resets its research sampling options. Switching the rocky/HZ overlay changes only the two overlay inputs, preserving independent stellar calibrations and edits.

For occurrence, inspect `astronomy_prior_model.active_occurrence_terms`. The startup stellar equation has an empty list and a null active occurrence proxy. The saved base settings would give 0.084 if the three occurrence cards were enabled, but `configured_base_occurrence_proxy` is not a multiplier in that stellar calculation. The active proxy requires all three terms and uses the replacement rocky probability when Radius Valley is active.

**Cancel simulation** (or Escape) stops the interactive Monte Carlo calculation without saving a partial distribution as a completed run. **Reset All** asks for confirmation, then restores the startup configuration and removes imported or shared settings from the active page. It does not erase the saved calculation history. Export the current settings first if you need them.

### 7.5 Independent checks and source identification

The six baseline records use a manual count of selected stars. The default `universeDenominator` is an assumed parent population of 200 billion stars, so `medianYield` is the median Galactic result divided by that fixed total. The full JSON stores the active reference in `universe_scaling.denominator` and the editable settings in `workspace.controls`. Restoring a previous Auto configuration with manual GHZ input now applies its saved parent population instead of withholding the comparison. The Galactic summaries do not depend on this choice.

The companion script `paper/methods-2222/examples.mjs` opens the local calculator with outgoing HTTP requests blocked. It selects the cards or loads the preset, sets the seed, invokes the same Calculate control and records the browser's results. It checks the number of draws, the seed, the effective product, the order of the quantiles, browser exceptions and the concavity bound for applicable signal mixtures. The first two absolute products also have independent expected values. After recording each full preset the script turns on Planetary Bioelement Accessibility, records the warning and deterministic product, then turns it off and checks that the original count returns. The output `examples.json` contains six reference summaries, four matched comparisons in `bioelementChecks`, SHA-256 fingerprints of the listed calculator files and the numerical supplement described below. The accompanying module `experiment.mjs` runs the repeated designs and evaluates the analytical control. **This companion dataset is not a workspace export** and should not be passed to Import JSON.

To repeat the checks from a matching source tree, use the project's Node.js development environment, install the locked dependencies and provide a compatible browser for the repository's test harness. Keep a copy of the supplied example file before regenerating it.

```text
npm ci
node paper/methods-2222/examples.mjs
npm run test:all
npm run test:browser
```

The first calculation command regenerates the data behind this edition. The remaining commands are broader project checks, not prerequisites for reading the paper. Additional project targets include `test:deep` and `test:absolute`. A matching version number alone does not identify a revision. Compare the source fingerprints, active terms, effective bounds, seed, draw count and distribution before diagnosing a numerical discrepancy. Small last-digit differences can arise between numerical environments.

Useful checks without any browser automation include the following:

- Multiply the six active inputs in the rocky HZ example by hand. Removing the positive star scale should change 50,400,000 to 0.00504 per starting star and suppress absolute distances.
- At fixed settings halve one independent non-replaced fraction away from a boundary. The deterministic product should halve. This need not hold for a coupled or replacement term.
- Set one active multiplier to zero. A zero expectation is not a meaningful finite nearest distance. If instead the population remains positive and f_tx becomes zero, the planetary count stays unchanged while the signal expectation vanishes.
- At fixed population and lifetime, expanding H cannot lower the covered fraction. Increasing H beyond the far edge gives no further increase in the internal model.
- Repeat with a different seed and more draws. A stable median with a moving upper endpoint is evidence about numerical precision, not evidence that the underlying priors are right.
