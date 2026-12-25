# Parameter Registry

_Revised for v2.20._

The calculator keeps an auditable scientific parameter registry in `src/scientific-parameters.js`. The registry records the central value, min/max bounds, source metadata, and value semantics for the core parameters used by the base calculator.

The registry is a transparency aid inside a literature-informed exploratory model. It does not turn the calculator into proof of extraterrestrial life, an empirical census of life, or a definitive astronomical estimate.

## Central Value

The `central` value is the registry reference, **not necessarily the startup value**. The initial Kepler/Gaia scenario supplies `provenance.startupValue` (for example 1.6 planets per star versus the reference 1.5). Only selected, non-replaced terms enter the calculation. The startup star count with three filters is 10¹⁰ × 0.08 × 0.75 = 600,000,000 age-qualified host stars, not planets.

## Provenance and applicability

Each base parameter records its `unit`, `valueDomain` (null maximum means no finite physical ceiling here), `referenceValue`, `scenarioBounds` and `startupValue` in `provenance`. It also records `provenance.population`, `denominator`, `evidenceRole`, `sourceKeys`, `sourceLocation`, and `uncertaintyBasis`. Resolve the keys in `SOURCE_LINKS` to obtain the reading URL, title and DOI where available. A preprint DOI identifies the preprint; a catalogue link identifies a changeable record. An evidence location describes the supporting context. It is not a claim that a paper quoted the calculator's default or interval.

The age multiplier transfers the fraction older than the Sun within the time-selected GHZ model of [Lineweaver et al. (2004), abstract](https://doi.org/10.1126/science.1092322). It is not an observed age distribution or a universal 4 Gyr threshold. Disable the filter if the same condition is already included in the host count.

The optional occurrence comparison requires all four separate planet, composition, HZ and size terms. [Bryson et al. (2021), abstract](https://doi.org/10.3847/1538-3881/abc418) report conservative-HZ estimates of 0.37 and 0.60 planets per star under different completeness extrapolations for 0.5–1.5 Earth radii and 4800–6300 K hosts. These are not confidence limits. An unmatched host selection or size definition precludes a like-for-like comparison.

The atmospheric retention diagnostic uses only selected model benchmarks from [Van Looveren et al. (2025), Table 1 and Figures 3 and 5](https://doi.org/10.1051/0004-6361/202452998). The interface is limited to 0.1–1.2 solar masses, 0.5–12 Gyr and an Earth-mass planet. Neither a radial width nor an instantaneous escape threshold is a fraction of planets retaining atmospheres. Unsupported combinations show no interpolated estimate. The prebiotic UV factor likewise represents a scenario fraction; it does not calculate the incident UV dose.

Scenario presets can set different central values. Selecting a named preset resets the displayed min/max fields to the registry/default bounds, then unedited named presets use scenario-local Monte Carlo sampling bands centered on the selected preset central values.

## Min/Max Bounds

The `min` and `max` values define the custom/global interval exposed in the parameter cards. Loading a named scenario resets stale visible min/max edits before applying the preset's central values. Named scenario presets use `presetLocal` transformed-space bands centered on their central values by default, while explicit `presetLocal` always remains strict preset-local sampling and explicit `globalEnvelope` mode uses the broad visible registry/user bounds. If the user edits a preset value or min/max field, the scenario becomes a modified preset and auto-mode Monte Carlo uses `modifiedPresetLocal`: edited fields use their visible bounds while unchanged preset fields keep scenario-local preset uncertainty. Full `customInput` sampling applies only when the user explicitly selects it. These bounds are uncertainty controls for the calculator, not necessarily exact lower and upper limits reported by a single paper.

For probability-like parameters, runtime validation constrains values to valid probability ranges. For positive count-like parameters, runtime validation constrains values to non-negative values.

## Value Type

Each parameter has a `valueType` field:

- `direct`: the value is intended to follow a literature value closely.
- `transformed`: the value is derived from a source concept by conversion or model-specific mapping.
- `interpretive_midpoint`: the value is a model midpoint chosen within a literature-informed range.
- `user_defined`: the value is intentionally controlled by the user and is not claimed as a literature value.

If an exact table, page, or section is not yet recorded, the registry uses `exactLocation: null` and `needsCitationPrecision: true`.

## User-Defined `f_x`

`f_x` is a wildcard factor for unknown filters. It is explicitly marked as:

```js
valueType: "user_defined"
isLiteratureBacked: false
```

`f_x` must remain outside literature-backed preset claims. It can be useful for user exploration, but it should not be presented as a published parameter.

## N_GHZ GHZ Star-Count Prior

`N_GHZ` is marked as a literature-informed interpretive prior, not as a directly quoted literature value.

Lineweaver et al. 2004 define the Galactic Habitable Zone as a time-dependent annular region and age/metallicity/supernova framing. They do not directly quote a fixed GHZ star-count value for this calculator.

The current preset structure uses:

- `5e9`: strict Rare Earth lower-bound GHZ prior.
- `1e10`: balanced conservative Lineweaver-informed default used by Consensus and Kepler/Gaia.
- `4e10`: upper Lineweaver-style GHZ prior.

These values are GHZ star-count priors derived from GHZ reasoning and adopted Milky Way star-count assumptions. Users should expect deterministic outputs to change when `N_GHZ` changes because it is a leading multiplicative factor.

The optional radial GHZ integrator computes its own star count from an exponential disk. Its default annulus of 7–9 kpc and the resulting count of about `2.1e10` are described in `docs/DISTANCE_MODEL_METHOD.md`.

## Occurrence model and retired Bryson η⊕ direct option

The interactive calculator supports individually selected factorized occurrence cards and the pre/post rocky/HZ overlays. The Bryson η⊕ direct option has been removed from the interface and is rejected by the public occurrence-mode actions. Bryson et al. remains a literature reference; citing the paper does not select a direct calculation mode.

**Active calculation.** The product uses `N_p_star × f_composition × f_orbit` for the selected cards. Legacy direct-mode fields do not override the product, neutralize `f_size` or change the list of sampled factors. The separate Radius-Valley option can still supply a joint rocky/size assumption. Import rejects unsupported overlays; reproduce historical direct-mode runs with their original software.

**Literature comparison only.** [Bryson et al. (2021)](https://doi.org/10.3847/1538-3881/abc418) estimate occurrence for 0.5–1.5 R⊕ planets around stars at 4800–6300 K. For a conservative habitable zone their two central estimates are 0.37 and 0.60 planets per star under different completeness extrapolations. These are not confidence limits. The calculator's chosen hosts, size and composition criteria can differ from the study population.

When the four separate factors are selected, the calculator compares their positive product with the two conservative-HZ estimates only. With the Kepler/Gaia preset values the product is about 0.046 planets per star, below both estimates. The split into factors is a model approximation. No comparison is made if a radius-valley replacement supplies a combined term.

## Calibration Badge Taxonomy

The calculator uses compact calibration badges beside displayed defaults:

- `LC`: direct literature/reference value. The value is directly anchored in cited literature, directly transformed from cited literature, or is a standard astronomical reference default.
- `LI`: literature-informed numerical prior. The cited literature supports the approximate numerical context, but the displayed value is a model prior rather than a directly quoted value.
- `MS`: mechanism-supported model prior. The cited literature supports the mechanism, but it does not provide the exact displayed numerical value or range.
- `MP`: speculative/user model prior. The value is a scenario assumption, user-defined factor, philosophical prior, or broad modelling control rather than a directly literature-calibrated quantity.

`MS` is not a failure label. It means the mechanism is scientifically motivated while the numeric value is model-level.

`MP` is not necessarily wrong. It means the value is speculative, scenario-driven, or user-defined and should not be read as literature calibration.

`LC` is the only class that should be interpreted as direct literature/reference calibration.

## Galaxy Settings Source Note

Star-count normalization, disk geometry, thickness and distances are configurable model inputs. The optional [Galactic profile selections](DISTANCE_MODEL_METHOD.md) change the radial shape without using source totals as population counts. Their normalization and population-transfer assumptions remain separate from the fitted profiles.

Future recalibration note: if named-galaxy presets are reintroduced, their star counts and geometry should be reviewed against one consistent stellar-mass or star-count source table before being presented as calibrated defaults.

## Exploratory Status

This calculator is an exploratory modelling tool. It exposes assumptions, ranges, and uncertainty propagation so users can inspect how sensitive the result is to those assumptions.

It should not be interpreted as any of the following:

- It is not proof of extraterrestrial life.
- It is not proof of absence of extraterrestrial life.
- It is not an empirical census of life.
- It is not a definitive estimate of inhabited worlds.
- It is not settled scientific consensus.

The registry exists to make assumptions easier to audit and correct. Values marked as transformed or interpretive should be reviewed against their cited literature before being described as exact published values.
