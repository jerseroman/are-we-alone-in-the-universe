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
