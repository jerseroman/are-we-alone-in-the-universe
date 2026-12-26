## 4. What the Monte Carlo interval measures

A user who enters a Sun-like fraction of 0.08 can ask two different questions. What does the equation give **at 0.08**? And what range of answers follows **if that fraction and other inputs are uncertain**? The deterministic result answers the first question. The Monte Carlo run answers the second, but only after we specify which inputs vary, over what ranges, and how much weight to give different parts of each range.

Write the active equation as N = g(θ), where θ is the set of inputs. Each iteration draws one θ, applies the active replacements and combinations, and evaluates g again. A draw represents a possible set of assumptions about the population. It does not represent one star, one detected planet, or an integer count from a simulated galaxy. N keeps the interpretation and units of the active equation, including a yield per star if the stellar normalization is absent.

Three kinds of uncertainty matter:

- **Input uncertainty.** We lack precise knowledge of rates, efficiencies and population sizes. Some ranges represent explicit conjectures. The Monte Carlo distribution describes the consequences of the weights assigned to those possibilities.
- **Population randomness.** Even if we knew an expected count exactly, a realized count could differ. A conditional Poisson calculation introduces this separate source of randomness where applicable.
- **Numerical uncertainty.** A finite sample estimates the distribution of g. Repeating the simulation with another seed can change the estimated quantiles even when the underlying assumptions are identical.

The calculation follows the general idea of [propagating distributions through a model (JCGM 101:2008)](https://www.bipm.org/en/doi/10.59161/jcgm101-2008). The calculator does not fit a likelihood to observations or update a prior with survey data. Its interval is neither a survey confidence interval nor a Bayesian posterior interval.

### 4.1 Choosing a profile and a sampling basis

A scenario selects central inputs. An uncertainty profile changes the sampling controls without changing those central inputs. All four profiles initially use independent factors. The user can then override individual controls.

| Profile | Spread | Distribution | Sampling engine | Basis | Endpoint comparison |
| --- | ---: | --- | --- | --- | --- |
| Conservative/narrow | 25% | Adaptive | Standard | Auto | Off |
| Balanced/default | 50% | Adaptive | Standard | Auto | Off |
| Broad exploratory | 75% | Adaptive | Latin hypercube | Global | Off |
| Stress-test extremes | 100% | Uniform | Latin hypercube | Global | On |

The **basis** determines the effective lower and upper limits for each input. A visible literature range and a local interval around a scenario can differ substantially.

- **Auto** uses local bands for an unchanged, recognized baseline. If the calculator can trace an edited scenario to its baseline, it can mix local and visible ranges. Without a usable baseline it falls back to the custom inputs.
- **Baseline-local uncertainty** requests local bands. In a modified baseline, an edited central value or edited limits can cause that input to use its visible range while untouched inputs retain their local bands. Enabling modules or changing the galaxy settings can also change the classification of a run.
- **Custom input uncertainty** uses the declared input ranges. **Global exploratory envelope** also samples the visible ranges, with the intent of exploring the wider assumptions. These two choices can produce identical limits. The global option does not retrieve another dataset or automatically widen a range that the user has narrowed.

For a positive central value m, the local limits are m/k and mk. For a fraction p strictly between zero and one, first compute the odds o = p/(1 - p). Divide and multiply o by k, then convert each result x back to a fraction x/(1 + x). This gives equal distances on a log-odds scale and keeps both limits inside the physical domain.

| Locally sampled input | Width factor k |
| --- | ---: |
| Planets per star, old-enough fraction | 1.35 |
| Manual star count, complex-life fraction, wildcard | 3 |
| Other mapped fractions, including the Sun-like fraction | 2 |

For example, p = 0.08 gives odds of 2/23. With k = 2, the limits are 1/24 and 4/27, or approximately 0.0417 and 0.1481. The visible range 0.07-0.20 answers a different question. Neither interval follows mathematically from the central value alone: k is a modelling choice. A local fraction at exactly zero or one, or a zero scale with multiplicative limits, stays fixed.

### 4.2 Which inputs actually vary?

The sampler follows the equation. It skips inactive factors and avoids varying a base input that a module has replaced. A control without sampling limits or with zero interval width contributes a fixed value. For a visible interval used in sampling, the lower limit must not exceed the upper limit and the central value must lie between them. A missing endpoint, reversed limits or a center outside the active limits blocks both Monte Carlo and Sobol sampling even when a central calculation is possible. Advanced inputs without baseline references use their displayed intervals even in Auto mode.

Depending on the modules, bounded inputs may include atmospheric retention, volatile delivery and water retention, tectonics, radiogenic heating, climate stability, XUV and UV conditions, binary and radiation survival, and the rocky fraction from the radius-valley option. A derived term can change even if its own coefficients are fixed: for instance, a joint spin and obliquity term can respond to a sampled lunar fraction.

A manually specified star count can vary. A count derived from Galactic geometry or density is fixed by default. With a radial model, the optional disk-total control varies the normalization (stars). For the reference exponential disk only, a second control varies the scale length (kpc). Each uses explicit positive scenario limits containing its central value. A fitted profile cannot use an exponential scale perturbation. Each draw uses its own normalization and radial weight integral; a disk-wide per-star yield divides by the same draw’s disk total, so a change of normalization alone cancels in that ratio.

These are independent scenario choices, not a fit to a joint sampling distribution. The radial boundaries, fit coefficients, survey selection and transfer from tracer populations remain conditional assumptions. Changing the scale length can affect the count non-monotonically; a pair of extreme input corners need not bound it. Distance geometry is not re-sampled at each draw. Compare alternative geometry and survey assumptions as separate scenarios.

### 4.3 How a number is drawn inside a range

Let l, m and h denote the effective lower limit, central value and upper limit, respectively. Let u be the uncertainty percentage divided by 100, constrained to 0.01-1. A setting of 50% does **not** mean that each parameter lies within ±50% of m or that the interval has 50% coverage.

**Adaptive log-normal / logit-normal.** For a positive quantity the calculation works in z = ln(x). For m > 0 it builds a scale d in the units of x and then converts it to a dimensionless normal spread σ:

```text
d = max[u(h - l)/2, 0.10m]
σ = √ln[1 + (d/m)²]
```

The 10% floor affects the spread before bounding; it cannot force samples outside a narrow interval. For a zero lower limit, the logarithm uses the smallest representable positive floating-point number. Positive limits are logged directly, without an absolute floor. The spread is computed from log(d/m) to avoid squaring extreme dimensional values. A nonpositive central scale returns zero in this branch.

For a fraction the default transformation is z = logit(x) = ln[x/(1 - x)]. For 0 < x < 1 this is evaluated as ln(x) - log1p(-x), without a floor on interior values. An exact endpoint 0 or 1 is moved inward by at most 10^(-9) and at most half the distance to the center (or the other bound for a boundary center), subject to floating-point resolution. The sampler sets σ to the larger of 10^(-6) and u times half the transformed width.

Truncation removes probability from the tails. Simply placing a normal distribution at the transformed central value would generally shift its median if the limits were asymmetric. Instead, for an interior target c and transformed limits a and b, the calculator adjusts the normal location μ until the retained mass on either side of c is equal. With Φ the standard normal cumulative distribution function, the defining equation is

```text
2 Φ((c - μ)/σ) = Φ((a - μ)/σ) + Φ((b - μ)/σ).
```

The sampler draws a quantile of this bounded distribution and transforms it back with the exponential or inverse logit. Tail calculations use symmetry and survival probabilities to reduce loss of precision. If the target sits at an endpoint of a nonzero interval, a continuous distribution on that interval cannot have the requested endpoint as its median. The endpoint then sets the location before truncation, and the sampled median can move inward. Even exact median matching for every input would not in general fix the median of the final product.

**Optional split-log distribution for Complex Life.** For the adaptive sampler only, one may replace the default logit law for this fraction with a different scenario prior. This is useful when the positive interval spans many decades: the default logit spread can depend strongly on how close the upper limit is to one. The alternative requires 0 < l ≤ m ≤ h ≤ 1 for a varying input. If l < m < h, choose b = l or h with equal probability. Draw Z from the positive half of a standard normal truncated at 2/u, and set

```text
ln(x) = ln(m) + [ln(b) - ln(m)] (u/2) Z.
```

Here u is the uncertainty fraction. The two sides have different logarithmic widths but the same probability, placing the median at m. For m = l or h only the nonempty side is used; equal limits stay fixed. For example, with l = 10^(-9), m = 10^(-6), h = 1 and u = 0.5, the split-log 97.5th percentile is about 8.7 × 10^(-4). This is a property of the chosen distribution, not a measured frequency. Repeating the run with both laws tests dependence on this modelling choice.

**Bounded normal.** On the original scale, the location is m and the spread before truncation is u(h - l)/2. For h > l, map the limits to 0 and 1, use center (m - l)/(h - l) and standard deviation u/2, and invert the normal distribution restricted to this interval. Transform each draw back to the original units. The same quantile function serves standard, Latin hypercube and Sobol sampling. No failed-draw fallback inserts a point mass at m. Asymmetric truncation can shift both the mean and median.

**Uniform.** Visible ranges receive equal weight per unit of the original scale. For a scenario-local band the sampler uses equal weight on a symmetric log or log-odds interval where possible, falling back to the original scale otherwise. The spread percentage has no effect on uniform draws. In the stress profile, the ranges and the choice of distribution determine the stress test, not the displayed 100% alone.

### 4.4 Sampling designs, dependence and replay

Standard Monte Carlo uses successive pseudorandom draws. Latin hypercube sampling divides each varying input's probability scale into M equally probable strata, where M is the requested number of iterations. For j = 0, …, M - 1 it draws one probability (j + U)/M per stratum, with U uniform on [0, 1). It shuffles the strata separately for each input before combining them into rows. This spreads the draws across each marginal distribution without testing every combination of strata. The rows within a hypercube are not independent replicates. See [McKay, Beckman & Conover (1979), Technometrics 21, 239-245](https://www.stat.cmu.edu/technometrics/70-79/VOL-21-02/v2102239.pdf).

The independent setting makes no statistical adjustment for physical overlap. The optional **exploratory heuristic scaffold** shifts two sampled fractions where both terms apply. Here Δ means the sampled driver minus its central value:

```text
magnetosphere ← clip(magnetosphere + 0.10 × Δsize)
tilt          ← clip(tilt          + 0.20 × Δlunar stability)
```

Clipping confines each target to its effective bounds. A size draw 0.20 above its central fraction thus adds 0.02 to the magnetosphere fraction before clipping. The slopes are not correlation coefficients. This procedure can change the marginal distributions and concentrate probability at the limits. It neither estimates empirical covariance nor removes double counting. A module that explicitly replaces factors with a joint term changes the equation itself, a different operation.

The default run uses 2,000 iterations; the interface permits 1,000-200,000. The Mulberry32 generator takes an unsigned 32-bit seed from 0 to 4,294,967,295. For replay, record the effective seed, including an automatically generated one, together with the software revision, module selections, input values, resolved bounds, distribution, engine, dependence setting and M. Changing a module can change which parameter receives each random number. A matching seed alone does not ensure a matched experiment.

### 4.5 Reading the distribution and the threshold curve

The calculation retains finite, nonnegative results, including zeros. Check the retained count n against M. Missing draws can bias the summaries if failure depends on the inputs. No retained results means no distribution estimate. The per-star calculation uses the denominator appropriate to each draw. A per-star result needs no further division. The default manual parent total is fixed; a deliberate GHZ-only transfer uses the selected stars instead. Automatic simple Galaxy X scaling uses its whole stellar population. A radial disk uses the paired disk total before ring selection. A missing or invalid required denominator makes the yield summary unavailable. A median of these ratios need not equal a ratio of medians.

For sorted values x₀ through x(n-1) and probability p, let r = (n - 1)p, i = floor(r), and w = r - i. The reported quantile interpolates between adjacent values:

```text
q(p) = (1 - w)xᵢ + w xₘ,   m = min(i + 1, n - 1).
```

This is the type 7 convention in [Hyndman & Fan (1996), The American Statistician](https://doi.org/10.1080/00031305.1996.10473566). The primary summary is q(0.50); q(0.025) and q(0.975) delimit the central 95% sampled model interval. The arithmetic mean gives every draw equal weight, so a few very large values can pull it above the median. The sample standard deviation uses n - 1 in the denominator for n ≥ 2. For a constant sample the reported mode equals the common value, in a single bin containing all draws. For a varying sample it estimates the mode as the center of the first most populated bin among max(20, 3 × ceil(1 + log₂ n)) equal-width bins on the original scale of N. This estimate depends on binning. The chart may display log₁₀(N) bins when all draws are positive. That histogram can peak elsewhere because it measures frequency per log interval, but changing the display axis does not redefine the reported statistic.

The exceedance curve answers a threshold question: the fraction at t is the number of retained results **greater than or equal to** t divided by n. Ties count. For display, the graph can condense small steps and restrict the positive plotting range; the denominator still includes zeros.

Suppose every draw gives an expected count λ = 0.2. No draw reaches a threshold of one. Yet under a conditional Poisson model, the chance of at least one actual object is 1 - exp(-0.2), about 18%. The two percentages answer different questions.

### 4.6 Stability, precision and endpoint scenarios

After the first retained draw, at multiples of max(25, ceil(M/40)), and at the end, the calculator records the mean, median, q2.5 and q97.5 of the retained prefix. For an applicable absolute count it also averages 1 - exp(-N) across draws. This marginal Poisson probability is distinct from inserting the mean or median N into the formula. Per-star rates do not define this probability without a population.

For each statistic the calculator finds the longest final sequence within ±2% of its final value (exact agreement if zero). A statistic qualifies only with at least three such checkpoints. The overall stability point is the latest qualifying start, and is absent if any monitored statistic fails. These dependent prefix checks neither stop sampling early nor guarantee accuracy. JSON exports include the checkpoint series, the resulting flags and empirical summaries of each monitored input, measured after dependence adjustments and before the advanced model combines terms.

With that check satisfied, a standard deviation divided by a positive mean of at most 0.35 earns the label **Stable**; values above 0.35 through 1 earn **Broad**. The remaining cases receive **High uncertainty**. These labels mix distribution width and numerical drift. A wide distribution can have an accurately estimated mean, and a stable mean does not establish stable tails.

At 2,000 draws only about 50 observations occupy each nominal 2.5% tail. Repeat runs with independent seeds and increase M, comparing both endpoints and the specific threshold fractions of interest. For independent draws the approximate standard error of an interior exceedance fraction f is √[f(1 - f)/n]. For a Latin hypercube compare independently randomized designs instead.

**Between-run precision.** The optional precision check uses the reported run and three additional runs of the same size, each with a fresh pseudorandom stream and, for LHS, a new stratified design. For a statistic t, the reported sample SD is √[Σⱼ(tⱼ - t̄)²/3] across the four runs. It estimates numerical scatter for one run, not the uncertainty of their mean or an additional astrophysical uncertainty. With only three degrees of freedom the estimate is rough. The primary result, charts and input diagnostics still refer to the first run. JSON records all four seeds and estimates.

**Two endpoint scenarios - not bounds.** One evaluation uses the lower inputs, another the upper inputs. Fixed terms remain fixed and transformations still apply. The two results are reported in input order, even when a decreasing conditional probability reverses their output order. For example, an annulus can contain more stars at an intermediate disk scale length than at either endpoint. These two scenarios neither establish extrema nor carry probability coverage.

### 4.7 Which assumptions drive the variance?

Sobol analysis asks how much of the variance of N comes from each varying input, given the selected distributions. It uses a separate independent sampling design, even after a Latin hypercube run. The defaults are s = 1,000 pairs and seed 20260613. For d eligible inputs this requires s(d + 2) model evaluations. The calculator skips the independent-input analysis under heuristic dependence, with fewer than two varying inputs, or without usable positive output variance.

Draw two independent input matrices. Let A and B be their row-by-row outputs and Cᵢ the output after replacing column i of the first matrix with column i of the second. Let μ and V be the pooled mean and sample variance of A and B. The calculator takes averages across row pairs:

```text
First-order effect  Sᵢ = mean[(B - μ)(Cᵢ - A)] / V
Total effect        Tᵢ = mean[(Cᵢ - A)²] / (2V)
```

Sᵢ describes the contribution of input i alone. Tᵢ also includes its interactions with other inputs. An interaction can appear in several total effects, so their sum can exceed one. For the estimator framework see [Saltelli et al. (2010), Computer Physics Communications](https://doi.org/10.1016/j.cpc.2009.09.018).

In the default single-design mode, standard errors account approximately for sampling variability in both the numerator and the variance denominator. For an estimate I, let Uⱼ be its row-wise numerator before division by V, including the factor 1/2 for the total effect. The paired approximation is

```text
Wⱼ = s[(Aⱼ - μ)² + (Bⱼ - μ)²] / (2s - 1)
SE(I) ≈ √{Σⱼ (Uⱼ - I Wⱼ)² / [s(s - 1)]} / V.
```
**Extended Sobol analysis** uses D = 3-8 independently seeded designs (default four when enabled), each with 1,000 row pairs. For each signed index the estimate is the mean across designs; its standard error is their sample standard deviation divided by √D. The approximate 95% interval uses a two-sided Student critical value with D - 1 degrees of freedom. This costs D × 1,000 × (d + 2) model evaluations. Few designs and heavy-tailed outcomes can make the approximation unreliable.

A separate paired bootstrap resamples the first design only, keeping A, B and every hybrid together at each sampled row index. It recomputes the pooled mean, variance and both indices for 50-500 replicates (default 200). The 2.5th and 97.5th percentiles are reported only with at least 50 finite replicates of positive variance. This describes single-design noise, not the uncertainty of the replicated mean. Neither interval measures empirical or astrophysical uncertainty.

**Can the leading input be distinguished?** At a fixed number of row pairs, choose the input with the largest mean total-effect estimate T across designs. For each competitor subtract its T from this same leader's T within each design, retaining negative differences when the order reverses. For example, differences of 0.04 and -0.02 have mean 0.01, not 0.03. The panel reports the difference from the runner-up by mean T. For each comparison with nonzero sample variance, its descriptive interval is the mean paired difference plus or minus the Student critical value times the sample standard deviation of the differences divided by √D. These intervals are neither simultaneous nor adjusted for selecting the leader using the same designs.

The calculator labels the order unresolved if a design has a tie for first place, the leader changes, any comparison interval includes zero or cannot be estimated, or there are fewer than four designs or 1,000 row pairs per design. A single design cannot establish between-design stability. These cutoffs are reporting safeguards, not guarantees of sufficient sample size. A consistent lead under the sampled assumptions does not establish a causal ordering.

Finite samples can give a negative first-order estimate or an estimate above one. The signed value matters even when a bar cannot display a negative width. Treat small ranking differences relative to these errors as unresolved. A large index indicates sensitivity under the assigned ranges, not evidence that the underlying mechanism is the most important one in nature.
