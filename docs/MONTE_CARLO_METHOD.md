# Monte Carlo Method

_This document describes the working tree, including numerical corrections after the v2.18 baseline. Exact seeded values can differ between revisions._

This calculator uses Monte Carlo sampling to explore how uncertainty in the input parameters propagates through the multiplicative habitability chain. The Monte Carlo output is an uncertainty diagnostic for the current model settings, not an observational census and not a prediction of confirmed life.

## Sampling Mode

The default simulation engine is standard Monte Carlo. Active parameters with usable intervals vary across draws; the model recomputes the selected count or per-star yield each time. Clean named presets default to `presetLocal`: local transformed-space bands around the preset values. `customInput` uses visible central values and min/max fields. `globalEnvelope` is an explicit exploratory diagnostic, not local preset uncertainty.

The UI limits normal interactive runs to a bounded sample count so the static browser page remains responsive. Programmatic audit calls can run the same engine through `monteCarloCalculate({ samples, seed })`.

This is uncertainty propagation through the calculator's chosen model inputs. It is not a Bayesian posterior over the true number of planets in the Galaxy, and it is not an observational confidence interval from a survey catalogue.

The optional `Model comparison & scientific limits` disclosure adds deterministic
comparisons of spatial profiles, radial weights and a user-supplied star-count
normalization range. These do **not** add distributions to the Monte Carlo run or
modify its inputs. In radial-count mode the normalization and scale are fixed
unless explicitly enabled under Research options. The total can vary for any
valid radial model; varying the scale length requires the reference exponential
disk. The prescribed positive bounds must contain the central value. A disk-wide
yield uses each draw's total, not the central total. Geometry, fitted density
coefficients and population-transfer assumptions remain fixed.
The comparison span is not a sampled interval. See
[SCIENTIFIC_DIAGNOSTICS.md](SCIENTIFIC_DIAGNOSTICS.md) for formulas, provenance and
the distinction between current-configuration diagnostics and saved run metadata.

The implementation follows the same broad uncertainty-propagation framing used by JCGM 101:2008 for propagating distributions through a model by Monte Carlo sampling. In this calculator the input distributions are user/model assumptions rather than fully measured input quantities.

## Distribution Assumptions

The calculator supports three distribution modes:

- `lognormal`: adaptive mode. Probability-like parameters use a bounded logit-normal transform, while positive count-like parameters use a bounded log-normal transform.
- `normal`: standard Monte Carlo, LHS and Sobol use the same truncated normal quantile. The center is expressed relative to the interval and the pre-truncation standard deviation is half the interval width times the uncertainty fraction. There is no absolute spread floor or fallback point mass at the center.
- `uniform`: uniform over the visible interval in custom/global mode. Local bands use a symmetric interval around the central value in logit or log space when available, otherwise in linear space.

For positive count-like parameters in adaptive log-normal mode, the implementation uses a small spread floor equal to 10% of the central value when the configured interval would otherwise imply a narrower standard deviation. Bounded normal mode does not apply that 10% central-value floor; it uses the configured interval spread directly. Therefore switching between `lognormal` and `normal` changes both distribution shape and, for very narrow positive intervals, the effective spread. This is a model-internal uncertainty setting, not an empirical confidence interval.

Adaptive log-normal and logit-normal sampling targets the configured **interior** value as the median after truncation. On the transformed scale the normal location is adjusted until the mass between the lower bound and the target equals the mass between the target and the upper bound. This is a property of each input distribution before optional heuristic shifts, not a guarantee about the median of a product or any finite sample.

For intervals lying at least three standard deviations to one side of the fitted location, the calculation uses ratios of normal survival probabilities instead of subtracting nearly equal CDFs. With standard normal survival `Q`, density `phi`, Mills ratio `M = Q/phi`, nearer boundary `z` and inward offset `t` in standard deviations, the log ratio is `-t(z+t/2) + log[M(z+t)/M(z)]`. The opposite tail uses reflection. See [NIST DLMF §7.9](https://dlmf.nist.gov/7.9#E1) for the continued fraction underlying the Mills ratio. Tests compare the resulting quantiles to direct numerical integration of the relative density.

An **exact endpoint** cannot be the median of a continuous distribution with positive density across a nonzero interval. For such an input the adaptive sampler uses the endpoint as the pre-truncation location; the median moves inward. The running-mean panel identifies these inputs. Only exact 0 and 1 with nonzero width are moved inward for the transform, normally by 1e-9, reduced to half the distance to the center (or the opposite bound for a boundary center) when closer, subject to machine precision. Interior values use log(p) − log1p(−p) without clipping; a zero-width interval remains fixed, including exact zero. A non-positive center on the positive log scale is not log-transformed and remains zero.

All modes respect the configured ranges. Probability-like values are constrained to valid probability ranges. Positive count-like values are constrained to non-negative values. If a parameter that is sampled from its visible min/max interval has inconsistent bounds — minimum greater than maximum, or a central value outside `[min, max]` — Monte Carlo is blocked and a configuration warning is shown until the bounds are corrected; the bounds are not silently expanded or swapped, and no Monte Carlo result is produced or exported for that state.

## Preset and Modified-Preset State

Unedited named presets carry an explicit scenario state. Their default Monte Carlo basis is `presetLocal`, meaning q50/median is expected to remain close to the deterministic preset result because each sampled parameter distribution is centered on the selected preset central value.

When a preset is modified, both auto mode and an explicit `presetLocal` request resolve to `modifiedPresetLocal` if the origin is known: edited fields use their visible bounds, while unaffected preset fields keep local bands. Without a usable origin the fallback is `customInput`. The run records the effective basis separately from the request.

Inputs without a preset reference, including all eleven sampled advanced factors, use the displayed bounds in Auto. They are never assigned an implicit preset band. The ordinary and programmatic MC paths and Sobol check these same bounds. Equal endpoints matching the center specify a fixed input.

The Tornado display ranks the sampled controls (including any heuristic shifts), not derived terms such as a conditional mixture. It uses Pearson correlations of base-10 logarithms and omits constant or non-positive series. The reported mode is an approximate histogram statistic on the original linear scale of N regardless of display axis. For n draws it uses max(20, 3 × ceil(1 + log₂(n))) equal-width bins across the sample range and the center of the first most-populated bin. A constant sample has a single bin containing 100% of the mass, and its mode is exactly that constant. A log-axis histogram may peak elsewhere.

## Uncertainty Profiles

The UI provides four sampling profiles:

- `Conservative/narrow`: 25% spread, adaptive log/logit-normal distribution, standard Monte Carlo, independent factors.
- `Balanced/default`: 50% spread, adaptive log/logit-normal distribution, standard Monte Carlo, independent factors.
- `Broad exploratory`: 75% spread, adaptive log/logit-normal distribution, Latin Hypercube sampling, independent factors, and `globalEnvelope` basis.
- `Stress-test extremes`: 100% spread, uniform interval sampling, Latin Hypercube sampling, `globalEnvelope` basis, and the endpoint comparison enabled.

**Two endpoint scenarios — not bounds.** These are two model evaluations, all lower and all upper inputs. The direction is retained even for decreasing conditional mixtures. Values between the endpoints can give larger or smaller outputs, notably for a varying disk scale length. The legacy JSON fields `low` and `high` sort just these two results; `allLower` and `allUpper` identify each scenario. Never use these as uncertainty limits.

**Four-seed precision check (optional).** With the built-in generator, design j uses (seed + j × 2654435769) modulo 2³² for j = 0, 1, 2, 3. Each design starts afresh, including its LHS stratification if applicable. The sample SD of each statistic across the four completed runs (divisor 3) estimates numerical scatter for a single run. It is noisy and does not measure scientific uncertainty. The main result and sensitivity records use design 0 only. Exports retain the individual seeds and estimates under convergence diagnostics. A custom random generator or an incomplete design makes the comparison unavailable.

Replaced cards do not draw from their input distributions. The LHS engine still reserves the same per-ID columns for replay. Editing the interval on a replaced input cannot shift another active draw.

These profiles change only the uncertainty propagation settings. They do not change the deterministic central-value calculation.

## Latin Hypercube Sampling

When the `lhs` engine is selected, the sampler builds a Latin Hypercube sequence for each samplable parameter. Each sequence divides the unit interval into equal strata, draws one point inside each stratum, then shuffles the sequence. The parameter sampler maps those quantiles through the selected distribution.

LHS is intended to cover the uncertainty interval more evenly than ordinary independent random draws at the same sample count. It does not make the scientific assumptions more certain; it only changes how the uncertainty space is explored.

## Correlation Behavior

The default correlation mode is independent factors. This avoids adding an artificial covariance structure that has not been measured.

The optional heuristic scaffold adjusts:

- `f_magnetosphere` based on deviations in `f_size`
- `f_tilt` based on deviations in `f_lunar_stability`

The heuristic adds 0.1 times the size deviation or 0.2 times the lunar deviation from the respective centers, then clips the result to the target’s effective interval. Clipping can put mass on the endpoints. Fixed targets, disabled drivers and replaced terms are not shifted. This is a scenario assumption, not a measured covariance matrix.

## Host and spin selection

For each G/K/M channel, let `h_i` be the host fraction times its bounded host-selection weight. With the spin module active, the M tidal-lock penalty is omitted at the host stage. Each spin survival probability `s_i` includes the optional lunar boost and is capped at one before combining channels. The host term is `H = sum(h_i)`; conditional spin survival is `sum(h_i s_i)/H` for positive H. Thus the product is the sum of surviving contributions, not a product of two independently averaged fractions. With no surviving hosts the contribution is zero. Without host channels only the G spin setting is used.

## Rare events, sensitivity and stability

The adaptive Complex Life distribution defaults to logit-normal for replay.
The optional split-log alternative assigns equal mass below and above an
interior central value m. Conditional on the chosen bound b, draw Z from a
standard normal truncated to [0, 2/u], where u is the uncertainty fraction.
Use log(x) = log(m) + (log(b) − log(m)) u Z / 2. A nondegenerate interval
requires a positive lower bound. Endpoint locations use only the available
side. This is a scenario distribution, not an observational calibration.

The separate Sobol diagnostic uses independent base pairs and the effective input distributions, excluding inactive, replaced and fixed controls. It does not rank heuristic-correlated runs, fewer than two varying inputs or outputs without a resolvable positive variance. For each input, hold A fixed except for replacing that input by its B counterpart. With model responses A, B and C for the hybrid and pooled sample variance V, the first-order estimate is `mean[(B − pooled mean)(C − A)] / V` and total effect is `mean[(C − A)^2] / (2V)`. See [Saltelli et al. (2010), Computer Physics Communications](https://doi.org/10.1016/j.cpc.2009.09.018). Finite-sample estimates can lie outside [0,1]. Negative first-order estimates are displayed numerically, not as negative bar widths.

The approximate Monte Carlo standard errors use a first-order ratio expansion across independent base pairs. For numerator contributions U, paired variance contributions W (mean W = V), estimate I and n pairs, use `sqrt(sum[(U − I W)^2] / [n(n−1)]) / V`. This is a simulation-noise diagnostic, not an observational interval or a significance test of the ranking. It can be unreliable with rare influential draws.

Extended Sobol uses 3–8 independently seeded designs with 1,000 pairs each.
It reports the mean signed estimates and approximate 95% Student intervals
using the between-design standard deviation divided by the square root of
the number of designs. The first design alone also gets a paired-row bootstrap
(50–500 draws) with recomputed centering and pooled variance. These percentile
intervals describe a single design, not the replicated mean.

The stability check requires at least three final consecutive checkpoints within
±2% of the respective final mean, median, q2.5, q97.5 and, where a Poisson count
applies, the mean of 1 − exp(−N) over draws. A final zero requires equality.
Current-run JSON exports include the checkpoint history, empirical input summaries,
sampling options and available sensitivity diagnostics. Check independent seeds
and sample sizes before interpreting small differences.

## Seeded Versus Unseeded Mode

Random mode generates a fresh seed for the run. Fixed mode uses the specified seed. Reproduction requires the same code revision, controls, active terms, random seed and sampling settings.

Audit/test/export usage can provide a seed:

```js
monteCarloCalculate({ samples: 2000, seed: 12345 })
```

With the same seed and settings, the calculator uses a deterministic PRNG and reproduces the same sample sequence exactly. Different seeds should produce different sample sequences.

## Why Exploratory Values Differ

Exact Monte Carlo values differ in exploratory mode because random sampling changes the sampled parameter combinations. The deterministic estimate is a single central-value calculation; the Monte Carlo q50 median, arithmetic mean, and q2.5-q97.5 interval are separate summaries of sampled uncertainty around that central state.

Different engines, distributions, correlation modes, bounds, and optional advanced modules can all change the output. This is expected behavior.

## 2.5% and 97.5% Sampled Model Intervals

The displayed 95% sampled model interval is the empirical interval from the sorted Monte Carlo sample:

- `q2.5` is the 2.5th percentile of simulated outcomes.
- `q97.5` is the 97.5th percentile of simulated outcomes.

This interval describes the spread of outcomes under the selected model assumptions and configured parameter ranges. It is not a formal confidence interval from observational survey data, and it is not a probability statement that the true galaxy contains a value inside that interval.

## Exceedance Probability Curve

_In v2.22: the chart draws the empirical step function described here instead of a smoothed line through 60 thresholds._

The second Monte Carlo chart shows, for each threshold `t`, the share of samples whose output is at least `t`:

`P_hat(N >= t) = #{ i : N_i >= t } / n`

where `n` counts every finite, non-negative sample, including exact zeros.

**Empirical sample property.** `P_hat` is a step function of `t`. It is constant between consecutive distinct sample values and drops at each sample value `u` from `P_hat(N >= u)` to `P_hat(N > u)`. The size of the drop is the share of samples equal to `u`, so repeated values (atoms) give larger drops. The curve is monotonically non-increasing and stays within 0–100 %. This describes the sample only; it is not an estimate of an observational or "true" probability.

**Display choices.**

- The x-axis is logarithmic, so exact zeros cannot be drawn. The caption states their share, and the curve then starts below 100 %.
- The plotted range normally runs from the 0.5 % to the 99.5 % sample quantile. If the 0.5 % quantile is 0 (for example when many samples are 0), the range starts at the smallest positive sample. If the 99.5 % quantile does not exceed the lower end, it ends at the largest sample. If only one positive value occurs, one decade around it is shown, anchored at the value where a centred decade would leave the finite positive numbers. The caption names the rule used and the shares of positive samples below and above the plotted range.
- The step function is drawn with two vertices at each kept sample value, `(u, drawn level)` and `(u, P_hat(N > u))`, joined by straight segments. Consecutive values whose cumulative drop is below 0.1 percentage points are merged. As a consequence, the drawn level is never below `P_hat` and never more than 0.1 percentage points above it, every drop of at least 0.1 percentage points stays at its exact threshold, and at most about 2,000 vertices are drawn at any sample count.
- Tooltips report exact `P_hat(N >= t)` and, where it differs, `P_hat(N > t)` at the hovered threshold, rounded to 0.01 percentage points. Threshold labels keep four significant digits below 1000 and whole numbers above.
- Exports and summaries keep a 60-threshold summary of the same function (`charts.secondary.y_quantity = "P(N >= threshold)"`).

**Model assumptions.** The samples, and therefore the curve, inherit every assumption of the selected scenario, parameter ranges, distributions and correlation mode. A different uncertainty profile or basis changes the curve without any new data.

## Source Basis

- JCGM 101:2008, `Evaluation of measurement data - Supplement 1 to the Guide to the expression of uncertainty in measurement - Propagation of distributions using a Monte Carlo method`, https://www.bipm.org/documents/20126/2071204/JCGM_101_2008_E.pdf
