# NLV MECHANICAL_CALIBRATION sandbox — #1732 C013–C015

**Status: UNSEALED · SIMULATION ONLY · no device interface · do not merge automatically**
Target parent: #1732 STACK & FLOW CONTROL ENGINE (body and C001–C012 unchanged). Protected master #1507 unchanged. PHIL equipment untouched.
Copyright © 2026 Christopher Leigh Mann. Preserve original licensing obligations.

| Child | File | Reuses |
|---|---|---|
| C013 CENTER_OF_MASS | `mech_c013_center_of_mass.py` | NEWTON P001 validation (#1667) |
| C014 TORQUE | `mech_c014_torque.py` | #1667, Laws of Motion #1668 (τ = Iα via F = ma) |
| C015 CALIBRATION_WRENCH | `mech_c015_calibration_wrench.py` | NLV Mathematics #1779 (bias, mae, rmse, fit_line), C014 |

Recovered verbatim (dependencies): `newton_p001.py` (#1667), `newton_c001.py` (#1668), `newton_c002.py` + `test_newton.py` (#1669), `nlv_math.py` + `test_nlv_math.py` (#1779, SHA-256 matches the hashes published in #1779).

C015 tolerance is a configurable input. A real tool's tolerance must come from its manufacturer or the applicable standard. C015 never adjusts a real wrench. Its results need PHIL inspection and founder approval before SEAL.

```
cd nlv-mechanics && python3 test_newton.py && python3 -m unittest -v test_mechanics test_nlv_math
```
