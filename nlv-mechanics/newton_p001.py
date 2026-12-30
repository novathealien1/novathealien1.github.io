import math

class NewtonParent:
    G = 6.67430e-11        # m^3 kg^-1 s^-2 (CODATA 2018)
    G0 = 9.80665           # m s^-2 standard gravity

    @staticmethod
    def value(v, positive=False):
        if isinstance(v, bool) or not isinstance(v, (int, float)):
            raise ValueError("NLV: numeric input required")
        v = float(v)
        if not math.isfinite(v):
            raise ValueError("NLV: finite input required")
        if positive and v <= 0:
            raise ValueError("NLV: positive input required")
        return v
