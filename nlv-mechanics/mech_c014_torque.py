"""NLV STACK & FLOW #1732 — C014 TORQUE. Sandbox MECHANICAL_CALIBRATION. UNSEALED.
Reuses NEWTON P001 validation (#1667) and Laws of Motion (#1668). Copyright (c) 2026 Christopher Leigh Mann.
Units: N, m, N*m, kg*m^2, rad/s^2. Counter-clockwise positive (right-hand rule, +Z out of page)."""
import math
from newton_p001 import NewtonParent
from newton_c001 import MotionEngine

V = NewtonParent.value
_motion = MotionEngine()

def _vec(v):
    if not isinstance(v, (list, tuple)) or len(v) not in (2, 3):
        raise ValueError("NLV: 2D or 3D vector required")
    v = [V(c) for c in v]
    return v + [0.0] if len(v) == 2 else v

def torque(r, F):
    """tau = r x F. Returns [tx, ty, tz]; for 2D input only tz is non-zero."""
    (rx, ry, rz), (fx, fy, fz) = _vec(r), _vec(F)
    return [ry*fz - rz*fy, rz*fx - rx*fz, rx*fy - ry*fx]

def torque_about(pivot, point, F):
    p, q = _vec(pivot), _vec(point)
    return torque([q[i] - p[i] for i in range(3)], F)

def lever_torque(force, arm, angle_deg=90.0):
    """|tau| = F * d * sin(theta). Sign kept from force."""
    return V(force) * V(arm, True) * math.sin(math.radians(V(angle_deg)))

def force_for_torque(target, arm, angle_deg=90.0):
    s = math.sin(math.radians(V(angle_deg)))
    if abs(s) < 1e-12: raise ValueError("NLV: force parallel to arm produces no torque")
    return V(target) / (V(arm, True) * s)

def net(loads, pivot=(0, 0)):
    """loads: [(point, force), ...]. Returns (net_force, net_torque)."""
    F = [0.0, 0.0, 0.0]; T = [0.0, 0.0, 0.0]
    for point, force in loads:
        f = _vec(force); t = torque_about(pivot, point, force)
        F = [F[i] + f[i] for i in range(3)]; T = [T[i] + t[i] for i in range(3)]
    return F, T

def in_equilibrium(loads, pivot=(0, 0), tol=1e-9):
    F, T = net(loads, pivot)
    return all(abs(c) <= tol for c in F + T)

def angular_acceleration(tau, inertia):     # rotational Newton II: tau = I * alpha
    return _motion.acceleration(tau, inertia)

def required_torque(inertia, alpha):
    return _motion.force(inertia, alpha)

def reverse_validate(force, arm, angle_deg=90.0):
    t = lever_torque(force, arm, angle_deg)
    return abs(force_for_torque(t, arm, angle_deg) - V(force)) <= 1e-9 * max(1.0, abs(V(force)))
