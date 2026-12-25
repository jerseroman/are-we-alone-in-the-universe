# Earth-like Planet Calculator v2.22

[Open the calculator](https://jerseroman.github.io/are-we-alone-in-the-universe/) | [Read the paper](https://jerseroman.github.io/are-we-alone-in-the-universe/paper/methods-222/Paper-v2.22.html) | [Audit record](https://github.com/jerseroman/are-we-alone-in-the-universe/blob/v2.22/docs/VERIFICATION_v2.22.md)

This release brings the changes since v2.18 into the public calculator. It includes the intermediate v2.20, v2.21 and v2.21.1 revisions. Recalculate saved scenarios before comparing them with older results.

## What changed since v2.18

- The initial selection estimates eligible host stars. Result labels follow the active model. One calculation runs the deterministic estimate, Monte Carlo simulation and applicable spatial diagnostics.
- Planet occurrence is factorized. The old direct occurrence option has been removed. Overlap warnings identify related filters and conditional alternatives.
- The Galactic annulus can be adjusted on a face-on illustration. Gaia/AllWISE, 2MASS and APOGEE offer distinct radial shape models. VVV/VVVX provides context, not a normalization. Catalogue source counts are not added together.
- The primary spatial reference is three-dimensional. Projected estimates remain available. The model separates a nearby object from a signal arriving within a specified horizon.
- Sampling diagnostics, repeatable seeds, optional replicated sensitivity estimates, explicit denominators and JSON replay make scenario comparisons easier to reproduce.
- The English interface uses consistent digit grouping and more informative reciprocal labels. Historical time comparisons were revised.

## Adaptive research workspace

Wide windows start with four, five or six filter columns, depending on the available width. The equation and Calculate stay above the workspace. Section navigation, the selected population, missing filters, overlap warnings and assumption notes appear alongside the cards. The same controls return to the centered layout on smaller screens. The Standard and Wide choice is saved locally when storage is available.

Fullscreen requires an explicit click and browser support. It is not stored. Press Esc or choose Exit fullscreen to return. Basic and Research views are independent of width.

Deterministic and Monte Carlo estimates can be compared side by side, with the interval and spatial interpretation below. The charts share a row in Wide. Layout changes do not trigger a new run or change the scientific inputs, sampling, distance models or workspace schema.

The [methods paper](https://jerseroman.github.io/are-we-alone-in-the-universe/paper/methods-222/Paper-v2.22.html) describes assumptions, equations, six reference scenarios and a replicated numerical experiment. The paper is a methods manuscript, not a peer-reviewed validation.

## Universe scale

The comparison now appears by default for a complete model with a manual GHZ count. The assumed parent population starts at 200 billion stars and is editable in the result card or Galaxy without resampling. Radial models always use the full disk for absolute counts, including the matching disk total for each draw when it varies. Per-star results are not divided twice. The comparison is illustrative and does not change the Galactic results.

## Verification

The [version-specific report](https://github.com/jerseroman/are-we-alone-in-the-universe/blob/v2.22/docs/VERIFICATION_v2.22.md) lists the checks performed, instructions for repeating them and limits on interpretation. The older 24-hour and 72-hour campaigns are historical, not repeated tests of this release. Outputs are conditional model estimates, not detections.
