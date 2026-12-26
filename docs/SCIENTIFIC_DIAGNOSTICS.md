# Scientific diagnostics and readiness

_Calculator v2.22.2. These diagnostics do not alter the live model._

## Purpose and limits

The `Model comparison & scientific limits` disclosure under the observational
source tabs separates spatial-model choice, heuristic radial weighting, and a
user-defined normalization sensitivity from the main deterministic and Monte
Carlo results. The main result also links to this disclosure.

The calculator is an exploratory conditional model. Passing implementation tests
does not establish an observational calibration of the total number of living
stars, habitable planets, life-bearing worlds, or technological sources.

## Population and common normalization

All three comparison rows use the same assumed number `N_total` on the same
modelled disk support `3 <= R <= 20 kpc`, with the same annulus `[a,b]` and radial
weights. Neither the reference exponential disk with its different support nor
an unsupported VVV whole-disk model is silently included in this comparison.

The source profiles are not interchangeable censuses of all living stars:

- Gaia DR3 / AllWISE: a selection-corrected red-clump tracer shape. The fitted
  34% and 66% weights are red-clump mass shares beyond 3 kpc. The transfer
  to all modelled living disk stars is an assumption. The normalization includes
  the explicitly extrapolated region beyond the strongest tracer coverage.
- 2MASS: a magnitude-limited, high-latitude star-count fit, with weakly constrained
  radial scale lengths and degenerate parameters.
- APOGEE: the 186 retained fit rows represent 199,261 of the 203,197 red giant
  branch stars in the source sample. The imported initial
  population-mass shape requires an assumed spatially constant conversion before
  it can represent the number shape of living stars.

See the exact pinned source versions, parameters, licences and transfer
assumptions in [DISTANCE_MODEL_METHOD.md](DISTANCE_MODEL_METHOD.md) and the
bundled source descriptors. Relevant primary studies are
[Khanna et al. (2025), arXiv 2410.22036v2](https://arxiv.org/abs/2410.22036v2),
[Chang, Ko & Peng (2011), ApJ 740, 34](https://doi.org/10.1088/0004-637X/740/1/34),
and [Imig et al. (2025), ApJ 990, 203](https://doi.org/10.3847/1538-4357/adf723).

## Four counterfactual weight integrations

For one fixed surface-density shape `q(R)`, define

`D = integral_3^20 2*pi*R*q(R) dR`.

The four counts are

`N0  = (N_total / D) * integral_a^b 2*pi*R*q(R) dR`,

`Nm  = (N_total / D) * integral_a^b 2*pi*R*q(R)*w_met(R) dR`,

`Ns  = (N_total / D) * integral_a^b 2*pi*R*q(R)*w_SN(R) dR`,

`Nms = (N_total / D) * integral_a^b 2*pi*R*q(R)*w_met(R)*w_SN(R) dR`.

The ratios are dimensionless; all outputs have units of modelled stars.
Both weights are heuristic functions defined by this calculator, not measured
survival probabilities. The code integrates each case on the same clipped rings
using the existing five-point Gauss-Legendre quadrature and the same disk masses.

For weights in `[0,1]`, `0 <= Nms <= min(Nm,Ns) <= N0 <= N_total`.
If `N0 > 0`, the three retention fractions are `Nm/N0`, `Ns/N0`, and `Nms/N0`.
If `N0 = 0`, these ratios are `null`. A zero-width annulus is invalid and
produces no comparison. Generally `Nms/N0 != (Nm/N0)*(Ns/N0)`: both functions
depend on the same radius. Individual reductions must not be added as a causal
partition of the total reduction. When a profile supplies the radial count,
the equation uses the unrounded weighted expectation `Nms`, not a rounded number of stars.

The minimum and maximum across the three profile rows describe only these
alternative spatial-shape assumptions. They are not observational confidence
limits, posterior quantiles, a model-averaged estimate, or a range proven to
contain the true star count. The displayed ratio is null if its denominator is
zero. Outside the common support, no clipped or partial comparison is returned.

## Optional normalization sensitivity

Both scenario bounds start blank: no default uncertainty is invented. A valid
user range must satisfy `0 <= N_low <= N_total <= N_high`, with finite values
and a positive central total. At fixed geometry, shape and weights, each profile
count is linear in the assumed normalization:

`N_weighted,low = (Nms / N_total) * N_low`,

`N_weighted,high = (Nms / N_total) * N_high`.

These are unrounded hypothetical star-count endpoints, not extra Monte Carlo
draws. No probability is assigned to the interval. Invalid or incomplete ranges
clear only the hypothetical results; the live calculation is not blocked,
modified or made stale. Zero is allowed as the lower endpoint. Distances and
detection probabilities are not linearly scaled from these counts.

## Uncertainty budget and provenance

The budget describes the **current configuration**, not a retrospective claim
about an older run. It distinguishes sampled control assumptions from fixed
controls, manual `N_GHZ` sampling from radial normalization, and input-value
correlation assumptions from physical event dependencies. Planned sampled IDs
are retained as provenance but are not labelled as independent effective output
contributions: advanced modules can replace or neutralize base draws.

The diagnostic range above never changes the Monte Carlo sample. With a radial
count active, separate sampling controls can vary the disk total for any supported
profile and the scale length for the reference exponential disk only. Both inputs
are fixed by default. Even when the scale length varies in the count integral,
the distance and signal calculations use the central density shape.

The simulation does not propagate profile-fit covariance, tracer-to-population
conversion uncertainty, changes in the annulus boundaries or environmental
weights, or structural differences among profiles. Warnings about overlapping
filters do not by themselves calibrate a joint probability.

JSON exports include the current report at
`resolved_model_state.modelDiagnostics` and `galactic_model_diagnostics`, including
the assumptions, common support, unrounded counterfactual counts, supplied
normalization bounds and uncertainty scope. A run-time resolved-state snapshot
retains its run-time diagnostic configuration; a live export can contain a later
non-mutating what-if range, explicitly separate from the saved MC run.

## Verification and work still required

`tools/test-galactic-model-diagnostics.mjs` checks the four counts against an
independent fine Simpson integration for all three source shapes over default,
full-support and narrow annuli. It checks linearity, non-negativity, the count
inequalities, invalid inputs, cache freshness, and absence of state mutation.
`tools/test-browser-galactic-diagnostics.mjs` checks actual DOM values and JSON,
responsive layouts, preservation of completed results and fixed-seed sequences,
focus, and hypothetical-range validation.

Still required before claiming a calibrated Galactic population prediction:

1. Define a matched target population: living stars versus systems, mass/age
   selection, vertical domain, disk/bulge/halo inclusion.
2. Calibrate the tracer/mass-to-number transfer and absolute normalization, with
   an explicit selection function and stellar-evolution/IMF assumptions.
3. Propagate joint fit samples or justified covariance information; do not treat
   published marginal errors as an independent joint posterior.
4. Calibrate or replace the heuristic radial weights and the best-supported
   filter-dependence models.
5. Compare with independent observations under matched selection, separately
   from numerical reconstruction and regression tests.
