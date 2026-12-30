from newton_c001 import MotionEngine
from newton_c002 import GravitationEngine
m = MotionEngine(); g = GravitationEngine()
assert m.force(10, 9.8) == 98.0 and m.acceleration(98, 10) == 9.8
assert m.reaction(5) == -5 and m.momentum(2, 3) == 6
assert m.position(0, 0, 9.80665, 2) == 19.6133
assert m.reverse_validate(3.5, -12.25)
for bad in (0, -1, True, float("nan"), "5"):
    try: m.force(bad, 1); raise SystemExit("accepted bad mass")
    except ValueError: pass
EARTH_M, EARTH_R = 5.972e24, 6.371e6
assert abs(g.surface_gravity(EARTH_M, EARTH_R) - 9.82) < 0.01
assert abs(g.escape_speed(EARTH_M, EARTH_R) - 11186) < 20
assert abs(g.orbital_period(1.989e30, 1.496e11) / 86400 - 365.25) < 1
assert abs(g.escape_speed(EARTH_M, EARTH_R) / g.orbital_speed(EARTH_M, EARTH_R) - 2 ** 0.5) < 1e-12
assert g.reverse_validate(5.972e24, 7.348e22, 3.844e8)
print("newton: all tests passed")
