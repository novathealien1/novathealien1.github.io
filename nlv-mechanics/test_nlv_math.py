"""Independent checks for NLV Mathematics 0.1.0. © 2026 NOVA INC."""
import json
import math
import random
import unittest
from concurrent.futures import ThreadPoolExecutor
import nlv_math as n


class Geometry(unittest.TestCase):
    def test_distance(self):
        self.assertEqual(n.distance([0, 0, 0], [2, 3, 6]), 7)

    def test_dot(self):
        self.assertEqual(n.dot([1, 2], [2, -1]), 0)

    def test_unit_vector(self):
        self.assertEqual(n.unit_vector([3, 4]), [0.6, 0.8])
        with self.assertRaises(ValueError):
            n.unit_vector([0, 0])

    def test_heading(self):
        self.assertEqual(n.heading(0, -1), 270)
        with self.assertRaises(ValueError):
            n.heading(0, 0)

    def test_rotate(self):
        x, y = n.rotate(2, 0, 90)
        self.assertAlmostEqual(x, 0)
        self.assertAlmostEqual(y, 2)

    def test_interpolate(self):
        self.assertEqual(n.interpolate([0, 1], [8, 5], 0.25), [2, 2])
        with self.assertRaises(ValueError):
            n.interpolate([0], [1], 1.1)

    def test_roundtrip_rotation(self):
        rng = random.Random(1778)
        for _ in range(100):
            x, y, angle = (rng.uniform(-180, 180) for _ in range(3))
            a, b = n.rotate(x, y, angle)
            self.assertAlmostEqual(n.distance([x, y], n.rotate(a, b, -angle)), 0)


class Calibration(unittest.TestCase):
    def test_mean(self):
        self.assertEqual(n.mean([1, 2, 6]), 3)

    def test_median(self):
        self.assertEqual(n.median([1, 10, 4, 2]), 3)

    def test_bias(self):
        self.assertEqual(n.bias([0, 1], [2, 3]), -2)

    def test_mae(self):
        self.assertEqual(n.mae([1, 4], [2, 1]), 2)

    def test_rmse(self):
        self.assertAlmostEqual(n.rmse([1, 4], [2, 1]), math.sqrt(5))
        with self.assertRaises(ValueError):
            n.rmse([0], [1, 2])

    def test_fit_line(self):
        self.assertEqual(n.fit_line([1, 2, 3], [5, 8, 11]), {"slope": 3, "offset": 2})
        with self.assertRaises(ValueError):
            n.fit_line([1, 1], [0, 4])


class Signals(unittest.TestCase):
    def test_rates(self):
        self.assertEqual(n.rates([0, 1, 3], [0, 2, 8]), [2, 3])

    def test_integral(self):
        self.assertEqual(n.integral([0, 1, 3], [0, 2, 6]), 9)

    def test_sample_at(self):
        for t in [0, 0.5, 2]:
            self.assertEqual(n.sample_at([0, 2], [1, 5], t), 1+2*t)
        with self.assertRaises(ValueError):
            n.sample_at([0, 2], [1, 5], 3)

    def test_rising_edges(self):
        self.assertEqual(n.rising_edges([0, 1, 2, 3, 4], [0, 1, 1, 0, 2], 1), [1, 3.5])

    def test_moving_average(self):
        self.assertEqual(n.moving_average([1, 2, 3, 4], 3), [2, 3])
        with self.assertRaises(ValueError):
            n.moving_average([1], 2)

    def test_spike_leaves_window(self):
        self.assertEqual(n.moving_average([1e18, 1, 1], 2)[-1], 1)

    def test_smooth(self):
        self.assertEqual(n.smooth([0, 4, 6], 0.5), [0, 2, 4])
        with self.assertRaises(ValueError):
            n.smooth([1, 2], 0)

    def test_clock_errors(self):
        for times in ([2, 2], [2, 1]):
            with self.assertRaises(ValueError):
                n.rates(times, [3, 4])


class Circuits(unittest.TestCase):
    def test_current(self):
        self.assertAlmostEqual(n.current(5, 1000), 0.005)
        with self.assertRaises(ValueError):
            n.current(1, 0)

    def test_divider(self):
        self.assertEqual(n.divider(12, 1000, 2000), 8)

    def test_parallel(self):
        self.assertEqual(n.parallel([300, 600]), 200)
        with self.assertRaises(ValueError):
            n.parallel([2, -2])

    def test_rc_charge(self):
        self.assertAlmostEqual(n.rc_charge(1, 1000, 0.001, 1), 1-1/math.e)
        self.assertEqual(n.rc_charge(1, 1000, 0.001, 0), 0)
        with self.assertRaises(ValueError):
            n.rc_charge(1, 1000, 0.001, -1)

    def test_rc_cutoff(self):
        self.assertAlmostEqual(n.rc_cutoff(1000, 1e-6), 159.15494309189535)

    def test_rms(self):
        self.assertEqual(n.rms([-3, 3]), 3)
        self.assertEqual(n.rms([0]), 0)
        self.assertEqual(n.rms([1e200, -1e200]), 1e200)


class Graphs(unittest.TestCase):
    def setUp(self):
        self.g = {"A": {"B": 2, "C": 8}, "B": {"C": 1}, "C": {}, "D": {}}

    def test_reachable(self):
        self.assertEqual(n.reachable(self.g, "B"), ["B", "C"])

    def test_unreachable(self):
        self.assertEqual(n.unreachable(self.g, "A"), ["D"])

    def test_prerequisites(self):
        self.assertEqual(n.prerequisites(self.g, "C"), ["A", "B"])

    def test_build_order(self):
        self.assertEqual(n.build_order(self.g), ["A", "B", "C", "D"])
        self.g["C"]["A"] = 0
        with self.assertRaises(ValueError):
            n.build_order(self.g)

    def test_shortest_path(self):
        self.assertEqual(n.shortest_path(self.g, "A", "C"), {"path": ["A", "B", "C"], "cost": 3})
        self.assertIsNone(n.shortest_path(self.g, "C", "A"))
        self.assertEqual(n.shortest_path(self.g, "A", "A")["cost"], 0)

    def test_round_trip(self):
        self.assertIsNone(n.round_trip(self.g, "A", "C"))
        self.g["C"]["A"] = 4
        result = n.round_trip(self.g, "A", "C")
        self.assertEqual(result["cost"], 7)
        self.assertEqual(result["return"]["path"], ["C", "A"])

    def test_bad_graphs(self):
        for g in ({"A": {"B": 1}}, {"A": {"A": -1}}, {"A": {"A": True}}):
            with self.assertRaises(ValueError):
                n.reachable(g, "A")
        with self.assertRaises(ValueError):
            n.shortest_path(self.g, "A", "absent")

    def test_invalid_cost(self):
        with self.assertRaises(ValueError):
            n.reachable({"A": {"A": float("nan")}}, "A")

    def test_paths_against_independent_distance_table(self):
        # Compare Dijkstra with Floyd-Warshall over small, synthetic maps.
        rng = random.Random(1644)
        nodes = list("ABCDE")
        for _ in range(12):
            g = {u: {v: rng.randrange(8) for v in nodes
                     if u != v and rng.random() < 0.4} for u in nodes}
            d = {(u, v): 0 if u == v else g[u].get(v, math.inf)
                 for u in nodes for v in nodes}
            for k in nodes:
                for u in nodes:
                    for v in nodes:
                        d[u, v] = min(d[u, v], d[u, k]+d[k, v])
            for u in nodes:
                for v in nodes:
                    result = n.shortest_path(g, u, v)
                    cost = math.inf if result is None else result["cost"]
                    self.assertEqual(cost, d[u, v])


class Library(unittest.TestCase):
    def test_inventory(self):
        tools = n.catalog()
        self.assertEqual(len(tools), 30)
        self.assertTrue(all(tools.values()))
        self.assertEqual(json.loads(json.dumps(tools)), tools)
        tools.clear()
        self.assertEqual(len(n.catalog()), 30)

    def test_dispatch(self):
        case = {"observed": [3, 4], "reference": [0, 0]}
        self.assertAlmostEqual(n.calculate("NLV.MATH.STATS.RMSE", case), math.sqrt(12.5))
        with self.assertRaises(ValueError):
            n.calculate("UNKNOWN", {})
        with self.assertRaises(ValueError):
            n.calculate("NLV.MATH.STATS.MEAN", {"wrong": []})

    def test_non_numbers_and_limits(self):
        for values in ([], [True], ["1"], [math.nan], [math.inf], [0]*10001):
            with self.assertRaises(ValueError):
                n.calculate("NLV.MATH.STATS.MEAN", {"values": values})

    def test_numerical_overflow(self):
        with self.assertRaises(ValueError):
            n.calculate("NLV.MATH.CIRCUIT.CURRENT", {"volts": 1e308, "ohms": 1e-200})

    def test_parallel_independence(self):
        def job(i):
            return n.calculate("NLV.MATH.GEOMETRY.DISTANCE", {"a": [0, 0], "b": [3*i, 4*i]})
        with ThreadPoolExecutor(max_workers=8) as pool:
            self.assertEqual(list(pool.map(job, range(64))), [5*i for i in range(64)])


if __name__ == "__main__":
    unittest.main()
