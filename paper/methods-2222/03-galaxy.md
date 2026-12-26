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
