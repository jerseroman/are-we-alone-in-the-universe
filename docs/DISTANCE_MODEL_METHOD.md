# Distance Model Method

_Revised for v2.22.2._

The nearest-distance panel uses Poisson point-process approximations. The geometric expectations are conditional on the stated spatial-process, density and finite-region assumptions; numerical tests verify their implementation, not an observed distribution of planets.

## Population normalization and applicability

Galactic nearest-neighbour distances, local expected counts and the Poisson
probability of at least one object require an **absolute population mean**. When
the equation has no active star-count term, its output is a per-star yield, not
that population mean. For example, the startup host fractions alone give
`0.08 * 0.75 = 0.06` per star. Applying `1 - exp(-0.06)` to that yield does not
give a Galactic existence probability.

The model-aware `getDistanceApplicability()` reads the resolved result stage.
An enabled radial replacement can supply an absolute `N_GHZ` even when its base
card is excluded; merely having a Galaxy X count source available is not enough
if that term does not enter the equation. For per-star results the distance and
Fermi contexts explain the missing normalization, local count pills are omitted,
and distance values in snapshots, JSON and new history rows are null. The
deterministic result, Monte Carlo samples, histogram and exceedance curve remain
available: the latter describes uncertainty in the per-star yield, not Galactic
existence odds. An already per-star deterministic yield is also not divided by
an inactive star-count input again when applying illustrative universe scaling.

JSON reports `results.distance_applicable`,
`results.distance_not_applicable_reason` and
`resolved_model_state.distanceApplicability`. Fermi metadata includes the same
applicability and clears signal-travel, round-trip and heuristic-tension values
without a population normalization. Existing historical records are not rewritten.

Pure numerical geometry helpers continue to accept explicit absolute counts
independently of the UI configuration. `tools/test-distance-applicability.mjs`
and `tools/test-browser-distance-applicability.mjs` check the model-aware guard,
replacement-module cases, exports, history, restored normalization and preservation
of valid absolute-count calculations.

The UI suppresses the headline nearest distance below one expected object. For a
positive absolute mean, the conditional finite-region distance is still
mathematically defined; suppression is a presentation policy, not a mathematical
impossibility. A current Monte Carlo run supplies q50 and transformed sampled
count endpoints; otherwise the panel uses the deterministic absolute estimate.

## Uniform Comparison Models

The comparison models treat modelled candidates as uniformly distributed in simplified, **finite** regions. They share the radial model's editable observer radius `R0` and boundaries `R_in`-`R_out` (default 8 and 7-9 kpc, respectively):

- 2D annulus `S_2 = { (x,y): R_in <= sqrt(x²+y²) <= R_out }`;
- 3D disk slab `S_d = S_2 × [-T/2, T/2]`, with the observer in the mid-plane and editable thickness `T`;
- 3D spherical shell `S_s = { (x,y,z): R_in <= sqrt(x²+y²+z²) <= R_out }`. This is a deliberately heuristic geometric comparison, not a physical model of the Milky Way's GHZ.

The radial and uniform 2D annulus results are **projected separations in the Galactic plane**. They omit a candidate's vertical distance from the observer and should not be read as physical 3D separations. The finite 3D disk includes height, but only through an assumed uniform slab; neither model resolves actual individual stars or planets.

**Headline selection.** Use the first enabled model in the displayed order: finite 3D disk, projected radial profile, uniform 2D annulus, then 3D shell. History, the interpretation and the JSON reference use that choice. With all four enabled, the default 600 million eligible stars and a 1,000 ly slab give a conditional mean of about 6.72 ly in 3D versus 0.67 ly in the radial projection. These are deterministic examples; when a simulation is current the headline uses its median count. The other models remain available for comparison. The signal-arrival calculation uses its own geometry.

The four nearest-distance models read the same two radii. Blank, nonfinite, negative, out-of-range or equal radii block a run. Reversing two valid boundaries selects their ordered interval and displays a notice. A zero-width interval is not a normalized spatial density. The model neither inserts a default radius nor widens a degenerate annulus.

**Optional radial slab comparison.** Open *Compare the radial model in 3D* below a valid radial result. The projected profile and count basis remain fixed. Let `Λ₂(s)` be the expected count in the projected observer-centred circle of radius `s`. Assume height is independent of galactocentric radius and uniform on `[-T/2,T/2]`, with the observer at height zero. All lengths in the integral use kpc; `T` uses the same full thickness as the uniform 3D comparison disk, converted from light years. Slicing an observer-centred ball at height `z` gives

`Λ₃(r) = (2/T) ∫₀^min(r,T/2) Λ₂(√(r² − z²)) dz`.

The vertical factor integrates to one, so the total count is unchanged; the maximum distance is `hypot(R0 + R_out, T/2)`. The same conditional Poisson survival integral as the other models yields the mean nearest distance. The headline distance, detection probabilities and communication context do not consume this diagnostic. The JSON field `results.radial_3d_comparison` is null until requested and cleared on invalidation. It reports a central estimate, not a sampled interval; neither a measured vertical distribution nor a fitted scale height is implied. The regression test compares enclosed counts to independent midpoint height slices, checks a thin-slab limit and compares a high-density case to the local homogeneous 3D Poisson limit `Γ(4/3)(3/(4πρ))^(1/3)`, where `ρ` is the local number per cubic kpc.

The interpretation retains population results and applicable signal diagnostics when no nearest-neighbour model is selected. It never converts a projected separation, a star count, or a zero-signal scenario into a signal travel time. For an eligible population with a positive expected signal count and a spatial 3D or external reference distance, light-travel times illustrate a hypothetical transmitter **at that reference distance**, not the distance to an observed transmitter. Distance alone does not determine Fermi-paradox tension; the legacy JSON field `tension` is null. Custom Galaxy X uses an internal observer; its optional Earth distance is exported as metadata only.

Let `mu > 0` be the expected total number of candidates, `B_m(r)` the observer-centred circle (`m = 2`) or ball (`m = d,s`) of search radius `r`, and `D_max,m` the farthest distance to the finite support. Uniform density makes the expected number inside `r`:

`Lambda_m(r) = mu × |B_m(r) intersect S_m| / |S_m|`.

For a Poisson process, `P(at least one in S_m) = 1 - exp(-mu)`. The unconditional nearest distance is undefined when there are no candidates, so **all internal distance models** report:

`E[D_m | N >= 1] = integral_0^D_max,m [exp(-Lambda_m(r)) - exp(-mu)] dr / [1 - exp(-mu)]`.

Here `D_max,2 = D_max,s = R0 + R_out` and `D_max,d = sqrt((R0 + R_out)² + (T/2)²)`. If the observer is outside the annulus, the empty gap `g = max(0, R_in - R0, R0 - R_out)` contributes exactly `g` to the conditional mean before numerical integration starts. The 2D area and 3D shell volume are differences of exact circle/circle and sphere/sphere overlaps. The slab volume integrates the exact annulus/circle overlap over `z`; a trigonometric substitution and Gauss-Legendre quadrature resolve the slab boundary. All `Lambda_m(r)` values are bounded to `[0, mu]`.

For a local search ball wholly within the radial annulus, the slab intersection has volume `(4/3) pi r³` up to `r = T/2` and `pi T (r² - T²/12)` above it. The earlier local-count display used `pi T r²` above `T/2`: it jumped 50 % just above that transition and was 9.1 % too high at `r = T`. The local-count pills now use the same exact `Lambda_m(r)` as the nearest-distance result.

The old closed-form `Gamma(1 + 1/d) / (lambda V_d)^(1/d)` describes a homogeneous process on an unbounded `d`-dimensional space. It is only a local, high-count approximation when the typical search ball does not encounter a radial or vertical boundary. The slab becomes effectively 2D at scales much larger than `T`; extending the unbounded 3D formula there gives the wrong result. At `mu = 1.1` on the earlier diameter-scaled 3.99-13.03 kpc annulus, that formula gave 9,263 light-years for the 3D disk against 31,754 light-years from the finite conditional model on the same annulus. With the default `R0 = 8 kpc`, 7-9 kpc annulus, `T = 1,000 ly` and `mu = 10^4`, the three finite uniform results are about 163.5 (2D), 263.0 (disk) and 984.3 (shell) light-years; the radial model is about 163.7 light-years. The proximity of the 2D and radial values in this case is a consequence of their normalized local surface densities, not empirical confirmation of either model.

`tools/test-comparison-distance.mjs` independently integrates the overlap area/volume, checks the slab transition, compares the conditional means with a fine linear integral for observers inside, on and outside the annulus, and compares selected cases against a seeded Poisson point simulation. It also checks that the radial values are unchanged by the shared integrator.

**Galaxy X and signal-arrival geometry.** The internal nearest-distance models currently transfer this editable Milky Way radial geometry to Custom Galaxy X. The default signal-arrival scenario is a separate, uniform projected-2D model: for the Milky Way it reads the same editable radial boundaries as the comparison distance models whether the radial GHZ module is on or off. Their defaults are 7-9 kpc; the controls are always visible beside `R0` under Galaxy Settings, and edited boundaries persist when the module is switched off. For Custom Galaxy X, radial count-scaling mode or the advanced radial module uses those same shared boundaries for detection, because `N_GHZ` is calculated inside them. The Galaxy X diameter limits the outer radius of every transferred annulus. If the annulus does not fit, radial counts, nearest-neighbour comparisons and any signal model requiring that annulus are unavailable. Simple and manual population estimates are independent. This geometric check does not calibrate the profile to Galaxy X. Galaxy X manual and simple count modes with the advanced module off retain the 0.26-0.85 galaxy-radius proxy (`getGHZGeometryLy`). The JSON reports the count source and detection boundary source separately. In both cases the reach fraction is the **exact observer-centred circle/annulus intersection** at the visible `R0`, divided by the detection-annulus area. The radius H is an independent user setting, not `cL`. At `R0 = 8 kpc` and `H = 30,000 ly`, the former diameter-scaled Milky Way annulus gave an exact intersection fraction about 0.355 (the old capped-area approximation gave 0.550). The now-default 7-9 kpc Milky Way annulus gives about 0.389 (the old capped-area approximation would give 1.000). The conditional signal-arrival probability changes accordingly when its Poisson mean is small. The optional weighted 3D signal model always uses the shared annulus, including for simple Galaxy X scaling. Distance display toggles do not change the signal model. Galaxy-specific radial calibration remains an open model choice. The calculator labels the transferred `R0` and the distinct signal-arrival geometry rather than presenting either as a measurement of Galaxy X.

## Radial GHZ Density Model

The projected radial comparison uses a non-uniform Poisson intensity. It is not the default headline distance: the finite 3D disk takes priority when enabled. The reference radial profile starts with an exponential stellar disk, applies the GHZ boundaries and the same metallicity and supernova-survival weights as the radial GHZ integrator, then normalizes the intensity to the active population count. Choosing a supported observational profile replaces the exponential shape as described below.

The current radial GHZ approximation uses these explicit constants. All of them are heuristic default model parameters chosen for this calculator; none is a fitted result, and none of the functions below is taken from a cited paper:

- exponential stellar disk with scale length `R_d = 2.6 kpc` (a model choice for a star-count profile; Bovy & Rix 2013 measure a mass-weighted disk scale length of 2.15 ± 0.14 kpc, which is a different quantity, so neither value validates the other);
- metallicity proxy: `[Fe/H](R) = 0.5 - 0.07 R`, with `R` in kpc (heuristic intercept and slope; see the gradient note below);
- metallicity transition: `w_met = 1 / (1 + exp(-([Fe/H] - [Fe/H]_threshold) / 0.05))` (heuristic transition width of 0.05 dex);
- supernova-survival proxy: `w_SN = 1 / (1 + exp(-0.8 (R - 4)))` (heuristic logistic form, midpoint and slope). Gowanlock, Patton & McConnell 2011 model type Ia and II supernova sterilization in the Milky Way, but they do not derive this function, and it should not be attributed to them.

**Numerical integration and decomposition (v2.22).** The reference disk support is `0 <= R <= R_max` with fixed `R_max = 30 kpc`, and `adv_N_total_stars` is the number of stars on that support. The integrator reports three successive quantities:

1. `N_geometric = N_tot × [G(R_in) - G(R_out)] / [G(0) - G(R_max)]` with `G(R) = (1 + R/R_d) exp(-R/R_d)`, the exact exponential-disk count of all modelled disk stars in the annulus. It carries no weight and is not a host-star selection: the metallicity weight is applied in the next step, and stellar type, age and planet occurrence enter later in the equation.
2. `metallicity factor`: the mean of `w_met` over those stars.
3. `supernova-survival factor`: the mean of `w_SN` over the metallicity-weighted stars (a conditional mean, not an independent multiplier).

`N_GHZ = N_geometric × metallicity factor × supernova-survival factor` is therefore a weighted count, not a purely geometric one. The annulus is split on the grid `i × R_max / n_bins`, each ring is clipped to `[R_in, R_out]`, its disk mass is integrated exactly, and the weights are averaged with five-point Gauss-Legendre quadrature. Moving a boundary therefore changes the count continuously. The earlier rule counted a whole bin when its centre fell inside the annulus: with 100 bins on 0-22 kpc it covered 7.04-9.02 kpc instead of 7-9 kpc, understated the geometric count by 1.8 %, and moving the inner boundary from 7.149 to 7.151 kpc dropped the count from 2.069 × 10^10 to 1.793 × 10^10. `tools/test-radial-ghz.mjs` measures the relative error against a 10^6-step integration for 20-500 bins in six scenarios (largest about 1.3 × 10^-8, at 20 bins) and the continuity across bin centres. The radial distance profile below uses the same clipped rings.

The live graph under the radial controls plots two *differential* model profiles in percent of input disk stars per kpc: `q_disk(R) = 100 × 2πR exp(-R/R_d) / M_support` and `q_GHZ(R) = q_disk(R) × w_met(R) × w_SN(R)` within the selected annulus (zero outside), where `M_support = integral_0^R_max 2πR exp(-R/R_d) dR`. The area under `q_disk` is 100%; the area under `q_GHZ` is `100 × N_weighted / N_tot`. The blue and green lines therefore separate geometry from the heuristic weights. The displayed percentages use the integrated core result, not numerical area estimated from screen pixels. No observational uncertainty is represented.

**Reference support.** The 30 kpc limit spans the editable radial domain and is independent of the selected boundaries and sampled scale length. It is not a measured Galactic edge. Earlier versions varied the normalization interval with the annulus, which could make counts fall when the annulus widened. For fixed total and shape, adjacent rings now add to the integral over their union up to numerical integration error. The Galaxy X diameter is a consistency check on the selected ring, not a rescaling of this reference profile.

**GHZ radial boundaries (v2.22).** The default inner and outer boundaries are 7 and 9 kpc, the annulus identified by Lineweaver et al. 2004. That annulus is itself a summary of their time-dependent Galactic chemical-evolution model (their `P_GHZ = SFR × P_metals × P_evol × P_SN`), not a direct observation, so the boundaries are a literature-informed model assumption and remain editable. Their statement that fewer than about 10 % of the stars ever formed are in the GHZ refers to the 68 % contour in space and time; the static geometric share of the 7-9 kpc annulus below is a different quantity, and its similar size is not an empirical consistency check. With the default 2 × 10^11 stars and a 2.6 kpc scale length, the annulus holds about 2.21 × 10^10 modelled disk stars (11 %), and the weighted count is about 2.10 × 10^10 (metallicity factor 1.000, supernova-survival factor 0.954), inside the manual `N_GHZ` prior range of 5 × 10^9-4 × 10^10. The earlier defaults of 4-13 kpc give a weighted count of about 8.4 × 10^10 (42 %), 8.4 times the manual default, so enabling the module changed results by almost an order of magnitude.

The radial distance model uses the same boundaries, so their effect on the nearest-neighbour distance depends on where the candidate count comes from (mathematical consequence of the normalization; projected radial distances for the full Kepler/Gaia preset, not the initial stellar selection):

- **Fixed candidate count** (manual `N_GHZ`): the count does not depend on the annulus, so the narrower 7-9 kpc annulus concentrates the same candidates near the solar-neighbourhood radius. The near-solar intensity rises about fourfold and the radial nearest distance roughly halves (about 67 to 34 light-years for the full preset).
- **Radial GHZ module on**: the star count is proportional to the weighted annulus integral `W`, and the density profile is normalized by the same `W`, so `W` cancels in the near-solar intensity. The total count falls, but the near-solar intensity and the nearest distance barely change (about 23 light-years in both cases).

The `-0.07 dex/kpc` metallicity slope is a simplified model parameter, not a fitted result in this application. It is of the same order as the Cepheid gradient of Genovali et al. 2014, about `-0.060 +/- 0.002 dex/kpc` from roughly 450 Cepheids; that value describes the young thin disk, and the same paper notes that older populations show flatter gradients, so it does not validate the slope for the whole stellar population counted here. The `0.5 dex` intercept is not taken from that paper. The sigmoid metallicity transition replaces a previous hard cutoff so small changes to the threshold do not create stepwise jumps at radial-bin centres.

For an inhomogeneous Poisson process with spatial intensity `lambda(x)`, the probability of finding no point inside a search region `B(r)` is:

`P(D > r) = exp(-Lambda(r))`

where:

`Lambda(r) = integral over B(r) of lambda(x) dx`

The radial model has a finite annulus, so the candidate count `N` is Poisson with mean `mu` and `P(N = 0) = exp(-mu) > 0`. For `r >= D_max = R0 + R_out` the search circle holds the whole annulus, `Lambda(r) = mu`, and `P(D > r) = exp(-mu)` stays positive: the unconditional `E[D] = integral from 0 to infinity of exp(-Lambda(r)) dr` diverges, because without a candidate there is no nearest distance. The calculator therefore reports the mean distance given at least one candidate (mathematical consequence, not a model choice):

`E[D | N >= 1] = integral from 0 to D_max of [exp(-Lambda(r)) - exp(-mu)] dr / [1 - exp(-mu)]`

and shows `P(N >= 1) = 1 - exp(-mu)` next to it when `P(N = 0)` is at least 0.1 %. When the observer lies outside the annulus, no candidate is closer than the gap `g = max(R_in - R0, R0 - R_out)`; that part contributes exactly `g` and is added analytically, and the numerical grid starts at `g`, where `Lambda` begins to rise steeply (a grid starting at 0 was 0.45 % high at `R0 = 1 kpc`). Before this change the calculator integrated `exp(-Lambda(r))` up to `D_max`, which is `E[min(D, D_max)]` and assigns `D_max` to the empty realisations; for `mu = 1.1` with the default 7-9 kpc annulus that gave about 37,240 light-years instead of the conditional 28,160. The two differ by 0.35 % at `mu = 7`, 0.15 % at `mu = 8` and 0.03 % at `mu = 10` (default annulus); the difference falls below 0.1 % near `mu = 8.5`. The uniform comparison models now use the same finite-region conditioning, as defined above.

In the calculator, `B(r)` is an observer-centred circle at the observer galactocentric radius `R0`, and `lambda(R)` varies with galactocentric radius. `R0` has its own always-visible control under Galaxy Settings (it does not require enabling custom galaxy settings, which would switch to Galaxy X) and is the only source of the observer radius for the radial distance; its default is 8.0 kpc. That default is a rounded model reference: GRAVITY Collaboration 2019 (A&A 625, L10) measure `R0 = 8.178 ± 0.013 (stat.) ± 0.022 (sys.) kpc`, and 8.0 kpc is not their result. Before this change the radial distance read the Temporal Habitability Window radius, whose field is hidden while that module is off; with 10^4 candidates, moving it from 8 to 9.5 kpc (outside the 7-9 kpc annulus) raised the nearest distance from 164 to about 1,770 light-years without any visible change. The result row and the note under the control state `R0` and the annulus, and warn when `R0` lies outside the annulus, where the nearest distance is measured from outside the GHZ. This keeps the Poisson framework but removes the strongest uniform-density assumption.

`Lambda(r)` is the candidate count times the weighted disk mass inside both the search circle and the annulus, divided by the weighted disk mass of the annulus. The circle is integrated over galactocentric radius: each ring `2 pi R dR` contributes the fraction of it inside the circle, which follows from the two-circle intersection geometry. The ring fraction has square-root behaviour at `|R0 - r|` and `R0 + r`, so the integral uses the substitution `R = c - h cos t` and Gauss-Legendre quadrature, and rings wholly inside the circle (when it contains the Galactic centre) are integrated directly. Only a circle of radius at most 0.001 kpc that lies wholly inside the annulus uses the local density times `pi r^2`; the first-order density change cancels by symmetry, so the relative error there is about 2 × 10^-6. Before this change, circles smaller than the profile bin width used the full area `pi r^2` times the local density whenever the observer was inside the annulus; with the observer on an annulus edge only about half of that circle lies in the annulus, so `Lambda` was doubled, and with 30 000 candidates moving the inner edge from 7.999 to 8.001 kpc changed the nearest distance from 62.98 to 102.70 light-years instead of 87.21 to 91.28. `tools/test-radial-ghz.mjs` compares the geometry with the analytic area of two intersecting circles and the weighted integral with fine radial and polar integrations.

## Local Neighbourhood Counts

The Local neighbourhood panel uses the same active distance model as the headline nearest-distance result. If the active reference is the radial GHZ density model, local counts are computed as its `Lambda(r)` inside observer-centred search circles. If a uniform 2D or 3D comparison model is selected instead, they use that exact model's finite-region intersection `Lambda_m(r)`, including radial edges and finite slab thickness.

The headline nearest-distance value and the local-count pills are different statistics. The headline value is the mean nearest-neighbour distance **given at least one candidate**; the local pills show `Lambda(r)`, the expected count inside radius `r`. `Lambda(E[D | N >= 1])` is not required to equal 1. Under the Poisson assumption, the probability of at least one object inside radius `r` is `1 - exp(-Lambda(r))`.

This avoids comparing a radial 2D nearest-distance estimate against an unrelated 3D spherical local-volume estimate.

## Interpretation Limits

The radial model is still a simplified model. It does not simulate spiral arms, local stellar clustering, migration, detailed metallicity distributions, real planet catalogues, or time-dependent star formation. Its extra radial structure is a model assumption; a closer agreement with another comparison curve does not establish greater empirical accuracy. None of these curves is a measured nearest Earth-like candidate distance.

## Source Basis

### Selectable source-derived density shapes

The source tabs are not interchangeable catalogues of all Galactic stars. Explicitly selecting Gaia, 2MASS or APOGEE applies a published fitted **spatial shape** as a conditional prior, switches on the existing radial integrator, and invalidates the preceding calculation. Catalogue inventory numbers are display metadata only. The same shape supplies the count integral, the radial nearest-distance intensity and, if selected, the weighted 3D signal model. A profile change can alter the population count used by every model. It does not change the uniform spatial distributions assumed by the other distance models or the default 2D signal model.

All three modes use a fixed modelled disk support of **3-20 kpc**. The entered `adv_N_total_stars` is then the assumed number of stars on that support, not a measured whole-Galaxy total. There is no bulge or halo component. For surface shape `q(R)` and separately retained heuristic weights:

`N_geometric = N_total × integral_Rin^Rout [2 pi R q(R) dR] / integral_3^20 [2 pi R q(R) dR]`

`N_weighted = N_total × integral_Rin^Rout [2 pi R q(R) w_met(R) w_SN(R) dR] / integral_3^20 [2 pi R q(R) dR]`.

The ratio is dimensionless: the arbitrary density scale and any common unit conversion cancel. `N_GHZ` is the unrounded weighted expectation in both deterministic calculations and Monte Carlo draws. Annuli outside this support are unavailable, not silently clipped or interpreted as zero observed stars. The reference-disk button restores the original exponential profile without resetting the other research filters; loading a preset also clears the selected source profile.

- **Gaia DR3 / AllWISE:** [Khanna et al. (2025), A&A 701, A270](https://doi.org/10.1051/0004-6361/202452798), arXiv 2410.22036v2, Table 4 Model 2. The two red-clump components have scale lengths 4.24 and 2.66 kpc, weights 0.34 and 0.66, and an `exp(-3/R)` inner cut. These weights are fitted red-clump mass shares beyond 3 kpc, not measured number fractions of all living disk stars. Each component is normalized separately, following the pinned author implementation. Vertical integration does not add a further flare multiplier. Tracer coverage is strongest at 3-14 kpc; extending the normalization to 20 kpc is explicitly a model extrapolation. The red-clump shape is assumed to represent the chosen star population; its amplitude is not a total-star measurement.
- **2MASS:** [Chang, Ko & Peng (2011), ApJ 740, 34](https://doi.org/10.1088/0004-637X/740/1/34), Equation 2 and Table 3. The implemented disk-only adaptation integrates the two vertical exponentials, including their local normalization and solar-height offset. The source fit uses high-latitude, magnitude-limited star counts; radial scale lengths are weakly constrained and degenerate. Its halo is not included. Transfer to all modelled disk stars remains an assumption.
- **APOGEE:** [Imig et al. (2025), ApJ 990, 203](https://doi.org/10.3847/1538-4357/adf723). The imported bundle retains 186 finite fitted population rows, representing 199,261 of the 203,197 source RGB tracers. Original `SMD_0`, radial and flaring parameters reconstruct the initial-population mass surface profile over finite `|Z| <= 5 kpc`; using this shape for living-star numbers requires an assumed spatially constant conversion. It is not an absolute number-density calibration. Ambiguously annotated `NU_0` and precomputed radial-density columns are not used. The data are pinned to commit `06ae695be167cb45bf5499e0752ec93aca41c059`; the raw FITS SHA-256 and original units are in `assets/data/apogee-imig2025-profiles.json`. A 0.005 kpc lookup with a continuous integrated CDF is independently tested against direct reconstruction.
- **VVV/VVVX:** the tab exposes the observations and their limits but does not apply a whole-disk profile. A calibrated inner-bulge model cannot legitimately redistribute the whole disk normalization. No fabricated fourth curve is supplied.

The disk total is fixed by default. With an active radial count, the user can sample that total within specified bounds for any supported profile. Only the reference exponential disk also allows a sampled scale length in the count integral. The distance and signal models retain the central spatial shape. Profile-fit errors, covariances and uncertainty in transferring the tracer profile to living stars are not sampled. The resulting intervals are conditional model ranges, not full observational uncertainties. The profile DOI, version, assumptions and applied/displayed source are included in JSON exports. The generated galaxy image is not derived from these profiles.

The non-mutating `Model comparison & scientific limits` disclosure compares the
three shapes at one common normalization, integrates all four combinations of
the two heuristic radial weights, and accepts optional deterministic
normalization scenarios. This does not add a fourth calibrated count source or
propagate omitted uncertainties into Monte Carlo. The mathematical definitions,
JSON fields, validation scope and remaining calibration work are documented in
[SCIENTIFIC_DIAGNOSTICS.md](SCIENTIFIC_DIAGNOSTICS.md).

- Chandrasekhar 1943, `Stochastic Problems in Physics and Astronomy`, Review of Modern Physics 15, for the classical nearest-neighbour/random stellar-distribution framing.
- Freeman 1970, `On the Disks of Spiral and S0 Galaxies`, https://doi.org/10.1086/150474, for the exponential disk context.
- Lineweaver et al. 2004, `The Galactic Habitable Zone and the Age Distribution of Complex Life in the Milky Way`, https://arxiv.org/abs/astro-ph/0401024, for the GHZ annular/time-dependent framing.
- Genovali et al. 2014, `On the fine structure of the Cepheid metallicity gradient in the Galactic thin disk`, https://doi.org/10.1051/0004-6361/201323198, for a Cepheid thin-disk metallicity-gradient comparison scale.
