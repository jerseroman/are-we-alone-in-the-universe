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
