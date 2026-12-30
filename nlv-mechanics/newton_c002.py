import math
from newton_c001 import MotionEngine

class GravitationEngine(MotionEngine):

    def gravity_force(self, m1, m2, r):           # F = G m1 m2 / r^2
        m1, m2, r = self.value(m1, True), self.value(m2, True), self.value(r, True)
        return self.G * m1 * m2 / (r * r)

    def surface_gravity(self, mass, radius):
        return self.G * self.value(mass, True) / self.value(radius, True) ** 2

    def orbital_speed(self, mass, r):             # circular orbit
        return math.sqrt(self.G * self.value(mass, True) / self.value(r, True))

    def escape_speed(self, mass, r):
        return math.sqrt(2 * self.G * self.value(mass, True) / self.value(r, True))

    def orbital_period(self, mass, a):            # Kepler III via Newton
        a = self.value(a, True)
        return 2 * math.pi * math.sqrt(a ** 3 / (self.G * self.value(mass, True)))

    def reverse_validate(self, m1, m2, r):
        f = self.gravity_force(m1, m2, r)
        return abs(math.sqrt(self.G * m1 * m2 / f) - r) < 1e-9 * r
