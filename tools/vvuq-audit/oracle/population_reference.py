"""Independent expected populations and seeded designs for the audit fixtures.

No calculator code or resolved JS output is used. Domain: valid custom bounds,
interior medians, independent inputs and the reference exponential disk only.
"""

from functools import lru_cache
import math
import statistics

from spatial_reference import radial_details


BASE = """N_GHZ f_sun_type f_sun_age N_p_star f_composition f_orbit f_stability
f_magnetosphere f_lunar_stability f_size f_rotation f_tilt f_H2O f_CHNOPS
f_complex_life f_x""".split()
ADVANCED = """adv_f_atm_ret adv_f_vol_del adv_f_wat_ret adv_f_tect adv_f_radio
adv_f_clim adv_f_xuv adv_f_uv adv_f_binary adv_f_rad adv_P_rocky""".split()


def population(v, case):
    """Rebuild the factorization from raw controls; never multiply a replaced term twice."""
    enabled, checked, off = case["enabled"], case["checked"], case["disabled"]
    factors = {key: 1 if key in off else v[key] for key in BASE}
    radial = None
    if "radialGHZ" in enabled:
        radial = radial_details(v)
        factors["N_GHZ"] = radial["N_GHZ"]
    elif case.get("simple"):
        factors["N_GHZ"] = v["galaxy-total-stars"] * v["galaxy-ghz-fraction"]

    def mixture(p, first, second):
        return v[second] + p * (v[first] - v[second])

    atmosphere = "off"
    if "conditional-atmosphere" in checked:
        atmosphere = "requires_magnetic_field" if "f_magnetosphere" in off else "active"
    if atmosphere == "active":
        factors["f_magnetosphere"] = 1
        factors["_f_atm_ret"] = mixture(v["f_magnetosphere"],
                                        "f_atm_with_magnetosphere", "f_atm_without_magnetosphere")
    elif "atmRet" in enabled:
        factors["_f_atm_ret"] = v["adv_f_atm_ret"]

    spin = "spinObliquity" in enabled
    tilt = "off"
    if "conditional-tilt" in checked:
        tilt = "active"
        if spin:
            tilt = "paused_by_spin"
        elif {"f_tilt", "f_lunar_stability"}.intersection(off):
            tilt = "requires_tilt_and_moon"

    hosts = {"G": 1.}
    if "hostChannels" in enabled:
        norm = max(1, sum(v["adv_f_" + t] for t in "GKM"))
        hosts = {}
        for t in "GKM":
            score = v[f"adv_w_{t}_hz"] * v[f"adv_w_{t}_act"]
            if t == "M" and not spin:
                score *= v["adv_w_M_lock"]
            hosts[t] = v["adv_f_" + t] * min(1., score) / norm
        factors["f_sun_type"] = sum(hosts.values())

    if spin:
        moon = 0 if "f_lunar_stability" in off else v["f_lunar_stability"]
        boost = 1 + moon * max(0, v["adv_moon_boost"] - 1)
        joint = sum(h * min(1., boost * v["adv_f_spin_" + t]) for t, h in hosts.items())
        factors.update(f_rotation=1, f_lunar_stability=1,
                       f_tilt=joint / sum(hosts.values()) if joint else 0)
    elif tilt == "active":
        factors["f_lunar_stability"] = 1
        factors["f_tilt"] = mixture(v["f_lunar_stability"], "f_tilt_with_moon", "f_tilt_without_moon")

    if "radiusValley" in enabled:
        factors.update(f_composition=v["adv_P_rocky"], f_size=1)
    if "volatileSplit" in enabled and "f_H2O" not in off:
        factors["f_H2O"] = v["adv_f_vol_del"] * v["adv_f_wat_ret"]
    if "longterm" in enabled:
        factors["_f_longterm"] = v["adv_f_clim"] * v["adv_f_tect"] * v["adv_f_radio"]
    for module, term, source in [
        ("spaceWeather", "_f_xuv_quiet", "adv_f_xuv"), ("prebioticUV", "_f_uv", "adv_f_uv"),
        ("binary", "_f_binary", "adv_f_binary"), ("radiation", "_f_rad", "adv_f_rad")
    ]:
        if module in enabled:
            factors[term] = v[source]

    terms = factors.copy()
    a, b = terms.pop("f_lunar_stability"), terms.pop("f_tilt")
    alpha = (case["dependence"] or 0.) / 100
    count = math.prod(terms.values()) * ((1 - alpha) * a * b + alpha * min(a, b))
    return dict(count=count, full=factors, tilt=tilt, atmosphere=atmosphere, radial=radial)


def uniforms(seed):
    """Mulberry32; each product wraps modulo 2**32."""
    mask = (1 << 32) - 1
    while True:
        seed = (seed + 0x6D2B79F5) & mask
        x = ((seed | 1) * (seed ^ (seed >> 15))) & mask
        x ^= (x + (x | 61) * (x ^ (x >> 7))) & mask
        yield (x ^ (x >> 14)) / (1 << 32)


def latin_column(n, rng):
    strata = [(i + next(rng)) / n for i in range(n)]
    for i in reversed(range(1, n)):
        j = int((i + 1) * next(rng))
        strata[i], strata[j] = strata[j], strata[i]
    return strata


@lru_cache(maxsize=None)
def gaussian_transform(dist, lo, m, hi, uncertainty, positive):
    """Solve the interior conditional-median equation with the stdlib normal CDF."""
    if dist == "normal":
        law = statistics.NormalDist(m, (hi - lo) * uncertainty / 2)
        inverse = lambda z: z
    else:
        if positive:
            sigma = math.sqrt(math.log1p(max(.1, (hi - lo) * uncertainty / (2 * m))**2))
            lo, m, hi = map(math.log, (lo, m, hi))
            inverse = math.exp
        else:
            lo, m, hi = (math.log(x / (1 - x)) for x in (lo, m, hi))
            sigma = (hi - lo) * uncertainty / 2
            inverse = lambda z: 1 / (1 + math.exp(-z))
        left, right = lo, hi
        for _ in range(60):
            center = (left + right) / 2
            law = statistics.NormalDist(center, sigma)
            if 2 * law.cdf(m) < law.cdf(lo) + law.cdf(hi):
                right = center
            else:
                left = center
        if abs(2 * law.cdf(m) - law.cdf(lo) - law.cdf(hi)) > 1e-12:
            raise ValueError("Median outside the supported interior fixture domain")
    start = law.cdf(lo)
    width = law.cdf(hi) - start
    return lambda u: inverse(law.inv_cdf(start + u * width))


def draws(values, case):
    n = case["samples"]
    rng = uniforms(case["seed"])
    disk = "radialGHZ" in case["enabled"]
    radial = ["adv_N_total_stars", "adv_scale_length"] if disk else []
    active = [k for k in BASE if k in case["bounds"] and k not in case["disabled"]]
    if disk or case.get("simple"):
        active.remove("N_GHZ")
    # LHS reserves all legacy columns even when filters are fixed or replaced.
    plans = {}
    if case["engine"] == "lhs":
        plans = {k: latin_column(n, rng) for k in BASE + ADVANCED + radial}
    for i in range(n):
        v = values.copy()
        for key in active + radial:
            low, high = case["bounds"][key]
            u = plans[key][i] if plans else next(rng)
            if case["distribution"] == "uniform":
                v[key] = (1 - u) * low + u * high
            else:
                transform = gaussian_transform(case["distribution"], low, values[key], high,
                                               values["sampling_uncertainty"] / 100, key.startswith("N_"))
                v[key] = transform(u)
        yield v


def summarize(series):
    # Inclusive quantiles are linear interpolation at (n - 1) p.
    q = statistics.quantiles(series, n=40, method="inclusive")
    return dict(n=len(series), mean=statistics.fmean(series), median=statistics.median(series),
                p025=q[0], p500=q[19], p975=q[38])


def simulate(values, case):
    central = population(values, case)
    if "radialGHZ" in case["enabled"]:
        source, parent = "disk", "adv_N_total_stars"
    elif "N_GHZ" in case["disabled"]:
        source, parent = "per_star", None
    elif case.get("simple"):
        source, parent = "galaxy_total", "galaxy-total-stars"
    elif values["universe-denominator"] == "manual":
        source, parent = "manual_total", "universe-total-stars"
    else:
        source, parent = "ghz", "N_GHZ"

    counts, populations, yields = [], [], []
    for draw in draws(values, case):
        prediction = population(draw, case)
        count = prediction["count"]
        stars = prediction["full"]["N_GHZ"]
        populations.append(stars)
        counts.append(count)
        denominator = draw[parent] if parent else 1
        if denominator >= stars:
            yields.append(count / denominator)

    mc = summarize(counts)
    probability = None if not parent else statistics.fmean(-math.expm1(-x) for x in counts)
    mc.update(results=sorted(counts), sampledN_GHZ=populations, deterministic=central["count"],
              stdDev=statistics.stdev(counts), marginalExistenceProbability=probability)
    stats = summarize(yields)
    stats.update(invalidDraws=len(counts) - len(yields),
                 basis="per-sample-yield" if len(yields) == len(counts) else "unavailable",
                 denominator=dict(source=source, stars=values[parent] if parent else 1))
    for key in ("mean", "median", "p025", "p975"):
        y = stats[key]
        stats["scale" + key.capitalize()] = dict(perStarYield=y, minStars=1e22, maxStars=1e24,
                                                min=1e22 * y, max=1e24 * y)
    return mc, dict(yieldSamples=yields, yieldStats=stats)
