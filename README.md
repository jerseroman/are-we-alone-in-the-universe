# Are We Alone in the Universe? Earth-like Planet Calculator

[![Version](https://img.shields.io/badge/version-v2.22.2-2ea44f)](https://github.com/jerseroman/are-we-alone-in-the-universe/releases/tag/v2.22.2)
[![DOI](https://img.shields.io/badge/DOI-10.5281%2Fzenodo.25651834-blue)](https://doi.org/10.5281/zenodo.25651834)
[![CI](https://github.com/jerseroman/are-we-alone-in-the-universe/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jerseroman/are-we-alone-in-the-universe/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-AGPL--3.0--only-blue)](LICENSE.md)

**[Open the calculator](https://jerseroman.github.io/are-we-alone-in-the-universe/)** | [Read the methods paper](https://jerseroman.github.io/are-we-alone-in-the-universe/paper/methods-2222/Paper-v2.22.2.html) | [Verification results](docs/VERIFICATION_v2.22.2.md) | [Release notes](docs/releases/RELEASE_NOTES_v2.22.2.md)

![Earth-like Planet Calculator](assets/images/Banner.jpg)

Explore how assumptions about stars, planets and habitability change a population estimate for the Milky Way. Compare a deterministic calculation with Monte Carlo simulations, examine the implied distance scale and explore a separate signal-arrival scenario.

## Reading a result

1. **Check the population.** The three startup filters count eligible host stars. The equation and result label change as you select filters. Without a stellar count, interpret a complete model as a yield per star.
2. **Inspect possible overlap.** Red terms identify related assumptions. Use the arrows to trace one pair at a time and open **Review & sources**. A warning alone never changes the estimate.
3. **Choose the assumptions.** Planetary Bioelement Accessibility (`f_CHNOPS`) is off in all four full presets. Enable it only to model a remaining surface-chemistry requirement after the other filters.
4. **Compare like with like.** The deterministic product uses the selected values. The simulation median summarizes draws from the chosen distributions. Universe Scale extrapolates a yield per star to an assumed range of stellar totals.

These are conditional model outputs. The calculator does not identify individual habitable planets, demonstrate the existence of life or predict a detection.

## Methods and evidence

| Question | Where to look |
| --- | --- |
| What does the equation count? | [Model scope](docs/MODEL_SCOPE.md) and [parameter registry](docs/PARAMETER_REGISTRY.md) |
| What changes across simulation runs? | [Monte Carlo method](docs/MONTE_CARLO_METHOD.md) and [diagnostics](docs/SCIENTIFIC_DIAGNOSTICS.md) |
| How are distances and signals calculated? | [Galactic geometry](docs/DISTANCE_MODEL_METHOD.md) and [signal model](docs/DETECTION_SIGNAL_MODEL.md) |
| How can I reproduce the published examples? | [Manuscript](paper/methods-2222/Paper-v2.22.2.md), [numerical supplement](paper/methods-2222/examples.json) and [build instructions](paper/methods-2222/README.md) |
| What changed in earlier releases? | [Changelog](CHANGELOG.md) and [release archive](docs/releases/README.md) |

## Run locally

Open `index.html` in a modern browser. No build is required. With Node.js installed, you can also run `npm start` from the repository root and use the local address it prints. The browser loads external fonts, icons, MathJax and ApexCharts.

The application lives in [src](src/), input data and images in [assets](assets/), and tests and audit tools in [tools](tools/). See [Reproducibility](REPRODUCIBILITY.md) for setup and commands and [Contributing](CONTRIBUTING.md) for changes. Passing software tests does not establish that the assumptions are empirically correct.

## Cite and reuse

Roman Jerše (2026). *Are We Alone in the Universe? Earth-like Planet Calculator*, v2.22.2 [software]. Zenodo. [10.5281/zenodo.25651834](https://doi.org/10.5281/zenodo.25651834).

Use the [version DOI](https://doi.org/10.5281/zenodo.25651834) for this archived release and the [concept DOI](https://doi.org/10.5281/zenodo.20474527) for the project across versions. For work based on a later commit, also record its Git revision. See [CITATION.cff](CITATION.cff).

Original project by [Roman Jerše](https://www.arewealoneintheuniverse.com/). The software is licensed under [GNU AGPL v3.0 only](LICENSE.md) (`AGPL-3.0-only`). Keep the [attribution notices](NOTICE.md) and check [reuse conditions](docs/REUSE_AND_ATTRIBUTION.md), including the separate terms for scientific data.
