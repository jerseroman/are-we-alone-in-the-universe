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

{{PRESET_TABLE}}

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

{{BIOELEMENT_TABLE}}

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
