# Are We Alone in the Universe? Earth-like Planet Calculator
![Version](https://img.shields.io/badge/Version-v2.22.2-2ea44f?labelColor=24292f&logo=data%3Aimage%2Fpng%3Bbase64%2CiVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8%2F9hAAACtElEQVR42oVSTYtcRRQ991a9j%2F5werqZ150IMgrqMCEIgkMWonERELIUZiGudCFIFNzlHwQF0Y0Ld4rLEVy4UiGIGIjCwCQLlSxktKHndU8n3a8nk%2F569epkkZ4wNoIHDhTcuueeunWEpOAURIQnZ5IiIryXpucbSbJ5fzBYeaJW09HR0d5qkuySVBURnuaSoAEAq%2FrSbDz%2B1BVFpSCbniyfXLBZu92QOL4A74fi%2FV8i0iepCzcOAGqt1leDbveiiPxu4%2Fj6KbdeGYavgjwzms9v05jnJsPhMyLiRcQDQJqmFZJSD8MPRfWTwcHB%2Bs7Ojjlxag0gXjVaiaInNQiOZ3l%2B4ajff6EoiiSw9mJRFFZE3hz2%2By8KeSCl0mh7e1uxGKBQbYAcwvvLfjzu1JJkh851xZhN5%2F3TBL5ku11CUVw15Dv1ej0TkVwAAoCKyL6Q52HtrxJFr9xL0w1rrZMwvCbk9dVW68csit4vVSrPemPey4%2BPP8t6vSsnv2Sra2s3R4eHG%2BLcGVrrQ2M2K0nyLQDcv3v3Rtbvb9G5b6JqdW82nZbxaEGDx4sEgNHh4ecgs3w%2B%2FyKI49fofX%2Fi%2FY3YmOcD0msQZOVG4x%2F8B5S9XpVAFcDrJoquEPhTRaYl1bdRFFm11brt8vypTqdTJmkW1Mc5GJFNAOsUcaG1HxTOnSPwh38k9FbW7e5D9bjiXARgspxWrbVafwNgYG1bVcsgbxbA90Zk1UZRx4tYAHdW19eHy80AYAfd7jljTOS8%2F8EAL1PkUqPZ%2FAjAz8vvXW4GAA1UN4T8yTu3Mp%2FNPhaRRpamVwGA%2B%2FsxyWB3dzcgaRYJ1H%2BJZr3ed6J6C96TwBaAX8IwfGOW5%2B%2FWm809%2FA9kkmVc2IO1FpPJBFEcYzwe%2Fwby60VtqsADsfaBm07T2tmzt0SkAICHy%2F5hHtoP4SMAAAAASUVORK5CYII%3D)
[![DOI](https://img.shields.io/badge/DOI-10.5281%2Fzenodo.20474527-blue)](https://doi.org/10.5281/zenodo.20474527)
![Model](https://img.shields.io/badge/Model-Scenario--based%20estimate-informational)
![Static App](https://img.shields.io/badge/APP-Static%20browser%20calculator-6f42c1)
![Status](https://img.shields.io/badge/Status-Public%20review%20build-orange)
[![CI](https://github.com/jerseroman/are-we-alone-in-the-universe/actions/workflows/ci.yml/badge.svg)](https://github.com/jerseroman/are-we-alone-in-the-universe/actions/workflows/ci.yml)

<p align="center">
  <img src="assets/images/Banner.jpg" alt="Are We Alone in the Universe? Earth-like Planet Calculator banner" width="100%">
</p>

Browser-based calculator for exploring the possible number of modelled Earth-like candidates across the Milky Way and the observable universe using transparent astrophysical assumptions.

## Official website

https://www.arewealoneintheuniverse.com/

## GitHub Pages

https://jerseroman.github.io/are-we-alone-in-the-universe/

## Project status

**Version 2.22.2** - [Open the calculator](https://jerseroman.github.io/are-we-alone-in-the-universe/) | [Read the methods paper](https://jerseroman.github.io/are-we-alone-in-the-universe/paper/methods-2222/Paper-v2.22.2.html) | [GitHub release](https://github.com/jerseroman/are-we-alone-in-the-universe/releases/tag/v2.22.2)

**Planetary Bioelement Accessibility** is off in all four presets. Enable it only for a residual surface accessibility assumption after the other selected filters. At fixed inputs, setting the fraction to 0.15 retains 15% of the previous estimate. That is a scenario choice, not a measured frequency. Explicit saved selections still use the key `f_CHNOPS`.

At 1,440 CSS pixels or wider, choose **Wide** for pinned section navigation and Model insights, or **Standard** for a centered page. Smaller windows automatically use the centered layout. **Fullscreen** is separate from width and only shown where supported. Press Esc to exit. Basic and Research views control detail independently of the layout.

The startup calculation counts eligible host stars. The result changes units and label as cards are added or removed. The occurrence model uses separate factors for planet multiplicity, rocky composition and habitable-zone selection. The former direct occurrence mode is not included.

See the [release notes](RELEASE_NOTES_v2.22.2.md), [audits and checks](docs/VERIFICATION_v2.22.2.md), [manuscript in Markdown](paper/methods-2222/Paper-v2.22.2.md) and [numerical supplement](paper/methods-2222/examples.json).

## Purpose

This project is intended as a transparent, inspectable, browser-based model for exploring assumptions about modelled Earth-like candidates across the Milky Way and the observable universe.

The model focuses on planetary and astrophysical assumptions. It does not claim to prove the existence of extraterrestrial life, intelligence, technological civilizations, or detectable signals.

Its purpose is to make scale, uncertainty, and modelling assumptions visible in a structured form.

## What this project estimates

The calculator is designed to explore questions such as:

- how many modelled Earth-like candidates a selected scenario implies for the Milky Way;
- how such estimates change when astrophysical assumptions are adjusted;
- how uncertainty propagates through a simplified browser-based model;
- how estimates scale from the Milky Way to the observable universe.

The model should be interpreted as a literature-informed exploratory model with mathematically valid Poisson distance estimates and simplified GHZ comparison geometries, not as a definitive astronomical census.

The calculator output should be interpreted as a scenario-based model output, not as a prediction, detection claim, or observational census.

## What this project is not

The calculator should not be interpreted as a deterministic prediction, an observational census, a validation of planetary habitability, or evidence for extraterrestrial life. Its results are model-derived, assumption-dependent estimates intended for transparent exploration of uncertainty rather than for confirming habitable or inhabited worlds.

## Repository structure

- `index.html` — static application entry point for GitHub Pages
- `src/` — browser application source code
- `assets/images/` — local imagery and UI image assets
- `docs/` — model-scope, method, and reuse documentation
- `paper/` — manuscript and paper-related material
- `tools/` — validation and utility scripts
- `.github/` — GitHub workflow and issue-template configuration
- `package.json` — npm metadata and validation commands
- `REPRODUCIBILITY.md` — reproducibility and verification instructions
- `CODE_AUDIT_MATRIX.md` — the v2.18 repair matrix. See `RELEASE_NOTES_v2.22.2.md` for the additional checks.
- `CHANGELOG.md` — release history
- `RELEASE_NOTES_v2.*.md` — release-specific notes
- `CITATION.cff` — citation metadata
- `.zenodo.json` — Zenodo GitHub-release metadata
- `LICENSE.md` — AGPLv3 license
- `NOTICE.md` — attribution notice
- `CONTRIBUTING.md` — contribution guidelines
- `404.html` — fallback page for GitHub Pages
- `.nojekyll` — disables Jekyll processing on GitHub Pages
- `.gitattributes` — line-ending and text-file handling rules
- `.gitignore` — ignored local/system files

## Running locally

For ordinary use, open `index.html` directly in a modern browser. No build step is required for the static calculator.

For repository verification and automated tests, use the npm scripts described in `REPRODUCIBILITY.md`, for example:

```bash
npm run test:all
```

Recommended browsers:

- Chrome
- Edge
- Firefox
- Safari

## Verification

The [verification record for v2.22.2](docs/VERIFICATION_v2.22.2.md) separates software tests, numerical benchmarks and limitations. See [reproduction instructions](REPRODUCIBILITY.md) for the commands. Passing these checks does not establish that the model assumptions are empirically correct.

The [earlier repair matrix](CODE_AUDIT_MATRIX.md), [VVUQ campaign report](VVUQ_CODE_AUDIT.md) and [JOSS manuscript](paper/paper.md) are historical records. They do not describe the current release in full. Use [the current paper](paper/methods-2222/Paper-v2.22.2.md) for the active calculation.

## GitHub Pages deployment

This repository is designed to be served directly from the repository root through GitHub Pages.

Recommended GitHub Pages settings:

- Source: Deploy from branch
- Branch: `main`
- Folder: `/ (root)`

## External dependencies

The website uses externally hosted browser assets. No vendored third-party libraries are included in this repository.

External assets used by the page may include:

- MathJax from jsDelivr for TeX and MathML rendering
- ApexCharts from jsDelivr for chart rendering
- Google Fonts for Orbitron and Nunito
- Font Awesome from cdnjs for icons

These dependencies are loaded in the browser from their respective CDN sources.

## License and reuse

This repository is licensed under the GNU Affero General Public License v3.0 (AGPLv3), SPDX identifier `AGPL-3.0-only`.

Use, copying, modification, redistribution, and network deployment are governed by the AGPLv3 terms in `LICENSE.md`.

Modified versions that interact with users remotely through a computer network must offer Corresponding Source as required by AGPLv3 section 13.

## Attribution

Original project by Roman Jerše:

https://www.arewealoneintheuniverse.com/

Preserve copyright, license, and attribution notices as required by AGPLv3.

See `LICENSE.md`, `NOTICE.md`, and `docs/REUSE_AND_ATTRIBUTION.md` for license and attribution notes.

## License

This project is licensed under the GNU Affero General Public License v3.0 (AGPLv3).

See `LICENSE.md` for the full license text.

## Citation

If you cite, review, discuss, or reference this project, use the citation information provided in `CITATION.cff`.

For exact reproducibility, use the citation metadata in `CITATION.cff` together with the release tag or commit used for publication. The README badge uses the Zenodo concept DOI `10.5281/zenodo.20474527`, which represents all versions of this project.

## Zenodo Publication

Zenodo-ready metadata is provided in `.zenodo.json`. The project license is declared with the SPDX identifier `AGPL-3.0-only`; the authoritative license text remains in `LICENSE.md`.

Review `.zenodo.json`, `LICENSE.md`, `NOTICE.md`, and `docs/REUSE_AND_ATTRIBUTION.md` before creating a Zenodo record or GitHub-Zenodo release archive.

## Contact

Official website:

https://www.arewealoneintheuniverse.com/
