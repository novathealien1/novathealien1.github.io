"""NLV STACK & FLOW #1732 — C015 CALIBRATION_WRENCH. Sandbox MECHANICAL_CALIBRATION. UNSEALED.
SIMULATED torque-wrench calibration check. No device interface; never adjusts real tools.
Reuses NLV Mathematics #1779 (bias, mae, rmse, fit_line) and C014 TORQUE.
Copyright (c) 2026 Christopher Leigh Mann.

Tolerance is a configurable input (percent of each reference point). The value for a real
tool must come from its manufacturer or the applicable standard; this module does not assert one."""
import math
import nlv_math as NM
from mech_c014_torque import lever_torque

V = NM._number

def reference_from_dead_weight(mass_kg, arm_m, g=9.80665):
    """Reference torque from a hanging mass on a known arm: tau = m * g * d."""
    return lever_torque(NM._positive(mass_kg) * NM._positive(g), arm_m)

def check(indicated, reference, tolerance_percent, min_points=3):
    """Compare indicated readings with reference torques (same unit, same order).
    Returns PASS / FAIL / REVIEW with per-point errors and a linear correction."""
    tol = V(tolerance_percent)
    if not 0 < tol <= 100:
        raise ValueError("Tolerance must be in (0, 100] percent")
    ind, ref = NM._pair(indicated, reference)
    if any(r <= 0 for r in ref):
        raise ValueError("Reference torques must be positive")
    points = [{"reference": r, "indicated": i, "error": i - r,
               "error_percent": (i - r) / r * 100, "within": abs(i - r) <= r * tol / 100}
              for i, r in zip(ind, ref)]
    out = {"mode": "SIMULATION", "status": "UNSEALED", "tolerance_percent": tol, "points": points,
           "bias": NM.bias(ind, ref), "mae": NM.mae(ind, ref), "rmse": NM.rmse(ind, ref),
           "real_device_adjusted": False}
    if len(ref) >= 2 and len(set(ref)) >= 2:
        line = NM.fit_line(ref, ind)          # indicated = slope*reference + offset
        out["fit"] = line
        out["correction"] = {"reference_from_indicated": "(indicated - offset) / slope"} if line["slope"] else None
    if len(ref) < min_points:
        out["result"] = "REVIEW"; out["reason"] = f"Fewer than {min_points} reference points"
    elif all(p["within"] for p in points):
        out["result"] = "PASS"
    else:
        out["result"] = "FAIL"
    out["approval"] = "PHIL inspection + founder approval required before any SEAL"
    return out

def corrected(indicated_value, fit):
    s = V(fit["slope"])
    if s == 0: raise ValueError("Zero slope cannot be inverted")
    return (V(indicated_value) - V(fit["offset"])) / s
