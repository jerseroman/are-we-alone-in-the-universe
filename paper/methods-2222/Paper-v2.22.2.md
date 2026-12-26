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

| Parameter | Identifier | Badge | Loaded | Bounds |
| --- | --- | ---: | ---: | ---: |
| Stars in the Galactic Habitable Zone | `N_GHZ` | LI | 10,000,000,000 | [5,000,000,000; 40,000,000,000] |
| Sun-like star fraction | `f_sun_type` | LI | 0.08 | [0.07; 0.2] |
| Old enough stars | `f_sun_age` | LI | 0.75 | [0.6; 0.8] |
| Planets per star | `N_p_star` | LI | 1.6 | [1; 2.5] |
| Rocky planet fraction | `f_composition` | LI | 0.25 | [0.15; 0.35] |
| Habitable-zone orbit fraction | `f_orbit` | LI | 0.21 | [0.1; 0.21] |
| Orbital stability fraction | `f_stability` | MS | 0.5 | [0.3; 0.7] |
| Magnetosphere retention fraction | `f_magnetosphere` | MS | 0.5 | [0.2; 0.7] |
| Lunar or equivalent stabilizer fraction | `f_lunar_stability` | MS | 0.7 | [0.4; 0.9] |
| Suitable planet size fraction | `f_size` | LI | 0.55 | [0.3; 0.65] |
| Suitable rotation fraction | `f_rotation` | MS | 0.27 | [0.15; 0.35] |
| Favorable axial tilt fraction | `f_tilt` | MS | 0.6 | [0.4; 0.85] |
| Surface liquid water fraction | `f_H2O` | MS | 0.3 | [0.1; 0.8] |
| Planetary Bioelement Accessibility | `f_CHNOPS` | MS | 0.15 | [0.05; 0.5] |
| Complex-life prior | `f_complex_life` | MP | 0.01 | [1 × 10^(-9); 1] |
| Wildcard factor | `f_x` | MP | 1 | [0.5; 1] |

### 1.5 From a star count to a temperate orbit

**Stars in GHZ.** The first card is a normalisation, not a query to a star catalogue. If one enters ten billion, the calculation starts from ten billion. [Lineweaver, Fenner & Gibson (2004)](https://arxiv.org/abs/astro-ph/0401024) modelled a Galactic habitable zone (GHZ) that includes a region at roughly 7-9 kpc and changes with time. That work motivates the concept. It is not a measurement of exactly ten billion stars in the calculator's ring. Section 3 describes the alternative in which a density model estimates the normalisation.

**Sun-like and old enough.** The first fraction selects a stellar type, not a solar twin in every spectroscopic respect. A nearby volume-limited sample, a magnitude-limited survey and the entire disk need not have the same mix of stars. The age card then selects from the adopted host sample. Its value of 0.75 is inspired by the fraction of model GHZ stars older than the Sun in the 2004 study. It does not show that exactly three quarters of every chosen spectral class have had enough time for life. If the starting number already contains an age cut, applying the same cut again will remove stars twice.

**Planets per star.** A mean occurrence should specify the planet radius or mass interval, orbital interval and host sample. [Cassan et al. (2012)](https://arxiv.org/abs/1202.0903) used microlensing to probe planets at roughly 0.5-10 au. Kepler transit analyses, such as [Hsu et al. (2019)](https://doi.org/10.3847/1538-3881/ab31ab), cover a different selection in period and radius. The value 1.6 is a scenario choice, not a universal integration of those surveys. The denominator includes hosts with zero planets in the adopted domain.

**Rocky planets and suitable size.** A composition fraction and a radius cut describe different properties, but they can use much of the same evidence. [Rogers (2015)](https://arxiv.org/abs/1407.4457) showed that most planets near and above 1.6 Earth radii in a short-period sample were unlikely to be purely rocky. This is not a sharp physical boundary for a temperate planet. If a rocky selection already imposes the intended radius interval, switch off the extra size term or use the joint treatment in Section 2. A second unconditional small-planet fraction is not a valid correction.

**Habitable zone (HZ).** This fraction selects among the rocky planets, not among the stars. A circumstellar HZ is defined in terms of irradiation and atmospheric assumptions. It is distinct from the GHZ, a location in the Galaxy. [Kopparapu et al. (2013)](https://doi.org/10.1088/0004-637X/765/2/131) provide climate-based boundaries. This calculator does not solve a climate model for each orbit. A planet can pass the orbit filter and fail the water or atmospheric filter.

**Choosing a calibration on a card.** Scenario values restore the active scenario's numbers for that card. Registry reference loads the central value and bounds from the parameter registry. Lower and upper sensitivity set a fixed point at the corresponding registry limit. These choices do not activate an excluded card and do not change unrelated cards. A manual edit is recorded as Custom. Its origin is retained separately in the export; the original publication is not attributed to the new number. After choosing a fixed point, edit the minimum and maximum as well as the centre to sample a wider range.

Three cards also offer fixed literature comparisons. The external sample is not fitted to the current model. An equal minimum and maximum here deliberately excludes uncertainty in the comparison point; it does not imply zero measurement or population uncertainty.

- **Sun-like stars:** [Reylé et al. (2021), Table 3](https://arxiv.org/abs/2104.14972) list 4 A, 8 F, 18 G, 38 K and 249 M entries in the 10-parsec sample, excluding the Sun. The selectable local ratio is 18/317 ≈ 5.68% of those classified A-M entries. It excludes unclassified objects, white dwarfs and cooler types. It is not a measured Galactic G-star fraction.
- **Old enough:** the [Lineweaver et al. (2004)](https://arxiv.org/abs/astro-ph/0401024) model's older-than-Sun comparison uses 0.75. Its stellar population is not automatically equivalent to the chosen host population.
- **Planets per star:** the [Cassan et al. (2012)](https://arxiv.org/abs/1202.0903) comparison holds 1.6 fixed. Their reported uncertainties are asymmetric (+0.72, -0.89) over 0.5-10 au and 5 Earth masses to 10 Jupiter masses. The control does not transfer that uncertainty distribution or define a rocky-planet selection.

### 1.6 What the remaining cards add

For the unmodified base product after C, the following is a convenient grouping. Subscripts in this text abbreviate the longer input identifiers. Use 1 for an omitted factor. The grouping is not a prescription to activate every term.

```text
G = f_stability × f_magnetosphere × f_lunar_stability
    × f_size × f_rotation × f_tilt
B = f_H2O × f_CHNOPS
N = C × G × B × f_complex_life × f_x
```

**Orbital stability** asks which of the selected configurations remain dynamically viable on the timescale of interest. The card does not integrate an orbit. Surveys already select systems that have survived until observation. A fraction based on arbitrary initial configurations would answer another question. [Tamayo et al. (2020)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7414196/) illustrate why architecture matters.

**Magnetosphere** represents a proposed protective mechanism. A dynamo, a persistent atmosphere and a tolerable surface radiation environment are three distinct outcomes. A factor of 0.5 means that this run retains half of the incoming population on this criterion. It is not an observational estimate that half of all rocky HZ planets have Earth-like fields.

**Lunar stabilisation, rotation and tilt** address the evolution of spin and the distribution of stellar heating. A large moon is one possible influence, not an established requirement for habitability. Compare [Laskar et al. (1993)](https://doi.org/10.1038/361615a0) and [Lissauer et al. (2012)](https://doi.org/10.1016/j.icarus.2011.10.013). Initial conditions, perturbations and the timescale matter. Section 2 explains why the program can replace a naive product of these fractions.

**Surface water** means an assumed fraction with appropriate surface conditions, not just hydrogen or ice detected somewhere in a system. Formation, escape and climate can each change this fraction. **Planetary Bioelement Accessibility** is an optional additional requirement. Its identifier, `f_CHNOPS`, refers to carbon, hydrogen, nitrogen, oxygen, phosphorus and sulfur. The card asks about an environment for Earth-like chemistry, not a universal requirement for life (Section 1.8).

**Complex Life** is a single speculative conditional fraction. The program does not separately fit the probability that life originates, the probability of complex life given an origin, or the probability of intelligence. [Kipping (2020)](https://arxiv.org/abs/2005.09008) illustrates the inference problem from Earth's timing. It does not calibrate this card at 0.01. **Wildcard** is a user-defined retention fraction. A run with this term is scientifically interpretable only if its event, parent population and numerical justification are recorded. Do not silently include technology in the wildcard and again in the later transmitter fraction.

### 1.7 Four presets and two different starting points

A fresh page shows the Kepler/Gaia input values but starts with only three selected cards. Explicitly loading **Kepler/Gaia** also loads its full selection. These actions give different results even though the preset name can look identical. In the following table *off* means excluded, never zero. These are the effective central multipliers in the four unmodified base scenarios.

| Effective term | Kepler/Gaia | Consensus | High-End | Pessimist |
| --- | ---: | ---: | ---: | ---: |
| `N_GHZ` | 10,000,000,000 | 10,000,000,000 | 40,000,000,000 | 5,000,000,000 |
| `f_sun_type` | 0.08 | 0.08 | 0.2 | 0.07 |
| `f_sun_age` | 0.75 | 0.75 | 0.75 | 0.6 |
| `N_p_star` | 1.6 | 1.5 | 2 | 1 |
| `f_composition` | 0.25 | 0.2 | 0.35 | 0.15 |
| `f_orbit` | 0.21 | 0.18 | 0.21 | 0.1 |
| `f_stability` | 0.5 | 0.5 | 0.7 | 0.3 |
| `f_magnetosphere` | 0.5 | 0.5 | 0.7 | 0.2 |
| `f_lunar_stability` | 0.7 | 0.7 | 0.9 | 0.4 |
| `f_size` | 0.55 | 0.5 | 0.65 | 0.3 |
| `f_rotation` | 0.27 | 0.27 | 0.35 | 0.15 |
| `f_tilt` | 0.6 | 0.6 | 0.85 | 0.4 |
| `f_H2O` | 0.3 | 0.3 | 0.8 | 0.1 |
| `f_CHNOPS` | off | off | off | off |
| `f_complex_life` | off | off | 1 | 1 × 10^(-6) |
| `f_x` | off | off | off | off |

In the complete Kepler/Gaia case, G = 0.0155925 and B = 0.30. The only active term in B is Surface Water. Together G and B retain about 47 candidates per ten thousand that passed the rocky HZ step:

```text
50,400,000 × 0.0155925 = 785,862
   785,862 × 0.30      = 235,758.6
```

These rocky HZ candidates pass the selected physical and surface-water filters. Neither bioelement accessibility nor the presence of organisms is inferred. The name **Consensus** identifies another bundled scenario, not a consensus estimate issued by the astronomical community. **High-End / Optimist** and **Pessimist / Rare Earth** also select Complex Life. Before that last filter the latter scenario gives 136.08 candidates. Multiplication by one part per million gives 0.00013608 expected complex-life worlds. Comparing this number directly with 235,758.6 confounds a change in the input values with a change in the target population. To compare the same class of objects, disable Complex Life in both extreme presets and keep the same set of downstream conditions.

### 1.8 Chemical enrichment, planetary bioavailability and the risk of double counting

**What is being selected?** Consider two rocky planets that formed from similar material. The two planets could contain similar amounts of phosphorus overall, yet differ in how much is accessible to reactions at the surface. Stellar abundances constrain the material available at formation. They do not specify how much a planet accretes, how much it retains, or where the elements end up. [Krijt et al. (2022)](https://arxiv.org/abs/2203.10056) trace these distinctions through planet formation. [Hinkel, Hartnett and Young (2020)](https://doi.org/10.3847/2041-8213/abb3cb) discuss limited stellar phosphorus measurements and the possibility that partitioning into a planetary core leaves little phosphorus near the surface. Neither study measures the fraction of rocky HZ planets that pass this card.

**Why a second abundance cut can bias the answer.** The radial star model can already weight stellar populations by metallicity. Selecting rocky planets also selects systems in which solid material was available. Treating the overall frequency of chemically enriched systems as a further independent fraction can therefore exclude some systems twice. A common origin does not imply identical elemental ratios or guarantee surface availability. The question is whether the additional criterion still removes planets *within the selected population*.

Let S denote passage of the earlier selections and A the presence of enough chemically accessible material for a specified reaction in a specified environment and time interval. For a fixed scenario with P(S) > 0, the relevant dimensionless fraction is

```text
q = P(A | S) = P(A and S) / P(S),    0 ≤ q ≤ 1.
N_with = N_without × q.
```

Using P(A) instead of q is justified only if the two are equal for this selection. For example, if A merely repeats a condition that every member of S already meets, q = 1 even when P(A) is small in the original sample. If A instead tests surface accessibility after core formation, q could be smaller. The calculator does not estimate it from iron abundance, infer it from the rocky fraction, or model the chemical reactions. Specify the additional requirement before assigning a value. If Surface Water already encodes a particular delivery process, do not charge the same loss again here.

**What the control does.** From v2.22.2, all four presets and the initial three-card configuration leave Planetary Bioelement Accessibility off. This omits the requirement rather than claiming that every planet meets it. Selecting the card includes `f_CHNOPS` once. The stored values and the editable bounds of 0.05 to 0.50 are illustrative assumptions, not measured frequencies or confidence limits. The rocky-selection and radial-metallicity warnings ask whether the proposed condition is additional. They do not change the calculation or imply that the two overlaps should be added.

**Matched comparison.** Start with a fresh preset, record its deterministic count and switch on this card alone at its stored value. The following comparisons use the same parent population and the same other controls within each row. The first two rows compare physical and surface-water candidates with and without the bioelement filter; the last two also require Complex Life. In those two rows we hold the assumed fraction that develops complex life fixed to isolate the arithmetic effect. A physical model could assign a different fraction after conditioning on nutrient availability.

| Preset | Without card | Stored q | With card | Change |
| --- | ---: | ---: | ---: | ---: |
| Kepler/Gaia | 236,000 | 0.15 | 35,400 | -85% |
| Consensus | 138,000 | 0.1 | 13,800 | -90% |
| High-End | 60,200,000 | 0.5 | 30,100,000 | -50% |
| Pessimist | 0.000136 | 0.05 | 6.8 × 10^(-6) | -95% |

At the central Kepler/Gaia inputs, the arithmetic is 235,758.6 × 0.15 = 35,363.79. These digits permit a numerical check; the scientific comparison is roughly 236,000 versus 35,400 candidates. The 85% reduction is the consequence of assuming that 15% pass the additional test. It is not evidence that the earlier estimate was wrong by 85%, nor an estimate of how many planets really lack these elements.

For a positive count without the card, the signed change shown as **Impact on current estimate** is 100 × (q - 1) per cent. If that count is zero, the absolute change is zero and a percentage relative to it is undefined. The comparison holds the other central values fixed. It does not predict the relative change in the median of two simulations: the selected card may itself be sampled, and selecting it can change which sampling settings apply. To test sensitivity to q alone, keep all other input laws and ranges fixed and compare matched runs with a fixed q.

### 1.9 What the observational switches do

The two observational settings change the rocky and HZ inputs. The earlier pair is (0.20, 0.18); the Kepler/Gaia pair is (0.25, 0.21). At 1.6 planets per host, these imply 0.0576 and 0.084 rocky HZ candidates per eligible host. For 600 million hosts that is 34.56 million versus 50.4 million. This comparison assumes both terms are active and neither has been replaced. With only the starter cards selected, changing the values of inactive planetary terms cannot alter the stellar product.

This is a scenario substitution, not a Bayesian update from a likelihood. Returning to the original setting restores the corresponding baseline values; a manual edit can break the association with the named setting. Report the two actual fractions, not only the name of the switch.

### 1.10 Why a published occurrence rate is not another filter

[Bryson et al. (2021, AJ)](https://arxiv.org/abs/2010.14812) estimated the mean number of planets of 0.5-1.5 Earth radii in the HZ per star at effective temperatures of 4,800-6,300 K. Their conservative HZ analysis reported central rates of 0.37 and 0.60 planets per star under different completeness extrapolations. The respective 68% credible intervals were approximately 0.16-0.85 and 0.24-1.50. The two central estimates are **not** the endpoints of a confidence interval. An occurrence rate can exceed one.

The revised interface does not offer a direct Bryson calculation. The paper remains useful as a comparison. The calculator's corresponding illustrative product, if a separate size term is used, is 1.6 × 0.25 × 0.21 × 0.55 = 0.0462 per selected host. The stellar samples, size rules, composition definitions and orbit domains are not matched, so the discrepancy is a reason to check the definitions, not evidence that either estimate should be rescaled by a fixed factor. Multiplying an already integrated occurrence rate into this product would count the planet selection twice.

### 1.11 From a survey catalogue to an occurrence model

Consider a transit survey of a defined target list. For star i, let x denote planet properties, including orbital period and radius. Let λᵢ(x) dx be the expected number of planets in a small element of that space. The integral of λᵢ over a region B is a mean number of planets per target, not a probability density required to integrate to one. Define gᵢ as the probability of transit, eᵢ as detection efficiency given a transit, and vᵢ as acceptance by the catalogue vetting procedure given detection. Holding the true properties fixed and neglecting measurement scatter for the moment, a forward calculation would predict

```text
expected true detections in B = Σᵢ ∫_B λᵢ(x) gᵢ(x) eᵢ(x) vᵢ(x) dx.
```

All three efficiencies are dimensionless conditional probabilities. For isotropic orientations and a circular orbit the geometric term is approximately (R_star + R_planet)/a, capped at one, with a the orbital semimajor axis. Stellar and planet radii and a must use the same length unit. Geometry alone cannot account for incomplete observing windows, instrumental noise or vetting decisions. Where a combined injection and recovery efficiency already includes vetting, multiplying by vᵢ again would be inappropriate.

[Dressing and Charbonneau (2015)](https://arxiv.org/abs/1501.01623) injected transit signals into light curves to characterize recovery for M dwarfs. [Hsu et al. (2019), The Astronomical Journal](https://doi.org/10.3847/1538-3881/ab31ab) modelled detection and classification in a different FGK sample. These approaches illustrate why a count of catalogue entries divided by the number of stars is generally not an intrinsic planet yield.

A real comparison must predict the **measured** selection as well. If the bin is defined by inferred radius or irradiation, integrate over the probability of landing in that bin given the true properties and the star's measurement errors. Add the expected contaminants when predicting catalogue candidates rather than genuine planets. A false positive is not a planet that the pipeline failed to detect. Reliability and completeness correct different problems.

The reference runs below implement neither a catalogue likelihood nor this observation operator. A validation study could specify the host sample, planet domain and pipeline first, calibrate on one independent set of targets, then compare predicted and observed counts on held-out targets split by period, radius and stellar type. Agreement only in the all-target sum can conceal compensating errors. A failure at long periods would motivate a check of the window function and completeness before changing a biological filter.

## 2. Advanced filters: what changes the population?

A planet that lost its water during an early episode of intense stellar activity could fail three cards: Space Weather, Atmospheric Retention and Surface Water. There was only one episode. To use all three cards, specify what remains uncertain about the fate of a planet that has already passed the preceding tests.

The calculator offers 14 advanced modules. Five replace parts of the equation, six add survival factors, and three provide diagnostics without changing the answer. One of the replacements, the Radial GHZ Integrator, supplies the starting number of stars even if the manual star-count card is off. The chapter on Galactic structure describes that calculation. Here we follow the stars and planets through the remaining choices.

For two requirements A and B, the fraction satisfying both is P(A) × P(B given A). This is the probability chain rule. Entering the overall frequency of B in the second slot instead assumes independence. Whenever possible, define the denominator of each new fraction in words. For example, “of rocky planets in the habitable zone that received water, what fraction kept it?” is a different question from “what fraction of rocky planets have water?”

### 2.1 Which stars contribute? G, K and M channels

**G/K/M Host Star Channels** replaces the single Sun-like fraction. A more numerous stellar class need not contribute more suitable systems. The calculation first weights each class by the opportunities and losses assigned to it. The [review by Shields, Ballard and Johnson (2016)](https://arxiv.org/abs/1610.05765) discusses why M-dwarf abundance, stellar activity and tidal evolution pose distinct questions. The following numbers are calculator settings, not measured joint probabilities from that review.

| Class i | Stellar share pᵢ | Relative HZ weight hᵢ | Activity survival aᵢ | Lock survival ℓᵢ without Spin | Baseline spin survival sᵢ with Spin |
| --- | ---: | ---: | ---: | ---: | ---: |
| G | 0.076 | 1.00 | 0.95 | 1 | 0.35 |
| K | 0.121 | 1.15 | 0.85 | 1 | 0.25 |
| M | 0.703 | 0.80 | 0.30 | 0.55 | 0.08 |

The shares refer to the full starting population. Their default sum is 0.90, so the remaining 10% contributes nothing. If the sum exceeds one, the calculator divides each share by the sum. It does not redistribute missing stars when the sum is below one. Define clip(x) = min(1, max(0, x)). Each channel contributes

```text
cᵢ = pᵢ × clip(hᵢ × aᵢ × ℓᵢ)
H  = c_G + c_K + c_M
```

The relative HZ weight can exceed one (up to two); the combined efficiency cannot. The weight adjusts the contribution of the stellar class. It does not supply a planet occurrence rate or replace the planet-level habitable-zone (HZ) fraction. If those rates already reflect the same class differences, a neutral weight of one is a useful comparison.

With the Spin module off, H = 0.0722 + 0.1182775 + 0.092796 = 0.2832735. For ten billion starting stars and an age fraction of 0.75, this gives about 2.12 billion weighted eligible hosts. No planets have been counted yet.

### 2.2 Spin, obliquity and tides must follow the same stars

**Spin-Obliquity-Tide** replaces the separate rotation and tilt tests. It also removes the M-channel locking penalty by setting ℓ_M to one. The new spin test carries that risk. A selected Lunar Stabilizer affects the spin test through a boost, not a second requirement that every passing planet have a large moon.

Let m be the selected lunar fraction, or zero with the lunar card off, and b the boost for a stabilized system (default 1.40). The following expressions give the effective multiplier S among eligible hosts:

```text
B  = 1 + (b - 1)m
qᵢ = clip(B × sᵢ)
S  = (c_G q_G + c_K q_K + c_M q_M) / H    if H > 0
S  = 0                                      if H = 0
```

Without the host-channel module, the calculator uses the G coefficient alone for S. With channels, it caps survival **within each class** before weighting. Otherwise unused capacity in one class could compensate for survival above 100% in another. The product H × S counts only stars that pass both tests in the same class.

For the defaults with Spin on and the moon off, the M contribution rises to 0.16872. H becomes 0.3591975, but only about 19% of that weighted population passes the spin test:

```text
H × S = 0.0722 × 0.35 + 0.1182775 × 0.25 + 0.16872 × 0.08
      = 0.068336975
```

Add 1.6 planets per host, a rocky fraction of 0.25 and an HZ fraction of 0.21. With no other filters beyond the star count and age fraction above, the result is 10¹⁰ × 0.75 × 0.068336975 × 1.6 × 0.25 × 0.21 ≈ **43.1 million** physically filtered candidates. Turning on m = 0.70 gives B = 1.28 and H × S = 0.087471328, raising the estimate to **55.1 million**. The increase follows from the assumed benefit of stabilization. It is not evidence that moons improve habitability by 28%. The channel and spin coefficients are fixed within a run; vary them between runs to assess this assumption.

### 2.3 Moon and tilt without the combined Spin module

When both ordinary cards are active, requiring a large moon and a favorable tilt can penalize the same mechanism twice. [Lissauer, Barnes and Chambers (2012)](https://doi.org/10.1016/j.icarus.2011.10.013) investigated the obliquity of a moonless Earth. Such calculations do not establish that every stable planet needs a large moon.

Let t be the tilt fraction. The overlap control takes a percentage; divide it by 100 to get α. The joint fraction J moves from independent survival to the largest overlap consistent with the two fractions:

```text
J = (1 - α)mt + α min(m, t)
```

| Overlap setting | Joint survival for m = 0.70, t = 0.60 | Effective moon fraction among tilt survivors |
| --- | ---: | ---: |
| Blank or 0% | 0.42 | 0.70 |
| 50% | 0.51 | 0.85 |
| 100% | 0.60 | 1.00 |

For t > 0 the equation can retain t and use J/t for the moon. At t = 0 no planet passes both tests. The 50% setting raises the count by about 21% over independence. It does not mean half the planets have moons, nor is α a correlation coefficient. This control cannot describe negative association. If the scientific requirement is simply stable tilt regardless of its cause, leave the moon requirement off.

**An alternative: conditional branches.** Requiring a stabilizer and a favourable tilt is different from asking how often the tilt is favourable, whether or not a stabilizer exists. The optional switches inside Magnetic Field and Favorable Tilt use the law of total probability. They are off in the original scenarios. Let w be the fraction with a particular feature, a the probability of passing the test with that feature, and b the probability of passing it without the feature. Both branches refer to the same incoming population.

```text
P(pass) = w × a + (1 - w) × b
```

With Magnetic Field selected, **Atmosphere by field state** treats the magnetic fraction as w. At the example settings 0.50 × 0.60 + 0.50 × 0.50 = 0.55. This single atmosphere term replaces the magnetic multiplier and the separate Atmospheric Retention factor if present. It does not require the presence of a field. With Lunar Stabilizer and Favorable Tilt selected, **Tilt by moon state** gives 0.70 × 0.70 + 0.30 × 0.40 = 0.61. It replaces both the ordinary lunar and tilt fractions and their overlap adjustment. Rotation remains a separate input. Spin has priority and pauses this second mixture while it is active. Deselecting a required card pauses the corresponding mixture. Loading a preset resets both switches.

The branch probabilities are illustrative scenario assumptions, not estimated frequencies. They must lie in [0, 1]. Monte Carlo varies the prevalence where its bounds allow, keeping a and b fixed. If a = b, changing the prevalence has no effect; if a < b, the effect reverses. For the full Kepler/Gaia selection with both mixtures active, the deterministic expectation changes from 235,758.6 to approximately 376,652: the two separate products 0.50 and 0.70 × 0.60 are replaced by 0.55 and 0.61. The increase reflects different selection rules, not new evidence of more suitable planets.

### 2.4 Rocky composition, size and water

**Radius-Valley Rocky Prior** replaces the composition fraction and sets the separate size multiplier to one. The [California-Kepler Survey, Fulton et al. (2017)](https://arxiv.org/abs/1703.10375) identified a deficit near 1.5-2 Earth radii for planets with periods under 100 days. [Rogers (2015)](https://doi.org/10.1088/0004-637X/801/1/41) examined the probability of rocky composition using mass and radius constraints. A radius distribution alone does not determine the rocky fraction at the longer periods of many HZ orbits.

The combined prior defaults to 0.12 (card range 0.06-0.25). Compare the separate default product 0.25 × 0.55 = 0.1375. With 1.6 planets per host and an HZ fraction of 0.21, the separate route gives 0.0462 candidates per selected host; the combined route gives 0.04032. Multiplying both routes together would count the size selection twice. Neither route supplies the HZ test itself.

**Volatile Delivery + Water Retention** operates only when Surface Water is selected. It replaces 0.30 with the probability of delivery, 0.40 (0.15-0.70), times the probability of retention given delivery, 0.35 (0.10-0.60). The resulting fraction is 0.14. With Surface Water off, the module contributes one. [Tian and Ida (2015)](https://www.nature.com/articles/ngeo2372) illustrate why early water loss around M stars matters even for planets now in the HZ. Delivery alone does not establish a sustained surface ocean.

### 2.5 Six additional survival tests

The ranges below describe the controls, not measured confidence intervals or guarantees about the bounds of a particular Monte Carlo run. Each row introduces an extra requirement. A value of one passes the whole incoming population; a value of zero removes it.

| Module | Default and reference range | Question to ask of the remaining population |
| --- | --- | --- |
| Atmospheric Retention | 0.50 (0.10-0.80) | Can a secondary atmosphere persist over billions of years? Irradiation and escape speed both matter; see [Zahnle and Catling (2017)](https://arxiv.org/abs/1702.03386). |
| Long-term Geodynamic Stability | 0.15 × 0.70 × 0.50 = 0.0525 | Is there adequate geological cycling, sustained internal heating and stabilizing climate feedback? |
| Space Weather | 0.60 (0.15-0.90) | What fraction escapes additional damage from high-energy radiation or eruptive activity? [Tilley et al. (2019)](https://arxiv.org/abs/1711.08484) model repeated flares and atmospheric chemistry. |
| Prebiotic UV Window | 0.45 (0.10-0.70) | Is ultraviolet illumination suitable for the assumed photochemical pathway? [Rimmer et al. (2018)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6070314/) studied reactions relevant to RNA precursors. |
| Binary Star Filter | 0.65 (0.40-0.80) | Does the stellar configuration permit a suitable orbit? [Eggl et al. (2012)](https://arxiv.org/abs/1204.2496) model HZ orbits around one component of a binary. |
| GRB/SN Radiation Survival | 0.90 (0.75-0.95) | What fraction avoids disqualifying exposure to Galactic transients? See [Piran and Jiménez (2014)](https://doi.org/10.1103/PhysRevLett.113.231102) on gamma-ray bursts and [Gowanlock et al. (2011)](https://arxiv.org/abs/1107.1286) on supernovae. |

The geodynamic inputs are tectonic cycling (0.03-0.35), radiogenic heating (0.40-0.90) and climate feedback (0.20-0.75). Here “radio” means heat from radioactive decay. Decide whether the scenario specifically requires plate tectonics: [Foley and Smye (2018)](https://arxiv.org/abs/1712.03614) model carbon cycling under a stagnant lid. A strict plate requirement excludes that possibility by design.

The binary factor acts on **all** incoming systems. If a fraction d are binaries, singles all pass and a fraction u of binaries pass, enter (1 - d) + du. With d = 0.40 and u = 0.50 this is 0.80, not 0.50. The calculator does not perform that partition for you.

Likewise, the UV input is a fraction, not a computed spectrum, chemical yield or probability that life originates. None of these six tests establishes habitation, biological complexity, technology or detectability.

### 2.6 Acting on overlap warnings

The calculator checks twelve pairs for potentially duplicated requirements or shared mechanisms. Warnings are prompts to review the model; they do not automatically estimate how much of a loss the two tests share.

An optional card lists possible partners even when none is active. For example, selecting Rocky Planets, Orbital Stability, Magnetic Field and Lunar Stabilizer together does not, by itself, trigger any of the twelve pair rules. Adding Suitable Size can flag Rocky Planets; adding Favorable Tilt can flag Lunar Stabilizer. The absence of a warning means that no implemented rule matched the effective factors. It is not a statistical test of independence.

The equation marks all flagged terms in red. **Previous pair** and **Next pair** trace one pair at a time. The two arrowheads identify the endpoints, not a causal direction or a correlation coefficient. **Hide arrow** clears only the connector. Browsing the pairs changes neither the product nor the sampling law.

Select **Review & sources** under the equation to see the connections. Two pairs belong to the same group if a chain of shared filters connects them. This does not imply that every member is correlated with every other member. Each source describes a mechanism, not a transferable correction percentage. For example, [Lissauer et al. (2012)](https://doi.org/10.1016/j.icarus.2011.10.013) simulated tilt evolution without a moon. They did not measure the fraction of temperate planets that pass both requirements.

The preview evaluates two central products with all other settings held fixed. With independent lunar and tilt factors of 0.70 and 0.60, the product is 0.42. Requiring tilt alone gives 0.60, about 43% more than the starting product if the other factors are positive. That comparison changes the selection criterion. It is not evidence that the filters overlap by 43%. If a joint dependence scenario is already active, its actual product replaces 0.42 in the comparison.

Only confirmation changes the selected filters or activates the joint Radius-Valley prior. Use **Calculate** to refresh the simulation, or **Undo** to reverse the selection. Export JSON records the active connections, studies and comparisons in `overlap_scenarios.review`. The workspace restores confirmed choices, not a numerical discount. Comparisons are recalculated at current inputs, one change at a time. Never sum their percentages.

| Pair | A practical comparison |
| --- | --- |
| Lunar Stabilizer + Favorable Tilt | Use conditional overlap, or keep tilt alone. |
| M-star locking + Suitable Rotation | Use the coupled Spin module or remove the repeated rotation penalty. |
| Host activity + Space Weather | Apply only residual damage after the channel activity cut. |
| Radial supernova weighting + GRB/SN | The combined factor cannot isolate the residual burst risk. Use a separate estimate only if justified. |
| Rocky composition + Planetary Bioelement Accessibility | Retain only a distinct surface requirement after rocky selection, including the Radius-Valley route. |
| Radial metallicity + Planetary Bioelement Accessibility | Do not reapply a Galactic enrichment cut to the same population (Section 1.8). |
| Atmospheric Retention + Magnetic Field | Check whether magnetic protection is already assumed in the escape fraction. |
| Atmospheric Retention + Water Retention | Estimate water survival among planets that retained atmospheres. |
| Atmospheric Retention + Space Weather | Separate escape caused by irradiation from other losses. |
| Space Weather + Magnetic Field | Specify the shielding assumed in the exposure model. |
| Binary Star + Orbital Stability | Count binary perturbations only once. |
| Rocky composition + Suitable Size | Condition size on composition or use the combined rocky prior. |

Hold everything else fixed and replace a single independent multiplier x > 0 by one. The count changes by a factor 1/x: for 0.65 it rises by about 54%. That is the full effect of removing the filter, not an estimate of double counting. At zero the ratio is undefined. For coupled modules, recalculate both scenarios. Correlating uncertain inputs in a simulation does not repair a duplicate physical requirement in the equation.

### 2.7 Three diagnostics that leave the count unchanged

**Atmospheric Retention Distance (ARD).** This card compares selected cases from [Van Looveren et al. (2025), Figures 3 and 5](https://arxiv.org/pdf/2502.09702) for an Earth-mass planet. Inputs span 0.1-1.2 solar masses, 0.5-12 Gyr and CO₂-rich or N₂-rich atmospheres. For 99% CO₂, the model retention boundary crosses the outer HZ edge at about 1 or 2 Gyr around a 0.4-solar-mass star, versus 7 or 9 Gyr at 0.1 solar masses, for initially slow or fast rotation respectively. A planet may already have lost its atmosphere before that crossing. The card reports selected published comparisons, without interpolating a new distance or survival probability.

**Sensitivity Analysis (Tornado).** Enable the card before Calculate. For each sampled control X, after any heuristic adjustments but before formation of combined factors, the chart computes the Pearson correlation between log₁₀(X) and log₁₀(N) using centered sums of products and squares. This requires at least three draws; a series with a non-positive value or zero variance cannot be ranked. No rounding or positive floor is applied before taking logs. The chart ranks up to fourteen inputs by absolute correlation and scales bars to the largest. The five leading scores use 100 × |r|. A score of 80 means |r| = 0.80, not 80% of variance explained. Shared inputs and combined factors affect rankings. Check whether close rankings persist across seeds; the bars do not show sampling errors.

**Temporal Habitability Window.** At a selected Galactic radius R in kpc (1-20), this illustration assigns two waiting times in Gyr since model Galaxy formation. The later one sets the start; a second window allows another four billion years for development.

```text
t_met = 2 + 0.6R
t_SN  = max(1, 4 + 0.5(8 - R))
t₀    = max(t_met, t_SN)
W     = max(0, 13.5 - t₀)
W_late = max(0, 13.5 - t₀ - 4)
```

At 8 kpc the windows last 6.7 and 2.7 Gyr. At 20 kpc the assumed enrichment time is 14 Gyr, so both vanish. These are consequences of the chosen schedules, not measured ages of habitable systems.

The separate **formation history** chart for absolute Milky Way Exo-Earth estimates asks when candidates might have formed. It accumulates a fixed weight over 300 equal steps spanning 13.5 Gyr. For numerical time t in Gyr the weight is zero below 1.8 Gyr and otherwise

```text
g(t) = exp(-[ln(t/3)]² / (2 × 1.9²)) × tanh((t - 1.8)/2.5) / t
```

Dividing the running sum by the final sum makes the cumulative fraction end at one. This curve does not use the radius from the temporal card. Neither display adjusts the stellar age filter or determines how long an observable civilization survives.

## 3. Where the stars are: the Galactic annulus and its population

How many stars belong to a ring drawn on a map of the Milky Way? Its area alone cannot answer the question. Two rings of equal width cover different areas, and stellar surface density changes with distance from the Galactic centre. Even a measured density profile for one kind of star does not, by itself, give the number of all stars alive today. The calculator therefore separates **where to look**, **how to distribute the stars** and **how many stars to distribute**.

### 3.1 Choosing a region and an observer

The face-on view shows a movable annulus. Drag the inner and outer handles or enter the radii numerically. Both radii are measured from the Galactic centre, not from Earth. The illustration supplies orientation; its bright points and spiral arms are not the coordinates from which the calculator counts stars. The numerical model averages over Galactic longitude.

Let a and b denote the inner and outer radii in kiloparsecs (kpc), with 0 ≤ a < b. The controls allow an inner radius up to 20 kpc and an outer radius up to 30 kpc, subject to tighter limits for fitted profiles. Reversed boundaries are put in radial order with a notice. Equal boundaries define no area and cannot be used. The default 7-9 kpc ring is 2 kpc wide, with area π(9² - 7²) = 32π kpc².

The term *Galactic habitable zone* (GHZ) refers here to a modelled region of interest. [Lineweaver, Fenner & Gibson (2004)](https://arxiv.org/abs/astro-ph/0401024) studied how chemical enrichment, stellar ages and supernova exposure might jointly affect habitability over time. Their work motivates the choice of a solar-neighbourhood ring. The calculator neither reproduces their chemical evolution model nor treats either edge as an observed boundary to life. The GHZ is also distinct from the circumstellar habitable zone around an individual star.

The observer radius R₀ defaults to 8 kpc and can be set between 1 and 20 kpc. For scale, the [GRAVITY Collaboration (2019)](https://arxiv.org/abs/1904.05721) measured a distance of 8.178 kpc to the Galactic centre, with statistical and systematic uncertainties of 0.013 and 0.022 kpc. The round default is a modelling choice. Moving the observer changes the distance calculation, not the stellar population of a fixed ring. An observer need not be inside it.

### 3.2 Which number enters the equation?

At startup, **Stars in GHZ** supplies a manual 10 billion stars. The map can change the geometry used to estimate distances without changing that number. To make the ring determine the population, use the radial GHZ calculation. Its output replaces the manual number; the two are never multiplied. The advanced radial module can supply this normalization even when the manual star card is off. Without a population input or a replacement for it, a stellar yield cannot be interpreted as a Galactic count.

**Custom Galaxy X** lets the reader test a hypothetical galaxy. Simple scaling multiplies a stellar total of at least one by a GHZ fraction in [0, 1]. For example, 50 billion stars and a fraction of 0.12 give 6 billion before host filters. A zero fraction gives zero expected stars. An invalid total or missing fraction stops this calculation; it never invokes a manual fallback. Selecting a fitted profile enables radial integration with its own disk total. Explicitly choosing Simple or Manual switches off that integration so the displayed count source matches the active choice.

For a radial population in Galaxy X, the ring must fit inside the disk: diameter in light-years ≥ 2 × b × 3,261.56. The default 9 kpc outer radius therefore requires at least 58,709 ly. A diameter of 20,000 ly fails this test; 60,000 ly passes. The calculation stops on a mismatch rather than silently cutting off the ring. This check is geometric: it does not refit or truncate the Milky Way profile or change its normalization interval.

Galaxy X uses an observer specified relative to its centre. A radius outside its disk triggers a warning, not a hard constraint. Check the observer position independently of the ring fit. Its distance from Earth is descriptive information, not an offset to add to every nearest-neighbour result. The ordinary distance models and the optional weighted 3D signal model retain the specified ring and observer radius. The default 2D signal calculation uses a diameter-scaled ring for manual or simple Galaxy X scenarios without radial integration: its boundaries are 0.26 and 0.85 times half the diameter. Transferring a Milky Way profile to another galaxy is a hypothesis, not a measurement of that galaxy.

### 3.3 Integrating a surface density

Write q(R) for a non-negative radial surface-density shape, S for its normalization interval and Nₜₒₜ for the assumed number of stars on S. A thin ring has circumference 2πR and width dR. Its contribution must therefore include R, even when the graph of q itself is steepest near the centre. For a dimensionless weight w between zero and one, define

```text
M(x,y;w) = ∫ from x to y of 2πR q(R) w(R) dR
N(w)     = Nₜₒₜ × M(a,b;w) / M(S;1)
```

Here M(S;1) means the same integral over the full support with no environmental cuts. The ratio is dimensionless. Multiplying the entire profile by a constant leaves every result unchanged. Taking the full support with w = 1 returns the supplied total.

For the reference disk, q(R) = exp(-R/Rd). The scale length Rd defaults to 2.6 kpc and can range from 0.5 to 10 kpc. Integration by parts gives

```text
G(R)     = (1 + R/Rd) exp(-R/Rd)
M(a,b;1) = 2π Rd² [G(a) - G(b)]
S        = [0, 30 kpc]
```

The upper limit covers the full range of the radius controls; it is a modelling convention, not a measured Galactic edge. Earlier versions varied it with the outer radius b and scale length Rd. Keeping the interval fixed means that moving b no longer redistributes the same total over a different disk. At a given Rd, adjacent rings now add to the count for their union, up to numerical integration error. Changing Rd changes the density shape and its normalization integral, but not the interval. The three fitted profiles replace Rd and **all normalize on 3-20 kpc**. A ring outside that interval must be changed or the reference disk restored. A total estimated for the entire Galaxy, including bulge and halo, is not automatically a valid total for this disk interval.

### 3.4 Environmental weights inside the ring

The calculator assigns a smooth metallicity preference and a smooth survival factor to each radius. With σ(x) = 1 / [1 + exp(-x)] and R expressed numerically in kpc, the implemented functions are

```text
Z(R)   = 0.50 - 0.07 R                    in dex, a proxy for [Fe/H]
wZ(R)  = σ[(Z(R) - Zmin) / 0.05]         metallicity transition
wSN(R) = σ[0.8 (R - 4)]                  supernova survival proxy
N_GHZ  = N(wZ × wSN)
```

These are expected counts, not integer draws. Both deterministic and Monte Carlo calculations preserve fractional values. For example, a 19-20 kpc annulus with Zmin = +0.2 dex, 200 billion reference stars, Rd = 2.6 kpc and 100 bins gives about 0.203 weighted stars. Rounding before applying the other factors would incorrectly erase this contribution.

The threshold Zmin defaults to -1 dex, adjustable from -3 to +1 dex. The transition width is in dex and the survival slope is in inverse kpc. Each weight is one half at its midpoint. At R = 8 kpc the proxy gives -0.06 dex, so the default metallicity weight is almost one, whereas the survival weight is about 0.961. These functions are explicit scenario assumptions. Neither is a measured probability that a particular planet survives, and neither follows an individual star through its orbit. Adding a separate radiation-survival filter can penalize the same hazard twice.

The diagnostic counts use w = 1, wZ alone, wSN alone and their product. Call these N₀, NZ, NS and NZS. The last must not exceed either single-weight count. The reported sequential factors are NZ/N₀ and NZS/NZ when their denominators are positive. Multiplying two *marginal* averages instead would lose the shared dependence on radius. The code clips grid cells to the actual ring edges and uses five-point Gauss-Legendre integration for the density-weighted averages. The default is 100 radial bins; changing the resolution tests numerical stability, not observational uncertainty.

### 3.5 What the survey tabs contribute

Check the **applied profile**, not just the visible tab. An initially visible survey does not mean its distribution has replaced the manual population. Applying a supported profile activates the radial calculation. Viewing VVV/VVVX can leave a previously applied profile in force. Restoring the reference disk changes the density shape; it need not restore the original manual count. Recalculate after changing the model.

- **Gaia DR3 / AllWISE.** [Gaia DR3](https://arxiv.org/abs/2208.00211) lists about 1.81 billion sources. The calculator uses a selection-corrected red-clump fit from [Khanna et al. (2025), Table 4, Model 2](https://arxiv.org/html/2410.22036v2). Two components proportional to exp(-R/L - 3/R), with R and L in kpc, have scale lengths of 4.24 and 2.66 kpc. The implementation uses mixture coefficients 0.34 and 0.66 after component normalization. These coefficients do not prescribe exact fractions within any selected radial interval. The best coverage is approximately 3-14 kpc and within 2 kpc of the plane. Extending to 20 kpc and integrating over all heights requires extrapolation.
- **VVV / VVVX.** [ESO reports over 1.5 billion objects](https://www.eso.org/public/news/eso2413/) in infrared observations that reach dusty inner regions. This is valuable evidence about areas poorly sampled in visible light. The calculator has no matching, calibrated whole-disk number profile for this survey. The tab provides context only.
- **2MASS.** The [all-sky release](https://irsa.ipac.caltech.edu/data/2MASS/docs/releases/allsky/index.html) contains roughly 471 million point sources. The calculator vertically integrates the two disk components of [Chang, Ko & Peng (2011), equation 2 and Table 3](https://arxiv.org/pdf/1107.3884), omitting the halo. Thin and thick disks have radial scales of 3.7 and 5.0 kpc and heights of 0.36 and 1.02 kpc. The local thick-to-thin ratio of 0.07 is a volume-density ratio, not a surface fraction. Integration accounts for each height and a 0.025 kpc solar offset. The magnitude-limited, high-latitude sample constrains radial lengths only weakly.
- **APOGEE.** [Imig et al. (2025)](https://arxiv.org/abs/2507.17629) inferred population profiles from 203,197 red giants out to 20 kpc. The implementation uses 186 retained fits from the [published data](https://zenodo.org/records/16423243). It combines broken radial exponentials and radially varying heights, integrates to 5 kpc on either side of the plane, weights by local surface mass and interpolates a 0.005 kpc grid. The result traces initial stellar population mass. Using its shape for living-star counts assumes a spatially constant conversion despite differences in age, composition and stellar evolution.

The inventories overlap and must not be added. In each active survey model the user supplies the absolute number independently. Dust, crowding, luminosity selection, unresolved companions and population differences can all affect the transfer from tracers to the target population.

For the red-clump approximation, let cᵢ be a mixture coefficient, Lᵢ the scale length, and Rₕ = 3 kpc the central depletion scale. The surface profile used by the calculator can be written, up to a common constant, as

```text
Iᵢ = ∫₀^∞ R exp(-R/Lᵢ - Rₕ/R) dR
q(R) = Σᵢ (cᵢ/Iᵢ) exp(-R/Lᵢ - Rₕ/R).
```

The numerical constants Iᵢ are approximately 10.79 and 3.35 kpc². The factor 2π cancels in the count ratio. Integrating a component only over a finite annulus retains a different fraction of that component for each Lᵢ. The final normalization is therefore applied to the **mixture** on the supported interval. The published tracer model and this radial reduction are not interchangeable. In particular, transferring the shape to all stellar types does not transfer a measured number of Sun-like hosts.

### 3.6 A reproducible comparison

Set the radial total to 200 billion, use 7-9 kpc, the default weights and 100 bins, and retain only the 0.08 host and 0.75 age fractions after the stellar count. The three numerical columns below are in **billions of stars**. They are alternative model outputs, not survey measurements.

| Density shape | In ring before weights | After both weights | Eligible hosts after × 0.06 |
| --- | ---: | ---: | ---: |
| Reference exponential | 22.01 | 21.01 | 1.26 |
| Gaia / AllWISE | 36.72 | 35.09 | 2.11 |
| 2MASS | 34.37 | 32.85 | 1.97 |
| APOGEE | 29.12 | 27.77 | 1.67 |

Only the last three rows share the same normalization interval. Their range describes sensitivity to a choice of profile, not a confidence interval. The reference row changes both the shape and the support. With radial integration off and the original manual input restored, the corresponding figure is 0.60 billion eligible stars.

The low and high stellar totals bracket the central assumption. At fixed shape, multiply the unrounded weighted count by each endpoint divided by the central total. This linear rescaling does not apply to distances. The bracket is diagnostic by default. Separate Monte Carlo controls can vary the disk total and, for the reference exponential, its scale length. These scenario draws do not reconstruct a joint distribution for the fitted Galactic parameters. Record the applied source, support, stellar total, ring, observer, weights and sampling choices with any reported result.

### 3.7 Separating radial shape from the definition of the disk

The comparison above changes two things at once. Giving the reference exponential and a fitted profile the same number of stars assigns that number to different areas. To isolate the effect of profile shape, keep the target ring, environmental weights and stellar total fixed but define that total on the same interval for both profiles. This is a calculation for this paper, not an extra control in the interface.

With the reference scale length of 2.6 kpc, the fraction of the unweighted reference total that lies on the fitted profiles' support is

```text
F = [G(3) - G(20)] / [G(0) - G(30)] ≈ 0.675.
```

Since the ring lies wholly within both domains, its numerator stays fixed. Assigning the same total to the restricted domain multiplies the reference ring estimate by 1/F. Before environmental weights the adjusted result is about 32.6 billion. After weighting it is about 31.1 billion, leaving about 1.87 billion eligible hosts. To reproduce the weighted numerator independently, sum R exp(-R/Rd) wZ(R) wSN(R) ΔR at the midpoints of equal cells across the ring with ΔR = 0.0001 kpc. Divide by Rd² [G(3) - G(20)] and multiply by the assumed disk total.

The weighted Gaia-based value exceeds the original reference by about 67%, but exceeds the matched reference by only about 13%. Both ratios use the corresponding exponential estimate as denominator. The reduction is a consequence of normalization. It does not show that either profile is closer to the true density. If the task instead is to describe the **same physical disk** on a narrower interval, multiply the original total by F as well. The two factors then cancel and the ring count is unchanged.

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

## 5. How far away is the nearest member of the selected population?

An expected count is not a map. To infer a distance, the calculator must decide how many objects could occur, how they are distributed and where the observer stands. The result is a mean over hypothetical realizations of that model. It is not the distance to an identified astronomical object. With only stellar filters active the objects are eligible stars, not planets, inhabited worlds or transmitters.

### 5.1 Why a finite Galaxy changes the question

Let μ denote the expected **absolute** count in the modelled region. Treat the realized count K as a Poisson random variable with mean μ. Given K, place each object independently according to the same normalized spatial distribution. These are additional assumptions: a product of occurrence factors provides a mean, but does not establish a Poisson law.

Let F(r) be the fraction of that distribution inside an observer-centred circle or sphere of radius r. The expected number inside is Λ(r) = μ F(r). The probability of finding no objects inside follows by averaging (1 - F(r)) raised to the power K over the Poisson counts:

```text
P(empty within r) = exp(-μ) Σ from k = 0 to ∞ of [μ(1 - F(r))]ᵏ / k!
                  = exp(-Λ(r))
P(K ≥ 1)          = 1 - exp(-μ)
```

If the entire region is empty, the nearest object does not exist. Assigning it an infinite distance would make the unconditional mean infinite for any finite μ. Assigning it the far edge would invent an object there. Instead, subtract the probability of an empty region from the probability of an empty neighbourhood, then divide by the probability of a nonempty region. For nearest distance D and μ > 0 this gives

```text
S(r) = P(D > r given K ≥ 1)
     = [exp(-Λ(r)) - exp(-μ)] / [1 - exp(-μ)]

E[D given K ≥ 1] = ∫ from 0 to Dmax of S(r) dr
```

The integral sums the probabilities that D exceeds each successive distance. It has units of length. At r = 0 the survival probability is one; at the maximum possible separation Dmax it is zero. When μ is very small, the nonempty cases almost always contain a single object, so S(r) approaches 1 - F(r). This is different from assuming that the nearest object must be at the extreme edge of the Galaxy.

### 5.2 When no distance is displayed

- **Ring outside Galaxy X.** Every internal comparison uses the shared annulus. If its outer edge exceeds the galaxy radius, no nearest-distance model can use it. A simple or manual population estimate remains available because its normalization does not require the annulus. The radial population model itself requires a valid ring.

- **No absolute normalization.** A yield per star does not say how many stars were searched. The calculator withholds Galactic existence and distance claims. An incomplete model or invalid annulus must also be resolved first.
- **Expected count below one.** The main result reports the probability of at least one member instead of a distance. At μ = 0.1 this probability is about 9.52%. For positive μ the conditional mean still exists mathematically, but most such scenarios at μ = 0.1 would be empty. At μ = 0 the conditioning event is impossible. The display threshold of one is a reporting choice, not a physical transition.
- **No geometry selected.** Turning off all ordinary distance models leaves the population calculation intact. It does not turn the separate detection calculation into a nearest-neighbour model.

### 5.3 Locating the observer in a finite annulus

Use a, b and R₀ from Section 3. The nearest point of the annulus is at a distance g = max(0, a - R₀, R₀ - b). For every r below g the search region contains no part of the population and S(r) equals one. For example, an observer at 5 kpc looking for objects restricted to 7-9 kpc cannot have a neighbour closer than 2 kpc, about 6,523 light-years. Increasing the population cannot erase that gap.

In the radial model the surface weight is W(R) = q(R) wZ(R) wSN(R). At Galactocentric radius R, the fraction h of a complete circular ring inside the search circle follows from the cosine rule:

```text
h = 0                                       if r ≤ abs(R - R₀)
h = 1                                       if r ≥ R + R₀
h = arccos[(R² + R₀² - r²)/(2 R R₀)] / π    otherwise

F(r) = ∫ from a to b of 2πR W(R) h dR
       divided by ∫ from a to b of 2πR W(R) dR
```

The radius-zero point has zero area. The normalization ensures that the whole ring contains μ objects in expectation. The weights redistribute the selected count; they do not reduce it a second time. This also explains how a manual count can coexist with a radial distance estimate. Downstream filters are implicitly taken to preserve this spatial shape. A different radial distribution of the surviving population would require new weights.

### 5.4 What the geometry switches compare

All four ordinary models use the same μ, R₀, a and b. The uniform alternatives change how much of the population fits inside a given search radius.

| Model | Distribution and covered fraction |
| --- | --- |
| Radial, projected | Density-weighted area fraction from Section 5.3. All vertical separation is discarded. |
| 2D GHZ annulus | Uniform surface density. Subtract the search circle’s overlap with the inner disk from its overlap with the outer disk, then divide by π(b² - a²). |
| 3D GHZ disk | Uniform slab with full thickness T and observer in the midplane. Divide the search sphere’s intersection volume by π(b² - a²)T. |
| 3D GHZ shell | Uniform spherical shell. Subtract the inner sphere overlap from the outer one and divide by 4π(b³ - a³)/3. This is a geometry comparison, not a disk model of the Milky Way. |

The farthest separation is R₀ + b for either projected model and the spherical shell. For a slab it is √[(R₀ + b)² + (T/2)²]. The calculation uses 3,261.56 light-years per kpc.

The headline, interpretation and exported reference use the first enabled model in this order: **finite 3D disk, projected radial density, uniform 2D annulus, 3D shell**. The disk takes priority because it includes vertical separation, not because its uniform density is an observed map of the local neighbourhood. Its conditional mean is not a measurement of the nearest known star. Other enabled models remain visible for comparison. Changing this choice does not change the separate signal-arrival probability model in Section 6.

**Compare the radial model in 3D** isolates thickness without also switching to a uniform radial density. Keep the same projected distribution and assign heights independently and uniformly from -T/2 to +T/2. At height z, a search sphere cuts out a circle of radius √(r² - z²). Symmetry about the midplane gives

```text
Λ₃(r) = (2/T) ∫ from 0 to min(r,T/2) of Λ₂(√(r² - z²)) dz
```

This optional comparison keeps the population fixed. It does not change the spatial model for signals: select **Weighted radial disk, finite 3D** under **Where is Everyone?** separately to reuse the slab fraction F₃(r) = Λ₃(r)/μ for signal arrival. The vertical distribution is a simplifying assumption, not a recovery of the individual heights in the surveys.

### 5.5 What changes in practice?

Take the 7-9 kpc annulus, R₀ = 8 kpc, the reference exponential shape, default environmental weights and T = 1,000 light-years. The table shows conditional means in **light-years** at two fixed counts. The first is the manual startup stellar example. The second is a hypothetical population chosen to show the effect of dilution.

| Geometry | μ = 600 million | μ = 10,000 |
| --- | ---: | ---: |
| Projected radial | 0.668 | 163.7 |
| Uniform annulus | 0.668 | 163.5 |
| Uniform 3D disk | 6.72 | 263.0 |
| Uniform 3D shell | 25.1 | 984.3 |
| Radial with slab thickness | 6.72 | 263.1 |

The two projected models nearly coincide here because the local surface density happens to be close to the annular average. That agreement need not persist near a boundary. At the higher count, introducing thickness increases the radial estimate by about a factor of ten. Two objects can lie nearly on top of each other in projection and still be well separated vertically. A projected value is not a travel distance or a reliable signal delay.

For a numerical check, far from an edge a uniform plane of surface density λ has Λ(r) ≈ πλr². Integrating exp(-πλr²) gives a mean of 1/(2√λ). With 600 million objects spread over 32π kpc² this gives about 0.668 light-years, consistent with the finite calculation. In three dimensions the local volume instead grows as r³, so the distance scale varies approximately as the inverse cube root of density.

### 5.6 Numerical and interpretive limits

The solver adds the empty gap analytically, then integrates on a logarithmic distance grid with 1,800 steps. It evaluates differences of exponentials in a form that avoids subtracting nearly equal numbers. For projected search circles no larger than 0.001 kpc and entirely within the ring, the radial solver uses local surface density times circle area. Larger or boundary-crossing circles use numerical integration over the covered arcs.

A reported count within r is Λ(r), not a probability. Even Λ(r) = 1 corresponds to an unconditional probability of only about 63.2% of finding at least one object there. Nor must the expected count inside the mean nearest distance equal one.

When count quantiles are converted to a distance interval at fixed geometry, the higher count gives the nearer endpoint. This describes changes in the **conditional mean** under different count assumptions. It does not include the full scatter of realized nearest distances at a fixed count. Clusters, multiple planets around one host, spiral structure and local stellar neighbourhoods can violate the independent-placement assumption. No geometric option by itself establishes that a neighbour is inhabited, emitting, observable or reachable.

### 5.7 A three-dimensional control and two meanings of spread

Consider a uniform slab of full thickness T with the observer on the midplane. At sufficiently short distances a sphere lies entirely inside the annulus and between the faces of the slab. The volume within r is then 4πr³/3. Use a single length unit for the area and thickness. If a and b are the converted inner and outer radii and μ is the expected population, then

```text
ρ = μ / [π(b² - a²)T]                    objects per unit volume
c = 4πρ/3                                 inverse volume
P(D > r) = exp(-cr³)
r(p) = [-ln(1 - p)/c]^(1/3),   0 < p < 1.
```

Here D is the nearest distance, set to infinity if the finite disk is empty. The survival law holds up to the nearest boundary. For the unbounded homogeneous approximation, integration of the survival curve with t = cr³ gives E[D] = Γ(4/3)c^(-1/3). In the finite model use the nonempty conditioning in Section 5.1. The conditional quantile in the interior then uses p[1 - exp(-μ)] in place of p.

In the stellar example, T = 1,000 ly and the annular area is 32π times (3,261.56 ly)². This gives ρ ≈ 0.00056 per cubic light-year. The local mean is about 6.7 ly and the central 95% of nearest distances runs from about 2.2 to 11.6 ly. These distances are well within the closest face at 500 ly. Both the empty probability and the survival probability at that face are negligible here. The approximation would fail for a sufficiently sparse population or an observer close to an edge.

This interval describes **different placements at the same intensity**. It is an analytical check, not an additional interval shown by the calculator. Varying μ across simulations and converting each value to a conditional mean describes **different intensities**. A predictive distribution that includes both effects requires mixing the distance distributions themselves. For a common geometry with enclosed fraction F(r) and random total intensity M, the correct conditional CDF is

```text
P(D ≤ r | nonempty) = E[1 - exp(-M F(r))] / E[1 - exp(-M)].
```

This follows because a neighbour within r guarantees a nonempty population. The denominator must be positive. Empty realizations make no contribution to either probability. Averaging the separately conditioned CDFs with the original input weights would give too much weight to very sparse realizations. If the geometry also varies, use each realization's own F(r) inside the numerator.

## 6. From a possible world to a signal arriving now

A planet can exist without life. A planet with life may never produce a transmitter. Even when it does, the radiation may not reach the observer during the observation window. The calculator separates these questions. **Where is Everyone?** asks a specific one: under a stated transmission scenario, how likely is at least one signal to be arriving now from within a chosen reach?

### 6.1 Define the parent population first

The signal calculation requires a valid, finite, non-negative absolute candidate expectation with the planetary occurrence, rocky and habitable-zone stages represented. A stellar count, an incomplete planetary chain or a yield per star does not supply that input. A valid zero expectation implies zero signal probability. A missing population scale leaves the probability undefined.

Let N be the expectation at the **last selected stage**. The quantity `f_tx` is the assumed fraction of this population that produces a transmission episode during the model window. It has a different scientific meaning after Complex Life has been switched on. If N counts only rocky HZ candidates, the fraction absorbs all missing steps between those candidates and a transmitting civilisation. If N already counts complex-life worlds, those earlier steps must not be charged again. The calculator does not learn this fraction from non-detections.

| Signal scenario | Episode duration L (yr) | Search reach H (ly) | Fraction f_tx |
|---|---:|---:|---:|
| Pessimistic | 3,000 | 3,000 | 0.0001 |
| Optimistic | 30,000 | 30,000 | 0.01 |

These shortcuts are independent of the four planetary presets. Their matching numerical values for L and H are a convenience, not a physical law. Keep the two units separate.

### 6.2 Why lifetime is not a distance limit

The controls require an emission duration L between 0 and 10 billion years, a search reach H between 0 and 10 billion light-years, and a transmitter fraction between 0 and 1, inclusive. Leaving a field blank or exceeding a limit suspends signal estimates without discarding the population run. Zero is a valid assumption for each field.

Let the present be T = 13.5 billion years after the start of the assumed window. A source at distance d light-years has a propagation delay τ = d/c, numerically d years in these units. Draw one start time s uniformly from [0, T] and let the transmission run for L years. Its first and last wavefronts arrive at s + τ and s + τ + L. Reception at T therefore requires:

```text
s + τ ≤ T ≤ s + τ + L
s ∈ [T - τ - L, T - τ] ∩ [0, T]
p_time(d) = max(0, min(L, T - τ)) / T
```

For ordinary Galactic distances and short episodes this reduces to L/T. A ten-year signal sent a thousand years ago can be arriving now from a thousand light-years away. Its shell has thickness cL, not a maximum travel radius of cL. This distinction is also central to [Grimaldi et al. (2018)](https://arxiv.org/abs/1802.09399). In the calculator a source can have ceased transmitting long before the observation.

If τ ≥ T the signal cannot arrive within this model window. If L approaches T, the arrival probability varies with distance even inside the Galaxy. The finite time boundary then matters. These expressions assume straight propagation, one episode, uniform starts and a fixed duration. They do not model star-formation histories, repeat broadcasts, relativistic cosmology or biological delay distributions.

### 6.3 Combine time and spatial reach

In Galaxy X, every signal model using the shared ring requires it to fit inside the specified disk (Section 3). If it does not, the weighted 3D calculation is unavailable even when an independent simple population estimate exists. Selecting 2D with simple scaling instead uses the diameter proxy described below. The calculator does not silently switch geometries.

For an internal observer, let F(r) be the fraction of the parent population within distance r. In the default **uniform projected annulus**, the program subtracts the search circle’s intersection with the inner disk from its intersection with the outer disk and divides by the area of the ring. It caps the reach at the farthest point. A circle wholly in the inner hole covers nothing. A circle enclosing the whole ring gives F = 1.

The Milky Way signal calculation uses the editable boundaries, initially 7-9 kpc, even when the radial population integrator is off. In manual or simple Galaxy X mode without that module the 2D model uses a diameter-scaled ring instead. Both exposed galaxy modes use a model observer. An Earth-Galaxy X distance, if recorded, is metadata: it does not switch the calculation to reception at Earth.

**Weighted radial disk, finite 3D** uses a sphere centred on the midplane observer and the nonuniform slab of Section 5.4. Set μ = 1 there to obtain F(r) = Λ₃(r). This option always uses the shared editable annulus, including for Galaxy X; it does not use a diameter-scaled proxy. The normalized density redistributes N without applying the environmental cuts twice. The same F is used for reach, timing, nearest arriving distance and probability summaries. Neither spatial option models the actual sensitivity or pointing history of a survey.

Write A(H) for the share of all potential transmitters that meet both timing and reach conditions, before multiplying by the transmitter fraction. Here dF(r) weights each thin distance shell by its share of the model population.

```text
A(H) = ∫ from 0 to H of p_time(r) dF(r)
     = F(H) × L/T                     when timing is constant and L ≤ T

N_tx       = N × f_tx                  expected episode producers
N_within   = N_tx × F(H)               in reach, regardless of epoch
λ          = N_tx × A(H)               signals arriving now in reach
P(0)       = exp(-λ)
P(≥1)      = 1 - exp(-λ)
```

The last two lines impose a Poisson count model. They do not follow from the multiplication alone. When the temporal weight varies, the implementation integrates the covered fraction across the changing part of the window, splitting the range at circle tangencies. It uses a numerically stable exponential difference for very small λ. For a valid positive population, zero duration or a zero transmitter fraction gives λ = 0. An arbitrarily large reach cannot bring in more than the entire population.

### 6.4 A numerical example with six cards

Keep the 50.4 million rocky HZ candidates from Section 1. Use the default projected 2D model, the 8 kpc observer, the 7-9 kpc ring, and the optimistic signal settings. The receiver reaches 30,000 ly, about 9.20 kpc, in a circle **about the observer**, not the Galactic centre.

```text
F(H) = 0.38887159                         about 38.9% of the ring
L/T  = 30,000 / 13,500,000,000          ≈ 2.2222 × 10^(-6)
A(H) ≈ 8.64159 × 10^(-7)
N_tx = 50,400,000 × 0.01                = 504,000
λ    = 504,000 × A(H)                   ≈ 0.43554
P(≥1)                                    ≈ 35.31%
```

With the full Kepler/Gaia selection the same assumptions give λ ≈ 0.002037 and P(≥1) ≈ **0.204%**. The change comes from the parent count, not from an improvement in the receiver. Holding the same numerical transmitter fraction after adding habitability filters is itself a scenario decision.

Inverting the equation gives `f_tx = 1 / (N × A)` for a mean of one signal when the denominator is positive. For the six-card example this is about 2.30%. A required fraction above one is impossible under the stated assumptions. A mean of one implies only 63.2% probability of at least one signal. For 50% the required mean is ln 2, about 0.693.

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

## 7. Numerical results, replication and sensitivity

### 7.1 Run the example from a clean page

1. **Identify the question.** Start in Research view. Open Filters and confirm the three selected stellar cards. The choice between Basic view and Research view changes the presentation. It does not define the scientific scenario. Inspect active modules even if their controls are hidden.
2. **Choose the population.** For the first row below, leave the starting cards alone. For the second row, start again and add Planets per Star, Rocky Planets (under **Optional Filters**) and Habitable Zone. For each of the other four rows, start from a clean page and explicitly load the named preset. Leave Planetary Bioelement Accessibility off in all six runs. Section 1.8 reports the separate comparison with this card on. Do not copy just the visible values from a different run.
3. **Check the region.** Retain the Milky Way settings, the initial ring and observer, the manual base star input and no advanced replacements. Leave **Use annulus to calculate star count** (Radial GHZ Integrator) off. Do not activate a catalogue profile. The **Radial density model (2D)** distance comparison can remain checked. It does not replace the manual count. Check the equation, including the small effective values next to its terms.
4. **Set Sampling.** Use 2,000 iterations, the balanced baseline, 50% uncertainty, adaptive log/logit-normal sampling, standard Monte Carlo, independent inputs and the automatic sampling basis. Set **Seed Mode** to **Fixed** and enter **218042** after selecting the scenario. Leave the endpoint comparison and the four-seed precision check off. A random seed is useful for independent replications, but will not usually reproduce this table. Leave the optional disk and split-log controls off. Use the default projected signal geometry for these examples.
5. **Choose Calculate once.** The application evaluates the deterministic equation and the simulation, then updates the applicable distance and interpretation panels. Wait for the run to finish. Check the output noun, the sampling basis and the validity messages before interpreting the number. Where available, the signal examples use L = 30,000 yr, H = 30,000 ly and f_tx = 0.01.
6. **Preserve the run.** Go to Export. Save the settings snapshot and, for an independent numerical check, the sample data. After any change to the population or sampling controls, recalculate before exporting conclusions.

### 7.2 Six reference runs

These rows come from the browser implementation, not a separately fitted distribution. Each uses a fresh browser context with the same seed. The first two runs resolve to `modifiedPresetLocal` because their selection differs from the full baseline. The four explicit preset loads resolve to `presetLocal`. The sample quantiles describe model expectations, not directly observed populations. Rounding is for comparison with the display; the accompanying example data retain the underlying numbers.

| Run | Deterministic | Median | Mean | 2.5% | 97.5% |
| --- | ---: | ---: | ---: | ---: | ---: |
| Three cards | 600,000,000 | 602,000,000 | 714,000,000 | 202,000,000 | 1,850,000,000 |
| Six cards | 50,400,000 | 49,300,000 | 62,400,000 | 14,300,000 | 183,000,000 |
| Kepler/Gaia | 236,000 | 208,000 | 293,000 | 46,600 | 1,100,000 |
| Consensus | 138,000 | 122,000 | 173,000 | 26,800 | 659,000 |
| High-End | 60,200,000 | 53,300,000 | 70,100,000 | 14,700,000 | 234,000,000 |
| Pessimist | 0.000136 | 0.00013 | 0.000219 | 1.75 × 10^(-5) | 0.00101 |

The three-card run and the six-card run are intentionally **not** estimates of the same quantity. The next two rows select rocky HZ candidates using physical and surface-water filters. Neither includes a separate bioelement requirement. The last two include Complex Life. Even within a common output class the parent samples and assumed fractions can differ.

In the Rare Earth run, none of the 2,000 sampled expectations reached one. That does not assign zero probability to a realised population. For example, at the central inputs alone the extra Poisson assumption gives 1 - exp(-0.00013608) ≈ 0.00013607, or about 0.0136%. The empirical fraction of parameter draws above a threshold and a probability of existence under a count model answer different questions.

### 7.3 Read the results in order

Start with **Population and assumptions** in the interpretation. The same fields appear as `population_scope` in the full JSON and the Monte Carlo data package. These notes follow the active model, including host and radius-valley replacements. A survey comparison is not a hidden restriction on any input. The code cannot infer whether an entered star count has already passed an age cut or transform microlensing masses and separations into a matching transit radius and period selection. Record those assumptions alongside your snapshot.

**Results and Interpretation.** Begin with the deterministic value (DT), then examine the Monte Carlo median (q50), arithmetic mean and interval. The interpretation switch changes which population estimate is used in the explanation. It is not a request for a new simulation. A large difference between mean and median is a reason to inspect the upper tail. Do not call either of them a maximum-likelihood estimate.

**Analysis.** Inspect the running multiplication and the layer breakdown. Check where the unit first changes from stars to planets. Identify both omitted and replaced terms. The Calculation Console provides a numerical trail for this configuration. Use the distribution plot to see the spread and the exceedance curve to ask how often the sampled expectation reaches a threshold. If the scenario uses projected distances, check the finite-thickness comparison before describing a three-dimensional separation.

**History.** The browser stores a limited local record where storage is available. The comparison uses the latest two entries and can show added or removed terms. It reports a relative median change only for compatible, current, non-exploratory entries with the same result stage and galaxy and a positive baseline median. A displayed percentage can reflect several changed assumptions or sampling variation. It is not a controlled estimate of one card's causal effect. Clearing browser data, switching origins or using another device can remove access to the history.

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

### 7.6 A controlled experiment on numerical precision

**Question.** Does changing the way probability is distributed inside the same input limits matter more than changing the pseudorandom seed? The test case is the rocky HZ product. It has a known central value, strictly positive factors and no coupled replacement modules. It is also simple enough to integrate the moments of one sampling law analytically.

**Design.** Keep all six inputs, their local bounds, the host definition and the standard independent engine fixed. Compare the adaptive law with a uniform distribution on each local transformed scale. This is not the global uniform stress preset. Run each law with 2,000 and 20,000 draws. In each cell use eight seeds given by 218042 + 7919j, with j from 0 to 7. These choices give 32 runs and 352,000 model evaluations in the replication experiment. The first adaptive run reproduces the six-card row in Section 7.2 and is not additional evidence for it.

We reuse the seed list across cells. This makes the comparison reproducible but does not make the cells independent. At a fixed law the short run may be a prefix of the longer stream. A change of law can change how pseudorandom numbers are consumed. We therefore compare descriptive statistics within each design, without applying an independent-samples significance test across cells.

**Outcome.** For each run, calculate the two endpoints of the central 95% interval, the median and the arithmetic mean. The entries below are averages of those run statistics in **millions of modelled rocky HZ candidates**. For example, the upper column is the average of eight separate upper quantiles. It is not a quantile of a pooled sample.

| Law | Draws per run | Lower | Median | Upper | Mean |
| --- | ---: | ---: | ---: | ---: | ---: |
| Adaptive | 2,000 | 13.6 | 49.7 | 183 | 62.1 |
| Adaptive | 20,000 | 13.2 | 49.4 | 183 | 62 |
| Local uniform | 2,000 | 9.41 | 49 | 255 | 70.1 |
| Local uniform | 20,000 | 9.18 | 48.7 | 256 | 70.1 |

<!-- interval-figure -->

With the larger design, the medians differ by less than 2%, while the uniform upper endpoint is about 40% higher and the lower endpoint about 30% lower than under the adaptive law. The means differ by about 13%. The central inputs were unchanged. A reader who compared only the medians would miss much of the sensitivity of the tails.

**Numerical scatter.** Let tⱼ denote one reported statistic for seed j. Let t̄ be the average across the eight seeds. The table gives the sample standard deviation across seeds divided by the positive average, expressed as a percentage:

```text
s² = Σⱼ(tⱼ - t̄)² / (J - 1),     J = 8
relative scatter = 100 s / t̄.
```

| Law | Draws per run | Lower | Median | Upper | Mean |
| --- | ---: | ---: | ---: | ---: | ---: |
| Adaptive | 2,000 | 3.3% | 1.1% | 3.3% | 1.1% |
| Adaptive | 20,000 | 2% | 0.64% | 0.58% | 0.53% |
| Local uniform | 2,000 | 4.5% | 1.4% | 3.1% | 1.5% |
| Local uniform | 20,000 | 2.2% | 0.72% | 0.91% | 0.67% |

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

| Effective input | Lower | Upper | First order | Total effect |
| --- | ---: | ---: | ---: | ---: |
| `N_GHZ` | 3,330,000,000 | 30,000,000,000 | 0.415 | 0.574 |
| `f_sun_type` | 0.0417 | 0.148 | 0.144 | 0.242 |
| `f_sun_age` | 0.69 | 0.802 | 0.00209 | 0.00397 |
| `N_p_star` | 1.19 | 2.16 | 0.0332 | 0.0612 |
| `f_composition` | 0.143 | 0.4 | 0.0941 | 0.165 |
| `f_orbit` | 0.117 | 0.347 | 0.105 | 0.182 |

The first-order indices account for about 79% of the variance. The remaining 21% consists of interaction terms in this product, even though its inputs are statistically independent. For instance, raising the stellar normalization increases the absolute number of candidates affected by a change in the rocky fraction. This arithmetic interaction is not a correlation between stellar density and composition.

The manual stellar normalization alone accounts for about 42% of variance at first order and participates in about 57% when interactions are included. Its wide local band matters. Replacing the manual input with a fixed stellar count removes its variance contribution entirely. The ranking is conditional on the assigned ranges, scales and independence structure, not an astrophysical ranking of the importance of stars, ages or orbits.

These are analytical population indices for **local uniform sampling**. The sensitivity panel estimates indices numerically and may use a different input law. Compare estimates only after matching the distribution and bounds. Section 4.7 describes uncertainty for finite designs. No resampling error bar is appropriate for the closed-form indices conditional on these bounds.

### 7.9 Scope of the computational checks

The numerical supplement reports all replicate seeds and statistics. The experiment checks that a consistent set of effective bounds, central values, independent engine and requested sample sizes was retained. It compares a programmatic run against the interactive run at the same seed. The two paths share the calculator's generator. Agreement tests consistency, not independent code replication. The moment calculation is separate from the sampler but uses the bounds read from it. It cannot reveal whether those are the most defensible bounds for the Galaxy.

A failure to reproduce the first run calls for a check of the source fingerprints and resolved configuration before a physical explanation. A failure confined to the uniform mean calls for checking which coordinate was sampled uniformly. An observational discrepancy after numerical checks pass raises a different question: whether the targets, selection functions and assumed mechanisms correspond to the data.

## 8. What can be concluded?

### 8.1 A defensible interpretation

A useful result specifies a population, its denominator, a model and an uncertainty convention. The following is an example of a report for the six-card calculation.

> We considered an assumed population of 10 billion stars in a selected Galactic region. Our scenario retained 8% as Sun-like hosts and 75% of those as old enough. At 1.6 planets per eligible host, with a rocky fraction of 0.25 and an HZ fraction of 0.21 among rocky planets, the deterministic expectation was 50.4 million rocky HZ candidates. In 2,000 independent Monte Carlo iterations with seed 218042 and the baseline uncertainty settings in Section 7, the median model expectation was about 49.3 million and the central 95% of sampled expectations extended from 14.3 to 183 million. This interval describes the adopted input model. No atmosphere, surface-water or life criterion was applied.

For the signal experiment a separate sentence is necessary: under a **hypothetical** transmitter fraction of one per cent, a 30,000-year lifetime and a 30,000-light-year reach, the deterministic candidate count implies a 35% probability of at least one signal arriving now in an idealised projected geometry. It would be incorrect to shorten this to “a 35% chance of finding extraterrestrial life”.

### 8.2 How to challenge the result

- **Test the denominator.** Recalculate with the same planet definition for each host type. A cool-star sample such as [Dressing & Charbonneau (2015)](https://arxiv.org/abs/1501.01623) is not interchangeable with a solar-temperature sample. Check the occurrence denominator before comparing rates.
- **Test dependence.** For a suspected overlap, compare a model with one condition, a model with both, and a model that uses an explicit conditional fraction or joint treatment. Keep track of which populations have changed. A narrow simulation interval around a duplicated requirement is not reassuring.
- **Test space separately.** First change only the density shape at a common stellar total and radial support. Then vary the total. Finally hold the count fixed and change the observer or thickness. This separates uncertainty in *how many* objects there are from uncertainty in *where* they lie.
- **Test the weakest assumptions.** For an uncomplicated product, ∂ln N/∂ln x = 1 for every positive, independent multiplier x. Equal elasticity does not imply equal scientific importance. An uncertain factor spanning six orders of magnitude can dominate a precisely measured factor with the same elasticity. At zero the log derivative is undefined; for coupled inputs the simple rule need not apply.
- **Test an observable prediction.** An empirical comparison would need a defined survey, its stellar selection, detection efficiency, false positives and uncertainty on the observed counts. The appropriate comparison is to the detections predicted *after* applying that observation model. The six reference runs test software behaviour, not agreement with a survey.

### 8.3 Scope and limitations

The interface assembles a conditional model from heterogeneous evidence. It does not simulate the dynamical history of every planetary system, infer a joint distribution of atmosphere and climate, or observe the transition to biology. Sampling can propagate a specified dependence model but cannot discover a missing one. Increasing the number of draws reduces numerical uncertainty; it does not narrow genuine ignorance about a mechanism.

### 8.4 Conclusions

The disk comparison shows how a choice of denominator can masquerade as a change in Galactic structure. Restricting the same exponential law to the same support as the tracer profiles removes much of the apparent difference in the selected ring. A useful next observation would constrain a population on that same support, including the conversion from tracers to the host types of interest.

The replicated experiment addresses a different ambiguity. Increasing the number of draws reduces run-to-run variation, but two laws on identical input bounds still yield very different tail estimates. Under the local uniform law, an independent moment calculation explains both the mean and the substantial interaction component of the variance. In this example a better stellar normalization would reduce a major source of uncertainty. It would leave the conversion from planetary conditions to a transmitting population unmeasured.

Finally, the projected, three-dimensional and signal-arrival models answer different questions. None alone predicts a successful survey. A claim about detection requires a target definition, observing schedule, sensitivity model and an account of the conditions under which a source transmits.

The question in the title therefore has no single numerical answer in this calculator. Its strongest use is comparative: identify the event being counted, make its assumptions inspectable, and find which new observation or better conditional model would most change the conclusion.

### 8.5 Software, data availability and review status

The calculations use *Are We Alone in the Universe? Earth-like Planet Calculator*, version **v2.22.2**. The numerical supplement records the effective inputs, seeds, example results, replicated statistics and source fingerprints. The experiment scripts are included alongside the manuscript. Data from the stellar surveys enter through published models or comparison material; this study does not redistribute the underlying catalogues or perform a new fit to them.

The [versioned source and numerical supplement](https://github.com/jerseroman/are-we-alone-in-the-universe/tree/v2.22.2/paper/methods-2222) and the [verification record](https://github.com/jerseroman/are-we-alone-in-the-universe/blob/v2.22.2/docs/VERIFICATION_v2.22.2.md) accompany this edition. The software citation specifies AGPL-3.0-only. The [software archive across versions](https://doi.org/10.5281/zenodo.20474527) and [public calculator](https://www.arewealoneintheuniverse.com/) identify the project, not necessarily this revision. This is a methods manuscript for review, not a peer-reviewed validation or a report of new astronomical detections.

## References and further reading

**Selected sources for the model tests.** These studies supply the observational context. The comparisons and repeated simulations in this paper are calculations with the software, not results quoted from these studies.

- Hsu, D. C., Ford, E. B., Ragozzine, D. and Ashby, K. (2019). [Occurrence rates from Kepler DR25 and Gaia DR2 for FGK stars](https://doi.org/10.3847/1538-3881/ab31ab). *The Astronomical Journal*. Detection and vetting efficiencies.
- Khanna, S. et al. (2025). [The old stellar disc traced by the red clump](https://arxiv.org/html/2410.22036v2). Table 4, model 2. Component scales and mixture used for the Gaia comparison.
- Imig, J. et al. (2025). [APOGEE profiles of Galactic stellar populations](https://doi.org/10.3847/1538-4357/adf723). *The Astrophysical Journal*, 990, 203. Correction for survey selection and the distinction between tracer populations and total stellar counts.
- Wright, J. T., Kanodia, S. and Lubar, E. G. (2018). [Completeness in a multidimensional radio search](https://doi.org/10.3847/1538-3881/aae099). *The Astronomical Journal*, 156, 260.
- Price, D. C. et al. (2020). [Breakthrough Listen observations of nearby stars](https://doi.org/10.3847/1538-3881/ab65f1). *The Astronomical Journal*, 159, 86. Example of a search with a specific observing band and drift range.

**Parameter registry.** The links beside each method identify its supporting study, archive or numerical reference. The following additional index is drawn from the software's parameter registry. It groups sources by first author or catalogue name. A reference can motivate a mechanism without measuring the number assigned to its card. The exact numerical settings used in this edition are given in Sections 1 and 7.

- **Barnes 2017.** [Tidal locking of habitable exoplanets](<https://doi.org/10.1007/s10569-017-9783-7>)
- **Berger et al. 2020.** [The Gaia-Kepler Stellar Properties Catalog. II. Planet Radius Demographics as a Function of Stellar Mass and Age](<https://doi.org/10.3847/1538-3881/aba18a>)
- **Bryson et al. 2021.** [The Occurrence of Rocky Habitable-zone Planets around Solar-like Stars from Kepler Data](<https://doi.org/10.3847/1538-3881/abc418>)
- **Cassan et al. 2012.** [One or more bound planets per Milky Way star from microlensing observations](<https://doi.org/10.1038/nature10684>)
- **Cuk & Stewart 2012.** [Making the Moon from a Fast-Spinning Earth: A Giant Impact Followed by Resonant Despinning](<https://doi.org/10.1126/science.1225542>)
- **Dressing & Charbonneau 2015.** [The Occurrence of Potentially Habitable Planets Orbiting M Dwarfs Estimated from the Full Kepler Dataset and an Empirical Measurement of the Detection Sensitivity](<https://doi.org/10.1088/0004-637X/807/1/45>)
- **Driscoll & Bercovici 2014.** [On the thermal and magnetic histories of Earth and Venus: Influences of melting, radioactivity, and conductivity](<https://doi.org/10.1016/j.pepi.2014.08.004>)
- **Edson et al. 2011.** [Atmospheric circulations of terrestrial planets orbiting low-mass stars](<https://doi.org/10.1016/j.icarus.2010.11.023>)
- **Eggl et al. 2012.** [An analytic method to determine habitable zones for S-type planetary orbits in binary star systems](<https://ui.adsabs.harvard.edu/abs/2012ApJ...752...74E/abstract>)
- **Foley & Smye 2018.** [Carbon Cycling and Habitability of Earth-Sized Stagnant Lid Planets](<https://doi.org/10.1089/ast.2017.1695>)
- **Fulton et al. 2017.** [The California-Kepler Survey. III. A Gap in the Radius Distribution of Small Planets](<https://doi.org/10.3847/1538-3881/aa80eb>)
- **Gaia DR3 2022.** [Gaia Data Release 3: Summary of the content and survey properties](<https://doi.org/10.1051/0004-6361/202243940>)
- **Gowanlock et al. 2011.** [A Model of Habitability Within the Milky Way Galaxy](<https://doi.org/10.1089/ast.2010.0555>)
- **Henry 2006.** [The Solar Neighborhood. XVII. Parallax Results from the CTIOPI 0.9 m Program: 20 New Members of the RECONS 10 Parsec Sample](<https://doi.org/10.1086/508233>)
- **Hinkel et al. 2020.** [The Influence of Stellar Phosphorus on Our Understanding of Exoplanets and Astrobiology](<https://doi.org/10.3847/2041-8213/abb3cb>)
- **Hsu et al. 2019.** [Occurrence Rates of Planets Orbiting FGK Stars: Combining Kepler DR25, Gaia DR2, and Bayesian Inference](<https://doi.org/10.3847/1538-3881/ab31ab>)
- **Kipping 2020.** [An objective Bayesian analysis of life’s early start and our late arrival](<https://doi.org/10.1073/pnas.1921655117>)
- **Kopparapu et al. 2013.** [Habitable Zones around Main-sequence Stars: New Estimates](<https://doi.org/10.1088/0004-637X/765/2/131>)
- **Korenaga 2010.** [On the likelihood of plate tectonics on super-Earths: does size matter?](<https://doi.org/10.1088/2041-8205/725/1/L43>)
- **Krijt et al. 2022.** [Chemical Habitability: Supply and Retention of Life's Essential Elements During Planet Formation](<https://arxiv.org/abs/2203.10056>)
- **Laskar et al. 1993.** [Stabilization of the Earth’s obliquity by the Moon](<https://doi.org/10.1038/361615a0>)
- **Leconte et al. 2015.** [Asynchronous rotation of Earth-mass planets in the habitable zone of lower-mass stars](<https://doi.org/10.1126/science.1258686>)
- **Lineweaver et al. 2004.** [The Galactic Habitable Zone and the Age Distribution of Complex Life in the Milky Way](<https://doi.org/10.1126/science.1092322>)
- **Lingam & Loeb 2019.** [Colloquium: Physical constraints for the evolution of life on exoplanets](<https://doi.org/10.1103/RevModPhys.91.021002>)
- **Linsenmeier et al. 2015.** [Climate of Earth-like planets with high obliquity and eccentric orbits: Implications for habitability conditions](<https://doi.org/10.1016/j.pss.2014.11.003>)
- **Lissauer et al. 2011.** [Architecture and Dynamics of Kepler’s Candidate Multiple Transiting Planet Systems](<https://ui.adsabs.harvard.edu/abs/2011ApJS..197....8L/abstract>)
- **Lissauer et al. 2012.** [Obliquity variations of a moonless Earth](<https://doi.org/10.1016/j.icarus.2011.10.013>)
- **Matteucci 2012.** [Chemical Evolution of Galaxies](<https://doi.org/10.1007/978-3-642-22491-1>)
- **Mulders et al. 2015.** [The snow line in viscous disks around low-mass stars: implications for water delivery to terrestrial planets in the habitable zone](<https://arxiv.org/abs/1505.03516>)
- **NASA Exoplanet Archive: tau Ceti.** [NASA Exoplanet Archive: tau Cet system overview and dispositions](<https://exoplanetarchive.ipac.caltech.edu/overview/tau%20Cet>)
- **NASA Exoplanet Archive: ups And.** [NASA Exoplanet Archive: ups And system overview and dispositions](<https://exoplanetarchive.ipac.caltech.edu/overview/ups%20And>)
- **Noack & Breuer 2014.** [Plate tectonics on rocky exoplanets: influence of initial conditions and mantle rheology](<https://doi.org/10.1016/j.pss.2013.06.020>)
- **Owen & Wu 2017.** [The Evaporation Valley in the Kepler Planets](<https://doi.org/10.3847/1538-4357/aa890a>)
- **Piran & Jiménez 2014.** [Possible Role of Gamma Ray Bursts on Life Extinction in the Universe](<https://doi.org/10.1103/PhysRevLett.113.231102>)
- **Prantzos 2008.** [On the Galactic Habitable Zone](<https://doi.org/10.1007/s11214-007-9236-9>)
- **Raghavan et al. 2010.** [A survey of stellar families: multiplicity of solar-type stars](<https://doi.org/10.1088/0067-0049/190/1/1>)
- **Ranjan et al. 2017.** [The Surface UV Environment on Planets Orbiting M Dwarfs: Implications for Prebiotic Chemistry and the Need for Experimental Follow-up](<https://doi.org/10.3847/1538-4357/aa773e>)
- **Ranjan et al. 2022.** [UV Transmission in Natural Waters on Prebiotic Earth](<https://doi.org/10.1089/ast.2020.2422>)
- **Raymond et al. 2004.** [Making other earths: dynamical simulations of terrestrial planet formation and water delivery](<https://doi.org/10.1016/j.icarus.2003.11.019>)
- **Reylé et al. 2021.** [The 10 parsec sample in the Gaia era](<https://doi.org/10.1051/0004-6361/202140985>)
- **Ribas et al. 2005.** [Evolution of the solar activity over time and effects on planetary atmospheres. I. High-energy irradiances (1-1700 Å)](<https://doi.org/10.1086/427977>)
- **Rimmer et al. 2018.** [The origin of RNA precursors on exoplanets](<https://doi.org/10.1126/sciadv.aar3302>)
- **Rogers 2015.** [Most 1.6 Earth-radius Planets are Not Rocky](<https://doi.org/10.1088/0004-637X/801/1/41>)
- **Sandberg et al. 2018.** [Dissolving the Fermi Paradox](<https://arxiv.org/abs/1806.02404>)
- **Sawala et al. 2025.** [No certainty of a Milky Way-Andromeda collision](<https://doi.org/10.1038/s41550-025-02563-1>)
- **Segura et al. 2010.** [The effect of a strong stellar flare on the atmospheric chemistry of an Earth-like planet orbiting an M dwarf](<https://doi.org/10.1089/ast.2009.0376>)
- **Shields et al. 2016.** [The habitability of planets orbiting M-dwarf stars](<https://doi.org/10.1016/j.physrep.2016.10.003>)
- **Steffen et al. 2012.** [Transit timing observations from Kepler - VII. Confirmation of 27 planets in 13 multiplanet systems via transit timing variations and orbital stability](<https://doi.org/10.1093/mnras/sts090>)
- **Tamayo et al. 2020.** [Predicting the long-term stability of compact multiplanet systems](<https://pmc.ncbi.nlm.nih.gov/articles/PMC7414196/>)
- **Tian & Ida 2015.** [Water contents of Earth-mass planets around M dwarfs](<https://doi.org/10.1038/ngeo2372>)
- **Tian 2015.** [Atmospheric Escape from Solar System Terrestrial Planets and Exoplanets](<https://doi.org/10.1146/annurev-earth-060313-054834>)
- **Tilley et al. 2019.** [Modeling Repeated M-dwarf Flaring at an Earth-like Planet in the Habitable Zone](<https://doi.org/10.1089/ast.2017.1794>)
- **Van Looveren et al. 2025.** [Habitable Zone and Atmosphere Retention Distance (HaZARD): Stellar-evolution-dependent loss models of secondary atmospheres](<https://doi.org/10.1051/0004-6361/202452998>)
- **Way & Del Genio 2020.** [Venusian Habitable Climate Scenarios: Modeling Venus Through Time and Applications to Slowly Rotating Venus-Like Exoplanets](<https://doi.org/10.1029/2019JE006276>)
- **Zahnle & Catling 2017.** [The Cosmic Shoreline: The Evidence that Escape Determines which Planets Have Atmospheres](<https://doi.org/10.3847/1538-4357/aa7846>)
- **Zuluaga et al. 2013.** [The Influence of Thermal Evolution in the Magnetic Protection of Terrestrial Planets](<https://doi.org/10.1088/0004-637X/770/1/23>)
