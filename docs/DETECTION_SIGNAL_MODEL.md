# Signal Arrival Scenario: Mathematical Method

_Revised for v2.22.2. This is a conditional model, not a SETI survey forecast._

## Quantity being estimated

The result is the expected number of modelled sources **whose signal reaches the observer now from inside an assumed search reach**. It does not count civilizations confirmed to exist, sources still transmitting, signals a real instrument could necessarily register, or observed detections.

Let:

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `N_model` | Active model output at the Exo-Earth stage or later; an expected count or a Monte Carlo count summary | candidates |
| `f_tx` | Assumed share of those candidates that ever emit the modelled signal type | dimensionless, 0-1 |
| `A` | Projected Galactic Habitable Zone annulus used by this detector model | ly² |
| `R0` | Observer's galactocentric radius | kpc |
| `H` | Independently assumed search reach from the observer | ly |
| `L` | Duration of one continuous isotropic emission episode | yr |
| `T` | Assumed interval in which an episode can start, 13.5 × 10⁹ yr | yr |
| `d(x)` | Distance from source `x` to the observer in the selected geometry | ly |

We set the propagation speed to `1 ly/yr` in the timing equation. Distance and episode duration therefore have compatible numerical units there. The 13.5-billion-year interval is a scenario timescale, not a measured distribution of technological emergence.

## Arrival probability for one source

Assume one start time `S ~ Uniform(0,T)`, independent of source position, and an emission interval `[S,S+L]`. At the modelled present time `T`, radiation from distance `d` was emitted at `T-d`. It arrives during the episode if `S <= T-d <= S+L`. The allowed start times are `[T-d-L,T-d] intersect [0,T]`, hence

`p_arrive(d) = max(0, min(L,T-d)) / T` for `d >= 0`.

This is our mathematical consequence of the stated start-time model. It is **not** a measured extraterrestrial transmitter probability or a formula fitted from the papers below. It gives zero beyond `d = T` ly and allows a signal from a source that is no longer emitting. For distances `d <= T - min(L,T)`, the expression simplifies to the constant `min(1,L/T)`. The ordinary Milky Way inputs lie in that constant region; an enormous user-defined galaxy may not.

The conceptual need to separate a source's emission episode from radiation still in transit is supported by [Grimaldi, Marcy, Tellis & Drake (2018), PASP, DOI 10.1088/1538-3873/aaac6a](https://doi.org/10.1088/1538-3873/aaac6a). The separate duration of a technosignature and the age of its producer is discussed by [Balbi & Ćirković (2021), AJ, DOI 10.3847/1538-3881/abec48](https://doi.org/10.3847/1538-3881/abec48).

## Spatial count and Poisson probability

The default 2D detector module distributes `N_model` candidates uniformly over `A` in two dimensions. Its observer-centred reach region is `B(R0,H)`; the covered fraction is `F_H = |A intersect B(R0,H)| / |A|`. For the Milky Way, the detector reads the same editable radial boundaries as the distance comparisons whether the radial GHZ module is on or off. The boundaries are always visible beside `R0` under Galaxy Settings. Their defaults are the 7-9 kpc reference annulus from the model of [Lineweaver, Fenner & Gibson (2004), Science, DOI 10.1126/science.1092322](https://doi.org/10.1126/science.1092322); values edited before switching the module off remain in effect. Enabling the module also changes `N_model` through its stellar-count calculation. For Custom Galaxy X, radial count-scaling mode or the advanced radial module also uses the shared boundaries for detection, because `N_model` is calculated inside those boundaries. This transfers a Milky Way-style profile to Galaxy X. The entered diameter limits the allowed annulus but does not rescale or calibrate the profile. Galaxy X manual and simple count modes with the advanced radial module off retain the explicit 0.26-0.85 galaxy-radius proxy, which is not a published GHZ for that galaxy. The reach-circle overlap is calculated from exact circle geometry. Changing the nearest-distance display does not select a different signal model.

The JSON `shared_radial_geometry.count_source` names the available source for `N_GHZ`, while `equation_count_source` identifies the source actually used. `affects_N_GHZ` is true if the radial integrator supplies the available count. `affects_result_count` is true if that count enters the equation. The advanced radial module supplies a replacement count even with the base card off. Galaxy X radial scaling alone requires the base card. If neither a base nor a replacement count enters the equation, the source is `excluded_research_filter` and the per-star yield cannot support a signal count.

For the default **uniform 2D annulus**, the expected signal count is

`mu_H = (N_model f_tx / |A|) integral_{A intersect B(R0,H)} p_arrive(d(x)) dA`.

For `F_H > 0`, define the spatially averaged arrival probability

`q_H = [integral_{A intersect B(R0,H)} p_arrive(d(x)) dA] / |A intersect B(R0,H)|`,

so `mu_H = N_model f_tx F_H q_H`. The reach selects source positions, and the timing probability can depend on position through distance. `F_H` and `q_H` do not depend on `f_tx`. When timing is constant throughout the reach, `q_H = min(1,L/T)`.

The optional **Weighted radial disk - finite 3D** uses a sphere around the midplane observer and a uniform distribution in height over a slab of full thickness `h`. It uses the shared annulus even for manual or simple Galaxy X scaling. Let `F(r)` be the model probability that a source lies within distance `r`. For 2D this is the area fraction above. For 3D it is the [weighted slab integral](DISTANCE_MODEL_METHOD.md#uniform-comparison-models) normalized to a total of one. The spatial weights redistribute the population rather than multiplying the total by another survival fraction.

For either geometry, with all distances converted to light-years:

`F_H = F(H)`, `J(H) = integral_0^H p_arrive(s) dF(s)`, `mu_H = N_model f_tx J(H)`.

For `F_H > 0`, `q_H = J(H) / F_H`. For `F_H = 0`, the conditional average is undefined but `J(H)` and `mu_H` are both zero.

The app then assumes a Poisson point process, under which

`P(at least one modelled signal arriving now from inside H) = 1 - exp(-mu_H)`.

This follows exactly from the Poisson *model*. If instead an exact finite number of independent worlds were fixed, its at-least-one expression would be binomial. The calculator does not infer that site counts or transmission starts are Poisson from observations.

The main gauge uses the selected deterministic count or Monte Carlo q50 count summary as `N_model`. Its probability is conditional on that chosen count. When a current Monte Carlo run is available, a second card reports the probability averaged across its valid sampled counts:

`c = f_tx J(H)`, `P_MC,mix = (1/n) sum_{i=1}^n [1-exp(-c N_i)]`.

Here `N_i` is a candidate-count sample and `n` is the number of valid samples. The geometric, transmission and timing assumptions are held fixed across these samples; they are not additional Monte Carlo variables. The app evaluates each bracket as `-expm1(-c N_i)` to avoid cancellation for small expected counts. Concavity gives the mathematical check `P_MC,mix <= 1-exp(-c mean(N_i))` (Jensen's inequality). There is no fixed ordering between `P_MC,mix` and the probability evaluated at the median `N_i`. This average propagates the calculator's sampled input uncertainty; it is not an observational posterior or a measured survey-detection probability.

Both current Monte Carlo engines (standard random draws and Latin Hypercube sampling) give each valid count sample equal weight. The separate Sobol sensitivity panel does not supply samples to this detector calculation. A future importance sampler with unequal weights would require an explicitly weighted average.

The central 95% **sampled model range for conditional probability** uses `g(percentile(N, 0.025))` and `g(percentile(N, 0.975))`, where `g(N) = -expm1(-cN)` and `percentile` linearly interpolates between neighbouring sorted count samples at index `(n-1)p`. The same transform of count q50 equals the probability at the selected MC median count. For a nonlinear `g`, transforming an interpolated count percentile is not numerically identical to linearly interpolating the transformed probabilities; the export names the convention. The interval describes the spread induced by the chosen Monte Carlo input distributions with fixed `f_tx`, `L` and `H`. It is not a confidence interval from observations or a posterior credible interval.

Both the Milky Way and Custom Galaxy X use an internal observer. The optional Earth distance for Galaxy X is metadata, not a reach condition. A separate reference calculation retained for named external galaxies uses `F_H = 1` if `H >= d_Earth`, otherwise `0`, and `mu_H = N_model f_tx F_H p_arrive(d_Earth)`. That calculation is not the Galaxy X model.

## Finite nearest-source distance

The nearest-distance diagnostic uses the **full** modelled region, independent of `H`. Define

`Lambda(r) = N_model f_tx J(r)` and `mu_full = Lambda(D_max)`.

With lengths in light-years, `D_max = R0 + R_outer` in 2D and `D_max = sqrt((R0 + R_outer)^2 + (h/2)^2)` in 3D. A finite Poisson population may contain no arriving-signal source. For `mu_full > 0`, the displayed mean therefore conditions on at least one source:

`E[D_nearest | N_full >= 1] = integral_0^D_max [exp(-Lambda(r)) - exp(-mu_full)] dr / [1-exp(-mu_full)]`.

It is a conditional spatial mean, not a located source. It can exceed `H` even when the within-H probability is small. For a zero expected full count the app shows no nearest distance.

## Numerical and interpretation boundaries

The Galaxy X ring must fit inside the specified disk whenever the signal calculation uses shared radial boundaries. This includes the weighted 3D option even if the population uses simple scaling. If the ring fails, the detector reports the mismatch; independent population results remain available. A diameter-scaled 2D proxy is used only when explicitly selected with a compatible count source.

In the UI, H and L each range from 0 to 10¹⁰ in light-years and years respectively, and the transmitter fraction ranges from 0 to 1. A blank or out-of-range value suppresses signal calculations only. Tests of the mathematical kernels may explore larger hypothetical scales. For a valid zero population, the Poisson mean and probability are both zero. The conditional nearest-source distance is undefined and exported as null.

The core evaluates the uniform 2D intersection analytically, integrates the weighted 3D slab numerically and computes the varying timing contribution with Gauss-Legendre quadrature, split at geometry tangencies. A separate Riemann-Stieltjes calculation and fixed-seed start-time simulation in `tools/test-detection-geometry.mjs` check the large-galaxy case. `tools/test-browser-detection-stage.mjs` checks that the panel, calculation console and JSON export agree with the core, including the varying-timing case.

Each of `L = 0`, `H = 0` and `f_tx = 0` gives `mu_H = 0`. In both continuous spatial models `H = 0` gives zero geometric coverage, whereas changing `L` or `f_tx` alone leaves that coverage unchanged. A displayed expected count below one is not automatically a less-than-50% event: `1-exp(-mu_H) > 0.5` once `mu_H > ln(2)`.

An optional waiting-time diagnostic additionally assumes a stationary Poisson process of new signal arrivals. In the finite uniform-start model, starts cease at `T`; future arrivals change with time and eventually end. The waiting-time calculation extends the present local rate as a separate stationary scenario rather than computing an exact future wait from the finite-start model. The expression `E[wait] = L/mu_H` is used only where the arrival factor is constant throughout the reach; elsewhere the app leaves the waiting time undefined.

The radius `H` is an illustrative cutoff, not an instrument sensitivity fit. Actual SETI coverage depends on signal strength, frequency, bandwidth, sky position, cadence and observing time; [Wright, Kanodia & Lubar (2018), AJ, DOI 10.3847/1538-3881/aae099](https://doi.org/10.3847/1538-3881/aae099) treat search coverage as multidimensional. The present model also omits beaming, luminosity distributions, duty cycles, absorption, source clustering, non-uniform birth histories and correlations among the chosen factors. These omissions limit interpretation; changing H cannot substitute for a survey selection function.
