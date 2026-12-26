# Are We Alone in the Universe?

*From Galactic stellar populations to potentially habitable planets and detectable signals: a conditional model and its limits.*

## Abstract

**Question.** How far can an estimate of the number of suitable stars take us towards an estimate of the number of detectable worlds? The answer depends on what each factor selects, which population supplies its denominator and how a signal would reach an observer.

**Methods.** We formulate the calculation as a sequence of conditional expectations. Stellar selection precedes planet multiplicity, composition and irradiation. Optional filters introduce physical, geochemical and biological assumptions. We compare radial density profiles on a common Galactic domain, propagate uncertain inputs by repeated sampling and derive analytical checks for a restricted product model. A finite Poisson process describes nearest neighbours and a separate timing model describes arriving signals.

**Results.** Holding the same stellar total over different radial ranges explains much of the apparent difference between the reference disk and the red-clump model. In the rocky-planet experiment, two plausible ways of weighting identical input ranges yield similar medians but substantially different upper tails. These differences persist as the number of draws increases. The probability of receiving a signal depends on additional assumptions that the planetary calculation cannot constrain.

**Interpretation.** These are sensitivity tests of a model, not a census of habitable planets. A rocky planet on a temperate orbit need not host life. A nearby transmitter need not be visible now. The calculation identifies which assumptions support a conclusion and which observations would be needed to test it.

*Keywords:* exoplanet occurrence; Galactic structure; selection effects; uncertainty propagation; spatial point processes; technosignatures

## 1. What the equation counts

Three comparisons organize the study. First, if two disk models assign different populations to a Galactic ring, does the difference persist when their totals refer to the same radii? Second, if the central input values and lower and upper limits are fixed, does the choice of probability law change the tails more than additional sampling does? Third, which assumptions are still needed to turn a planetary population into an observable signal? Sections 3, 7 and 6 address these questions, respectively.

The quantities of interest are expectations for a specified population, not estimates of a universal constant. The distinction matters for comparisons with the literature. An occurrence rate based on a planet radius and period need not refer to the same objects as a rate based on composition and irradiation. The calculations below separate arithmetic identities, empirical inputs and hypothetical transfers between populations.

### 1.1 Start with the denominator

Suppose an observer asks how many rocky planets might orbit in the habitable zones of sufficiently old, Sun-like stars. There are several populations in that question. A Galactic region contains stars. A subset of those stars becomes the host sample. A host may contribute zero, one or several planets. Only then can one ask which planets pass a composition or orbital cut. Reversing these steps without changing the denominators can produce a plausible-looking number with the wrong meaning.

The calculator takes its multiplicative structure from the tradition of the Drake equation. It starts with a **stock of stars**, not a stellar birth rate per year. It therefore does not multiply the planetary product by a lifetime in years. A separate calculation uses a dimensionless time fraction when the question changes from worlds to signals.

For the six terms in the rocky habitable-zone example, write the expectation as follows:

```text
S = N_GHZ × f_host × f_age                    eligible stars
P = S × N_p                                  planets
R = P × f_rocky                              rocky planets
C = R × f_HZ                                 rocky HZ candidates
```

Here `N_GHZ` is an assumed number of stars, `N_p` is a mean number of planets per selected star and the other terms are fractions. A fractional value of C is meaningful. It is an expectation over hypothetical realizations, not a fraction of a particular object. If a separate Poisson model gives a mean of 0.2, the probability of at least one object is 1 - exp(-0.2) ≈ 18.1%, not 20% and not zero.

For a fixed choice of inputs, let E₁, E₂, … denote successive selection events within the relevant parent population. The probability chain rule gives:

```text
P(E₁ and E₂ and E₃) = P(E₁) × P(E₂ | E₁) × P(E₃ | E₁ and E₂).
```

No independence assumption is needed **if** every factor is genuinely conditional on those that precede it. In practice, one estimate may come from a survey of cool stars, another from short-period planets, and a third from a simulation of an Earth-mass atmosphere. Treating them as fractions of the same surviving population is a modelling choice. An independent draw of two uncertain parameters in Monte Carlo does not establish physical independence of the two processes.

The planet step is different. If host i contributes Kᵢ planets, the total expected number is the sum of E[Kᵢ] over hosts. The product S × N_p is appropriate when N_p represents the mean for that selected sample. A mean of 1.6 planets per star is possible. It is neither a 160% probability nor the fraction of stars with at least one planet.

### 1.2 Follow the six-card example

With the startup values, the deterministic calculation progresses as follows. Each row keeps the preceding selections and adds the named term. This is a calculation with fixed inputs, not a table of Monte Carlo medians.

| Last term added | Operation | Running expectation | Unit |
|---|---:|---:|---|
| Stars in GHZ | 10¹⁰ | 10,000,000,000 | stars in the assumed region |
| Sun-like Stars | × 0.08 | 800,000,000 | selected hosts |
| Old Enough Stars | × 0.75 | 600,000,000 | age-qualified hosts |
| Planets per Star | × 1.6 | 960,000,000 | planets |
| Rocky Planets | × 0.25 | 240,000,000 | rocky planets |
| Habitable Zone | × 0.21 | 50,400,000 | rocky HZ candidates |

The increase from 600 to 960 million is the expected effect of multiplicity. The final row corresponds to 0.084 rocky HZ candidates per **eligible host**. Divide by the original ten billion, however, and the yield is 0.00504 per **star in the starting region**. Both ratios are correct. They answer different questions.

In this interface, **Exo-Earth candidate** is an operational name for an output with planet occurrence, rocky composition and HZ selection represented. A separate size filter is optional. The minimum definition therefore does not guarantee Earth’s radius, mass, atmosphere, surface pressure, water inventory or biological history. The adjective *probable* in a heading identifies a modelled candidate class. It does not mean an individual planet has passed a 50% probability threshold.

### 1.3 How a card changes the calculation

The **Active Research Equation** shows the factors actually used and their effective central values. An unchecked base card normally contributes the multiplicative identity, 1. It is omitted from the displayed product. This means “no cut applied”, not “this condition has been established on every world”. An enabled replacement module can still supply an effective term even when the corresponding base control is excluded. Read the equation and the Calculation Console together if a visible input and an effective factor differ.

- **No absolute star scale.** Disable Stars in GHZ without a replacement. A valid planetary product now estimates a yield per starting star. A host and age selection alone yields a fraction. Neither defines a Galactic Poisson intensity, so the program suppresses Galactic nearest-neighbour and transmitter estimates.
- **Missing prerequisites.** A rocky fraction needs occurrence; an HZ fraction needs occurrence and rocky selection. In this interface downstream physical, geochemical and complex-life filters require the complete candidate basis. With only the starting cards plus Complex Life, multiplying by 0.01 gives six million exploratory outputs. It does not give six million inhabited worlds. **Add required filters** supplies the missing cards; inspect their values before interpreting the new result.
- **Different end points.** Size belongs to the occurrence layer. A joint radius-valley prior replaces the separate rocky and size factors. Its output label does not depend on the replaced checkboxes. With a complete candidate basis, active physical assumptions qualify the result. Surface Water, Planetary Bioelement Accessibility and the prebiotic UV assumption are named separately when used. Passing one does not establish overall geochemical suitability. Complex Life takes priority over those labels. A wildcard indicates user-defined filtering even at the stellar stage.
- **Diagnostics.** A time illustration, atmospheric benchmark or sensitivity plot does not create another multiplier. A timeline alone cannot make a star count into a planet count.

The results panel groups terms by layer and also gives the running product in equation order. For a positive layer factor g, its change in orders of magnitude is log₁₀(g). A factor 0.01 subtracts two orders; a factor of zero ends the product and has no finite logarithm. Setting all mechanism-supported and speculative factors to 1 is a counterfactual sensitivity check. It is not a measured alternative or a statistical upper confidence bound.

### 1.4 What the evidence badges mean

The registry distinguishes **LC** (direct literature or reference value), **LI** (literature-informed numerical prior), **MS** (a mechanism motivates the factor but not its exact numerical value), and **MP** (speculative or user-defined model assumption). These are provenance labels, not weights in the equation. They neither assign narrower error bars automatically nor establish that a value is transferable to the selected host population.

The table describes values preloaded on first opening the calculator, including inactive cards. Brackets are the displayed editable bounds, not necessarily the distribution sampled for an unmodified preset. The registry reference and the current scenario value can differ. The card for planets per star, for example, opens at 1.6; the registry reference is 1.5.

{{BASE_TABLE}}
