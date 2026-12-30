"""Tests for C013-C015 (#1732). Also re-runs recovered Newton checks (#1669 test_newton). stdlib only."""
import math, random, threading, unittest
from concurrent.futures import ThreadPoolExecutor
import mech_c013_center_of_mass as COM
import mech_c014_torque as TQ
import mech_c015_calibration_wrench as CW
from newton_c001 import MotionEngine

BAD = (0, -1, True, float("nan"), float("inf"), "5")

class C013(unittest.TestCase):
    def test_two_bodies(self):
        self.assertEqual(COM.center_of_mass([(1, [0, 0]), (3, [4, 0])]), [3.0, 0.0])
    def test_3d_and_single(self):
        self.assertEqual(COM.center_of_mass([(2, [1, 2, 3])]), [1.0, 2.0, 3.0])
    def test_combine_equals_flat(self):
        a = [(1, [0, 0]), (1, [2, 0])]; b = [(2, [0, 4]), (2, [2, 4])]
        flat = COM.center_of_mass(a + b)
        grouped = COM.combine([(COM.total_mass(a), COM.center_of_mass(a)), (COM.total_mass(b), COM.center_of_mass(b))])
        self.assertTrue(all(abs(x - y) < 1e-12 for x, y in zip(flat, grouped)))
    def test_reverse_random(self):
        rnd = random.Random(1732)
        for _ in range(200):
            bs = [(rnd.uniform(0.1, 50), [rnd.uniform(-100, 100) for _ in range(3)]) for _ in range(rnd.randint(1, 30))]
            self.assertTrue(COM.reverse_validate(bs))
    def test_rejects(self):
        for bad in BAD:
            with self.assertRaises(ValueError): COM.center_of_mass([(bad, [0, 0])])
        with self.assertRaises(ValueError): COM.center_of_mass([])
        with self.assertRaises(ValueError): COM.center_of_mass([(1, [0, 0]), (1, [0, 0, 0])])
    def test_balance(self):
        self.assertTrue(COM.is_balanced_over([(1, [0, 0]), (1, [2, 0])], 0.5, 1.5))
        self.assertFalse(COM.is_balanced_over([(1, [0, 0]), (9, [2, 0])], 0, 1))

class C014(unittest.TestCase):
    def test_cross(self):
        self.assertEqual(TQ.torque([2, 0], [0, 10]), [0.0, 0.0, 20.0])
        self.assertEqual(TQ.torque([0, 0, 1], [1, 0, 0]), [0.0, 1.0, 0.0])
    def test_lever(self):
        self.assertAlmostEqual(TQ.lever_torque(50, 0.3), 15.0)
        self.assertAlmostEqual(TQ.lever_torque(50, 0.3, 30), 7.5)
        with self.assertRaises(ValueError): TQ.force_for_torque(10, 0.3, 0)
    def test_seesaw_equilibrium(self):          # 2 kg at -1.5 m balances 3 kg at +1 m
        g = 9.80665
        loads = [([-1.5, 0], [0, -2*g]), ([1, 0], [0, -3*g]), ([0, 0], [0, 5*g])]
        self.assertTrue(TQ.in_equilibrium(loads, tol=1e-9))
        self.assertFalse(TQ.in_equilibrium(loads[1:], tol=1e-9))
    def test_rotational_newton(self):
        self.assertEqual(TQ.angular_acceleration(10, 2), 5.0)
        self.assertEqual(TQ.required_torque(2, 5), 10.0)
        with self.assertRaises(ValueError): TQ.angular_acceleration(10, 0)
    def test_reverse(self):
        rnd = random.Random(14)
        for _ in range(300):
            self.assertTrue(TQ.reverse_validate(rnd.uniform(-500, 500), rnd.uniform(0.01, 2), rnd.uniform(5, 175)))
    def test_rejects(self):
        for bad in (True, float("nan"), "5"):
            with self.assertRaises(ValueError): TQ.torque([bad, 0], [1, 0])
        with self.assertRaises(ValueError): TQ.torque([1], [1, 0])

class C015(unittest.TestCase):
    REF = [20.0, 60.0, 100.0]
    def test_pass(self):
        r = CW.check([20.4, 60.9, 101.5], self.REF, 4)
        self.assertEqual(r["result"], "PASS"); self.assertFalse(r["real_device_adjusted"])
    def test_fail(self):
        self.assertEqual(CW.check([21.5, 60, 100], self.REF, 4)["result"], "FAIL")
    def test_review_few_points(self):
        self.assertEqual(CW.check([20.1, 60.1], [20, 60], 4)["result"], "REVIEW")
    def test_correction_round_trip(self):
        ind = [1.02*r + 0.5 for r in self.REF]
        fit = CW.check(ind, self.REF, 10)["fit"]
        for r, i in zip(self.REF, ind):
            self.assertAlmostEqual(CW.corrected(i, fit), r, places=9)
    def test_dead_weight_reference(self):
        self.assertAlmostEqual(CW.reference_from_dead_weight(10, 0.5), 49.03325)
    def test_rejects(self):
        for tol in (0, -1, 101, float("nan"), True):
            with self.assertRaises(ValueError): CW.check([1, 2, 3], [1, 2, 3], tol)
        with self.assertRaises(ValueError): CW.check([1, 2], [1, 2, 3], 4)
        with self.assertRaises(ValueError): CW.check([1, 2, 3], [0, 2, 3], 4)
    def test_concurrent(self):
        with ThreadPoolExecutor(8) as ex:
            rs = list(ex.map(lambda k: CW.check([20.4, 60.9, 101.5], self.REF, 4)["result"], range(64)))
        self.assertEqual(set(rs), {"PASS"})

class RecoveredNewton(unittest.TestCase):
    def test_newton_1669_checks(self):
        m = MotionEngine()
        self.assertEqual(m.force(10, 9.8), 98.0); self.assertEqual(m.position(0, 0, 9.80665, 2), 19.6133)
        for bad in BAD[:5]:
            with self.assertRaises(ValueError): m.force(bad, 1)

if __name__ == "__main__":
    unittest.main(verbosity=2)
