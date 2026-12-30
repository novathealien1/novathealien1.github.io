"""NLV Mathematics 0.1.0. Pure calculations for virtual experiments.
NOVA INC | Christopher Leight Mann · PRANKSTER | 2026-12-29 UTC
Original implementation © 2026 NOVA INC. All rights reserved.
"""
from bisect import bisect_right
from heapq import heappop, heappush
import math as m
from statistics import median as middle

VERSION = "0.1.0"
_REGISTRY = {}


def _number(x):
    if type(x) not in (int, float):
        raise ValueError("Expected a real number, excluding bool")
    try:
        x = float(x)
    except OverflowError as exc:
        raise ValueError("Number outside float range") from exc
    if not m.isfinite(x):
        raise ValueError("Expected a finite number")
    return x


def _positive(x):
    x = _number(x)
    if x <= 0:
        raise ValueError("Value must be positive")
    return x


def _series(xs, minimum=1):
    if not isinstance(xs, (list, tuple)) or not minimum <= len(xs) <= 10000:
        raise ValueError(f"Expected {minimum} to 10000 samples")
    return [_number(x) for x in xs]


def _pair(a, b, minimum=1):
    a, b = _series(a, minimum), _series(b, minimum)
    if len(a) != len(b):
        raise ValueError("Lengths must match")
    return a, b


def _tool(family):
    def register(fn):
        key = "NLV.MATH." + family + "." + fn.__name__.upper()
        if key in _REGISTRY:
            raise ValueError("Duplicate tool")
        _REGISTRY[key] = fn
        return fn
    return register


def catalog():
    """Return a fresh ID-to-description map for JSON export."""
    return {key: fn.__doc__ for key, fn in sorted(_REGISTRY.items())}


def calculate(tool, payload):
    """Call one listed tool with named inputs. No evaluation of source strings."""
    if not isinstance(tool, str) or tool not in _REGISTRY:
        raise ValueError("Unknown tool ID")
    if not isinstance(payload, dict):
        raise ValueError("Payload must be a dictionary")
    try:
        result = _REGISTRY[tool](**payload)
    except (TypeError, OverflowError, ZeroDivisionError) as exc:
        raise ValueError("Invalid inputs or arithmetic outside float range") from exc

    def check(value):
        if isinstance(value, float):
            _number(value)
        elif isinstance(value, list):
            for item in value:
                check(item)
        elif isinstance(value, dict):
            for item in value.values():
                check(item)

    check(result)
    return result


# Geometry. Use one coordinate frame and one unit throughout.
@_tool("GEOMETRY")
def distance(a, b):
    """Euclidean distance sqrt(sum((b-a)^2)), in coordinate units."""
    return m.dist(*_pair(a, b))


@_tool("GEOMETRY")
def dot(a, b):
    """Dot product sum(a_i*b_i), in the product of input units."""
    a, b = _pair(a, b)
    return m.fsum(x*y for x, y in zip(a, b))


@_tool("GEOMETRY")
def unit_vector(v):
    """Dimensionless v/length(v). A zero vector has no direction."""
    v = _series(v)
    scale = _positive(max(map(abs, v)))
    scaled = [x/scale for x in v]
    length = m.hypot(*scaled)
    return [x/length for x in scaled]


@_tool("GEOMETRY")
def heading(dx, dy):
    """atan2(dy,dx) in degrees from +X, in [0,360). Positive Y points up."""
    dx, dy = _number(dx), _number(dy)
    if not (dx or dy):
        raise ValueError("No heading at rest")
    angle = m.degrees(m.atan2(dy, dx)) % 360
    return 0.0 if angle == 360 else angle


@_tool("GEOMETRY")
def rotate(x, y, degrees):
    """2D rotation about origin, counterclockwise degrees, same units as x,y."""
    x, y, t = _number(x), _number(y), m.radians(m.remainder(_number(degrees), 360))
    c, s = m.cos(t), m.sin(t)
    return [x*c-y*s, x*s+y*c]


@_tool("GEOMETRY")
def interpolate(a, b, fraction):
    """Segment position (1-f)*a + f*b. Fraction f is between 0 and 1."""
    a, b = _pair(a, b)
    f = _number(fraction)
    if not 0 <= f <= 1:
        raise ValueError("Fraction outside segment")
    return [(1-f)*x + f*y for x, y in zip(a, b)]


# Calibration. Each pair refers to the same sample time and physical unit.
def _errors(observed, reference):
    a, b = _pair(observed, reference)
    return [x-y for x, y in zip(a, b)]


@_tool("STATS")
def mean(values):
    """Arithmetic mean sum(x)/n, in sample units."""
    xs = _series(values)
    return m.fsum(xs)/len(xs)


@_tool("STATS")
def median(values):
    """Sorted middle value or midpoint of the middle pair, in sample units."""
    return middle(_series(values))


@_tool("STATS")
def bias(observed, reference):
    """Mean signed error, observed minus reference, in sample units."""
    return mean(_errors(observed, reference))


@_tool("STATS")
def mae(observed, reference):
    """Mean absolute error mean(abs(observed-reference)), in sample units."""
    return mean(list(map(abs, _errors(observed, reference))))


@_tool("STATS")
def rmse(observed, reference):
    """Root mean square error sqrt(mean((observed-reference)^2)), in sample units."""
    return rms(_errors(observed, reference))


@_tool("STATS")
def fit_line(x, y):
    """Least squares y = slope*x + offset. Slope has units y/x, offset has units y."""
    x, y = _pair(x, y, 2)
    xm, ym = mean(x), mean(y)
    dx = [v-xm for v in x]
    denom = dot(dx, dx)
    if denom == 0:
        raise ValueError("Need distinct x values")
    slope = dot(dx, [v-ym for v in y])/denom
    return {"slope": slope, "offset": ym-slope*xm}


# Sampled signals. Times are seconds, with no duplicate timestamps.
def _trace(times, values):
    t, v = _pair(times, values, 2)
    if any(a >= b for a, b in zip(t, t[1:])):
        raise ValueError("Times must increase strictly")
    return t, v


@_tool("SIGNAL")
def rates(times, values):
    """Interval slopes delta value / delta time. Returns n-1 rates in units/s."""
    t, v = _trace(times, values)
    return [(v[i]-v[i-1])/(t[i]-t[i-1]) for i in range(1, len(t))]


@_tool("SIGNAL")
def integral(times, values):
    """Trapezoidal sum of interval duration times endpoint mean, in units*s."""
    t, v = _trace(times, values)
    return m.fsum((t[i]-t[i-1])*(v[i]/2+v[i-1]/2) for i in range(1, len(t)))


@_tool("SIGNAL")
def sample_at(times, values, at):
    """Linear interpolation at a time in seconds. No extrapolation."""
    t, v = _trace(times, values)
    at = _number(at)
    if not t[0] <= at <= t[-1]:
        raise ValueError("Time outside trace")
    i = min(bisect_right(t, at), len(t)-1)
    f = (at-t[i-1])/(t[i]-t[i-1])
    return (1-f)*v[i-1] + f*v[i]


@_tool("SIGNAL")
def rising_edges(times, values, threshold):
    """Linear crossing times in seconds where left < threshold <= right."""
    t, v = _trace(times, values)
    h = _number(threshold)
    return [t[i-1] + (h-v[i-1])/(v[i]-v[i-1])*(t[i]-t[i-1])
            for i in range(1, len(t)) if v[i-1] < h <= v[i]]


@_tool("SIGNAL")
def moving_average(values, width):
    """Mean of each full window of width samples, in sample units."""
    v = _series(values)
    if type(width) is not int or not 1 <= width <= len(v):
        raise ValueError("Invalid window width")
    # Recompute to keep a departed large spike from biasing later windows.
    return [m.fsum(v[i:i+width])/width for i in range(len(v)-width+1)]


@_tool("SIGNAL")
def smooth(values, alpha):
    """y[0]=x[0], then y=alpha*x + (1-alpha)*previous y. 0 < alpha <= 1."""
    v = _series(values)
    alpha = _number(alpha)
    if not 0 < alpha <= 1:
        raise ValueError("Invalid smoothing factor")
    out = [v[0]]
    for x in v[1:]:
        out.append(alpha*x + (1-alpha)*out[-1])
    return out


# Ideal circuit models. No hardware or device interface.
@_tool("CIRCUIT")
def current(volts, ohms):
    """Ohm's law I=V/R in amperes, constant positive resistance in ohms."""
    return _number(volts)/_positive(ohms)


@_tool("CIRCUIT")
def divider(volts, top_ohms, bottom_ohms):
    """Unloaded divider Vout=Vin*Rbottom/(Rtop+Rbottom), in volts."""
    a, b = _positive(top_ohms), _positive(bottom_ohms)
    scale = max(a, b)
    return _number(volts)*((b/scale)/(a/scale+b/scale))


@_tool("CIRCUIT")
def parallel(ohms):
    """Equivalent resistance 1/sum(1/R) of positive resistors, in ohms."""
    rs = [_positive(r) for r in _series(ohms)]
    smallest = min(rs)
    return smallest/m.fsum(smallest/r for r in rs)


@_tool("CIRCUIT")
def rc_charge(volts, ohms, farads, seconds):
    """Zero initial charge, DC step V*(1-exp(-t/RC)), capacitor voltage in V."""
    t = _number(seconds)
    if t < 0:
        raise ValueError("Negative elapsed time")
    tau = _positive(_positive(ohms)*_positive(farads))
    return -_number(volts)*m.expm1(-t/tau)


@_tool("CIRCUIT")
def rc_cutoff(ohms, farads):
    """Ideal first-order RC cutoff 1/(2*pi*R*C) in Hz. R in ohms, C in farads."""
    tau = _positive(_positive(ohms)*_positive(farads))
    return (1/(2*m.pi))/tau


@_tool("CIRCUIT")
def rms(values):
    """sqrt(mean(x^2)), equally spaced samples. Output in input units."""
    v = _series(values)
    scale = max(map(abs, v))
    if scale == 0:
        return 0.0
    return scale*m.sqrt(m.fsum((x/scale)**2 for x in v)/len(v))


# Directed graph. Every endpoint must be named, even if it has no outgoing edges.
def _graph(graph):
    if not isinstance(graph, dict) or not 1 <= len(graph) <= 512:
        raise ValueError("Expected 1 to 512 nodes")
    if not all(isinstance(u, str) and u.strip() for u in graph):
        raise ValueError("Expected nonempty string IDs")
    result = {}
    count = 0
    for u, links in graph.items():
        if not isinstance(links, dict):
            raise ValueError("Expected a map of outgoing costs")
        count += len(links)
        if count > 8192:
            raise ValueError("Too many edges")
        result[u] = {}
        for v, cost in links.items():
            cost = _number(cost)
            if v not in graph or cost < 0:
                raise ValueError("Unknown destination or negative cost")
            result[u][v] = cost
    return result


def _check_nodes(g, *nodes):
    if not all(isinstance(n, str) and n in g for n in nodes):
        raise ValueError("Unknown node")


def _walk(g, start):
    _check_nodes(g, start)
    seen, todo = {start}, [start]
    while todo:
        for v in g[todo.pop()]:
            if v not in seen:
                seen.add(v)
                todo.append(v)
    return seen


@_tool("GRAPH")
def reachable(graph, start):
    """All IDs reachable from start, including start. Direction matters."""
    return sorted(_walk(_graph(graph), start))


@_tool("GRAPH")
def unreachable(graph, start):
    """Declared IDs minus the IDs reachable from start."""
    g = _graph(graph)
    return sorted(set(g)-_walk(g, start))


@_tool("GRAPH")
def prerequisites(graph, target):
    """Transitive predecessors, excluding target. Edges point from input to dependent."""
    g = _graph(graph)
    reverse = {v: {} for v in g}
    for u in g:
        for v in g[u]:
            reverse[v][u] = g[u][v]
    return sorted(_walk(reverse, target)-{target})


@_tool("GRAPH")
def build_order(graph):
    """Kahn order for prerequisite-to-dependent edges. Cycles reject the plan."""
    g = _graph(graph)
    degree = dict.fromkeys(g, 0)
    for edges in g.values():
        for v in edges:
            degree[v] += 1
    ready = sorted(v for v in g if degree[v] == 0)
    order = []
    while ready:
        u = heappop(ready)
        order.append(u)
        for v in g[u]:
            degree[v] -= 1
            if degree[v] == 0:
                heappush(ready, v)
    if len(order) != len(g):
        raise ValueError("Dependency cycle")
    return order


@_tool("GRAPH")
def shortest_path(graph, start, goal):
    """Dijkstra minimum summed cost in one cost unit. Return None if disconnected."""
    g = _graph(graph)
    _check_nodes(g, start, goal)
    dist, previous, queue = {start: 0.0}, {}, [(0.0, start)]
    while queue:
        cost, u = heappop(queue)
        if cost != dist[u]:
            continue
        if u == goal:
            path = [u]
            while u != start:
                u = previous[u]
                path.append(u)
            return {"path": path[::-1], "cost": cost}
        for v, weight in g[u].items():
            candidate = _number(cost+weight)
            if candidate < dist.get(v, m.inf):
                dist[v], previous[v] = candidate, u
                heappush(queue, (candidate, v))
    return None


@_tool("GRAPH")
def round_trip(graph, start, goal):
    """Find both directions independently. Return None if either route is absent."""
    outward = shortest_path(graph, start, goal)
    back = shortest_path(graph, goal, start)
    if outward is None or back is None:
        return None
    return {"outward": outward, "return": back, "cost": _number(outward["cost"]+back["cost"])}
