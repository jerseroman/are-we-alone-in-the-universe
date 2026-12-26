"""Compare observed calculator results with independent Python predictions."""

import argparse
import json
import math
from pathlib import Path
import platform

from population_reference import population, simulate
from spatial_reference import nearest_ly


LIMITS = {
    "advanced": "Eleven count modules, conditional branches and selected interactions; not all combinations or survey profiles.",
    "spatial": "Five finite geometries, midplane observer and reference disk only; not UI suppression or detection horizons.",
    "monte_carlo": "Independent custom intervals, standard and LHS, uniform, normal and interior log/logit-normal. No copulas, preset-local, split-log or extreme tails.",
    "universe": "GHZ, manual (including invalid draws), per-star, simple galaxy and sampled disk; no live-edit or export paths."
}

# Relative only: per-star yields can be many orders of magnitude below one.
# The distance budget follows tools/test-comparison-distance.mjs and
# tools/test-radial-ghz.mjs. The internal grid check reserves 10% of it.
TOLERANCES = {
    "algebra": 1e-12,
    "radial_integral": 1e-9,
    "gaussian": 1e-5,  # JS erf and inverse approximations vs NormalDist
    "distance": 2e-4,
    "grid_refinement": 2e-5
}
MODELS = ("radial", "radialSlab", "2d", "3d-disk", "3d-sphere")


def relative(expected, actual):
    if not isinstance(actual, (float, int)) or isinstance(actual, bool) or not math.isfinite(actual):
        return None
    if expected == 0:
        return 0 if actual == 0 else None
    return abs(actual - expected) / abs(expected)


def compare_fields(rows, section, name, expected, actual, budget):
    """Keep scalar evidence and the worst element of each fully checked vector."""
    if isinstance(expected, dict):
        if not isinstance(actual, dict):
            raise ValueError(f"{name}: missing result object")
        for key, value in expected.items():
            compare_fields(rows, section, name + "." + key, value, actual[key], budget)
        return
    tolerance = TOLERANCES[budget]
    row = dict(area=section, field=name, budget=budget, values=1)
    if isinstance(expected, list):
        if not expected or not isinstance(actual, list) or len(actual) != len(expected):
            raise ValueError(f"{name}: missing or wrong number of draws")
        errors = [relative(x, y) for x, y in zip(expected, actual)]
        worst = errors.index(None) if None in errors else errors.index(max(errors))
        failures = sum(e is None or e > tolerance for e in errors)
        row.update(values=len(expected), worst_index=worst, mismatched_values=failures)
        expected, actual = expected[worst], actual[worst]
    if expected is None or isinstance(expected, str):
        ok = expected == actual
        row["budget"] = "exact"
    else:
        error = relative(expected, actual)
        row["relative_error"] = error
        ok = error is not None and error <= tolerance
        if name.endswith((".n", ".invalidDraws", ".minStars", ".maxStars")):
            row["budget"] = "exact"
            ok = error == 0
    row.update(status="PASS" if ok else "FAIL", expected=expected, actual=actual)
    rows.append(row)


def compare(data):
    rows = []
    inputs = data["inputs"]
    for group in ("advanced", "spatial", "simulations"):
        cases = inputs[group]
        observations = data["observed"][group]
        names = {case["name"] for case in cases}
        if not names or names != set(observations) or len(names) != len(cases):
            raise ValueError(f"{group}: missing or duplicate cases")
        for case in cases:
            v = {**inputs["base"], **inputs["controls"], **case.get("values", {})}
            name = case["name"]
            actual = observations[name]
            budget = "radial_integral" if "radialGHZ" in case["enabled"] else "algebra"
            if group == "advanced":
                compare_fields(rows, group, name, population(v, case), actual, budget)
            elif group == "spatial":
                for model in MODELS:
                    mu = case["count"]
                    reference = nearest_ly(v, model, mu, 2)
                    field = f"{name}.{model}.ly"
                    if mu:
                        coarse = nearest_ly(v, model, mu, 1)
                        compare_fields(rows, group, field + ".coarse", reference, coarse, "grid_refinement")
                    compare_fields(rows, group, field, reference, actual[model], "distance")
            else:
                mc, universe = simulate(v, case)
                if case["distribution"] != "uniform":
                    budget = "gaussian"
                compare_fields(rows, "monte_carlo", name, mc, actual, budget)
                compare_fields(rows, "universe", name, universe, actual, budget)

    areas = {}
    for section, scope in LIMITS.items():
        checks = [r for r in rows if r["area"] == section]
        failed = [r for r in checks if r["status"] != "PASS"]
        errors = {b: max(r.get("relative_error") or 0 for r in checks if r["budget"] == b)
                  for b in TOLERANCES if any(r["budget"] == b for r in checks)}
        areas[section] = dict(status="PASS" if checks and not failed else "FAIL",
                              checks=len(checks), failures=len(failed), scope=scope,
                              max_relative_error=errors)
    return dict(status="PASS" if all(a["status"] == "PASS" for a in areas.values()) else "FAIL",
                python=platform.python_version(), areas=areas, tolerances=TOLERANCES,
                check_count=len(rows), failure_count=sum(a["failures"] for a in areas.values()),
                simulation_draws=sum(case["samples"] for case in inputs["simulations"]),
                checks=rows)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--snapshot", required=True, type=Path)
    parser.add_argument("--report", required=True, type=Path)
    args = parser.parse_args()
    result = compare(json.loads(args.snapshot.read_text(encoding="utf-8")))
    args.report.write_text(json.dumps(result, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    print(result["status"], result["check_count"], "checks;", result["failure_count"], "failures")
    return int(result["status"] != "PASS")


if __name__ == "__main__":
    raise SystemExit(main())
