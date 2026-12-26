# Earth-like Planet Calculator v2.22.2

[Open the calculator](https://jerseroman.github.io/are-we-alone-in-the-universe/) | [Read the paper](https://jerseroman.github.io/are-we-alone-in-the-universe/paper/methods-2222/Paper-v2.22.2.html) | [Verification record](https://github.com/jerseroman/are-we-alone-in-the-universe/blob/v2.22.2/docs/VERIFICATION_v2.22.2.md)

## What changed since v2.22

The starting three filters still estimate eligible host stars. The four full presets now leave **Planetary Bioelement Accessibility** off. This optional condition concerns the availability of elements at a planetary surface under Earth-like chemistry, not a universal requirement for life.

For the full Kepler/Gaia preset the deterministic estimate is 235,758.6 before this filter and 35,363.79 with the stored fraction of 0.15. These are regression values for two different assumptions, not counts of observed worlds. To compare with the earlier preset, explicitly select the card. Saved explicit selections take precedence. Recalculate from inputs and use the original release for exact replay of older simulations.

## Interpreting a scenario

- Optional filters identify potential partners. The equation marks active overlaps in red. Use the arrows to trace one pair at a time, then open **Review & sources** for the evidence and available comparisons. Only a confirmed model change affects the calculation. No empirical percentage is inferred from a warning.
- The result distinguishes physical, surface-water, bioelement and biological conditions, the deterministic product and the Monte Carlo median. Galaxy controls and signal diagnostics identify the effective population, geometry and reach.
- Universe Scale shows large numbers in scientific and expanded notation with the same rounding. The span combining yield percentiles with stellar-count endpoints is not a joint confidence interval.
- The filter cards, Galaxy selector and interpretation panels use a more compact layout. The interface and exports use consistent English separators.

## Calculation and reproducibility

- Sampling respects edited bounds and fixed values. Very small positive inputs are handled on their own scale. The mode uses output units, not chart coordinates. Repeated Sobol designs flag unstable rankings.
- Changes to population inputs invalidate stale results. JSON snapshots preserve the effective stellar source and restore the interpretation and normalization controls. Large chart exports and missing values in publication tables have additional checks.
- The [methods manuscript and numerical supplement](https://github.com/jerseroman/are-we-alone-in-the-universe/tree/v2.22.2/paper/methods-2222) include six reference scenarios, four matched bioelement comparisons and 32 repeated simulations. The verification record distinguishes release tests from earlier development audits. These are software checks, not empirical validation of the model assumptions.
