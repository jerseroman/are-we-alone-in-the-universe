# Contributing

Contributions are welcome through Pull Requests.

This project is a scientific modelling calculator. Any proposed change that affects formulas, parameters, presets, probability factors, Monte Carlo logic, distance models, SETI/Fermi interpretation, exports, or scientific wording must be scientifically justified.

A contribution should clearly explain:

* what was changed;
* why the change is needed;
* what scientific source, mathematical argument, or modelling reason supports it;
* whether the change affects calculations or only wording;
* whether tests were run.

Please avoid unsupported claims, speculative additions, unrelated refactors, or wording that implies confirmed planets, detected life, detected civilisations, or proof of the Fermi paradox.

Follow the [setup instructions](REPRODUCIBILITY.md) first. Before submitting calculation-related changes, run:

```bash
npm run test:all
npm run test:paper
npm run test:browser
npm run test:absolute
```

Changes to calculator files require checking the [paper and numerical supplement](paper/methods-2222/README.md) against the new implementation. Do not update stored fingerprints without reviewing the results. If tests cannot be run, explain what was checked manually.

All outputs must remain framed as conditional model estimates, not observational detections.
