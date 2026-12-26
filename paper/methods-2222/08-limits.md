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

{{REFERENCES}}
