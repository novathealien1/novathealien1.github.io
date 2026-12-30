"""NLV STACK & FLOW #1732 — C013 CENTER_OF_MASS. Sandbox MECHANICAL_CALIBRATION. UNSEALED.
Reuses NEWTON P001 input validation (#1667). Copyright (c) 2026 Christopher Leigh Mann.
Units: kg and metres (any one consistent length unit). 1-3 dimensions, 1-10,000 bodies."""
import math
from newton_p001 import NewtonParent

V = NewtonParent.value

def _bodies(bodies):
    if not isinstance(bodies, (list, tuple)) or not 1 <= len(bodies) <= 10000:
        raise ValueError("NLV: 1 to 10000 bodies required")
    dim = None; out = []
    for b in bodies:
        mass, pos = b
        if not isinstance(pos, (list, tuple)) or not 1 <= len(pos) <= 3:
            raise ValueError("NLV: position must have 1-3 coordinates")
        if dim is None: dim = len(pos)
        elif len(pos) != dim: raise ValueError("NLV: mixed dimensions")
        out.append((V(mass, True), [V(c) for c in pos]))
    return out

def total_mass(bodies):
    return math.fsum(m for m, _ in _bodies(bodies))

def center_of_mass(bodies):
    """R = sum(m_i r_i) / sum(m_i)."""
    bs = _bodies(bodies); M = math.fsum(m for m, _ in bs)
    return [math.fsum(m * p[k] for m, p in bs) / M for k in range(len(bs[0][1]))]

def combine(groups):
    """Combine sub-assemblies given as (mass, centre) — same result as one flat list."""
    return center_of_mass(groups)

def reverse_validate(bodies, tol=1e-9):
    """Backward check: sum m_i (r_i - R) must be ~0 in every axis."""
    bs = _bodies(bodies); R = center_of_mass(bodies)
    scale = max(1.0, max(abs(c) for _, p in bs for c in p)) * math.fsum(m for m, _ in bs)
    return all(abs(math.fsum(m * (p[k] - R[k]) for m, p in bs)) <= tol * scale for k in range(len(R)))

def is_balanced_over(bodies, support_min, support_max, axis=0):
    """Static stability: centre of mass inside the support span on one axis."""
    lo, hi = V(support_min), V(support_max)
    if lo > hi: raise ValueError("NLV: support_min > support_max")
    return lo <= center_of_mass(bodies)[axis] <= hi
