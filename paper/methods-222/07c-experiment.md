### 7.6 A controlled experiment on numerical precision

**Question.** Does changing the way probability is distributed inside the same input limits matter more than changing the pseudorandom seed? The test case is the rocky HZ product. It has a known central value, strictly positive factors and no coupled replacement modules. It is also simple enough to integrate the moments of one sampling law analytically.

**Design.** Keep all six inputs, their local bounds, the host definition and the standard independent engine fixed. Compare the adaptive law with a uniform distribution on each local transformed scale. This is not the global uniform stress preset. Run each law with 2,000 and 20,000 draws. In each cell use eight seeds given by 218042 + 7919j, with j from 0 to 7. These choices give 32 runs and 352,000 model evaluations in the replication experiment. The first adaptive run reproduces the six-card row in Section 7.2 and is not additional evidence for it.

We reuse the seed list across cells. This makes the comparison reproducible but does not make the cells independent. At a fixed law the short run may be a prefix of the longer stream. A change of law can change how pseudorandom numbers are consumed. We therefore compare descriptive statistics within each design, without applying an independent-samples significance test across cells.

**Outcome.** For each run, calculate the two endpoints of the central 95% interval, the median and the arithmetic mean. The entries below are averages of those run statistics in **millions of modelled rocky HZ candidates**. For example, the upper column is the average of eight separate upper quantiles. It is not a quantile of a pooled sample.

{{REPLICATIONS}}

<!-- interval-figure -->

With the larger design, the medians differ by less than 2%, while the uniform upper endpoint is about 40% higher and the lower endpoint about 30% lower than under the adaptive law. The means differ by about 13%. The central inputs were unchanged. A reader who compared only the medians would miss much of the sensitivity of the tails.

**Numerical scatter.** Let tⱼ denote one reported statistic for seed j. Let t̄ be the average across the eight seeds. The table gives the sample standard deviation across seeds divided by the positive average, expressed as a percentage:

```text
s² = Σⱼ(tⱼ - t̄)² / (J - 1),     J = 8
relative scatter = 100 s / t̄.
```

{{SCATTER}}

Scatter decreases for every reported statistic here. At the larger sample size both medians vary by less than 1% across seeds in this relative SD sense. In contrast, the change in the upper quantile between laws is much larger than its scatter across seeds. More computation improves repeatability under each law but does not choose between the laws. Eight runs give only seven degrees of freedom for each variance estimate. These scatter estimates are themselves imprecise and do not establish convergence for other filter sets or much rarer events.

### 7.7 An analytical benchmark for the product

Write Y = ∏ᵢ Xᵢ. For this benchmark only, the six Xᵢ are independent and each is uniform **after transformation**. We can obtain the moments without calling the random-number generator. Let l and h denote the positive lower and upper bounds of one input. All fractions in this test have h < 1. The count and multiplicity use the natural logarithm; the four fractions use log odds.

For a log-uniform scale, z = ln(x), the width in z is w = ln(h/l). Since dz = dx/x, integrating x and x² against dz/w gives

```text
a = E[X]  = (h - l)/w
b = E[X²] = (h² - l²)/(2w).
```

For a uniform logit, z = ln[x/(1 - x)] and w = logit(h) - logit(l). Here dz = dx/[x(1 - x)]. The first integral reduces to the integral of 1/(1 - x). For the second, x/(1 - x) = 1/(1 - x) - 1. Thus

```text
a = ln[(1 - l)/(1 - h)]/w
b = a - (h - l)/w.
```

The ratios in the logarithms are dimensionless. For a fixed input use a = l and b = l² instead of dividing by zero. Independence then gives

```text
E[Y] = ∏ᵢ aᵢ
Var(Y) = ∏ᵢ bᵢ - (∏ᵢ aᵢ)².
```

The resulting mean is about **70.2 million** and the standard deviation about **66.5 million**. The average of the eight longer uniform runs is about **70.1 million**. The difference is about 0.09% of the analytical mean. For independent draws the expected standard error of one 20,000-draw mean is about 0.47 million, from SD(Y)/√M. This tests the integration of a specified distribution. It does not show that nature follows that distribution, nor does agreement in the mean establish correct tail probabilities.

### 7.8 Which input dominates in this experiment?

For independent positive multipliers the same moments give exact variance-based sensitivity indices under the chosen distribution. Define vᵢ as the squared coefficient of variation of Xᵢ and V as its counterpart for Y:

```text
vᵢ = bᵢ/aᵢ² - 1
V  = Var(Y)/E[Y]² = ∏ᵢ(1 + vᵢ) - 1.
```

Holding Xᵢ fixed and averaging the other inputs gives Xᵢ ∏ⱼ≠ᵢ aⱼ. Its variance divided by Var(Y) gives the first-order index. For the total index, hold all other inputs fixed, compute the variance over Xᵢ, then average that conditional variance. Each other factor now contributes its second moment. For V > 0 the resulting indices are

```text
Sᵢ = vᵢ/V
Tᵢ = vᵢ ∏ⱼ≠ᵢ(1 + vⱼ) / V.
```

{{CONTROL}}

The first-order indices account for about 79% of the variance. The remaining 21% consists of interaction terms in this product, even though its inputs are statistically independent. For instance, raising the stellar normalization increases the absolute number of candidates affected by a change in the rocky fraction. This arithmetic interaction is not a correlation between stellar density and composition.

The manual stellar normalization alone accounts for about 42% of variance at first order and participates in about 57% when interactions are included. Its wide local band matters. Replacing the manual input with a fixed stellar count removes its variance contribution entirely. The ranking is conditional on the assigned ranges, scales and independence structure, not an astrophysical ranking of the importance of stars, ages or orbits.

These are analytical population indices for **local uniform sampling**. The sensitivity panel estimates indices numerically and may use a different input law. Compare estimates only after matching the distribution and bounds. Section 4.7 describes uncertainty for finite designs. No resampling error bar is appropriate for the closed-form indices conditional on these bounds.

### 7.9 Scope of the computational checks

The numerical supplement reports all replicate seeds and statistics. The experiment checks that a consistent set of effective bounds, central values, independent engine and requested sample sizes was retained. It compares a programmatic run against the interactive run at the same seed. The two paths share the calculator's generator. Agreement tests consistency, not independent code replication. The moment calculation is separate from the sampler but uses the bounds read from it. It cannot reveal whether those are the most defensible bounds for the Galaxy.

A failure to reproduce the first run calls for a check of the source fingerprints and resolved configuration before a physical explanation. A failure confined to the uniform mean calls for checking which coordinate was sampled uniformly. An observational discrepancy after numerical checks pass raises a different question: whether the targets, selection functions and assumed mechanisms correspond to the data.
