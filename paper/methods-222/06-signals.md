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

With the full Kepler/Gaia selection the same assumptions give λ ≈ 0.0003056 and P(≥1) ≈ **0.0306%**. The change comes from the parent count, not from an improvement in the receiver. Holding the same numerical transmitter fraction after adding habitability filters is itself a scenario decision.

Inverting the equation gives `f_tx = 1 / (N × A)` for a mean of one signal when the denominator is positive. For the six-card example this is about 2.30%. A required fraction above one is impossible under the stated assumptions. A mean of one implies only 63.2% probability of at least one signal. For 50% the required mean is ln 2, about 0.693.
