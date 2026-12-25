# Earth-like Planet Calculator v2.20

Local review build. The public website and historical archive do not identify this revision. For the current implementation rather than this historical build, see the [v2.22 methods paper](paper/methods-222/Paper-v2.22.md).

## 1. Physical and spatial model

- The default three stellar filters return 600 million eligible hosts at the central values. Planet occurrence remains factorized. A published occurrence estimate used for comparison is not a selectable replacement.
- Two optional conditional models replace overlapping factors with branch-weighted probabilities for atmospheric retention and favourable tilt. Branch values are fixed scenario inputs, not measured conditional frequencies. Spin takes precedence over the tilt alternative.
- Galaxy X rejects a radial annulus that would extend beyond its disk. The diameter check does not refit the transferred Milky Way density profile.
- Universe scaling identifies the denominator and pairs each sampled count with its corresponding stellar normalization. A manual GHZ count alone no longer implies an automatic all-star yield. Enter the parent population or explicitly choose a conditional transfer.
- The signal calculation can use the projected ring or a weighted disk of finite thickness for internal observers. Population draws share the central spatial geometry. The external-distance shortcut remains separate.

## 2. Uncertainty and precision

- Optional split-log sampling for Complex Life explores a different prior when the positive interval spans many orders of magnitude. The adaptive logit baseline remains available.
- Inspect stability of the mean, three quantiles and, for absolute populations, the marginal probability of at least one object. These checks describe numerical sensitivity, not empirical validation.
- Optional repeated Sobol designs report between-design uncertainty separately from the paired bootstrap on the first design. They require independent inputs and nonzero variance. This additional analysis can take time after Monte Carlo sampling.
- Radial runs may vary the disk star total and, for the exponential profile, its scale length. Trace active assumptions and diagnostics in the JSON exports.

## 3. Controls and reproduction

- Calibration selectors on 16 base cards record the selected value and origin. Where no alternative empirical estimate is applicable, bounds and custom entries remain scenario choices. Export calibration CSV for the card table, Export JSON for replay.
- Version 2 workspaces preserve the additional controls; compatible version 1 workspaces restore missing new fields to their defaults. Recalculate after import.
- Cancel simulation interrupts interactive sampling without adding a partial run to history. Reset All asks for confirmation and preserves saved history.
- Use `npm run test:all`, `npm run test:browser`, `npm run test:deep` and `npm run test:absolute` with development dependencies and a compatible browser. `test:all` includes the physics, geometry and statistics regressions in `test:220`. Browser tests include the export, cancellation and reset workflow. See [rebuild instructions for the current paper](paper/methods-222/README.md).
