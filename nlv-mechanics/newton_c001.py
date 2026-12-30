from newton_p001 import NewtonParent

class MotionEngine(NewtonParent):

    def force(self, mass, acceleration):          # Second law F = m a
        return self.value(mass, True) * self.value(acceleration)

    def acceleration(self, force, mass):
        return self.value(force) / self.value(mass, True)

    def momentum(self, mass, velocity):
        return self.value(mass, True) * self.value(velocity)

    def reaction(self, force):                    # Third law
        return -self.value(force)

    def position(self, x0, v0, a, t):             # constant acceleration
        x0, v0, a, t = map(self.value, (x0, v0, a, t))
        return x0 + v0 * t + 0.5 * a * t * t

    def reverse_validate(self, mass, acceleration):
        return abs(self.acceleration(self.force(mass, acceleration), mass) - acceleration) < 1e-9 * max(1, abs(acceleration))
