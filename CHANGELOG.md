# Changelog

## v2.22 - public review

[Adaptive research workspace](RELEASE_NOTES_v2.22.md): optional wide layout, model insights next to the filters, paired results and a separate fullscreen control. Universe Scale uses an editable parent total in manual mode and the corresponding full disk total for each radial draw. Includes the [methods manuscript](paper/methods-222/Paper-v2.22.md), numerical supplement and [verification record](docs/VERIFICATION_v2.22.md). The development entries below describe changes incorporated since the previous public release.

## v2.21.1 — local review build

[Seven corrections](RELEASE_NOTES_v2.21.1.md) cover English number formatting, reciprocal labels, the primary spatial reference, historical interpretation and reliable browser verification. The default 3D distance is a model estimate; projected results remain available.

## v2.21 — local review build

See [release notes](RELEASE_NOTES_v2.21.md) for input and replay safeguards, numerical fixes, the fixed exponential-disk normalization, and the updated diagnostics and methods paper. Old radial estimates should be recomputed.

## v2.20 — local review build

See [release notes](RELEASE_NOTES_v2.20.md) for the three groups of changes: conditional physics and spatial normalization, uncertainty and sensitivity diagnostics, and reproducible configuration, export and cancellation. The current model uses factorized occurrence only.

## Earlier development history

The following entries describe intermediate revisions, including options subsequently retired. They are not instructions for the current calculator.

### Model Corrections (results change)

- Bryson eta-Earth direct mode no longer multiplies `f_size`: eta-Earth already counts only 0.5–1.5 R_Earth planets, so the size window was applied twice. `f_size` is now absorbed (set to 1) in every path (deterministic, Monte Carlo, Sobol, exports, Python oracle). Kepler/Gaia with eta-Earth direct rises from 252,598.5 to 459,270 (= / 0.55). Exports list it under `absorbed_terms`.
- Radial GHZ integrator defaults changed from 4–13 kpc to the Lineweaver et al. 2004 annulus of 7–9 kpc. The old defaults put 42% of all stars (8.5e10) in the GHZ, 8.5× the manual N_GHZ prior; the new ones give 2.1e10 (~10%), inside the manual prior range. (Lineweaver's "fewer than about 10 % of stars ever formed" refers to a 68 % contour in space and time, a different quantity from this static annulus share, so the similar size is not a consistency check.) With a fixed candidate count (manual `N_GHZ`, the default) the radial distance model places the same candidates in the narrower annulus, so radial nearest-neighbour distances roughly halve; with the radial GHZ module on, the count and the density normalization change together and distances stay within about 2 %.
- Kepler/Gaia / Bryson preset description now reports a model-versus-literature consistency check (not a validation): the comparable factorized product N_p × f_rocky × f_HZ × f_size = 1.6 × 0.25 × 0.21 × 0.55 = 0.0462 planets per star is below the Bryson eta-Earth range 0.37–0.60, a completeness-corrected Kepler/Gaia estimate for Teff 4800–6300 K hosts that the calculator transfers to its own host selection. The occurrence consistency note in the equation panel uses the same wording. Earlier wording compared the three-factor 0.084 and called eta-Earth an observed rate.
- Radial GHZ integrator: the annulus count is now continuous and exact. It counted a whole radial bin whenever the bin centre fell inside the annulus, so with 100 bins the default 7–9 kpc annulus covered 7.04–9.02 kpc (geometric count 1.8 % low) and moving the inner boundary from 7.149 to 7.151 kpc dropped N_GHZ from 2.069 × 10^10 to 1.793 × 10^10. Rings are now clipped to the annulus, their exponential-disk mass is integrated exactly and the weights with Gauss-Legendre quadrature; the default N_GHZ changes from 20,690,911,990 to 21,046,985,427 (+1.7 %), and the result agrees with a 10^6-step integration to about 4 × 10^-10 for 20–500 bins. The count is shown and exported (`radialGHZ`) as geometric disk stars in the annulus (2.21 × 10^10, before any host-star selection) × metallicity factor × supernova-survival factor given the metallicity weight, so it is labelled a weighted count. The radial distance profile uses the same rings; with the module on, 4–13 → 7–9 kpc now changes the nearest distance 96.2 → 96.1 light-years instead of 95.3 → 96.1. Model defaults are unchanged; docs/DISTANCE_MODEL_METHOD.md now labels the disk scale length, metallicity proxy, transition width and supernova-survival function as heuristic model parameters and records the disk support `R_max = max(20 kpc, R_out + 5 R_d)` as an open assumption.
- Radial distance model: the expected count inside a search circle smaller than the profile bin width used the full circle area times the local density whenever the observer was inside the annulus. With the observer on an annulus edge only about half of that circle lies in the annulus (0.5004 at 0.03 kpc), so the count was doubled; with 30 000 candidates, moving the inner edge from 7.999 to 8.001 kpc changed the nearest distance from 62.98 to 102.70 light-years. The circle is now integrated over galactocentric radius with the exact ring fraction for every radius (substitution `R = c - h cos t` and Gauss-Legendre quadrature): 87.22 and 91.28 light-years, matching an independent integration (87.21 and 91.28). Circles wholly inside the annulus, including the defaults, are unaffected. Physical defaults are unchanged.
- Radial nearest distance is now the mean distance given at least one candidate. On the finite GHZ annulus the candidate count is Poisson, so with probability exp(-N) there is no candidate and the unconditional mean distance does not exist; the calculator integrated exp(-Lambda(r)) up to R0 + R_out, which is E[min(D, D_max)] and assigns D_max to the empty cases. For an expected count of 1.1 with the default annulus the result changes from about 37,240 to 28,160 light-years (an independent Poisson simulation gives the same), and P(at least one) is shown next to the distance when the chance of none is at least 0.1 %. The change is 0.35 % at an expected count of 7, 0.15 % at 8 and 0.03 % at 10. The calculation console shows the conditional formula with P(N >= 1). The radial module's "Total stars in galaxy" field is now labelled "Stars on the modelled disk", and its description states that all of them are spread over one exponential disk from 0 to R_max with no bulge, bar or halo.
- Radial nearest distance: the observer radius R0 is now an explicit, always-visible input (default 8.0 kpc) that works without enabling custom galaxy settings, and the only source for the radial distance. It used to come from the Temporal Habitability Window radius, whose field is hidden while that module is off; with 10^4 candidates, R0 = 9.5 kpc there moved the nearest distance from 164 to about 1,770 light-years without any visible change. The radial result row and the note under the control now state R0 and the GHZ annulus the distance uses, and warn when R0 lies outside the annulus. 8.0 kpc is labelled a rounded model reference (GRAVITY Collaboration 2019 measure 8.178 kpc). Results at default inputs are unchanged.
- Radial nearest distance for an observer outside the annulus (in its central hole or beyond its outer edge): the empty gap to the annulus is added exactly and the integration grid starts at the annulus, where the expected count begins to rise steeply. The log grid from zero resolved that onset poorly: at R0 = 1 kpc with 10^4 candidates the distance was 19,678 light-years instead of 19,590 (+0.45 %). Observers inside the annulus, including the default, are unchanged.
- Uniform comparison distance models (2D annulus, 3D disk, 3D shell) now use the radial model's geometry (observer radius R0 and the GHZ annulus, default 7–9 kpc; a Milky Way radial approximation, also for Galaxy X) and report the same quantity as the radial model, the mean distance given at least one candidate on the finite region, with the exact empty gap for an observer outside the annulus. They used the closed-form infinite-domain expression on a different, diameter-scaled 3.99–13.03 kpc annulus, so most of the difference from the radial model came from the annulus, and at small expected counts the 3D disk was about 70 % too short (1.1 candidates: 9,263 instead of 31,754 light-years on that annulus) because a thin slab is two-dimensional at large distances. The 3D disk volume uses pi T (r^2 - T^2/12) above half the thickness instead of the capped pi r^2 T (9.1 % too high at r = T). At the default 10^4 candidates: 2D 358.6 -> 163.5, 3D disk 443.8 -> 263.0, 3D shell 1,744.6 -> 984.3 light-years. At that stage, detection still used the diameter-scaled annulus with the radial GHZ module off; the later Milky Way alignment below replaces that default. With the module on, detection already shared the radial boundaries. Detection uses a separate exact observer-centred overlap rule in either case. `tools/test-comparison-distance.mjs` checks the comparison geometry, the distances and a seeded Poisson simulation.
- The distance rows, headline, calculation console and in-page equation now describe the finite conditional estimate used by the core. The radial and uniform 2D distances are explicitly labelled as projected in-plane separations, not physical 3D distances. An observer outside the annulus and a material chance of no candidate are stated beside the headline, not only inside a closed disclosure. The Fermi local-neighbourhood pills now call the exact `comparisonExpectedWithin` intersection used by the headline models; this removes the 3D slab discontinuity and respects an observer outside the annulus. A nonzero local expectation below 0.001 displays as `<0.001` instead of the zero-like `∅`. At that stage, the Custom Galaxy X result identified its transferred Milky Way radial proxy and the conditional diameter-scaled detection geometry and separate reach rule. JSON now retains fractional-light-year computed distances instead of rounding them to whole light-years and records the comparison geometry and conditional statistic. `tools/test-browser-comparison-distance.mjs` checks all three uniform pills at three observer positions and three radii, the visible warning, and export precision.
- Detection reach now uses the exact observer-centred overlap with its finite uniform 2D GHZ annulus. The previous `min(pi L², A_GHZ) / A_GHZ` counted the annulus hole and space outside the outer edge: at R0 = 8 kpc and L = 30,000 ly, the former diameter-scaled fraction changed from 0.550 to 0.355; with the radial GHZ module's 7–9 kpc annulus, from 1.000 to 0.389. The modelled reach is capped at R0 + R_out, and an observer outside the annulus has zero reach fraction until the horizon crosses the empty gap. The nearest-active-transmitter scale is now a conditional mean on the finite detection annulus instead of an infinite-plane Gamma estimate. Detection remains a separate uniform 2D model, independent of which distance comparison rows are selected. `tools/test-detection-geometry.mjs` checks independent ring integrations, boundary cases, count products, conditional nearest means and an exact zero-truncated Poisson simulation.
- JSON exports now declare `export_schema_version: 2` and `detection.schema_version: 2`. The misleading old `nearest_detectable_ly`, `nearest_detectable_distance_scale_ly` and `nearest_detectable_beyond_horizon` fields have been removed: their former value was the mean nearest active transmitter anywhere on the full annulus, which need not be within the assumed reach. Use `nearest_active_conditional_ly`, `nearest_distance_semantics` and `conditional_mean_beyond_assumed_reach`; external-galaxy results instead expose `earth_reference_distance_ly` and `earth_reference_beyond_assumed_reach`. Old unversioned exports represent earlier semantics and must be distinguished from schema 2 in downstream comparisons.
- The detection console, panel equation, Fermi diagnostic, JSON export and method text now use and identify that exact overlap and the conditional nearest-active-transmitter statistic. `L` acting both as lifetime and a sharp reach radius is labelled a scenario assumption: the theoretical signal-shell analysis of Grimaldi et al. 2018 (PASP, DOI 10.1088/1538-3873/aaac6a) shows emitted radiation continues travelling after transmission stops. The model's `L/T_gal` timing rule is left in place and is not presented as an observational probability.
- The detection panel now draws the GHZ annulus, observer, assumed reach circle and their exact overlap as a responsive SVG with the live fraction and boundaries. Its wording avoids interpreting the low model probability as evidence about observed SETI non-detections. A below-one Poisson mean no longer claims that non-detection must be the more likely outcome: `P(0)=exp(-N_det)` falls below 50 % once `N_det > ln 2`. The diagram was checked at 390 and 1280 px in light and dark themes; the browser integration test also checks zero overlap outside the annulus.
- Signal-emission duration `L` (years) and assumed search reach `H` (light-years) are now separate controls. Previously a change to L also moved the reach circle, artificially coupling timing and geometric coverage (for a small circle fully inside the annulus, the expected count varied as `L³` rather than linearly with L). H is an independent scenario assumption for a specified signal and receiver, not a reach derived from the sender's lifetime or a calibrated survey limit. Default `L = 30,000 yr` and `H = 30,000 ly` preserve the previous default numerical result; both presets set H explicitly. Under the stated uniform-start model the probability now describes a signal arriving at Earth now; its source need not still be emitting. This signal-arrival interpretation, its limited time-domain validity, and the still exploratory Poisson waiting-time diagnostic are documented in `docs/MODEL_SCOPE.md`.
- JSON export schema 3 records the independent `L` and `H` controls and renames detection fields to describe arriving signals. In particular, the schema-2 `nearest_active_conditional_ly` is replaced by `nearest_arrival_source_conditional_ly`; old and new values may agree numerically at default Galactic inputs but refer to different events. Consumers must check `export_schema_version` rather than equate them by number.
- Signal arrival now uses `p_arrive(d) = max(0, min(L, T_gal - d)) / T_gal` for each distance and integrates it over the exact GHZ/reach overlap. This equals `L/T_gal` for ordinary Milky Way inputs but differs for very large user-defined galaxies. Core tests compare the result with a separate Riemann–Stieltjes sum and fixed-seed simulation; the calculation console, panel and JSON export are checked against the same weighted result. The detection panel now brings L, H and f_tx controls forward on narrow screens, keeps methodological detail in an expandable section, and shows the modelled overlap diagram without the sticky equation covering it.
- The detection panel now distinguishes the probability at its selected deterministic or Monte Carlo q50 count from the probability averaged over the current Monte Carlo candidate-count samples. The latter applies `1-exp(-c N_i)` to each valid sample before averaging, holds f_tx/L/H fixed and is exported separately as `detection.mc_mixture`; the Jensen bound is retained for auditing. The Monte Carlo spread is a model input uncertainty scenario, not a fitted observational posterior. A compact result summary now appears immediately after the L/H/f_tx controls on narrow screens; it names the selected DT or MC q50 basis and the separate average from the current MC run.
- The visible eta-Earth explanations (mode banner, state box, calculation console, mode note) now say that eta-Earth also replaces `f_size`; one note still said it "replaces only" the occurrence product.

- The signal-arrival comparison now includes the central 95% sampled model range for conditional probability, obtained by transforming the existing MC count q2.5 and q97.5 with the fixed detection coefficient. The method and JSON export state the interpolation convention and distinguish this model range from an observational confidence interval.

- With the Radial GHZ Integrator off, Milky Way detection now distributes its fixed candidate count over the same editable radial annulus as the comparison distance models, instead of the former diameter proxy of 3.99–13.03 kpc. The boundary defaults are 7–9 kpc and edited values remain active after switching the radial module off. Lineweaver, Fenner & Gibson (2004, *Science*, DOI 10.1126/science.1092322) provide a model GHZ for complex life, not a measured universal boundary. At fixed MC q50 count 49,305,647.519, f_tx = 0.01 and L = H = 30,000, the exact reach fraction changes 0.354636 → 0.388872 and the model probability 32.1973% → 34.6935%; this isolates the geometry change. At H = 3,000 ly the covered fraction changes by about 4.81×. Turning on the radial module also recalculates N_GHZ, a separate count effect. Galaxy X manual and simple count modes keep the diameter-scaled proxy; radial count mode now uses the shared boundaries as an explicitly uncalibrated Milky Way-style transfer.

- The GHZ inner and outer boundaries, disk scale length and metallicity threshold now appear beside the observer radius under Galaxy Settings even when the Radial GHZ Integrator is off. The radial distance profile has always read all four fields; the previous layout hid active assumptions. The integrator card points to their current values, while its disk star count and numerical-bin controls remain inside the module. Schema-3 JSON retains the four original `advanced.controls` keys and adds `shared_radial_geometry.controls` and its actual N_GHZ source for direct provenance. Browser regression checks visibility, calculation invalidation, geometry response, export compatibility and 390/1280 px layout.

- Galaxy X radial count scaling now places its modelled candidate count and uniform detection scenario on the same editable radial annulus, even with the advanced radial module off; previously the count used that annulus while detection used the diameter-scaled proxy. At the default 100,000 ly diameter, R0 = 8 kpc and H = 30,000 ly, the exact covered fraction changes from about 0.355 to 0.389 at fixed count. This is an internal consistency change to a Milky Way-style transfer, not a calibrated Galaxy X GHZ. Manual and simple count modes retain the diameter proxy when the advanced radial module is off, and JSON distinguishes `galaxy_radial_count_boundaries` from both that proxy and the advanced module.

- Claude's read-only review exposed an ambiguous JSON case when the `N_GHZ` filter is off; follow-up inspection found stale resolved-state reach and timing descriptions. The shared-geometry block now separates the source of an available `N_GHZ` count from its use in the research equation (`equation_count_source`, `research_filter_enabled`, `affects_result_count`). The resolved-state descriptions now name the independent reach H and exact distance-dependent arrival probability instead of the earlier coupled `cL` and constant-timing approximation. Browser checks reproduce the excluded-filter case.

- The moon–tilt warning now provides an optional, explicitly uncalibrated dependence scenario. A blank field leaves the original `f_moon × f_ε` product untouched. An entered 0–100% weight replaces that pair with a convex mixture of its independent product and the maximal positive joint `min(f_moon, f_ε)` in deterministic and Monte Carlo calculations. The active equation shows the corresponding conditional moon factor, preset loads clear the assumption, and resolved state, JSON, Monte Carlo metadata, and local history record it. The warning control is readable on narrow screens. This is a pair-specific sensitivity choice motivated by the physical connection in Laskar et al. (1993) and the moonless-Earth counterexample in Lissauer et al. (2012), not a calibrated occurrence correction.

### Documentation

- `docs/MODEL_SCOPE.md` describes when the detection filter applies (model assumptions, consequence for the active stage, interpretation).
- `docs/MONTE_CARLO_METHOD.md` describes the exceedance curve, separating the empirical sample property (a step function of the samples), the display choices (range rules, zero mass, 0.1 percentage-point drawing bound, tooltip values) and the model assumptions the samples inherit.
- `docs/PARAMETER_REGISTRY.md` describes the occurrence term in eta-Earth direct mode as a literature estimate (Bryson et al. 2021), the mathematical consequence (replaced factorized product, absorbed `f_size`) and the model assumptions (host-population transfer, M-type extrapolation), and points to the radial GHZ rule.
- `docs/DISTANCE_MODEL_METHOD.md` documents the 7–9 kpc radial GHZ defaults as a literature-informed model assumption (the Lineweaver et al. 2004 annulus is itself a model result), the resulting ~2.1e10 GHZ stars, and the two distance cases: with a fixed candidate count (manual `N_GHZ`, the default) the narrower annulus raises the local density about fourfold and halves the radial nearest distance; with the radial GHZ module on, the count and the density normalization share the same annulus integral, so the local density and distance stay within about 2 %.

- The transmitter/detection filter applies only when the active result counts modelled Earth-like candidates as an absolute number (Exo-Earth stage or later, with a star count). `f_tx` is a prior per modelled Earth-like candidate, but it was multiplied into whatever the active stage counted: with the default three startup filters, about 6e8 eligible host stars times `f_tx = 0.01` were reported as a 99.93 % chance of a detectable transmitter. At earlier stages and for per-star yields the primary inference, Fermi context, detection panel, calculation console and JSON export (`detection_applicable`, `detection_not_applicable_reason`) now state why no transmitter probability is computed. Where it applies, the probability is labelled a conditional model output under the assumed `f_tx` and `L`, not an empirical probability. The `f_tx` tooltip, panel text and control label now all define `f_tx` per modelled Earth-like candidate.

### Active Research Equation

- The displayed equation is derived from the same resolved inputs the calculation multiplies (`getActiveEquationTerms`), instead of a second copy of the module-replacement rules. The previous copy hid `f_size` in eta-Earth + Radius-Valley states while the calculation still used it (1261 of 20,000 random states).
- The calculation console now uses those same resolved terms for its symbolic and numeric base/advanced stages, including split module terms. It no longer maintains a separate list of factors and replacement rules.
- The left-hand side reads `N/N_star` when no star-count term is active, since the result is then a per-star yield.
- Factor-overlap audit: double-counted terms are boxed and overlapping ones underlined, with an explanation, the real impact on N, and a one-click removal where a base filter can simply be dropped.
- Evidence audit: contested filters (`f_rotation`, `f_lunar_stability`, `f_magnetosphere`) whose cited literature does not establish them as requirements, a calibration check of the factorized occurrence against Bryson eta-Earth, and a breakdown of how many orders of magnitude of N come from data-anchored (LC/LI), mechanism-prior (MS), and speculative (MP) terms.
- Replaced the threshold-based compound atmosphere/binary/radiation warnings with rules evaluated on the actual resolved inputs.
- Findings are split by what they ask of the user: double counting and overlap stay visible under the equation (badge, title and fix button only on narrow screens; the full text remains in Configuration Alerts), while contested-filter, calibration and host-transfer notes are listed in a counted "assumption notes" disclosure.

### Result by Layer

- New Results section that regroups the active product into content layers: stellar base, host selection, planet occurrence, physical and planetary assumptions, and speculative terms (`getEquationLayerBreakdown`). Each term keeps its evidence class (LC/LI/MS/MP) as a separate badge; layer and evidence class are independent labels.
- Each layer shows its factor, orders of magnitude and the cumulative product. A zero term is reported as `N = 0` with the responsible term, and no log10 is taken of a zero factor. The star count is shown as the scale and not drawn as a bar.
- A hypothetical sensitivity analysis states the product with every MS and MP term set to 1. It is labelled as neither an empirical estimate nor an upper bound, since LC/LI terms also contain model choices.
- Replaces the earlier one-line "orders of magnitude by evidence class" note under the equation, which counted host selection as a filter.
- A term without a content layer or evidence class is shown as unclassified (own layer, "?" badge, warning) instead of being filed as speculative or MP. `test:equation-consistency` requires every term key emitted by `getActiveEquationTerms` to be mapped in both tables.
- Without a star-count term a zero product reads `N/N⋆ = 0`, matching the equation's left-hand side, instead of "N = 0 per star".
- The hypothetical comparison's orders of magnitude are `log10(hypothetical) − log10(product)`, which stays finite where the ratio of the two products would overflow.
- Layers after the last active one are not repeated; one sentence states where the active equation ends, which layers are not selected, and what the result is. The description follows the star-count state: with N_GHZ, for example, "the number of eligible host stars, not planets"; without it, "the fraction of stars that are eligible hosts" or "planets per star".

### Interface and Accessibility

- The Radial GHZ Integrator now shows a live, responsive radial profile as its boundaries, scale length and metallicity threshold change. It separates the differential distribution of all modelled disk stars from the weighted GHZ contribution, marks both annulus boundaries and the observer radius, and gives the integrated geometric and weighted percentages in text. The axes use percent of input disk stars per kpc; the caption identifies the static heuristic assumptions and the absent uncertainty band. The plot does not alter the calculator result.
- Results are overview first. The deterministic estimate, the Monte Carlo q50, the 95 % sampled interval with its caveat, the headline nearest-neighbour distance of the active model, the Earth Reality Check and the primary inference stay visible. Monte Carlo detail (mean, configuration, simulation model), the distance basis with every geometric model, and the further interpretation groups with the Fermi communication context and universe scale are in native disclosures whose summaries name their content. All content stays in the DOM and in the copied interpretation. At 390 px after a seeded Calculate the results span fell from 4,509 px to 2,189 px and the Fermi panel from 3,324 px to 1,070 px.
- Narrow-screen input controls have usable tap targets. At 390 px the filter switches grew from about 66 × 32 px to at least 100 × 44 px, the interval (±) buttons from 27 × 32 px to 44 × 44 px, number fields from 40 to 44 px high, and the share links from about 11 × 18 px to 44 × 44 px; calibration badges went from 7 px text on an 18 × 11 px box to 11 px text on at least 32 × 24 px. A tap now opens a badge's explanation (touch screens have no hover), Escape or a tap elsewhere closes it, and the explanation is exposed as the badge's accessible description. The ± buttons are named after their parameter and report `aria-expanded`. Desktop sizes are unchanged.
- Remaining standalone controls on narrow screens have usable targets. At 390 px the parameter information (i) and source (↗) icons grew from 14 × 22 px to a 44 × 44 px target (the glyph keeps its size), the detection presets from 22 to 44 px high, the copy button from 20 to 44 px, "Choose filters" in the sticky header from 16 to 32 px with a visible focus ring, and source links from about 19–23 to 24 px high. The card icon row now flows at the card's top right instead of overlapping it; it no longer covers the uncertainty field, and the filter grid grows by 30 px. Each ↗ icon is named after its source ("Open source: Bryson et al. 2021 (opens in a new tab)") instead of "Link". "Copy to clipboard" is now a button and works from the keyboard (it was a link without an address and could not be focused). Links inside running text (citation numbers, "Check in catalogue") and MathJax formulas stay text-sized under the WCAG 2.5.8 inline exception. `tools/test-browser-controls.mjs` checks that no other visible interactive element is below 24 × 24 px after a calculation at 390 px. Desktop sizes are unchanged.
- Narrow-screen result text is readable: result lines 14 px, secondary text at least 13 px, labels and badges at least 11 px (previously 168 of 182 visible reading-text elements were below 12 px and the smallest was 6.4 px). The values in "Result by layer" are plain text next to the math symbol instead of script-size math.
- The model-interval parentheses in the per-model distance lines are closed.
- Restored the scenario presets and occurrence-mode controls to the visible research workspace in a compact disclosure. The panel explains which selections and settings a new scenario resets; its summary reports the current scenario, selected-card count, and occurrence mode.
- Model findings start in a count-labelled disclosure instead of occupying most of the sticky equation panel. The underlying findings and Results warnings remain available, and opening the disclosure persists across equation rerenders.
- Improved small-screen typography and input sizes, shortened the header, and kept long equations scrollable within their panels without moving the page horizontally.
- Simplified the startup explanation so the three-filter default is identified as an eligible-host-star estimate. Moved the evidence-badge key into a disclosure and labelled editable min/max controls as sampling intervals.
- Calculate keeps keyboard focus stable while running, then moves focus to the Results heading and announces the Monte Carlo median and deterministic estimate. Parameter information icons now open by keyboard focus or touch, expose their note text to assistive technology, and close with Escape or an outside tap. On small screens their notes open below the icon. Visible button text supplies its live accessible name.
- The active-equation header links to the filter cards and positions them below the sticky equation panel; dim text has stronger contrast in both themes.
- The static full-factor formula in the Core equations panel is labelled as a schematic factorized reference; its note points to the resolved active equation and explains direct η⊕ and module replacements.

### Literature Sources

- Audited all 82 literature links against Crossref/arXiv/ADS metadata: every link resolves to the named paper; no fabricated links. Corrected citations that attributed numbers or conclusions the papers do not contain:
  - `f_sun_type`: removed "Gaia DR3 2022: 0.076" and "Henry et al. 2006: 0.07" (the Gaia DR3 summary paper gives no G-type fraction; Henry 2006 reports red-dwarf parallaxes). Replaced the Gaia DR3 summary link with Reylé et al. 2021 (Gaia EDR3 10 parsec census, ~61% M type), also in the G/K/M host-channel module.
  - `f_composition`: removed "Dressing & Charbonneau 2015: ~0.20" and "Rogers 2015: ~0.17–0.25"; the card now states what each paper measures (M-dwarf habitable-zone occurrence rate; rocky fraction versus radius).
  - Atmospheric Retention module: replaced Owen & Wu 2017 (early H/He envelope loss of close-in planets) with Zahnle & Catling 2017 (the "cosmic shoreline" of atmospheric escape).
  - `f_rotation`, Long-term Geodynamics, `f_H2O`, `f_complex_life`: the text now states where the cited work supports a less restrictive filter (slow rotators can be habitable; stagnant-lid planets can sustain a carbon cycle), models M dwarfs rather than Sun-like hosts, or does not constrain multicellularity.
  - BibTeX `Lineweaver2004` now lists all three authors.
- Bryson η⊕ direct mode now flags host-population transfer assumptions: the entered base host fraction has no Teff selection, G/K/M host channels have no Teff restriction, and a nonzero M channel extrapolates outside Bryson's measured host range. Non-unit host-channel HZ weights are identified as scenario assumptions applied within the clamped channel formula to an already HZ-defined occurrence rate. These warnings do not change calculated values.

### Tests

- `test:browser` also runs `tools/test-browser-results-overview.mjs`: at 390 and 1280 px the overview items are visible outside the disclosures and equal the calculated numbers, the three disclosures start closed with descriptive summaries and toggle with Enter and Space, the copied interpretation includes collapsed content, reading text is at least 11 px (result lines 14 px, secondary text 13 px) with disclosures closed and open, there is no horizontal overflow, and invalidating the results hides the disclosures.
- `test:browser` also runs `tools/test-browser-detection-stage.mjs`: at the host-star stage and for a per-star yield no transmitter probability appears in the primary inference, Fermi context, detection panel, console or export, and each states the reason; at the Exo-Earth stage the probability is shown, labelled as a conditional model output, and exported.
- `test:doc-consistency` also recomputes the Kepler/Gaia preset product 1.6 × 0.25 × 0.21 × 0.55 = 0.0462 and requires the preset text in the registry, core and page to state it (to two significant digits), to frame the comparison as a consistency check rather than a validation, and to avoid calling eta-Earth an observed rate.
- `test:browser` also runs `tools/test-browser-controls.mjs`: 390 px tap-target minimums for filter switches, ± buttons, number fields, calibration badges and share links; keyboard toggling of a filter switch and a ± button; tap, outside-tap and Escape behaviour and the accessible description of a calibration badge; and no horizontal overflow with every interval row or a badge explanation open, at 390 and 1280 px.
- Added `test:doc-consistency` (in `test:all`): the exceedance tolerance, the radial GHZ defaults and the eta-Earth `f_size` absorption must agree between the code, the visible explanations and the method documents, and the documents must keep the empirical, mathematical and model-assumption parts apart. It also checks the two radial-distance cases numerically: with the radial GHZ module on, the near-solar density and nearest distance change by less than 3 % between the 4–13 and 7–9 kpc annuli; with a fixed count, the distance roughly halves. The in-page reference-label check reads labels back through the shared formatter instead of encoding the old rounding rule.
- Added `test:factor-overlap` (each finding's multiplier must equal the real change in N) and `test:equation-consistency` (displayed equation product equals computed N across random filter/module/occurrence states; evidence classes match card badges).
- Extended the factor-overlap test with host-population warning states and base/advanced term stages; extended the equation-consistency test to check each stage product against the corresponding calculation across 4,000 deterministic random states.
- Extended `test:equation-consistency` with 4,000 value-randomized states (probabilities exactly 0 or 1, planets per star and host-channel HZ weights above 1): the layer breakdown must rebuild the active product, keep every cumulative value after a zero term at exactly 0 without log10(0), and compute the MS/MP = 1 comparison from the LC/LI terms.
- Added `test:exceedance-series` (Node, in `test:all`): on synthetic samples with values below 1, identical positive values, repeated values, zeros and wide tails, every plotted value equals the direct count of P(N ≥ t), the range and threshold count are correct, and the coverage shares match direct counts. It fails if the floor of 1 or the fixed-decimal de-duplication key is restored. `test:browser` also checks that the caption states the zero share.
- `test:exceedance-series` also checks the step vertices on lognormal (2,000 and 200,000), repeated-value, zero-and-atom, below-1 and identical-value samples: only vertical or horizontal segments, monotone, both ends kept, every atom of at least 0.1 pp drawn as a jump, vertex count within the bound, and the largest vertical error at most 0.1 pp against exact counts. It fails with a ten times larger merge threshold or with the two jump vertices in the wrong order.
- `test:browser` measures the drawn SVG path against the exact empirical curve (limit 0.1 pp plus a 0.005 pp floating-point allowance), checks every tooltip against exact counts, hovers once, and renders 200,000 samples at 1280 and 390 px.
- `test:browser` also runs `tools/test-browser-inpage.mjs`: the five in-page suites from `share.js` must report every result as passed (their return values are checked, not the console), and the empty exceedance chart must show a visible message on first load and after a curve through both clearing paths. The outdated in-page assertion that thresholds are at least 1 now checks positive, finite thresholds and includes a below-1 case.
- `test:browser` also runs `tools/test-browser-layers.mjs`, which drives the filters and inputs and checks the rendered "Result by layer" text (end-of-equation sentence, last value equals N, hypothetical wording, `N = 0` versus `N/N⋆ = 0`, no overflow at 390 px). Both browser tests share `tools/lib/browser-harness.mjs`.
- Added `test:browser` (Playwright, not part of `test:all` because it needs a local Chromium/Edge and network access for the CDN scripts): two Calculate runs with a fixed Monte Carlo seed at 1280×900 must write no SVG path containing NaN/Infinity/undefined, plot exactly the empirical exceedance of the samples (0–100 %, non-increasing), and reproduce the same curve.

### Charts

- The exceedance chart no longer animates. ApexCharts' animated path morphing between successive curves wrote `NaN` into the line path (about 40 invalid path writes per Calculate, already present in v2.18); the plotted data were always finite.
- Exceedance thresholds no longer start at an artificial floor of 1. Outputs below 1 (per-star yields, sparse scenarios) previously got thresholds 1–10 and a curve flat at 0 %; they now span their own 0.5–99.5 % sample quantiles. Identical positive values get one decade centred on the value instead of `lo + 1`.
- Threshold de-duplication uses a relative key (`toPrecision(12)`). The previous fixed-decimal key (`toFixed(6)`) merged distinct thresholds below 1 (60 → 11 thresholds for outputs around 1e-6).
- The exceedance chart draws the exact empirical step function of P(N ≥ t) instead of a smoothed line through 60 thresholds (measured 0.77–0.97 pp deviation from the empirical curve, and a repeated sample value spread over the next threshold interval). Each kept sample value has two vertices at the same x, P(N ≥ u) and P(N > u), joined by straight segments, so the drawn curve is left-continuous with vertical jumps at the samples. Value changes below 0.1 percentage points are merged, which keeps every larger jump or atom, both ends and the reference thresholds and bounds the curve to about 2,000 vertices at any sample count (200,000 samples: 1,986 vertices, largest drawn deviation 0.100 pp; update and draw measured at 0.25–0.36 s and 0.64–0.68 s on two machines, so timing is machine-dependent). The tooltip gives exact P(N ≥ threshold) and, where it differs, P(N > threshold). The 60-threshold summary is kept for exports and summaries.
- After a curve had been shown, clearing the exceedance chart (a new scenario, or too few finite samples) left a blank plot without its "Click Calculate All…" or "Exceedance chart unavailable…" message; the in-page check for this failed since v2.18. The empty series and message are now sent in one redrawing update, which ApexCharts 5.12 needs to draw the no-data text.
- Exceedance threshold labels (axis ticks, tooltip, reference markers) keep four significant digits below 1000. Values from 1 upward were rounded to whole numbers, so thresholds 1.49 and 1.51 read "1" and "2", and values below 1 had two significant digits; the step curve now uses actual sample values, where that rounding misleads. From 1000 up labels stay whole numbers (relative rounding below 0.05 %). The exponent form uses the same locale decimal separator as the plain numbers. Only the display changes; numeric thresholds are unchanged.
- The exceedance range stays finite and positive at the ends of the double range. A single positive value used `value / √10` and `value · √10`, which underflowed to 0 at `Number.MIN_VALUE` and overflowed to Infinity at `Number.MAX_VALUE`; the decade is now anchored at the value where the centred decade does not fit. The first and last thresholds are the exact range ends (`10 ** log10(hi)` could round past the largest double). `ok: true` now guarantees finite, positive, strictly increasing thresholds; otherwise the series is `ok: false` with reason `range`.
- The caption describes the actual plotted range and its rule: the 0.5 % and 99.5 % sample quantiles, the smallest positive sample when the 0.5 % quantile is 0 (for example with many zero samples), the largest sample, or one decade around a single positive value. It no longer claims the 0.5 % quantile when that fallback was used.
- The exceedance caption states the mass the logarithmic axis cannot show: the share of samples that are exactly 0 (the curve then starts below 100 %) and the shares of positive samples below and above the plotted 0.5–99.5 % quantile range. `buildExceedanceSeries` returns `range`, `zeroShare`, `belowRangeShare` and `aboveRangeShare`.

## v2.18 - 2026-06-24

### Release Framing

- Updated active application, package, citation, Zenodo, export, README, cache-buster, footer, paper, audit, standalone HTML, and test metadata to v2.18.
- Added `RELEASE_NOTES_v2.18.md` for GitHub release preparation.

### Monte Carlo Transparency

- Replaced the previous KDE/Gaussian relative-density chart with an empirical exceedance-probability chart showing `P(N >= threshold)` across Monte Carlo candidate-count samples.
- Added a resolved MC CONFIG line and collapsible MC details panel reporting the active sampling engine, distribution, uncertainty basis, correlation model, seed mode, iteration count, and robust-envelope state.
- Introduced a resolved Monte Carlo display-configuration snapshot used consistently by results, charts, exports, history, console summaries, and shared text.
- Updated Monte Carlo result labels to distinguish Standard Monte Carlo from Latin Hypercube Sampling and to show the effective uncertainty basis directly in result lines.
- Updated simulation history so stored runs preserve the resolved Monte Carlo engine and effective basis used at calculation time.
- Refined distance-basis labels so nearest-neighbour distance estimates report the actual MC engine and q50 count basis.

### Sensitivity Analysis

- Improved Sobol/Saltelli sensitivity-analysis display in Bryson eta-Earth direct mode: the panel now states that eta-Earth is fixed, `N_p_star`/`f_rocky`/`f_HZ` are bypassed, and the chart covers post-eta-Earth sampled factors only.

### Exports

- Expanded JSON and Monte Carlo data exports with full `mc_config` metadata and chart metadata for reproducibility and independent replotting.

### Tests And Tooling

- Added regression checks for Monte Carlo display-configuration consistency and stale-label prevention.
- Cleaned several UI text separators for more robust rendering and export compatibility.

### Scope

- No scientific parameter registry or scenario preset values were changed in this update.

## v2.17 - 2026-06-18

### Release Framing

- Updated active application, package, citation, Zenodo, export, README, cache-buster, footer, paper, audit, standalone HTML, and test metadata to v2.17.
- Added `RELEASE_NOTES_v2.17.md` for GitHub release preparation.

### Light / White Theme

- Added a White/Black color theme with a paper-white (grayscale-only) light mode, set as the default, toggled by a sliding "White / Black" switch in the project-links row.
- Added `html.light` theme variables and overrides (backgrounds, borders, tooltips, badges, icons, scrollbars, sensitivity bars) plus a logo swap for light mode.
- Softened light-mode panel borders, gave parameter cards a warm cream tint distinct from the surrounding panels, lightened the near-black decorative left-accent stripes, and darkened the otherwise-invisible Fermi list arrows.
- Made the sensitivity (Sobol) legend swatches theme-aware (monochrome in light mode) instead of hard-coded blue/green.

### Galaxy Settings — Custom Galaxy X Scaling

- Removed the named galaxy presets (Andromeda M31, Bode's M81, Centaurus A NGC 5128); galaxy selection now resolves to a single user-defined **Custom Galaxy X** scaling scenario. Milky Way values are retained only as internal reference constants (`MW_TOTAL_STARS`, `MW_DEFAULT_N_GHZ`, `MW_DEFAULT_GHZ_FRACTION`).
- Added `getNGHZSource()` / `getEffectiveNGHZ()` as the single source of truth for the effective GHZ star count, with three modes: `manual_raw_N_GHZ`, `simple_galaxy_scaling` (`total_stars × GHZ_fraction`), and `radial_ghz_integrator` (which overrides the others).
- Added `resolveInputsForCalculation()` so the deterministic calculation, `getCurrentDeterministicPlanets()`, and the Monte Carlo deterministic-at-run figure all use the same resolved N_GHZ as sampling — fixing preset-local bounds bypassing the effective value.
- Added "Total stars in galaxy" and "GHZ fraction" inputs and an N_GHZ scaling-mode selector; diameter, thickness, and distance remain geometry/distance-only and never change the candidate count. A manually edited GHZ fraction is no longer overwritten on mode switches.
- Extended JSON and Monte Carlo exports with `galaxy_model_type`, `galaxy_preset_evidence_level`, `N_GHZ_source`, `raw_N_GHZ`, `effective_N_GHZ`, `galaxy_total_stars`, `galaxy_GHZ_fraction`, and `galaxy_scaling_mode`.

### SETI / Fermi And Historical Context Text

- Replaced the duplicated historical-context wording ("…points roughly to roughly 900 million years ago: roughly 900 million years ago…") with a single clean sentence via `buildHistoricalContextText()` ("In historical terms, this corresponds to …").
- Reworded the SETI signal sentence to a light-travel framing ("…its signal would have had to leave its source about X years ago…") instead of implying continuous transmission.
- Closed the previously unclosed star-reference parenthesis in all three distance branches and made the model-interpretation sentence punctuation robust via `ensureSentenceEnd()`.

### Tests

- Added browser-console dev helpers `runGalaxySettingsTests()` and `runHistoricalContextTests()` for Galaxy X and historical-context regression checks.
- Updated the string regression to the corrected historical wording and the state-transition regression to the Custom Galaxy X model; added export-harness shims for the new resolver dependencies.
- Updated static-site verification so console logging is allowed only inside the two development helper test functions.

## v2.16 - 2026-06-14

### Release Framing

- Reframed the current public build as a literature-informed exploratory model with mathematically valid Poisson distance estimates and simplified GHZ comparison geometries.
- Updated active application, package, citation, Zenodo, export, README, cache-buster, footer, and audit metadata to v2.16.
- Added `RELEASE_NOTES_v2.16.md` for GitHub release preparation.

### Monte Carlo Reproducibility And Exports

- Added random/fixed Monte Carlo seed controls with numeric validation and deterministic seeded replay.
- Added secure unseeded seed generation through `globalThis.crypto` when available, with a browser-compatible fallback.
- Added raw Monte Carlo data export, chart export in PNG/SVG/PDF formats, and a ZIP package containing charts, samples, and reproducibility metadata.
- Added chart source metadata and a visible chart source footer.

### Export Consistency And Regression Coverage

- Added a self-contained HTML export generator and a consistency test that compares key source/export strings.
- Added extracted JavaScript syntax validation for generated self-contained HTML exports.
- Added regression checks for formula middle-dot preservation and the corrected `rho_det * pi` display formula.
- Added smoke coverage for Monte Carlo seed metadata in share/export paths.

### UI Cleanup

- Removed the therefore symbol from the Interpretation & Fermi Context heading.
- Moved the MC/DT Fermi controls next to the Interpretation & Fermi Context title.
- Changed the Fermi panel default to MC when current Monte Carlo data exists, with deterministic fallback when it does not.
- Fixed Monte Carlo PDF chart label placement so chart text no longer collides with the left edge.

### Non-Changes

- Scientific parameters, presets, Monte Carlo distributions, numerical constants, and the deterministic calculation chain are unchanged by this release.

## v2.15 - 2026-06-13

### Source And Prior Update

- Updated `f_lunar_stability` to `0.70 [0.40, 0.90]` using Lissauer et al. 2012 as the primary source and Laskar et al. 1993 as the contrast source.
- Updated `f_tilt` to `0.60 [0.40, 0.85]` using Lissauer et al. 2012 and Linsenmeier et al. 2015.
- Updated `f_H2O` to `0.30 [0.10, 0.80]` using Tian & Ida 2015 and Mulders et al. 2015.
- Replaced the CHNOPS source basis with Krijt et al. 2022 and Hinkel et al. 2020 while keeping `f_CHNOPS = 0.10 [0.05, 0.50]`.
- Added `docs/V2_15_SOURCE_UPDATE.md` and `RELEASE_NOTES_v2.15.md`.

### Numerical And Sensitivity Fixes

- Fixed bounded log-normal and logit-normal sampling so q50 remains anchored at the configured central value after asymmetric truncation.
- Updated deterministic scenario anchors: Pessimist `0.000006804`, Consensus `13,778.1`, Kepler/Gaia `35,363.79`, and High-End `30,086,210.7`.
- Adjusted clean named-preset Sobol uncertainty widths so `N_GHZ` is broader than `N_p_star`.
- Added seeded Sobol regression coverage confirming that `Stars in GHZ` is the top Kepler/Gaia sensitivity driver.

### UI, Metadata, And Tests

- Updated public version metadata, exports, README, 404, citation metadata, Zenodo metadata, and cache-buster strings to v2.15.
- Added a site-logo fallback in `index.html`.
- Changed the visible Sub-Poisson explanatory text from red to normal dim text.
- Restored missing dash separators in visible `HISTORY_DB` signal-context text and corrected two historical possessives.
- Updated source, calibration, Monte Carlo, numeric, and export tests for the v2.15 behavior.

## v2.14 - 2026-06-12

### Release And License

- Updated the public review build from `v2.13` to `v2.14`.
- Replaced the previous custom source-available non-commercial license with GNU AGPLv3 only (`AGPL-3.0-only`).
- Updated active application, package, citation, Zenodo, export, test, README, cache-buster, and footer version metadata to `2.14`.
- Added `RELEASE_NOTES_v2.14.md` for GitHub Release and Zenodo publication notes.

### Audit-Driven Fixes

- Added `CODE_AUDIT_MATRIX.md` with calculator audit coverage, fixed findings, and remaining open audit limitations.
- Fixed deep state-transition test storage by sharing the same mock between global `localStorage` and `window.localStorage`.
- Added JSON export checks for deterministic vs Monte Carlo Fermi/detection basis consistency.
- Added historical signal-context regression checks for near-present, around-2000, and BCE/CE boundary cases.
- Clarified sparse Poisson probability wording so expected counts below one are not described as impossible outcomes.
- Replaced legacy SETI/civilisation-existence wording with active-detectable-transmitter wording where the SETI filter is being described.
- Removed misleading "detection sphere" wording from area-based SETI density displays.

### Calculator And Export Fixes

- Fixed Sobol sensitivity filtering so it uses the same active sampled-parameter set as Monte Carlo.
- Removed a duplicated Calculate button block.
- Fixed the static Kepler/Gaia preset label.
- Added an external-galaxy SETI range-gate branch.
- Added count-basis disclosure to detection displays and JSON exports.
- Expanded JSON Fermi, detection, horizon, and historical-context metadata.
- Clarified LaTeX export scope and renamed export filenames from `habitability-*` to `earth-like-candidate-*`.

### Assets And Repository Hygiene

- Added local UI imagery under `assets/images/` and updated UI image references to local assets.
- Added social metadata, canonical URL, favicon, and README banner/badges.
- Added `CONTRIBUTING.md`.
- Removed obsolete embed build script.

## v2.13 - 2026-05-23; semantic-coherence patch 2026-05-27

### Monte Carlo Semantic Coherence — Fixed

- Named presets now use `presetLocal` Monte Carlo uncertainty by default.
- Added explicit Monte Carlo basis modes: `presetLocal`, `customInput`, and `globalEnvelope`.
- `presetLocal` sampling is centered on each selected preset's central values.
- Pessimist / Rare Earth no longer samples broad global bounds while labelled as local preset uncertainty.
- High-End / Optimist Monte Carlo q50 no longer collapses far below the deterministic scenario point.
- Monte Carlo q50/median and arithmetic mean are now separated across UI, exports, history, and share output.
- JSON export now labels `mc_mean` as the true arithmetic mean of the sampled values.
- Global exploratory sampling is now explicitly labelled as non-local uncertainty.
- Added semantic regression tests for preset-local MC coherence, Pessimist drift, High-End collapse, global-envelope labelling, export basis fields, stale invalidation, and radial distance monotonicity.

### Monte Carlo Semantic Coherence — Clarified

- Scenario-local Monte Carlo intervals are model uncertainty bands around selected scenario assumptions.
- They are not observational confidence intervals, Bayesian posterior intervals, or direct empirical planet-count estimates.
- `globalEnvelope` is an expert/diagnostic mode, not the default uncertainty basis for named presets.
- `customInput` uses visible user-edited values and their visible uncertainty ranges.

### Release Structure

- Updated the public review build from `v2.12` to `v2.13`.
- Renamed release notes to `RELEASE_NOTES_v2.13.md`.
- Updated citation metadata and export metadata to version `2.13`.
- Consolidated v2.13 version-change notes in `CHANGELOG.md` and `RELEASE_NOTES_v2.13.md`.

### UI And Source Transparency

- Added top buttons for GitHub and an Ask Perplexity external-review prompt.
- Added clickable source links in Additional Scientific Modules.
- Added accessible calibration badges and tooltips across main calculator cards and advanced modules.
- Replaced the previous three-level badge system with `LC` / `LI` / `MS` / `MP`.
- Fixed badge sizing, alignment, tooltip clipping, and passive button-role accessibility.

### Scientific Calibration

- Changed the default scenario to `Kepler/Gaia - Bryson`.
- Changed the default observational prior to `Updated Kepler/Gaia`.
- Re-baselined `N_GHZ`:
  - Pessimist: `5e9`.
  - Consensus: `1e10`.
  - Kepler/Gaia: `1e10`.
  - High-End: `4e10`.
- Documented that `N_GHZ` is a literature-informed GHZ star-count prior, not a direct Lineweaver et al. 2004 star-count.
- Corrected or removed obsolete JWST occurrence-rate wording.
- Corrected source framing for Bryson/Gaia, Henry 2006, Driscoll & Bercovici 2014, and other audited references.

### Monte Carlo

- Reframed Monte Carlo output as a `95% sampled model interval` rather than a statistical confidence interval from observations.
- Added uncertainty profiles for conservative, balanced, broad, and stress-test sampling.
- Changed default correlation mode to independent factors.
- Kept the heuristic correlation scaffold as an optional exploratory mode.
- Preserved seeded Monte Carlo reproducibility for tests and audit runs.

### Distance Model

- Added a radial-density nearest-neighbour distance model using an inhomogeneous Poisson approximation over a GHZ exponential-disk profile.
- Retained the older uniform 2D annulus, 3D disk, and 3D shell models as comparison geometries.
- Clarified that nearest-distance outputs are geometric model expectations, not catalogue predictions.
- Replaced the Universe Scale galaxy-count extrapolation with an observable-universe star-count extrapolation using `10^22`-`10^24` stars and visible ESA/NASA/Driver/van Dokkum/Conselice source links.

### Reliability And Tests

- Added minimal npm-based verification scripts.
- Added numerical, preset, string, Monte Carlo, calibration badge, and bio/geophysical source tests.
- Added localStorage `simHistory` schema migration.
- Added visible validation warnings for sanitized/clamped inputs.
- Expanded static-site verification for safe links, SRI/crossorigin, duplicate IDs, required files, and dead placeholder links.

### Post-audit Transparency

- Added cross-module stacking warnings for overlapping advanced modules (atmospheric retention, space weather, radiation survival, volatile delivery / water retention, binary filter).
- Added overlap-context notes on the Atmospheric Retention, Space Weather, GRB/SN Radiation Survival, Binary Star Filter, Surface Water, and Magnetic Field cards.
- Added a heuristic-UI-bucket clarification under the Fermi-paradox tension category text.
- Added a maintenance comment over the static BibTeX list to reduce drift risk with the scientific-parameter registry.
- Extracted `GHZ_INNER_FRAC = 0.26` and `GHZ_OUTER_FRAC = 0.85` as named constants used by the default GHZ annulus.
- Added a `<noscript>` notice for no-JavaScript fallback.
- No formulas, preset numerical values, or source URLs changed.

### Release Robustness

- Edited named presets now use `modifiedPresetLocal` Monte Carlo basis: edited fields use their visible bounds while unchanged preset fields keep scenario-local preset uncertainty, so a single edit can no longer widen unrelated fields into full `customInput` sampling.
- Blocked Monte Carlo for inconsistent visible bounds (minimum greater than maximum, or central value outside its min/max range) on parameters sampled from visible bounds, with a clear validation warning; such states are never exported as current Monte Carlo results.
- Added explicit Monte Carlo lifecycle state: `not-run`, `current`, and `stale`.
- Fixed stale/not-run Monte Carlo exports so missing values are never presented as zero-valued results.
- Added raw Monte Carlo fields to history entries for current runs.
- Preserved active distance model and distance basis in history entries.
- Fixed restored preset-equivalent visible states so they return to the clean preset state and `presetLocal` Monte Carlo basis.
- Separated scientific scenario invalidation from distance/display invalidation.
- Added roundtrip regression tests for central values, min/max bounds, distance toggles, and cross-preset switching.
- Strengthened public wording tests around modelled Earth-like candidates and anti-overclaim language.
- Added Zenodo publication checklist and historical-audit context notes.

### Documentation

- Added or updated Monte Carlo, parameter registry, distance model, recalibration justification, browser/a11y checklist, and dependency-integrity documentation.
- Updated README repository structure and release references.

### Notes

- The core multiplicative calculator formula remains unchanged.
- Selected preset values and the default distance-reference model were recalibrated or reframed for scientific transparency.
- This release does not claim empirical proof of extraterrestrial life.
- This release does not establish a scientific consensus about the number of Earth-like planets.
- Model outputs remain conditional on user-selected assumptions and parameter presets.
