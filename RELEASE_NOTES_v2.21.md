# v2.21 — local review build

This is a local revision, not a claim that the hosted site or DOI has been updated. Planet occurrence remains factorized. There is no direct occurrence-rate mode.

## 1. Inputs and replay

Occurrence overlays now restore only their own fields. Manual stellar edits and source selections survive transitions. Blank active inputs and invalid galaxy totals no longer silently become zero or a different stellar population. A missing SETI input blocks the signal estimate, not the underlying stellar or planetary result. Empty equations are unavailable even through direct calls. Restored settings preserve manual galaxy fractions, presets reset sampling controls, and occurrence metadata describes only active factors.

## 2. Numerical and spatial changes

The exponential disk uses a shared normalization from 0 to 30 kpc so neighboring annuli can be compared at the same disk total. The three fitted tracer models retain their 3–20 kpc support. Expectations are not rounded to whole stars before further calculations. Geometry checks apply to the selected signal model; invalid configurations cannot be reused as valid diagnostics. A valid zero count gives zero signal probability.

The adaptive probability sampler preserves tiny positive interior values. Sensitivity uses centered moments and distinguishes an undefined correlation from zero. Replaced rocky and size inputs do not consume independent draws. A previously saved seed may therefore produce different results when replaying a corrected case.

## 3. Interpretation and reproducibility

Two endpoint scenarios are not a bound on a non-monotone response. Optional replication compares four seeds to describe simulation precision separately from input uncertainty. Population and assumptions describes the host, survey domains, tracer limitations and applicability of biological or signal assumptions in the interface and JSON. Read the [current methods and worked examples](paper/methods-222/Paper-v2.22.html) for the numerical conventions.

## 4. Verification

The development dependency lock and test harness have been updated. Run `npm ci`, set `CANONICAL_STANDALONE_HTML` to the release HTML, and run `npm run test:all`, `npm run test:browser`, `npm run test:deep`, then `npm run test:absolute` without concurrent load. Use `npm audit` and `npm audit --omit=dev` for the installed dependency tree. Passing software checks is not empirical validation of the population model.
