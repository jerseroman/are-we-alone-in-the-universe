# Calculator v2.22.2 - methods paper

[Read online](https://jerseroman.github.io/are-we-alone-in-the-universe/paper/methods-2222/Paper-v2.22.2.html) | [Manuscript](Paper-v2.22.2.md) | [Supplement](examples.json) | [Software archive for v2.22.2](https://doi.org/10.5281/zenodo.25651834)

Open **Paper-v2.22.2.html** directly, or serve this directory as part of the project. Its styles, contents navigation and reference runs, quantitative figure and replicated experiments are embedded. The publication links point outside the document. Use Print / Save PDF for the print layout.

**Paper-v2.22.2.md** is the complete, editable text with the numerical tables. For a revision that will be rebuilt, edit the numbered chapter files instead: the two combined files are generated and will be replaced by the build. The separate `examples.json` is a reference dataset, not an Import JSON settings file.

## Regenerating this edition

Run from the root of a matching source tree. No additional dependencies are required to read either edition.

1. For new calculations only: set up the project's development dependencies and browser harness. Preserve earlier evidence separately, then run `node paper/methods-2222/examples.mjs` to replace the six numerical records, four matched bioelement comparisons and source fingerprints. The script runs fresh, isolated browser contexts. It calls experiment.mjs on the six-card scenario, recording 32 runs with two sampling laws, two sample sizes and eight seeds. It also integrates the first two moments of the local uniform product analytically.
2. Check any changes in inputs, numerical results and implementation against the prose. The build inserts the base, preset and bioelement comparison tables, Monte Carlo results, experiment tables, figure and registry source list, **not** the individual worked examples in the prose.
3. For the document build, supply the ESM entry file for `marked` 17.0.5 (or make that package available in Node's module search path). No change to the calculator's dependency manifest is necessary.

```text
node paper/methods-2222/build.mjs /path/to/marked/lib/marked.esm.js
node tools/test-methods-paper.mjs
node tools/verify-static-site.mjs
```

The build checks that the calculator files still match the recorded run fingerprints. Rebuilding locally does not change the published site.
