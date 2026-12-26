# Next V&V/UQ Audit Suite

This file documents the prepared follow-up audit suite. It is a runbook and implementation map, not a completed audit report.

## Commands

| Purpose | Command |
| --- | --- |
| Fast smoke/preflight | `npm run audit:vvuq:next-suite:smoke` |
| Standard prepared suite | `npm run audit:vvuq:next-suite` |
| Fuller one-off run with export, oracle, coverage, build, manifest, and security | `npm run audit:vvuq:next-suite:full` |
| Include browser screenshots if Playwright browsers are installed | `npm run audit:vvuq:next-suite -- --run-browser` |
| Adjudicate an existing rotation (replace the directory name) | `npm run audit:vvuq:next-suite -- --run-dir audit-output/my-rotation` |

The runner writes JSON and Markdown evidence into `audit-output/<run-id>/`.

## Audit Coverage Map

| # | Audit | Implemented by |
| ---: | --- | --- |
| 1 | Metamorphic / property-based invariant audit | `tools/vvuq-audit/next-audit-suite.mjs`, core metamorphic component |
| 2 | UI -> internal state -> display metamorphic audit | `tools/vvuq-audit/next-audit-suite.mjs`, UI/state/display component |
| 3 | Export metamorphic audit | Existing `export-consistency-audit.mjs`, orchestrated by next suite |
| 4 | Factorized occurrence and legacy metadata audit | Core metamorphic component |
| 5 | Advanced modules metamorphic audit | Core metamorphic component |
| 6 | Preset restoration invariant audit | Core metamorphic component |
| 7 | Monte Carlo distribution invariant audit | Core metamorphic component |
| 8 | Cross-browser DOM/display audit | Browser/visual component; requires Playwright browser runtime |
| 9 | Visual regression screenshot audit | Browser/visual component; screenshot capture prepared, pixel baselines still optional |
| 10 | Final adjudication audit | Checks the finished rotation against its failure log. Assertion failures take priority. Only a recorded timeout supports TIMEOUT_PARTIAL. An unresolved exit without either signal is HARNESS_PARTIAL. |
| 11 | Timeout-aware runner audit | Timeout-aware runner component |
| 12 | Independent numerical comparisons | Python reference tests and scope inventory. UI and export checks are separate. |
| 13 | Coverage improvement audit | Existing coverage threshold audit, run with `--run-coverage` |
| 14 | Scientific assumption consistency audit | Existing prior/dependency and methodology governance audits |
| 15 | Release reproducibility audit | New release reproducibility component plus optional evidence manifest |

## Status Semantics

`PASS` means the executed checks for that audit item passed.

`PARTIAL` records incomplete evidence, an unresolved failure, a missing optional dependency, a skipped command or a deliberately limited check. A missing or inconsistent rotation summary cannot support a passing adjudication.

`FAIL` means the executed check found a blocking issue or command failure that was not adjudicated as a timeout/harness limitation.

The suite exits non-zero only for `FAIL`. `PARTIAL` is preserved in the report and should not be rewritten as `PASS` unless the missing scope is actually executed or explicitly adjudicated.
