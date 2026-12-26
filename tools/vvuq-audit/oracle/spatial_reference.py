"""Numerical reference for the exponential disk in the methods paper, sections 3 and 5.

Integrate over *source* shells, including for uniform models (not differences
of circle/ball intersections). Use composite Simpson quadrature in radius,
height and distance, not the production Gauss rules and logarithmic grid.
"""

from functools import lru_cache
import math


LY_PER_KPC = 3261.56


def simpson(f, a, b, n):
    """Even n equal intervals; any dimensional factor is in the caller's f."""
    if b <= a:
        return 0.
    h = (b - a) / n
    interior = math.fsum((4 if j % 2 else 2) * f(a + h * j) for j in range(1, n))
    return h * (f(a) + interior + f(b)) / 3


def weights(r, scale, threshold):
    disk = r * math.exp(-r / scale)  # common 2*pi cancels in each ratio
    metal = 1 / (1 + math.exp((threshold - .5 + .07 * r) / .05))
    sn = 1 / (1 + math.exp(.8 * (4 - r)))
    return disk, disk * metal, disk * sn, disk * metal * sn


@lru_cache(maxsize=4096)
def radial_fractions(a, b, scale, threshold):
    # Integral of the unweighted disk from 0 to 30 kpc, in the same units.
    total = scale**2 * (1 - (1 + 30 / scale) * math.exp(-30 / scale))
    n = 512
    h = (b - a) / n
    rows = [weights(a + i * h, scale, threshold) for i in range(n + 1)]
    return tuple((v[0] + v[-1] + 4 * math.fsum(v[1:-1:2]) + 2 * math.fsum(v[2:-1:2]))
                 * h / (3 * total) for v in zip(*rows))


def radial_details(v):
    a, b = sorted((v["adv_ghz_inner"], v["adv_ghz_outer"]))
    fractions = radial_fractions(a, b, v["adv_scale_length"], v["adv_met_thresh"])
    geometric, metal, sn, both = [v["adv_N_total_stars"] * f for f in fractions]
    return dict(N_GHZ=both, N_geometric=geometric, N_metallicityWeighted=metal,
                N_supernovaWeighted=sn, N_weighted=both, metallicityFactor=metal / geometric,
                snSurvivalFactor=both / metal)


@lru_cache(maxsize=None)
def radius_rule(n):
    # R = left + (right-left)*sin(theta)^2 removes the arc-end singularities.
    return [(math.sin(math.pi * i / (2 * n))**2,
             (4 if i % 2 else 2) * math.sin(math.pi * i / n) * math.pi / (6 * n))
            for i in range(1, n)]


def nearest_ly(v, model, mu, resolution):
    """E[D | nonempty], midplane observer. No distance exists at mu = 0."""
    if mu == 0:
        return "Infinity"
    a, b = sorted((v["adv_ghz_inner"], v["adv_ghz_outer"]))
    observer = v["distance-observer-R"]
    slab = model in ("radialSlab", "3d-disk")
    half_height = 500 / LY_PER_KPC if slab else 0
    shell = model == "3d-sphere"
    weighted = model in ("radial", "radialSlab")
    gap = max(0, a - observer, observer - b)
    span = math.hypot(observer + b, half_height) - gap
    rule = radius_rule(32 * resolution)

    def density(r):
        if weighted:
            return weights(r, v["adv_scale_length"], v["adv_met_thresh"])[-1]
        return r * r if shell else r

    total = simpson(density, a, b, 128 * resolution)

    def projected(distance):
        if distance <= gap:
            return 0.
        if distance >= b + observer:
            return 1.
        # Entirely covered inner shells plus partly covered outer shells.
        complete = simpson(density, a, min(b, distance - observer), 32 * resolution)
        left = max(a, abs(observer - distance))
        width = min(b, observer + distance) - left
        if width <= 0:
            return complete / total
        partial = 0.
        for u, weight in rule:
            r = left + u * width
            # Squared sine of half the opening angle from the chord length.
            x = max(0., min(1., (distance**2 - (r - observer)**2) / (4 * observer * r)))
            fraction = x if shell else 2 * math.asin(math.sqrt(x)) / math.pi
            partial += weight * density(r) * fraction
        return (complete + partial * width) / total

    def survival(t):
        # A quadratic distance grid resolves nearby neighbours without a log cutoff.
        r = gap + span * t * t
        if slab:
            upper = min(half_height, math.sqrt(max(0., r * r - gap * gap)))
            enclosed = simpson(lambda z: projected(math.sqrt(max(0., r*r - z*z))),
                               0, upper, 8 * resolution) / half_height
        else:
            enclosed = projected(r)
        # Conditional CDF = P(at least one within r) / P(at least one anywhere).
        cdf = math.expm1(-mu * min(1., enclosed)) / math.expm1(-mu)
        return 2 * t * (1 - cdf)

    return (gap + span * simpson(survival, 0, 1, 256 * resolution)) * LY_PER_KPC
