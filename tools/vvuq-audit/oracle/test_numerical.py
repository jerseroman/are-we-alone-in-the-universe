"""Run: python -B tools/vvuq-audit/oracle/test_numerical.py"""

import json
import math
from pathlib import Path
import subprocess
import unittest

from compare_numerical import compare, compare_fields
from population_reference import summarize
from spatial_reference import LY_PER_KPC, nearest_ly


class NumericalOracleTest(unittest.TestCase):
    def test_inclusive_quantiles(self):
        stats = summarize([10, 0, 0, 1, 3])
        self.assertEqual(stats["p025"], 0)
        self.assertEqual(stats["median"], 1)
        self.assertAlmostEqual(stats["p975"], 9.3)

    def test_finite_annulus_recovers_dense_local_limit(self):
        v = {"adv_ghz_inner": 7, "adv_ghz_outer": 9, "distance-observer-R": 8}
        mu = 1e4
        # At r = 1 kpc the homogeneous interior already contains 312.5
        # expected objects. Edge effects are negligible for this fixture.
        local = LY_PER_KPC * math.sqrt(math.pi * (9**2 - 7**2) / mu) / 2
        self.assertAlmostEqual(nearest_ly(v, "2d", mu, 2) / local, 1, delta=1e-6)

    def test_missing_evidence_and_tiny_yields(self):
        rows = []
        with self.assertRaises(ValueError):
            compare_fields(rows, "universe", "draws", [1., 2.], [1.], "algebra")
        for expected, actual in ((1e-30, 0.), (0., 1e-30), (1., None), (1., True)):
            compare_fields(rows, "universe", "yield", expected, actual, "algebra")
            self.assertEqual(rows[-1]["status"], "FAIL")

    def test_real_js_and_in_memory_negative_controls(self):
        # Materialize the source outputs once, then alter the observations only.
        script = ("import {numericalCases} from './tools/vvuq-audit/oracle/numerical_cases.mjs';"
                  "process.stdout.write(JSON.stringify(numericalCases(0)))")
        raw = subprocess.check_output(["node", "--input-type=module", "-e", script],
                                      cwd=Path(__file__).resolve().parents[3], timeout=120)
        data = json.loads(raw)
        baseline = compare(data)
        self.assertEqual(baseline["status"], "PASS",
                         [r for r in baseline["checks"] if r["status"] == "FAIL"][:5])
        obs = data["observed"]
        obs["advanced"]["conditional"]["count"] *= data["inputs"]["base"]["f_magnetosphere"]
        obs["spatial"]["rare"]["3d-disk"] *= 1.05
        sims = obs["simulations"]
        sims["variable-ghz"]["p025"] = sims["variable-ghz"]["p500"]
        sims["sampled-disk"]["yieldSamples"].reverse()
        sims["invalid-parent-draws"]["yieldStats"]["basis"] = "per-sample-yield"
        sims["per-star"]["yieldStats"]["scaleMedian"]["min"] *= 10
        changed = compare(data)
        self.assertEqual(changed["status"], "FAIL")
        self.assertEqual({r["field"] for r in changed["checks"] if r["status"] == "FAIL"}, {
            "conditional.count", "rare.3d-disk.ly", "variable-ghz.p025", "sampled-disk.yieldSamples",
            "invalid-parent-draws.yieldStats.basis", "per-star.yieldStats.scaleMedian.min"
        })


if __name__ == "__main__":
    unittest.main()
