### 6.5 Four probabilities that should not be interchanged

Let q = f_tx × A(H) and h(n) = 1 - exp(-qn). Hold q fixed while changing the sampled population. For the six-card example and the reproducible sampling settings in Section 7, the following calculations use exactly the same transmission scenario.

| Calculation | Question | Probability |
|---|---|---:|
| h(N at central inputs) | What does the deterministic run imply? | 35.31% |
| h(median N) | What if the population equals its sampled median? | 34.66% |
| Average of h(Nᵢ) | What is the probability averaged over the sampled scenarios? | 37.88% |
| h(average Nᵢ) | What if we substitute the mean population? | 41.66% |

The third line is a **mixture**: each set of assumptions defines a Poisson probability, and we average those probabilities. The fourth is an upper bound on the third for fixed q because h″(n) = -q² exp(-qn) ≤ 0. Jensen's inequality gives E[h(N)] ≤ h(E[N]). There is no corresponding universal ordering relative to h(median N). A quantile of h(N) describes variation in conditional probabilities. It is not a quantile of the number of signals received.

This calculation varies the candidate population, not the receiver or episode model. Changing H, L, f_tx or the signal geometry recomputes the signal interpretation using the available population sample. Even when disk parameters vary the counts, the signal distance distribution stays at the central shape for the chosen geometry. Thus the interval does not propagate changes in the spatial distribution of transmitters. It does not generate a posterior distribution for transmitter power, search completeness or lifetimes.

### 6.6 Distance, waiting time and the Fermi question

At a valid population mean of zero, the expected number of arriving signals and the probability of at least one are both zero. There is no conditional nearest signal source. A zero median need not imply a zero mixture: positive population draws still contribute to the average probability.

**Nearest arriving source.** The spatial question uses the full finite annulus, conditional on at least one signal arriving somewhere, not just the portion within H. It replaces the mean measure in Section 5 with N × f_tx × A(r). For the six-card deterministic example the conditional mean nearest distance is about 28,300 ly. With the full Kepler/Gaia scenario it is about 33,400 ly, beyond the assumed reach of 30,000 ly. A conditional mean beyond H does not imply a zero chance of a closer source.

**Waiting for a new arrival.** In the constant-timing regime, with L > 0 and λ > 0, a stationary Poisson process of new arrivals would have rate ν = λ/L per year. The chance of waiting more than w years is exp(-νw). The mean wait is L/λ and the median is ln(2) × L/λ. In the six-card example these are about 68,900 and 47,700 years. These are intervals between arrival onsets, not travel times or predictions of the next discovery. For long waits the model must assume that the rate continues into the future. When timing varies across the reachable region the calculator withholds this simple conversion.

**What a null result can say.** Within the idealised window, the probability of silence is exp(-λ). For λ = 0.43554 it is about 64.7%, so silence is quite compatible with the example. For a real survey the chance of recording a signal also depends on sky pointings, sensitivity, frequency coverage, bandwidth, cadence, beaming and recognition. [Wright, Kanodia & Lubar (2018)](https://doi.org/10.3847/1538-3881/aae099) describe the multidimensional search problem. A large λ for a hypothetical perfect survey is not evidence that an actual instrument should already have detected extraterrestrial technology.

A “bottleneck” in this display means a large reduction under the current assumptions. It does not identify a historical Great Filter. A change to the assumed host population, planetary selection, transmitter fraction, time window or reach can give the same λ. The model cannot identify those factors separately from one null outcome.

**Historical comparisons.** A reference distance of 20,000 ly means a hypothetical one-way travel time of 20,000 years, not the age of an observed signal. The calculator subtracts the travel time from the current decimal year and uses a calendar example only if the nearest date is within 50 years. For the much sparser geological examples, it accepts an offset no greater than 1% of the example's age. These are display tolerances, not dating uncertainties. Outside them, it reports the travel time to three significant figures and, where supported, a broad period. It does not extrapolate the last available event across a gap in the timeline.

The Pleistocene labels follow the [International Chronostratigraphic Chart](https://stratigraphy.org/ICSchart/ChronostratChart2024-12.pdf), with approximate boundaries at 11,700, 129,000, 774,000 and 2,580,000 years. At 30,000 years the ice sheets were expanding, whereas 20,000 years falls near the Last Glacial Maximum ([Clark et al., 2009](https://pubs.usgs.gov/publication/70036965)). The comparison at 60,000 years uses [Marine Isotope Stage 4, approximately 71,000-57,000 years ago](https://www.sciencedirect.com/science/article/pii/S0921818123001947). At 100,000 years, [Neanderthals lived in Eurasia](https://humanorigins.si.edu/evidence/human-fossils/species/homo-neanderthalensis); at 400,000 years the label is the Middle Pleistocene.

The calendar examples distinguish elapsed time from a BCE date. The [8.2 kiloyear climate event](https://www.cambridge.org/core/journals/radiocarbon/article/tell-sabi-abyad-syria-radiocarbon-chronology-cultural-change-and-the-82-ka-event/9C16C62C77BE8EC688FDAC2CD8830B74) occurred around 6200 BCE. The alignment dates of 4680-4250 BCE apply to [Le Plasker within the Carnac complex](https://www.cambridge.org/core/journals/antiquity/article/le-plasker-in-plouharnel-fifth-millennium-cal-bc-a-newly-discovered-section-of-the-megalithic-complex-of-carnac/153CFCB514E2FFE47AA454DB6CF766AE), not every monument. At [Skara Brae](https://app-hes-pubs-prod-neu-01.azurewebsites.net/api/file/703982e8-be07-4f7a-9265-b11e0121c461#page=19), estimated initial occupation (3360-3160 BCE) predates the earliest surviving houses (2920-2885 BCE). Around 3100 BCE, [Egypt's First Dynasty](https://pmc.ncbi.nlm.nih.gov/articles/PMC3780825/) was beginning and [Uruk's population](https://www.cambridge.org/core/books/worlds-of-the-indian-ocean/birth-of-the-state/B1C0C980A44DFF3EC38C4FFBBA0F7D12) may have reached tens of thousands. These are approximate comparisons, not synchronised events or inputs to the population model.

### 6.7 Scaling to the observable Universe

The optional comparison asks a counterfactual question: what if the yield in this model applied without change to every star in a much larger population? Let S₀ denote the positive reference population selected under **Observable Universe, reference population**. For a result that is already per star, use that result directly.

- **Auto** uses an assumed parent population of 200 billion stars for a manual GHZ count. This is a scenario choice, not a census or a number inferred from the annulus. With simple Galaxy X scaling, Auto uses the whole model galaxy.
- **Specified parent population** uses a fixed total. In this mode and for a manual GHZ count in Auto, edit the assumption in Galaxy or in the Universe scale card. The calculation reuses the same draws without changing the Galactic count. A total below the selected count is invalid; if any sampled GHZ count exceeds the total, the Monte Carlo extrapolation is withheld.
- **Selected GHZ stars only** divides by the selected stellar count before the host and age cuts. This explicitly transfers a conditional yield to all stars, including those outside the selected environment.

**Radial integration takes precedence over all three settings.** For an absolute result it uses the full disk population, not the star count within the annulus. The displayed disk total is the central input. When total-star sampling is enabled each numerator is divided by the disk total for that same draw. Stars outside the selected region count in the denominator but contribute no candidates to this numerator.

```text
Y = N / S₀                         selected objects per starting star
U_low  = Y × 10²²                  selected objects
U_high = Y × 10²⁴                  selected objects
```

For the six-card deterministic example, dividing 50.4 million candidates by 10 billion **selected** stars gives Y = 0.00504. The scaling gives 5.04 × 10¹⁹ to 5.04 × 10²¹ rocky HZ candidates. Specifying a parent population of 200 billion instead gives Y = 0.000252 and 2.52 × 10¹⁸ to 2.52 × 10²⁰ candidates, a twentyfold difference with the same numerator. It would be wrong to divide a second time after removing the absolute star term or to call those candidates complex-life worlds without adding a biological assumption.

In Monte Carlo mode the central yield is the median of the per-draw ratios Nᵢ/S₀,ᵢ, using the corresponding normalisation for each draw. In general this is not the ratio of two medians. The outer comparison multiplies the lower yield quantile by 10²² and the upper quantile by 10²⁴. The stellar endpoints are orders of magnitude chosen for comparison, not quantiles of a sampled cosmological distribution. The combined span is therefore not a joint 95% interval.

The Universe Scale card separates the range at the central yield from the wider span that also includes the 2.5th and 97.5th yield percentiles. Large counts appear in two equivalent forms. For example, 2.52 × 10¹⁸ (approximately 2,520,000,000,000,000,000) uses the same three significant digits in both forms. The trailing zeros make the scale easier to read. They do not imply that individual objects can be counted to that precision.

The assumption most likely to go unnoticed is that the starting stars may already come from a favoured annulus. Applying their yield to **all** stars assumes away the difference between that selected environment and the rest of the Universe. There is no integration over redshift, stellar mass, cosmic star formation, metallicity or galaxy type. Nor does an observable-Universe total say how many signals lie inside a particular receiver's reach.

### 6.8 What a null radio search could constrain

A modelled signal arriving at the observer and a signal recognized by an experiment are different events. [Wright, Kanodia and Lubar (2018), The Astronomical Journal](https://doi.org/10.3847/1538-3881/aae099) describe a multidimensional search space. [Price et al. (2020), The Astronomical Journal](https://doi.org/10.3847/1538-3881/ab65f1) examined observations of 1,327 stars in receiver bands spanning 1.10 to 3.45 GHz. Their search covered drift rates from -4 to +4 Hz/s and retained no candidates after interference rejection. Those observations covered specified targets and signal classes. They did not test every transmission inside a sphere.

Let ηⱼ be the probability that target j has a signal of the specified class arriving during the observation, and let cⱼ denote the conditional probability of registering it. In a simple model with independent targets, at most one relevant source per target and no residual false positives, the probability of no detections is

```text
P(K = 0) = ∏ⱼ(1 - ηⱼ cⱼ).
```

If all ηⱼ are equal to η, completeness is known and every ηcⱼ is small, the logarithm of this expression is approximately -η Σⱼ cⱼ. For perfect completeness on n targets, an exact one-sided 95% upper limit following zero detections in this binomial model is 1 - 0.05^(1/n). In the rare-event approximation with imperfect completeness it becomes roughly 3/Σⱼ cⱼ, meaningful only if it constrains η below one. This is a sampling limit under stated assumptions, not a posterior probability for civilizations.

Neither the target count alone nor the receiver horizon determines Σⱼ cⱼ. Power, bandwidth, directionality, observing cadence and interference filtering all matter. Multiple visits to the same star are not automatically independent targets. The equation is a proposed observational comparison, not a limit inferred by this calculator from the cited survey. Do not equate η to the model's transmitter fraction: the latter also requires a timing and propagation model before an arrival is possible.
