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

{{RUN_TABLE}}

The three-card run and the six-card run are intentionally **not** estimates of the same quantity. The next two rows select rocky HZ candidates using physical and surface-water filters. Neither includes a separate bioelement requirement. The last two include Complex Life. Even within a common output class the parent samples and assumed fractions can differ.

In the Rare Earth run, none of the 2,000 sampled expectations reached one. That does not assign zero probability to a realised population. For example, at the central inputs alone the extra Poisson assumption gives 1 - exp(-0.00013608) ≈ 0.00013607, or about 0.0136%. The empirical fraction of parameter draws above a threshold and a probability of existence under a count model answer different questions.

### 7.3 Read the results in order

Start with **Population and assumptions** in the interpretation. The same fields appear as `population_scope` in the full JSON and the Monte Carlo data package. These notes follow the active model, including host and radius-valley replacements. A survey comparison is not a hidden restriction on any input. The code cannot infer whether an entered star count has already passed an age cut or transform microlensing masses and separations into a matching transit radius and period selection. Record those assumptions alongside your snapshot.

**Results and Interpretation.** Begin with the deterministic value (DT), then examine the Monte Carlo median (q50), arithmetic mean and interval. The interpretation switch changes which population estimate is used in the explanation. It is not a request for a new simulation. A large difference between mean and median is a reason to inspect the upper tail. Do not call either of them a maximum-likelihood estimate.

**Analysis.** Inspect the running multiplication and the layer breakdown. Check where the unit first changes from stars to planets. Identify both omitted and replaced terms. The Calculation Console provides a numerical trail for this configuration. Use the distribution plot to see the spread and the exceedance curve to ask how often the sampled expectation reaches a threshold. If the scenario uses projected distances, check the finite-thickness comparison before describing a three-dimensional separation.

**History.** The browser stores a limited local record where storage is available. The comparison uses the latest two entries and can show added or removed terms. It reports a relative median change only for compatible, current, non-exploratory entries with the same result stage and galaxy and a positive baseline median. A displayed percentage can reflect several changed assumptions or sampling variation. It is not a controlled estimate of one card's causal effect. Clearing browser data, switching origins or using another device can remove access to the history.
