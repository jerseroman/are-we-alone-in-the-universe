function byId(id) {
  return document.getElementById(id);
}

function rawNumber(id, fallback = NaN) {
  const el = byId(id);
  if (!el) return fallback;
  const v = parseFloat(el.value);
  return Number.isFinite(v) ? v : fallback;
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function clamp01(v) {
  return clamp(v, 0, 1);
}

function pf(id, fallback = 0) {
  const v = rawNumber(id, fallback);
  return Number.isFinite(v) ? v : fallback;
}

function serializeControlTree(rootId) {
  const root = byId(rootId);
  const out = {};
  if (!root) return out;

  root.querySelectorAll('input[id], select[id], textarea[id]').forEach(el => {
    if (el.type === 'radio' && !el.checked) return;
    out[el.id] = el.type === 'checkbox' ? !!el.checked : el.value;
  });

  return out;
}

function fmtN(n) {
  if (!Number.isFinite(n)) return '∞';
  if (n === 0) return '0';
  const a = Math.abs(n);
  if (a > 0 && a < 0.00001) return n.toExponential(2);
  if (a < 1) {
    return parseFloat(n.toPrecision(4)).toString();
  }
  if (a < 1000) {
    return n
      .toFixed(2)
      .replace(/\.00$/, '')
      .replace(/(\.\d)0$/, '$1');
  }
  return Math.round(n).toLocaleString('en-US');
}

function fmtHuman(n) {
  if (!Number.isFinite(n)) return '∞';
  if (n === 0) return '0';
  if (n < 0) return '−' + fmtHuman(-n);
  if (n >= 1e12) return (n / 1e12).toFixed(2).replace(/\.?0+$/, '') + ' trillion';
  if (n >= 1e9)  return (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + ' billion';
  if (n >= 1e6)  return (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + ' million';
  if (n >= 1000) return Math.round(n).toLocaleString('en-US');
  if (n >= 1)    return n.toFixed(3).replace(/\.?0+$/, '');
  if (n >= 0.001) return n.toFixed(6).replace(/\.?0+$/, '');
  
  const inv = 1 / n;
  if (inv >= 1e12) return '1 in ' + (inv / 1e12).toFixed(1) + ' trillion';
  if (inv >= 1e9)  return '1 in ' + (inv / 1e9).toFixed(1) + ' billion';
  if (inv >= 1e6)  return '1 in ' + (inv / 1e6).toFixed(1) + ' million';
  return '1 in ' + Math.round(inv).toLocaleString('en-US');
}

function fmtPct(p) {
  if (!Number.isFinite(p) || p < 0) return '-';
  if (p === 0) return '0%';
  if (p >= 1)     return p.toFixed(2).replace(/\.?0+$/, '') + '%';
  if (p >= 0.01)  return p.toFixed(4).replace(/\.?0+$/, '') + '%';
  if (p >= 0.0001) return p.toFixed(8).replace(/\.?0+$/, '') + '%';
  
  const inv = 100 / p;
  if (!Number.isFinite(inv)) return p.toExponential(2) + '%';
  if (inv >= 1e12) return '1 in ' + (inv / 1e12).toFixed(1) + ' trillion';
  if (inv >= 1e9)  return '1 in ' + (inv / 1e9).toFixed(1) + ' billion';
  if (inv >= 1e6)  return '1 in ' + (inv / 1e6).toFixed(1) + ' million';
  return '1 in ' + Math.round(inv).toLocaleString('en-US');
}

// Tiny nonzero Poisson probabilities should not print as "0.0%".
// Below 0.01%, show both the percentage and the "1 in X" odds.
// plain=true keeps tooltips free of HTML.
function fmtExistencePct(prob, plain = false) {
  if (!Number.isFinite(prob) || prob <= 0) return '0%';
  if (prob >= 1) return '100%';

  const pct = prob * 100;

  if (pct >= 0.01) return fmtPct(pct);

  const pctStr = pct >= 1e-6
    ? '≈ ' + pct.toFixed(8).replace(/\.?0+$/, '') + '%'
    : '≈ ' + pct.toExponential(2) + '%';

  const inv = 1 / prob;
  let odds;
  if (inv >= 1e12)      odds = 'about 1 in ' + (inv / 1e12).toFixed(1) + ' trillion';
  else if (inv >= 1e9)  odds = 'about 1 in ' + (inv / 1e9).toFixed(1) + ' billion';
  else if (inv >= 1e6)  odds = 'about 1 in ' + (inv / 1e6).toFixed(1) + ' million';
  else                  odds = 'about 1 in ' + Math.round(inv).toLocaleString('en-US');

  const sep = plain ? ' / ' : ' / ';
  return pctStr + sep + odds;
}

globalThis.fmtExistencePct = fmtExistencePct;

function percentile(sorted, p) {
  if (!sorted.length) return NaN;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  const t = idx - lo;
  return sorted[lo] * (1 - t) + sorted[hi] * t;
}

function mean(arr) {
  if (!arr.length) return NaN;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function nearlyEqual(a, b, rel = 1e-9, abs = 1e-12) {
  const x = Number(a);
  const y = Number(b);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  return Math.abs(x - y) <= Math.max(abs, rel * Math.max(Math.abs(x), Math.abs(y)));
}
globalThis.nearlyEqual = nearlyEqual;

function stdev(arr, m = null) {
  if (arr.length < 2) return 0;
  const mu = m === null ? mean(arr) : m;
  const variance =
    arr.reduce((acc, x) => acc + (x - mu) * (x - mu), 0) / (arr.length - 1);
  return Math.sqrt(Math.max(0, variance));
}

const UNIVERSE_STAR_RANGE = {
  min: 1e22,
  max: 1e24
};

function computeUniverseScaleFromYield(perStarYield, starRange = UNIVERSE_STAR_RANGE) {
  const yieldValue = Number.isFinite(perStarYield) ? Math.max(0, perStarYield) : 0;
  const minStars = Number.isFinite(starRange.min) ? Math.max(0, starRange.min) : UNIVERSE_STAR_RANGE.min;
  const maxStars = Number.isFinite(starRange.max) ? Math.max(minStars, starRange.max) : UNIVERSE_STAR_RANGE.max;

  return {
    perStarYield: yieldValue,
    minStars,
    maxStars,
    min: yieldValue * minStars,
    max: yieldValue * maxStars
  };
}

function summarizePerStarYields(samples) {
  const valid = (samples || [])
    .filter(value => Number.isFinite(value) && value >= 0)
    .slice()
    .sort((a, b) => a - b);

  if (!valid.length) {
    return {
      n: 0,
      mean: 0,
      p025: 0,
      p975: 0,
      scaleMean: computeUniverseScaleFromYield(0),
      scaleP025: computeUniverseScaleFromYield(0),
      scaleP975: computeUniverseScaleFromYield(0),
      basis: 'none'
    };
  }

  const yieldMean = mean(valid);
  const yieldP025 = percentile(valid, 0.025);
  const yieldP500 = percentile(valid, 0.500);
  const yieldP975 = percentile(valid, 0.975);

  return {
    n: valid.length,
    mean: yieldMean,
    median: yieldP500,
    p025: yieldP025,
    p500: yieldP500,
    p975: yieldP975,
    scaleMean: computeUniverseScaleFromYield(yieldMean),
    scaleMedian: computeUniverseScaleFromYield(yieldP500),
    scaleP025: computeUniverseScaleFromYield(yieldP025),
    scaleP975: computeUniverseScaleFromYield(yieldP975),
    basis: 'per-sample-yield'
  };
}

// The parent population is a separate assumption, not inferred from the GHZ.
// A radial model always supplies the entire disk, even after importing an
// older workspace that specified a manual or GHZ-only denominator.
function getUniverseDenominatorPlan() {
  const requested = byId('universe-denominator')?.value;
  const mode = ['auto', 'manual'].includes(requested) ? requested : 'ghz';
  const stage = getCurrentResultSemantics();
  if (stage.incompleteModel) return { mode, source: 'unavailable', reason: stage.key === 'empty-model'
    ? stage.shortDescription : 'Complete the active model first.' };
  if (!stage.galaxyScoped || /-per-star-yield$/.test(stage.key)) {
    return { mode, source: 'per_star', stars: 1, label: 'already a per-star yield, transferred directly by assumption' };
  }
  const effective = getEffectiveNGHZ();
  if (effective.source === 'radial_ghz_integrator') return {
    mode: 'auto', source: 'disk', stars: effective.metadata.N_total,
    label: 'per star in the modelled disk (including stars outside the selected ring)'
  };
  if (mode === 'ghz') return {
    mode, source: 'ghz', stars: effective.value, label: 'per selected GHZ star, assuming all stars are like the selected sample'
  };
  if (mode === 'auto' && effective.source === 'simple_galaxy_scaling') return {
    mode, source: 'galaxy_total', stars: effective.metadata.totalStars, label: 'per star in the whole model galaxy'
  };
  const total = rawNumber('universe-total-stars');
  if (!(total >= 1 && total <= 1e30 && total >= effective.value)) return {
    mode, source: 'unavailable', editable: true,
    reason: 'Enter a parent population of at least ' + fmtN(Math.max(1, Math.ceil(effective.value))) +
      ' stars to cover the selected GHZ count (maximum 10³⁰).'
  };
  return { mode, source: 'manual_total', editable: true, stars: total,
    label: 'per star in the assumed parent population' };
}

function universeDenominatorForSample(plan, full) {
  if (plan.source === 'ghz') return full.N_GHZ;
  if (plan.source === 'disk') return full._disk_total_stars ?? plan.stars;
  if (plan.source === 'manual_total' && full.N_GHZ > plan.stars) return NaN;
  return plan.stars;
}

let deterministicPlanets = 0;

// The UI treats q50 as the main Monte Carlo point; the arithmetic mean stays separate.
let mcMedianQ50 = 0;

let mcArithmeticMean = 0;

let mcQ025 = 0;

let mcQ975 = 0;

let mostFrequent = 0;

let stdDev = 0;

let distance2D = Infinity;

let minDistance2D = Infinity;

let maxDistance2D = Infinity;

let distance3DDisk = Infinity;

let minDistance3DDisk = Infinity;

let maxDistance3DDisk = Infinity;

let distance3DSphere = Infinity;

let minDistance3DSphere = Infinity;

let maxDistance3DSphere = Infinity;

let distanceRadial = Infinity;

let minDistanceRadial = Infinity;

let maxDistanceRadial = Infinity;

let activeDistanceModel = null;

let activeDistanceBasis = 'not calculated';

let activeDistanceCountBasis = 'not calculated';

let displayedDistanceValue = null;

let displayedDistanceLabel = 'not calculated';

let simulationCompleted = false;

// Monte Carlo has three states, separate from the boolean simulationCompleted:
//   'not-run' - MC has never completed for the current scenario/session state
//   'current' - MC completed and still matches the current input state
//   'stale'   - MC completed previously but was invalidated by a state change
let monteCarloState = 'not-run';

const MONTE_CARLO_PRNG = 'Mulberry32';
const MONTE_CARLO_PRNG_DESCRIPTION = 'Mulberry32 32-bit deterministic PRNG';
const MONTE_CARLO_SEED_MIN = 0;
const MONTE_CARLO_SEED_MAX = 0xffffffff;
const MONTE_CARLO_SEED_WARNING_MESSAGE = 'Enter a valid numeric Monte Carlo seed.';
const MONTE_CARLO_ITERATIONS_MIN = 1000;
const MONTE_CARLO_ITERATIONS_MAX = 200000;

let distanceCalculated = false;

let isComplexLifeEnabled = false;

let isXEnabled = false;

let isH2OEnabled = true;

let isCHNOPSEnabled = false;

// Every visible base-model card is now an independently selectable research filter.
// Disabled multiplicative filters resolve to the neutral value 1 in deterministic,
// Monte Carlo, sensitivity, and export paths. The four legacy optional booleans remain
// the storage owners for backward-compatible exports and tests.
const RESEARCH_FILTER_DEFINITIONS = Object.freeze([
  Object.freeze({ id: 'N_GHZ', label: 'Stars in GHZ', latex: 'N_{\\mathrm{GHZ}}', defaultEnabled: true }),
  Object.freeze({ id: 'f_sun_type', label: 'Sun-like stars', latex: 'f_{\\odot}', defaultEnabled: true }),
  Object.freeze({ id: 'f_sun_age', label: 'Old-enough stars', latex: 'f_{\\mathrm{age}}', defaultEnabled: true }),
  Object.freeze({ id: 'N_p_star', label: 'Planets per star', latex: 'N_p', defaultEnabled: true }),
  Object.freeze({ id: 'f_composition', label: 'Rocky planets', latex: 'f_{\\mathrm{rocky}}', defaultEnabled: true }),
  Object.freeze({ id: 'f_orbit', label: 'Habitable zone', latex: 'f_{\\mathrm{HZ}}', defaultEnabled: true }),
  Object.freeze({ id: 'f_stability', label: 'Orbital stability', latex: 'f_{\\mathrm{stab}}', defaultEnabled: true }),
  Object.freeze({ id: 'f_magnetosphere', label: 'Magnetic field', latex: 'f_B', defaultEnabled: true }),
  Object.freeze({ id: 'f_lunar_stability', label: 'Lunar stabilizer', latex: 'f_{\\mathrm{moon}}', defaultEnabled: true }),
  Object.freeze({ id: 'f_size', label: 'Suitable size', latex: 'f_{\\mathrm{size}}', defaultEnabled: true }),
  Object.freeze({ id: 'f_rotation', label: 'Suitable rotation', latex: 'f_{\\omega}', defaultEnabled: true }),
  Object.freeze({ id: 'f_tilt', label: 'Favorable tilt', latex: 'f_{\\varepsilon}', defaultEnabled: true }),
  Object.freeze({ id: 'f_H2O', label: 'Surface water', latex: 'f_{H_2O}', defaultEnabled: true }),
  Object.freeze({ id: 'f_CHNOPS', label: 'Planetary Bioelement Accessibility', latex: 'f_{\\mathrm{CHNOPS}}', defaultEnabled: false }),
  Object.freeze({ id: 'f_complex_life', label: 'Complex life', latex: 'f_{\\mathrm{life}}', defaultEnabled: false }),
  Object.freeze({ id: 'f_x', label: 'Wildcard factor', latex: 'f_x', defaultEnabled: false })
]);

const researchFilterState = Object.seal(
  RESEARCH_FILTER_DEFINITIONS.reduce((state, definition) => {
    state[definition.id] = definition.defaultEnabled;
    return state;
  }, {})
);

function isResearchFilterEnabled(id) {
  if (id === 'f_H2O') return isH2OEnabled;
  if (id === 'f_CHNOPS') return isCHNOPSEnabled;
  if (id === 'f_complex_life') return isComplexLifeEnabled;
  if (id === 'f_x') return isXEnabled;
  return Object.prototype.hasOwnProperty.call(researchFilterState, id)
    ? researchFilterState[id] !== false
    : true;
}

function setResearchFilterEnabled(id, enabled) {
  const next = !!enabled;
  if (id === 'f_H2O') isH2OEnabled = next;
  else if (id === 'f_CHNOPS') isCHNOPSEnabled = next;
  else if (id === 'f_complex_life') isComplexLifeEnabled = next;
  else if (id === 'f_x') isXEnabled = next;
  else if (Object.prototype.hasOwnProperty.call(researchFilterState, id)) researchFilterState[id] = next;
  return isResearchFilterEnabled(id);
}

function resetResearchFilterState(overrides = {}) {
  RESEARCH_FILTER_DEFINITIONS.forEach(definition => {
    const enabled = Object.prototype.hasOwnProperty.call(overrides, definition.id)
      ? overrides[definition.id]
      : definition.defaultEnabled;
    setResearchFilterEnabled(definition.id, enabled);
  });
}

function getResearchFilterState() {
  return RESEARCH_FILTER_DEFINITIONS.reduce((state, definition) => {
    state[definition.id] = isResearchFilterEnabled(definition.id);
    return state;
  }, {});
}

globalThis.RESEARCH_FILTER_DEFINITIONS = RESEARCH_FILTER_DEFINITIONS;
globalThis.isResearchFilterEnabled = isResearchFilterEnabled;
globalThis.setResearchFilterEnabled = setResearchFilterEnabled;
globalThis.resetResearchFilterState = resetResearchFilterState;
globalThis.getResearchFilterState = getResearchFilterState;

let isGalaxySettingsEnabled = false;

let galaxyScalingMode = 'manual'; // 'manual' | 'simple' | 'radial'

// True once the user has manually edited galaxy-ghz-fraction. While true, mode
// switches / re-enables must not silently overwrite their value.
let galaxyGhzFractionTouched = false;

let galaxyName = 'Milky Way (MW)';

let galaxySettingsBaseline = null;

// The optional rocky/HZ overlay is separate from the scenario preset.
// null  -> no occurrence overlay (scenario astronomy values are used)
// 'pre' -> Conservative Kepler-era rocky/HZ occurrence overlay
// 'post'-> Updated Kepler/Gaia rocky/HZ occurrence overlay
let astronomyOverrideMode = null;

// Neutral "no overlay" descriptor so UI/console/export callers can stay branch-light.
const SCENARIO_ASTRONOMY_NEUTRAL = Object.freeze({
  key: null,
  label: 'Scenario astronomy values',
  shortLabel: 'Scenario astronomy values',
  model_type: 'scenario_factorized',
  scope: 'astronomy_only',
  occurrence_mode: 'factorized',
  note: 'Scenario astronomy values active. No occurrence overlay applied.'
});

// The pre/post overlays change only the two factor values, never the equation.
function getActiveOccurrenceMode() {
  return 'factorized';
}

// All computations use the same product, including for inputs with legacy metadata.
function resolveOccurrenceTerm(inp) {
  return (Number(inp.N_p_star) || 0) * (Number(inp.f_composition) || 0) * (Number(inp.f_orbit) || 0);
}

let fermiMode = 'mc';
// An imported DT preference must survive the empty-state render while the
// distance calculation is pending. Never restore calculated results themselves.
let pendingFermiMode = null;

let fermiContexts = { mc: null, dt: null };

let currentScale = 'log';

let activePreset = '';

let scenarioState = 'custom';
// Optional, uncalibrated dependence scenario for the lunar-stabilizer and favorable-tilt
// fractions. Null preserves the original independent product exactly.
let moonTiltDependencePercent = null;

function getMoonTiltDependencePercent() {
  return moonTiltDependencePercent;
}

function setMoonTiltDependencePercent(value) {
  if (value === null || value === '') {
    moonTiltDependencePercent = null;
    return null;
  }
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError('Moon-tilt dependence scenario must be a number from 0 to 100 percent, or blank.');
  }
  moonTiltDependencePercent = value;
  return value;
}

// The two entered fractions are treated as marginal model probabilities only for this
// optional pairwise scenario. Independence gives a*b; maximal positive dependence gives
// min(a,b). Their convex mixture is a valid joint probability for every a,b in [0,1].
// The percentage is an assumed dependence weight, not a measured overlap fraction.
function getMoonTiltJointDetails(a, b, percent = moonTiltDependencePercent) {
  if (typeof a !== 'number' || typeof b !== 'number' || !Number.isFinite(a) || !Number.isFinite(b) ||
      a < 0 || a > 1 || b < 0 || b > 1) return null;
  const validPercent = percent === null ||
    (typeof percent === 'number' && Number.isFinite(percent) && percent >= 0 && percent <= 100);
  if (!validPercent) return null;
  const alpha = percent === null ? 0 : percent / 100;
  const independentJoint = a * b;
  const maximalPositiveJoint = Math.min(a, b);
  const selectedJoint = independentJoint + alpha * (maximalPositiveJoint - independentJoint);
  return {
    status: percent === null ? 'default_independent_product' : 'user_dependence_scenario',
    method: 'joint = (1 - alpha) * f_moon * f_tilt + alpha * min(f_moon, f_tilt)',
    calibration: 'uncalibrated_user_assumption',
    enteredPercent: percent,
    alpha,
    moonMarginal: a,
    tiltMarginal: b,
    independentJoint,
    maximalPositiveJoint,
    selectedJoint,
    conditionalMoonGivenTilt: b > 0 ? selectedJoint / b : null,
    ratioToIndependent: independentJoint > 0 ? selectedJoint / independentJoint : null,
    affectsCurrentProduct: selectedJoint !== independentJoint
  };
}

function getMoonTiltConditionalMoonFactor(inp) {
  const details = getMoonTiltJointDetails(
    inp.f_lunar_stability, inp.f_tilt, inp._moon_tilt_dependence_percent ?? null
  );
  return details && details.affectsCurrentProduct && details.conditionalMoonGivenTilt !== null
    ? details.conditionalMoonGivenTilt
    : inp.f_lunar_stability;
}

globalThis.getMoonTiltDependencePercent = getMoonTiltDependencePercent;
globalThis.setMoonTiltDependencePercent = setMoonTiltDependencePercent;
globalThis.getMoonTiltJointDetails = getMoonTiltJointDetails;

let modifiedPresetOrigin = '';

let intervalsVisible = false;

let lastResults = [];

let lastMonteCarloRunMetadata = null;

let monteCarloYieldStats = null;
// Used only to check coverage when editing a fixed denominator. These counts
// are in draw order, whereas lastResults is sorted: never zip the two arrays.
let universeSampledGHZ = [];

function refreshFixedUniverseYield(plan) {
  if (!simulationCompleted || !plan.editable) return;
  const invalidDraws = plan.stars
    ? universeSampledGHZ.reduce((n, count) => n + Number(count > plan.stars), 0)
    : lastResults.length;
  if (invalidDraws) {
    monteCarloYieldStats = { denominator: plan, basis: 'unavailable', invalidDraws, n: 0 };
    return;
  }
  const stats = summarizePerStarYields(lastResults.map(value => value / plan.stars));
  monteCarloYieldStats = { ...stats, denominator: plan, invalidDraws: 0 };
}

let convergenceSummary = null;

let simulationEnvelope = null;

let monteCarloBoundsMode = '';

let monteCarloUncertaintyBasisLabel = '';

let monteCarloIntervalComparison = null;

// Resolved Monte Carlo display configuration for the latest applied run.
// Single source of truth for all result/chart/export/history labelling so that
// changing a control never leaves a stale label behind after recalculation.
let lastMonteCarloDisplayConfig = null;

let hasDeterministicCalculation = false;

let inputValidationWarnings = [];

let boundIntervalWarnings = [];

let boundValidationWarnings = [];

// L is the transmission lifetime (years), H the assumed search reach (light-years) and f_tx the
// fraction of candidates that ever produce the assumed kind of signal. H equals the former
// L-based reach in both presets, so their results are unchanged.
const DETECTION_PRESETS = {
  pessimistic: { L: 3000, H: 3000, f_tx: 0.0001 },
  optimistic: { L: 30000, H: 30000, f_tx: 0.01 }
};
const DEFAULT_DETECTION_LIFETIME_YR = 30000;
const DEFAULT_SEARCH_REACH_LY = 30000;

const SENS_LABELS = {
  adv_N_total_stars: 'Radial disk total',
  adv_scale_length: 'Exponential scale length',
  N_GHZ: 'Stars in GHZ',
  f_sun_type: 'Host-star fraction',
  f_sun_age: 'Age-qualified stars',
  N_p_star: 'Planets per star',
  f_composition: 'Rocky composition',
  f_orbit: 'Habitable-zone fraction',
  f_stability: 'Orbital stability',
  f_magnetosphere: 'Magnetosphere retention',
  f_lunar_stability: 'Moon / stabilizer',
  f_size: 'Earth-size window',
  f_rotation: 'Rotation suitability',
  f_tilt: 'Obliquity suitability',
  f_H2O: 'Surface water',
  f_CHNOPS: 'Planetary Bioelement Accessibility',
  f_complex_life: 'Complex-life prior',
  f_x: 'Wildcard factor',
  adv_f_atm_ret: 'Atmospheric retention',
  adv_f_vol_del: 'Volatile delivery',
  adv_f_wat_ret: 'Water retention',
  adv_f_tect: 'Plate tectonics',
  adv_f_radio: 'Radiogenic heating',
  adv_f_clim: 'Climate stability',
  adv_f_xuv: 'Space weather',
  adv_f_uv: 'Prebiotic UV',
  adv_f_binary: 'Binary filter',
  adv_f_rad: 'Radiation survival',
  adv_P_rocky: 'Radius-valley rocky prior',
  _f_atm_ret: 'Atmospheric retention',
  _f_longterm: 'Long-term geodynamics',
  _f_xuv_quiet: 'Space weather',
  _f_uv: 'Prebiotic UV',
  _f_binary: 'Binary filter',
  _f_rad: 'Radiation survival'
};

const galaxyDistances = {
  'Milky Way (MW)': 0,
  'Custom Galaxy X': null
};

const MW_TOTAL_STARS = 200000000000;
const MW_DEFAULT_N_GHZ = 10000000000;
const MW_DEFAULT_GHZ_FRACTION = MW_DEFAULT_N_GHZ / MW_TOTAL_STARS; // 0.05

// Named presets removed / Galaxy X is the single user-defined scaling mode.
// MW values above are kept as internal reference constants only.
const GALAXY_PRESET_MAP = {
  custom: { name: 'Custom Galaxy X', earthDist: 0 }
};
globalThis.GALAXY_PRESET_MAP_GLOBAL = GALAXY_PRESET_MAP;

const PROBABILITY_FIELDS = new Set([
  'f_sun_type',
  'f_sun_age',
  'f_composition',
  'f_orbit',
  'f_stability',
  'f_magnetosphere',
  'f_lunar_stability',
  'f_size',
  'f_rotation',
  'f_tilt',
  'f_H2O',
  'f_CHNOPS',
  'f_complex_life',
  'f_x',
  'adv_f_atm_ret',
  'adv_f_vol_del',
  'adv_f_wat_ret',
  'adv_f_tect',
  'adv_f_radio',
  'adv_f_clim',
  'adv_f_xuv',
  'adv_f_uv',
  'adv_f_binary',
  'adv_f_rad',
  'adv_P_rocky'
]);

const POSITIVE_FIELDS = new Set([
  'N_GHZ',
  'N_p_star',
  'adv_N_total_stars'
]);

// Share this list with app.js and the tests.
globalThis.PROBABILITY_FIELDS_GLOBAL = PROBABILITY_FIELDS;

const BASE_SAMPLE_IDS = [
  'N_GHZ',
  'f_sun_type',
  'f_sun_age',
  'N_p_star',
  'f_composition',
  'f_orbit',
  'f_stability',
  'f_magnetosphere',
  'f_lunar_stability',
  'f_size',
  'f_rotation',
  'f_tilt',
  'f_H2O',
  'f_CHNOPS',
  'f_complex_life',
  'f_x'
];

const ASTRONOMY_PRIOR_FIELD_IDS = Object.freeze([
  'N_GHZ',
  'f_sun_type',
  'f_sun_age',
  'N_p_star',
  'f_composition',
  'f_orbit'
]);

const DEFAULT_PARAMETER_BOUNDS = Object.freeze({
  N_GHZ: Object.freeze({ min: 5000000000, max: 40000000000 }),
  f_sun_type: Object.freeze({ min: 0.07, max: 0.20 }),
  f_sun_age: Object.freeze({ min: 0.60, max: 0.80 }),
  N_p_star: Object.freeze({ min: 1.0, max: 2.5 }),
  f_composition: Object.freeze({ min: 0.15, max: 0.35 }),
  f_orbit: Object.freeze({ min: 0.10, max: 0.21 }),
  f_stability: Object.freeze({ min: 0.30, max: 0.70 }),
  f_magnetosphere: Object.freeze({ min: 0.20, max: 0.70 }),
  f_lunar_stability: Object.freeze({ min: 0.40, max: 0.90 }),
  f_size: Object.freeze({ min: 0.30, max: 0.65 }),
  f_rotation: Object.freeze({ min: 0.15, max: 0.35 }),
  f_tilt: Object.freeze({ min: 0.40, max: 0.85 }),
  f_H2O: Object.freeze({ min: 0.10, max: 0.80 }),
  f_CHNOPS: Object.freeze({ min: 0.05, max: 0.50 }),
  f_complex_life: Object.freeze({ min: 0.000000001, max: 1.0 }),
  f_x: Object.freeze({ min: 0.5, max: 1.0 })
});

const ADV_SAMPLE_IDS = [
  'adv_f_atm_ret',
  'adv_f_vol_del',
  'adv_f_wat_ret',
  'adv_f_tect',
  'adv_f_radio',
  'adv_f_clim',
  'adv_f_xuv',
  'adv_f_uv',
  'adv_f_binary',
  'adv_f_rad',
  'adv_P_rocky'
];

const ADV_SOBOL_CONFIG = {
  adv_f_atm_ret: { module: 'atmRet', key: '_f_atm_ret' },
  adv_f_vol_del: { module: 'volatileSplit', key: 'f_H2O' },
  adv_f_wat_ret: { module: 'volatileSplit', key: 'f_H2O_ret' },
  adv_f_tect: { module: 'longterm', key: '_f_tect' },
  adv_f_radio: { module: 'longterm', key: '_f_radio' },
  adv_f_clim: { module: 'longterm', key: '_f_clim' },
  adv_f_xuv: { module: 'spaceWeather', key: '_f_xuv_quiet' },
  adv_f_uv: { module: 'prebioticUV', key: '_f_uv' },
  adv_f_binary: { module: 'binary', key: '_f_binary' },
  adv_f_rad: { module: 'radiation', key: '_f_rad' },
  adv_P_rocky: { module: 'radiusValley', key: 'f_composition' }
};

function getControlBound(el, attrName, fallback) {
  if (!el) return fallback;
  const raw =
    typeof el.getAttribute === 'function'
      ? el.getAttribute(attrName)
      : el[attrName];
  if (raw === null || raw === undefined || String(raw).trim() === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function formatValidationValue(value) {
  if (value === '') return 'empty';
  if (value === null || value === undefined) return 'missing';
  return String(value);
}

function getValidationLabel(id) {
  return (typeof SENS_LABELS !== 'undefined' && SENS_LABELS[id]) || id;
}

function beginInputValidationPass() {
  inputValidationWarnings = [];
}

function clearInputValidationWarnings() {
  inputValidationWarnings = [];
  clearBoundIntervalWarnings();
}

function getInputValidationWarnings() {
  return inputValidationWarnings.slice();
}

function clearBoundIntervalWarnings() {
  boundIntervalWarnings = [];
  boundValidationWarnings = [];
}

function getBoundIntervalWarnings() {
  return boundIntervalWarnings.slice();
}

function getBoundValidationWarnings() {
  return boundValidationWarnings.slice();
}

function recordBoundIntervalWarning(id, centralValue, min, max) {
  const existingIndex = boundIntervalWarnings.findIndex(w => w.id === id);
  const label = getValidationLabel(id);
  const warning = {
    id,
    label,
    centralValue,
    min,
    max,
    text:
      `${label}: central value ${formatValidationValue(centralValue)} lies outside the configured ` +
      `Monte Carlo interval [${formatValidationValue(min)}, ${formatValidationValue(max)}]. ` +
      'The sampler expands the interval to include the central value.',
    shortText:
      'Central value lies outside the configured Monte Carlo interval; the sampler expands the interval to include the central value.'
  };

  if (existingIndex >= 0) boundIntervalWarnings[existingIndex] = warning;
  else boundIntervalWarnings.push(warning);
}

function recordBoundValidationWarning(id, originalValue, normalizedValue, reason, code = 'MONTE_CARLO_BOUNDS_NORMALIZED') {
  const existingIndex = boundValidationWarnings.findIndex(w => w.id === id && w.reason === reason && w.code === code);
  const label = getValidationLabel(id.replace(/_(min|max)$/, ''));
  const warning = {
    id,
    code,
    label,
    originalValue: formatValidationValue(originalValue),
    normalizedValue,
    reason,
    text:
      `${label}: Monte Carlo bound ${id} was ${formatValidationValue(originalValue)} and ` +
      `was normalized to ${normalizedValue}. ${reason}`,
    shortText: 'Monte Carlo bounds were normalized before sampling.'
  };

  if (existingIndex >= 0) boundValidationWarnings[existingIndex] = warning;
  else boundValidationWarnings.push(warning);
}

function recordInputValidationWarning(id, originalValue, normalizedValue, min, max, code = 'INPUT_NORMALIZED_FOR_CALCULATION') {
  const existingIndex = inputValidationWarnings.findIndex(w => w.id === id);
  const label = getValidationLabel(id);
  const hasMax = Number.isFinite(max);
  const rangeText = hasMax ? `${min} to ${max}` : `${min} or greater`;
  const warning = {
    id,
    code,
    label,
    originalValue: formatValidationValue(originalValue),
    normalizedValue,
    min,
    max: hasMax ? max : null,
    text:
      `${label}: input was outside the allowed range or was not numeric and ` +
      `was normalized to ${normalizedValue}. Allowed range: ${rangeText}.`,
    shortText: 'Input was outside the allowed range and was clamped to the nearest valid value.'
  };

  if (existingIndex >= 0) inputValidationWarnings[existingIndex] = warning;
  else inputValidationWarnings.push(warning);
}

function normalizeNumberInputValue(id, fallback = 0, kind = 'number') {
  const el = byId(id);
  if (!el) {
    return {
      id,
      originalValue: null,
      normalized: fallback,
      changed: false,
      min: kind === 'positive' || kind === 'probability' ? 0 : -Infinity,
      max: kind === 'probability' ? 1 : Infinity
    };
  }

  const originalValue = el.value;
  const trimmed = String(originalValue ?? '').trim();
  let parsed = Number(trimmed);
  let normalized = parsed;
  let changed = false;

  if (trimmed === '' || !Number.isFinite(parsed)) {
    normalized = fallback;
    changed = true;
  }

  let min = getControlBound(el, 'min', kind === 'positive' || kind === 'probability' ? 0 : -Infinity);
  let max = getControlBound(el, 'max', kind === 'probability' ? 1 : Infinity);

  if (kind === 'probability') {
    min = Math.max(0, min);
    max = Math.min(1, max);
  }

  if (kind === 'positive') {
    min = Math.max(0, min);
  }

  if (normalized < min) {
    normalized = min;
    changed = true;
  }

  if (normalized > max) {
    normalized = max;
    changed = true;
  }

  return { id, originalValue, normalized, changed, min, max };
}

function sanitizeNumberInput(id, fallback = 0, kind = 'number') {
  const state = normalizeNumberInputValue(id, fallback, kind);
  if (state.changed) {
    recordInputValidationWarning(id, state.originalValue, state.normalized, state.min, state.max);
  }

  return state.normalized;
}

function sanitizeProbabilityInput(id, fallback = 0) {
  return sanitizeNumberInput(id, fallback, 'probability');
}

function sanitizePositiveInput(id, fallback = 0) {
  return sanitizeNumberInput(id, fallback, 'positive');
}

const SAMPLABLE_PARAM_IDS = [...new Set([...BASE_SAMPLE_IDS, ...ADV_SAMPLE_IDS])];

const SIM_ENGINE_LABELS = {
  standard: 'Standard Monte Carlo',
  lhs: 'Latin Hypercube'
};

const SIM_CORRELATION_LABELS = {
  heuristic: 'Heuristic correlation scaffold',
  independent: 'Independent factors'
};

const MONTE_CARLO_BOUNDS_LABELS = {
  presetLocal: 'Baseline-local uncertainty',
  modifiedPresetLocal: 'Research-local uncertainty / Uses visible bounds for changed fields and baseline-local uncertainty for unchanged fields',
  customInput: 'Custom input uncertainty / Uses visible input bounds',
  globalEnvelope: 'Global exploratory envelope / Not local baseline uncertainty'
};

const PRESET_PUBLIC_LABELS = {
  pessimist: 'Pessimist / Rare Earth',
  consensus: 'Consensus',
  optimist: 'High-End / Optimist',
  kepler: 'Kepler/Gaia'
};

const MONTE_CARLO_BASIS_MODES = {
  presetLocal: 'presetLocal',
  modifiedPresetLocal: 'modifiedPresetLocal',
  customInput: 'customInput',
  globalEnvelope: 'globalEnvelope'
};

const PRESET_LOCAL_WIDTH_PROFILES = {
  narrow: Object.freeze({
    positiveLogHalfWidth: Math.log(1.35),
    probabilityLogitHalfWidth: Math.log(1.35)
  }),
  medium: Object.freeze({
    positiveLogHalfWidth: Math.log(2),
    probabilityLogitHalfWidth: Math.log(2)
  }),
  broad: Object.freeze({
    positiveLogHalfWidth: Math.log(3),
    probabilityLogitHalfWidth: Math.log(3)
  }),
  ultraBroad: Object.freeze({
    positiveLogHalfWidth: Math.log(10),
    probabilityLogitHalfWidth: Math.log(10)
  })
};

const PRESET_LOCAL_PARAM_WIDTHS = Object.freeze({
  // N_GHZ carries most of the scale uncertainty in clean presets; planet multiplicity is narrower.
  N_GHZ: 'broad',
  N_p_star: 'narrow',
  f_sun_type: 'medium',
  f_sun_age: 'narrow',
  f_composition: 'medium',
  f_orbit: 'medium',
  f_stability: 'medium',
  f_magnetosphere: 'medium',
  f_lunar_stability: 'medium',
  f_size: 'medium',
  f_rotation: 'medium',
  f_tilt: 'medium',
  f_H2O: 'medium',
  f_CHNOPS: 'medium',
  f_complex_life: 'broad',
  f_x: 'broad',
  adv_f_atm_ret: 'medium',
  adv_f_vol_del: 'medium',
  adv_f_wat_ret: 'medium',
  adv_f_tect: 'medium',
  adv_f_radio: 'medium',
  adv_f_clim: 'medium',
  adv_f_xuv: 'medium',
  adv_f_uv: 'medium',
  adv_f_binary: 'medium',
  adv_f_rad: 'medium',
  adv_P_rocky: 'medium'
});

const SOBOL_BASE_SAMPLE_COUNT = 1000;

const SOBOL_DEFAULT_SEED = 20260613;

const PRESET_LOCAL_UNCERTAINTY_BASIS =
  'Baseline-local transformed-space bands centered on the starting reference values; not observational confidence intervals.';

const MODIFIED_PRESET_LOCAL_BASIS =
  'Research-local uncertainty: changed fields use their visible min/max bounds, while unchanged fields keep baseline-local uncertainty. Not an observational confidence interval.';

const GLOBAL_ENVELOPE_BASIS =
  'Global exploratory envelope using visible registry/user min/max bounds; not baseline-local uncertainty.';

const CUSTOM_INPUT_BASIS =
  'Custom input uncertainty using the visible central values and visible min/max bounds.';

const ADV = {
  enabled: false,
  modules: {
    hostChannels: { enabled: false, label: 'G/K/M Host Star Channels' },
    atmRet: { enabled: false, label: 'Atmospheric Retention' },
    volatileSplit: { enabled: false, label: 'Volatile Delivery + Water Retention' },
    longterm: { enabled: false, label: 'Long-term Geodynamics' },
    spinObliquity: { enabled: false, label: 'Spin~Obliquity~Tide' },
    radiusValley: { enabled: false, label: 'Radius-Valley Rocky Prior' },
    radialGHZ: { enabled: false, label: 'Radial GHZ Integrator' },
    spaceWeather: { enabled: false, label: 'Space Weather' },
    prebioticUV: { enabled: false, label: 'Prebiotic UV' },
    binary: { enabled: false, label: 'Binary Star Filter' },
    radiation: { enabled: false, label: 'Radiation Survival' },
    ard: { enabled: false, label: 'ARD' },
    sensitivity: { enabled: false, label: 'Sensitivity' },
    temporal: { enabled: false, label: 'Temporal Habitability' }
  }
};

const RESULT_SEMANTIC_STAGES = Object.freeze({
  dimensionless: Object.freeze({
    key: 'dimensionless-yield',
    headline: 'Estimated dimensionless model yield',
    nounPlural: 'dimensionless model yield',
    objectPlural: 'model outputs',
    shortDescription: 'No active Galactic Habitable Zone star-count term is included, so this is a multiplicative yield/rate rather than a galaxy-count result.',
    galaxyScoped: false,
    exoEarthStage: false
  }),
  ghzStars: Object.freeze({
    key: 'ghz-stars',
    headline: 'Estimated number of selected GHZ stars',
    nounPlural: 'selected Galactic Habitable Zone stars',
    objectPlural: 'selected Galactic Habitable Zone stars',
    shortDescription: 'Stars selected by the active Galactic Habitable Zone scale before any planetary occurrence filter is applied.',
    galaxyScoped: true,
    exoEarthStage: false
  }),
  hostStars: Object.freeze({
    key: 'eligible-host-stars',
    headline: 'Estimated number of eligible host stars',
    nounPlural: 'eligible host stars',
    objectPlural: 'eligible host stars',
    shortDescription: 'Stars in the Galactic Habitable Zone that satisfy the currently selected host-star and stellar-age filters.',
    galaxyScoped: true,
    exoEarthStage: false
  }),
  exoplanets: Object.freeze({
    key: 'probable-exoplanets',
    headline: 'Estimated number of probable exoplanets',
    nounPlural: 'probable exoplanets',
    objectPlural: 'probable exoplanets',
    shortDescription: 'Planets implied by the currently selected stellar and planets-per-star filters.',
    galaxyScoped: true,
    exoEarthStage: false
  }),
  rockyExoplanets: Object.freeze({
    key: 'probable-rocky-exoplanets',
    headline: 'Estimated number of probable rocky exoplanets',
    nounPlural: 'probable rocky exoplanets',
    objectPlural: 'probable rocky exoplanets',
    shortDescription: 'Rocky planets implied by the currently selected occurrence and composition filters.',
    galaxyScoped: true,
    exoEarthStage: false
  }),
  exoEarthCandidates: Object.freeze({
    key: 'probable-exo-earth-candidates',
    headline: 'Estimated number of probable Exo-Earth candidates',
    nounPlural: 'probable Exo-Earth candidates',
    objectPlural: 'probable Exo-Earth candidates',
    shortDescription: 'Rocky planets in the habitable zone that satisfy the currently selected model conditions.',
    galaxyScoped: true,
    exoEarthStage: true
  }),
  physicallySuitable: Object.freeze({
    key: 'physically-suitable-exo-earth-candidates',
    headline: 'Estimated number of probable physically suitable Exo-Earth candidates',
    nounPlural: 'probable physically suitable Exo-Earth candidates',
    objectPlural: 'probable physically suitable Exo-Earth candidates',
    shortDescription: 'Probable Exo-Earth candidates that also satisfy the currently selected physical and geophysical filters.',
    galaxyScoped: true,
    exoEarthStage: true
  }),
  complexLife: Object.freeze({
    key: 'probable-complex-life-exo-earth-worlds',
    headline: 'Estimated number of Exo-Earth worlds with probable complex life',
    nounPlural: 'Exo-Earth worlds with probable complex life',
    objectPlural: 'Exo-Earth worlds with probable complex life',
    shortDescription: 'Exo-Earth worlds after applying the currently selected complex-life prior.',
    galaxyScoped: true,
    exoEarthStage: true
  }),
  wildcardFiltered: Object.freeze({
    key: 'wildcard-filtered-exo-earth-model-outputs',
    headline: 'Estimated number of wildcard-filtered Exo-Earth model outputs',
    nounPlural: 'wildcard-filtered Exo-Earth model outputs',
    objectPlural: 'wildcard-filtered Exo-Earth model outputs',
    shortDescription: 'Exo-Earth-stage outputs after applying the user-defined wildcard factor. The wildcard is not treated as a confirmed technology or life-detection factor.',
    galaxyScoped: true,
    exoEarthStage: true
  }),
  detectableCivilizations: Object.freeze({
    key: 'probably-detectable-exo-earth-civilizations',
    headline: 'Expected sources with a signal arriving now inside H',
    nounPlural: 'modelled transmitter candidates within assumed reach and timing',
    objectPlural: 'modelled transmitter candidates within assumed reach and timing',
    shortDescription: 'Expected transmitter candidates after applying the user-selected transmitter fraction, assumed reach, and temporal-overlap factor. This is not an observed detection count.',
    galaxyScoped: false,
    exoEarthStage: true
  })
});

function isAdvancedResearchModuleEnabled(moduleKey) {
  return !!(ADV && ADV.enabled && ADV.modules && ADV.modules[moduleKey] && ADV.modules[moduleKey].enabled);
}

function _cloneResultSemantics(stage, overrides = {}) {
  return { ...stage, ...overrides };
}

function _makePerStarSemantics(stage) {
  return _cloneResultSemantics(stage, {
    key: stage.key + '-per-star-yield',
    headline: 'Estimated per-star model yield',
    nounPlural: stage.nounPlural + ' per selected star',
    objectPlural: stage.objectPlural + ' per selected star',
    shortDescription:
      'The Galactic Habitable Zone star-count term is not active, so the output is a per-star yield/rate using the currently selected downstream filters.',
    galaxyScoped: false
  });
}

// Use the same live decisions for the interpretation and both export formats.
// The cited survey domain is a comparison, never a hidden model selection.
function getPopulationScope() {
  const active = isResearchFilterEnabled;
  const moduleOn = isAdvancedResearchModuleEnabled;
  const absolute = active('N_GHZ') || moduleOn('radialGHZ');
  const profile = absolute ? getActiveGalacticDensityProfile() : null;
  const scope = {
    population: !absolute ? 'Per-star model; no absolute stellar census.' :
      profile ? profile.label + ': a tracer profile transferred to a model population, not a census. Catalogue totals are not annulus counts; profile-shape uncertainty is not sampled.' :
      getNGHZSource() === 'radial_ghz_integrator' ? 'Exponential disk normalized over 0-30 kpc, with separate habitability weights.' :
      getNGHZSource() === 'simple_galaxy_scaling' ? 'Galaxy total times the assumed GHZ fraction.' :
      'The selected GHZ population is an input estimate, not a direct count.',
    hosts: moduleOn('hostChannels') ? 'Weighted G/K/M channels replace the single host fraction.' :
      active('f_sun_type') ? 'G-type proxy; a local spectral mix need not represent the disk.' :
      'No spectral-type selection.',
    age: active('f_sun_age') ? 'The older-than-Sun reference is conditional on its original GHZ. Do not apply an age cut twice.' : 'No additional age cut.'
  };
  if (active('N_p_star')) {
    scope.occurrence = 'Planets per host. The Cassan comparison covers 0.5-10 au and 5 Earth masses to 10 Jupiter masses. The model does not enforce those limits or match survey populations.';
  }
  if (active('N_p_star') || active('f_composition') || active('f_size') || active('f_orbit') || moduleOn('radiusValley')) {
    scope.size = moduleOn('radiusValley') ? 'The radius-valley prior replaces both rocky composition and size.' :
      active('f_size') ? 'Size is an assumed fraction, not an explicit radius cut.' : 'No separate radius cut.';
    scope.hz = active('f_orbit') ? 'Habitable zone (HZ): an assumed conditional fraction, not a climate calculation or a common flux cut across surveys.' : 'No HZ selection.';
    scope.conditioning = 'Each fraction must refer to the population remaining after previous selections. Unmatched samples or overlapping cuts make the product a scenario, not a jointly calibrated rate.';
  }
  if (active('f_CHNOPS')) {
    scope.bioelements = 'Planetary Bioelement Accessibility assumes an additional fraction with chemically accessible CHNOPS for Earth-like biochemistry. It is not a measured rate or a second test of stellar metallicity or rocky planet formation.';
  }
  if (active('f_complex_life')) scope.life = 'Complex life is a speculative conditional fraction, not a measured frequency.';
  if (absolute && !getCurrentResultSemantics().incompleteModel) {
    scope.chance = 'Input uncertainty changes the expected count μ. For Poisson counts, average 1 − exp(−μ) across draws, not μ before applying the formula.';
    if (getDetectionApplicability().applicable) scope.signals = 'Signal arrival assumes a transmitter fraction, lifetime, reach and central geometry. It is not a forecast for a telescope.';
  }
  return scope;
}

function getCurrentResultSemantics(options = {}) {
  if (options && options.detectable === true) {
    return _cloneResultSemantics(RESULT_SEMANTIC_STAGES.detectableCivilizations);
  }

  const active = id => isResearchFilterEnabled(id);
  const hasStellarScale = active('N_GHZ') || isAdvancedResearchModuleEnabled('radialGHZ');
  const hasHostStarFilter =
    active('f_sun_type') ||
    active('f_sun_age') ||
    isAdvancedResearchModuleEnabled('hostChannels');
  const hasPlanetOccurrence = active('N_p_star');
  const jointRockySize = isAdvancedResearchModuleEnabled('radiusValley');
  const hasRockyFilter = active('f_composition') || jointRockySize;
  // Size is an occurrence term. A joint prior replaces it, so its underlying
  // checkbox must not promote the population (or create a missing prerequisite).
  const separateSize = active('f_size') && !jointRockySize;
  const hasHabitableZoneFilter = active('f_orbit');
  const hasExoEarthBasis = hasPlanetOccurrence && hasRockyFilter && hasHabitableZoneFilter;
  const hasPhysicalFilter = (
      active('f_stability') ||
      active('f_magnetosphere') ||
      active('f_lunar_stability') ||
      active('f_rotation') ||
      active('f_tilt') ||
      isAdvancedResearchModuleEnabled('atmRet') ||
      isAdvancedResearchModuleEnabled('longterm') ||
      isAdvancedResearchModuleEnabled('spinObliquity') ||
      isAdvancedResearchModuleEnabled('spaceWeather') ||
      isAdvancedResearchModuleEnabled('binary') ||
      isAdvancedResearchModuleEnabled('radiation')
    );
  const hasGeochemicalFilter = (
      active('f_H2O') ||
      active('f_CHNOPS') ||
      isAdvancedResearchModuleEnabled('prebioticUV')
    );

  if (!hasStellarScale && !hasHostStarFilter && !hasPlanetOccurrence && !hasRockyFilter &&
      !hasHabitableZoneFilter && !separateSize && !hasPhysicalFilter && !hasGeochemicalFilter &&
      !active('f_complex_life') && !active('f_x')) {
    return {
      ...RESULT_SEMANTIC_STAGES.dimensionless, key: 'empty-model', galaxyScoped: false,
      incompleteModel: true, missingFilters: [], headline: 'No active equation',
      shortDescription: 'Select at least one equation term. Diagnostic modules alone define neither an absolute population nor a per-star yield.'
    };
  }

  // Diagnostics never promote a population. Conditional fractions are still
  // calculable on their own, but cannot define a count without their denominator.
  const requiresHz = separateSize || hasPhysicalFilter || hasGeochemicalFilter || active('f_complex_life');
  const missingFilters = [];
  if (!hasPlanetOccurrence && (hasRockyFilter || hasHabitableZoneFilter || requiresHz)) missingFilters.push('N_p_star');
  if (!hasRockyFilter && (hasHabitableZoneFilter || requiresHz)) missingFilters.push('f_composition');
  if (!hasHabitableZoneFilter && requiresHz) missingFilters.push('f_orbit');
  if (missingFilters.length) {
    const names = { N_p_star: 'Planets per star', f_composition: 'Rocky planets', f_orbit: 'Habitable zone' };
    const unit = hasStellarScale ? 'exploratory model outputs' : 'exploratory model outputs per star';
    return {
      key: 'exploratory-model-output' + (hasStellarScale ? '' : '-per-star-yield'),
      headline: 'Exploratory product - incomplete population model',
      nounPlural: unit, objectPlural: unit, galaxyScoped: false, exoEarthStage: false,
      incompleteModel: true, missingFilters,
      shortDescription: 'This product does not identify a population. Missing: ' +
        missingFilters.map(id => names[id]).join(', ') + '.'
    };
  }

  let stage;
  if (hasExoEarthBasis && active('f_x')) stage = RESULT_SEMANTIC_STAGES.wildcardFiltered;
  else if (hasExoEarthBasis && active('f_complex_life')) stage = RESULT_SEMANTIC_STAGES.complexLife;
  else if (hasGeochemicalFilter) {
    // Name the actual conditions, not every possible geochemical prerequisite.
    const gates = [];
    if (hasPhysicalFilter) gates.push('physical');
    if (active('f_H2O')) gates.push('surface-water');
    if (active('f_CHNOPS')) gates.push('bioelement-accessibility');
    if (isAdvancedResearchModuleEnabled('prebioticUV')) gates.push('prebiotic UV');
    const list = gates.length === 1 ? gates[0] : gates.slice(0, -1).join(', ') + ' and ' + gates.at(-1);
    const noun = 'rocky HZ candidates passing the selected ' + list + (gates.length === 1 ? ' filter' : ' filters');
    stage = _cloneResultSemantics(RESULT_SEMANTIC_STAGES.exoEarthCandidates, {
      key: gates.join('-').replace('prebiotic UV', 'prebiotic-uv') + '-exo-earth-candidates',
      headline: 'Estimated number of ' + noun, nounPlural: noun, objectPlural: noun,
      shortDescription: 'Only the selected conditions are modelled. They do not establish overall geochemical suitability.'
    });
  }
  else if (hasPhysicalFilter) stage = RESULT_SEMANTIC_STAGES.physicallySuitable;
  else if (hasExoEarthBasis) stage = RESULT_SEMANTIC_STAGES.exoEarthCandidates;
  else if (hasPlanetOccurrence && hasRockyFilter) stage = RESULT_SEMANTIC_STAGES.rockyExoplanets;
  else if (hasPlanetOccurrence) stage = RESULT_SEMANTIC_STAGES.exoplanets;
  else if (hasStellarScale && hasHostStarFilter) stage = RESULT_SEMANTIC_STAGES.hostStars;
  else if (hasStellarScale) stage = RESULT_SEMANTIC_STAGES.ghzStars;
  else stage = RESULT_SEMANTIC_STAGES.dimensionless;

  if (active('f_x') && !hasExoEarthBasis) {
    const qualifier = ' after user-defined filtering';
    stage = _cloneResultSemantics(stage, {
      key: 'wildcard-filtered-' + stage.key, headline: stage.headline + qualifier,
      nounPlural: stage.nounPlural + qualifier, objectPlural: stage.objectPlural + qualifier,
      shortDescription: stage.shortDescription + ' The wildcard is an additional user-defined assumption.'
    });
  }
  return hasStellarScale ? _cloneResultSemantics(stage) : _makePerStarSemantics(stage);
}

function formatSemanticResultValue(value, semantics = getCurrentResultSemantics()) {
  const suffix = semantics.galaxyScoped ? ` in ${galaxyName}` : '';
  return `${fmtN(value)} ${semantics.nounPlural}${suffix}`;
}

function renderSemanticResultLine(prefixLabel, value, options = {}) {
  const semantics = options.semantics || getCurrentResultSemantics(options);
  const trailingNote = options.trailingNote ? ` ${options.trailingNote}` : '';
  return (
    `<span class="result-label">${prefixLabel} / ${semantics.headline}</span> ` +
    `<span class="bold-number">${fmtN(value)}</span> ${semantics.nounPlural}` +
    `${semantics.galaxyScoped ? ` in ${galaxyName}` : ''}${trailingNote}` +
    `<br><span class="result-description">${semantics.shortDescription}</span>`
  );
}

globalThis.RESULT_SEMANTIC_STAGES = RESULT_SEMANTIC_STAGES;
globalThis.getCurrentResultSemantics = getCurrentResultSemantics;

// A count can be a Poisson mean without a spatial model. In particular,
// failing to fit a comparison annulus does not invalidate a simple count.
function getPopulationApplicability() {
  const stage = getCurrentResultSemantics();
  if (stage.incompleteModel) return {
    applicable: false, resultStage: stage.key, incompleteModel: true,
    reason: 'No Galactic distance or existence probability for an incomplete model. ' + stage.shortDescription
  };
  const applicable = stage.galaxyScoped === true && !/-per-star-yield$/.test(stage.key);
  return {
    applicable,
    resultStage: stage.key,
    reason: applicable ? '' :
      'No Galactic nearest-neighbour distance or existence probability is computed: the active result is a per-star model yield, not an absolute population count. Enable a star-count term or a replacement module that supplies it to define the population normalization.'
  };
}
function getDistanceApplicability() {
  const population = getPopulationApplicability();
  if (!population.applicable || typeof document === 'undefined') return population;
  const invalidGeometry = getGalacticDensityConfigurationError() || getGalaxyXDiskError(readRadialBounds().outerKpc) ||
    (getDistanceModelSelection().model3dDisk && getGalaxyXThicknessError());
  return invalidGeometry ? { ...population, applicable: false, invalidGeometry: true, reason: invalidGeometry } : population;
}
globalThis.getDistanceApplicability = getDistanceApplicability;
globalThis.formatSemanticResultValue = formatSemanticResultValue;
globalThis.renderSemanticResultLine = renderSemanticResultLine;

const PRESETS = {
  pessimist: {
    label: 'Pessimist / Rare Earth Stress Test',
    source: 'Rare Earth / Hart 1975 / Hanson 1998',
    description:
      'An illustrative restrictive stress-test: Hart motivates the Fermi-absence tension, Rare Earth motivates strong biological/geophysical filters, and Hanson motivates the Great Filter framing. The numeric chain is not a Hart point-estimate table.',
    N_GHZ: 5000000000,
    f_sun_type: 0.07,
    f_sun_age: 0.60,
    N_p_star: 1.0,
    f_composition: 0.15,
    f_orbit: 0.10,
    f_stability: 0.30,
    f_magnetosphere: 0.20,
    f_lunar_stability: 0.40,
    f_size: 0.30,
    f_rotation: 0.15,
    f_tilt: 0.40,
    f_H2O: 0.10,
    f_CHNOPS: 0.05,
    enableCHNOPS: false,
    f_complex_life: 0.000001,
    f_x: 1,
    enableComplex: true,
    enableX: false
  },
  consensus: {
    label: 'Consensus / Lineweaver',
    source: 'Lineweaver 2004',
    description:
      'Lineweaver anchors the Galactic Habitable Zone and age terms; N_GHZ is a balanced conservative GHZ star-count prior, not directly quoted by Lineweaver.',
    N_GHZ: 10000000000,
    f_sun_type: 0.08,
    f_sun_age: 0.75,
    N_p_star: 1.5,
    f_composition: 0.20,
    f_orbit: 0.18,
    f_stability: 0.50,
    f_magnetosphere: 0.50,
    f_lunar_stability: 0.70,
    f_size: 0.50,
    f_rotation: 0.27,
    f_tilt: 0.60,
    f_H2O: 0.30,
    f_CHNOPS: 0.10,
    enableCHNOPS: false,
    f_complex_life: 0.01,
    f_x: 1,
    enableComplex: false,
    enableX: false
  },
  optimist: {
    label: 'High-End / Literature Bounds',
    source: 'Illustrative upper-range stress test',
    description:
      'High-end values drawn from the upper side of the displayed literature-informed ranges. N_GHZ is an upper Lineweaver-style GHZ prior, not a direct star-count reported by Lineweaver.',
    N_GHZ: 40000000000,
    f_sun_type: 0.20,
    f_sun_age: 0.75,
    N_p_star: 2.0,
    f_composition: 0.35,
    f_orbit: 0.21,
    f_stability: 0.70,
    f_magnetosphere: 0.70,
    f_lunar_stability: 0.90,
    f_size: 0.65,
    f_rotation: 0.35,
    f_tilt: 0.85,
    f_H2O: 0.80,
    f_CHNOPS: 0.50,
    enableCHNOPS: false,
    f_complex_life: 1.0,
    f_x: 1,
    enableComplex: true,
    enableX: false
  },
  kepler: {
    label: 'Kepler/Gaia',
    source: 'Bryson et al. 2021',
    description:
      'Updates the observational rocky/HZ priors using Kepler DR25 plus Gaia-era occurrence-rate constraints. Bryson reports eta-Earth as a combined occurrence metric, so this split into factors is a model approximation; N_GHZ remains the balanced Lineweaver-informed GHZ prior. Model-versus-literature consistency check, not a validation: the preset product N_p × f_rocky × f_HZ × f_size gives about 0.046 planets per star, below the Bryson et al. (2021) conservative HZ estimates of 0.37-0.60 for 0.5-1.5 R⊕ planets and 4800-6300 K stars. These endpoints reflect two completeness extrapolations, not a confidence interval. The selected hosts, radii and HZ boundaries need not match. The calculator uses the individually selected factors, rather than substituting the combined η⊕ estimate.',
    N_GHZ: 10000000000,
    f_sun_type: 0.08,
    f_sun_age: 0.75,
    N_p_star: 1.6,
    f_composition: 0.25,
    f_orbit: 0.21,
    f_stability: 0.50,
    f_magnetosphere: 0.50,
    f_lunar_stability: 0.70,
    f_size: 0.55,
    f_rotation: 0.27,
    f_tilt: 0.60,
    f_H2O: 0.30,
    f_CHNOPS: 0.15,
    enableCHNOPS: false,
    f_complex_life: 0.01,
    f_x: 1,
    enableComplex: false,
    enableX: false
  }
};

function getPresetPublicLabel(key) {
  if (!key) return 'Custom scenario';
  return PRESET_PUBLIC_LABELS[key] || (PRESETS[key] && PRESETS[key].label) || key;
}

function setScenarioPreset(key) {
  activePreset = key;
  scenarioState = 'preset';
  modifiedPresetOrigin = '';
}

function setScenarioCustom() {
  activePreset = 'custom';
  scenarioState = 'custom';
  modifiedPresetOrigin = '';
}

function markScenarioModified() {
  if (scenarioState === 'modified' && modifiedPresetOrigin && PRESETS[modifiedPresetOrigin]) {
    return;
  }

  if (activePreset && activePreset !== 'custom' && PRESETS[activePreset]) {
    modifiedPresetOrigin = activePreset;
    scenarioState = 'modified';
    return;
  }

  setScenarioCustom();
}

function numericControlMatches(id, expected) {
  const el = byId(id);
  if (!el) return true;
  const actual = Number(String(el.value ?? '').trim());
  const target = Number(expected);
  return nearlyEqual(actual, target);
}

function isAdvancedScenarioAtPresetDefault() {
  if (ADV.enabled) return false;
  if (Object.values(ADV.modules).some(module => module.enabled)) return false;
  if (typeof areAdvancedControlsAtDefaults === 'function') {
    return areAdvancedControlsAtDefaults();
  }
  return true;
}

function isVisibleStateEquivalentToPreset(key) {
  const preset = PRESETS[key];
  if (!preset) return false;
  if (getMoonTiltDependencePercent() !== null) return false;
  if (Object.keys(CONDITIONAL_PHYSICS).some(key => getConditionalStatus(key) === 'active')) return false;

  const legacyOptionalIds = new Set(['f_H2O', 'f_CHNOPS', 'f_complex_life', 'f_x']);
  if (RESEARCH_FILTER_DEFINITIONS.some(definition =>
    !legacyOptionalIds.has(definition.id) && !isResearchFilterEnabled(definition.id)
  )) return false;

  for (const id of BASE_SAMPLE_IDS) {
    if (preset[id] !== undefined && !numericControlMatches(id, preset[id])) return false;

    const bounds = getPresetVisibleBounds(preset, id);
    if (bounds) {
      if (!numericControlMatches(id + '_min', bounds.min)) return false;
      if (!numericControlMatches(id + '_max', bounds.max)) return false;
    }
  }

  if (isH2OEnabled !== (preset.enableH2O !== false)) return false;
  if (isCHNOPSEnabled !== (preset.enableCHNOPS === true)) return false;
  if (isComplexLifeEnabled !== !!preset.enableComplex) return false;
  if (isXEnabled !== !!preset.enableX) return false;

  return isAdvancedScenarioAtPresetDefault();
}

// Preset behind the current modified scenario; null means true custom.
function getScenarioOriginPreset() {
  if (scenarioState === 'modified' && modifiedPresetOrigin && PRESETS[modifiedPresetOrigin]) return modifiedPresetOrigin;
  if (scenarioState === 'preset' && activePreset && activePreset !== 'custom' && PRESETS[activePreset]) return activePreset;
  return null;
}

// A preset field counts as edited only while its visible value or bounds differ from the preset.
function isParameterEditedFromPreset(id, presetKey) {
  const preset = PRESETS[presetKey];
  // An advanced input with no preset reference cannot inherit a local band.
  if (!preset || !Object.hasOwn(preset, id) || !numericControlMatches(id, preset[id])) return true;
  const bounds = getPresetVisibleBounds(preset, id);
  if (bounds) {
    if (!numericControlMatches(id + '_min', bounds.min)) return true;
    if (!numericControlMatches(id + '_max', bounds.max)) return true;
  }
  return false;
}

function reconcileScenarioStateWithVisiblePreset() {
  const origin =
    scenarioState === 'modified' && modifiedPresetOrigin && PRESETS[modifiedPresetOrigin]
      ? modifiedPresetOrigin
      : activePreset && activePreset !== 'custom' && PRESETS[activePreset]
        ? activePreset
        : null;

  if (!origin) return false;
  if (!isVisibleStateEquivalentToPreset(origin)) return false;

  setScenarioPreset(origin);
  return true;
}

function getScenarioState() {
  const isModified = scenarioState === 'modified' && modifiedPresetOrigin && PRESETS[modifiedPresetOrigin];
  const isPreset = scenarioState === 'preset' && activePreset && PRESETS[activePreset];

  if (isModified) {
    const originLabel = getPresetPublicLabel(modifiedPresetOrigin);
    return {
      state: 'modified',
      activePreset,
      originPreset: modifiedPresetOrigin,
      originLabel,
      label: `Modified ${originLabel}`,
      isModified: true,
      isPreset: false,
      isCustom: false
    };
  }

  if (isPreset) {
    const label = getPresetPublicLabel(activePreset);
    return {
      state: 'preset',
      activePreset,
      originPreset: activePreset,
      originLabel: label,
      label,
      isModified: false,
      isPreset: true,
      isCustom: false
    };
  }

  return {
    state: 'custom',
    activePreset: 'custom',
    originPreset: '',
    originLabel: '',
    label: 'Custom scenario',
    isModified: false,
    isPreset: false,
    isCustom: true
  };
}

function getScenarioExportLabel() {
  return getScenarioState().label;
}

function getModifiedPresetWarningText() {
  const scenario = getScenarioState();
  if (!scenario.isModified) return '';

  return (
    `You edited a ${scenario.originLabel} value. Monte Carlo now uses research-local uncertainty: ` +
    `changed fields use their visible central values and min/max bounds, while unchanged fields keep ` +
    `baseline-local uncertainty.`
  );
}

function getDefaultParameterBounds(id) {
  const registryParameter =
    typeof SCIENTIFIC_PARAMETER_REGISTRY !== 'undefined' &&
    SCIENTIFIC_PARAMETER_REGISTRY.parameters
      ? SCIENTIFIC_PARAMETER_REGISTRY.parameters[id]
      : null;
  const fallback = DEFAULT_PARAMETER_BOUNDS[id];

  if (!registryParameter && !fallback) return null;

  const min = Number(registryParameter?.min ?? fallback?.min);
  const max = Number(registryParameter?.max ?? fallback?.max);
  if (!Number.isFinite(min) || !Number.isFinite(max)) return null;

  return { min, max };
}

function getPresetVisibleBounds(preset, id) {
  const boundsSpec = preset?.bounds?.[id];
  if (Array.isArray(boundsSpec) && boundsSpec.length >= 2) {
    const min = Number(boundsSpec[0]);
    const max = Number(boundsSpec[1]);
    return Number.isFinite(min) && Number.isFinite(max) ? { min, max } : null;
  }

  if (boundsSpec && typeof boundsSpec === 'object') {
    const min = Number(boundsSpec.min);
    const max = Number(boundsSpec.max);
    return Number.isFinite(min) && Number.isFinite(max) ? { min, max } : null;
  }

  // Use registry bounds unless the preset provides its own. A generic ±0.3 dex
  // band would make the fields disagree with the source notes shown in the UI.
  return getDefaultParameterBounds(id);
}

function resetPresetParameterBounds(preset, ids = BASE_SAMPLE_IDS) {
  ids.forEach(id => {
    const bounds = getPresetVisibleBounds(preset, id);
    if (!bounds) return;

    const minEl = byId(id + '_min');
    const maxEl = byId(id + '_max');
    if (minEl) minEl.value = String(bounds.min);
    if (maxEl) maxEl.value = String(bounds.max);
  });
}

function applyPresetParameterState(preset, ids = BASE_SAMPLE_IDS) {
  resetPresetParameterBounds(preset, ids);

  ids.forEach(id => {
    const el = byId(id);
    if (el && preset && preset[id] !== undefined) {
      el.value = preset[id];
    }
  });
}

const BAYES = {
  pre: {
    key: 'pre',
    label: 'Conservative Kepler-era occurrence overlay',
    shortLabel: 'Conservative Kepler-era',
    model_type: 'rocky_hz_occurrence_overlay_kepler_era',
    scope: 'occurrence_overlay',
    // Occurrence-prior overlay: adjusts ONLY the rocky/HZ occurrence fractions and preserves the
    // scenario's N_GHZ, f_sun_type, f_sun_age, and N_p_star.
    overlay_fields: Object.freeze(['f_composition', 'f_orbit']),
    preserved_fields: Object.freeze(['N_GHZ', 'f_sun_type', 'f_sun_age', 'N_p_star']),
    hz_model: 'Kopparapu et al. 2013 liquid-water habitable-zone boundary framework',
    occurrence_model: 'Conservative pre-Gaia Kepler-era rocky/HZ occurrence fractions',
    fields: Object.freeze({
      f_composition: 0.20,
      f_orbit: 0.18
    }),
    bounds: Object.freeze({
      f_composition: Object.freeze({ min: 0.15, max: 0.35 }),
      f_orbit: Object.freeze({ min: 0.10, max: 0.21 })
    }),
    note: 'Conservative Kepler-era occurrence overlay. It adjusts only the rocky/HZ occurrence fractions (f_rocky and f_HZ) inside the currently selected scenario; it does not replace the scenario GHZ scale, host-star fraction, stellar-age filter, or planets-per-star value. Retained for comparison with older Kepler-era literature.'
  },
  post: {
    key: 'post',
    label: 'Updated Kepler/Gaia occurrence overlay',
    shortLabel: 'Updated Kepler/Gaia posterior proxy',
    model_type: 'rocky_hz_occurrence_overlay_kepler_gaia',
    scope: 'occurrence_overlay',
    overlay_fields: Object.freeze(['f_composition', 'f_orbit']),
    preserved_fields: Object.freeze(['N_GHZ', 'f_sun_type', 'f_sun_age', 'N_p_star']),
    hz_model: 'Kopparapu et al. 2013/2014 habitable-zone boundary framework',
    occurrence_model: 'Factorized Kepler/Gaia scenario using separate rocky and habitable-zone fractions',
    fields: Object.freeze({
      f_composition: 0.25,
      f_orbit: 0.21
    }),
    bounds: Object.freeze({
      f_composition: Object.freeze({ min: 0.15, max: 0.35 }),
      f_orbit: Object.freeze({ min: 0.10, max: 0.21 })
    }),
    note: 'Updated Kepler/Gaia occurrence overlay. It adjusts only the rocky/HZ occurrence fractions (f_rocky and f_HZ) inside the currently selected scenario; it does not replace the scenario GHZ scale, host-star fraction, stellar-age filter, or planets-per-star value. Anchored in Kepler/Gaia occurrence-rate literature; it is not a full posterior for life, intelligence, technology, or civilization lifetime.'
  }
};

function getAstronomyPriorModel(mode = astronomyOverrideMode) {
  return mode === 'pre' || mode === 'post' ? BAYES[mode] : SCENARIO_ASTRONOMY_NEUTRAL;
}

function getAstronomyOccurrenceProxyFromValues(values = null) {
  const source = values || {};
  const nPlanets = Number.isFinite(Number(source.N_p_star))
    ? Number(source.N_p_star)
    : rawNumber('N_p_star', 0);
  const rocky = Number.isFinite(Number(source.f_composition))
    ? Number(source.f_composition)
    : rawNumber('f_composition', 0);
  const hz = Number.isFinite(Number(source.f_orbit))
    ? Number(source.f_orbit)
    : rawNumber('f_orbit', 0);
  return nPlanets * rocky * hz;
}

function getAstronomyHostWeightedProxyFromValues(values = null) {
  const source = values || {};
  const host = Number.isFinite(Number(source.f_sun_type))
    ? Number(source.f_sun_type)
    : rawNumber('f_sun_type', 0);
  const age = Number.isFinite(Number(source.f_sun_age))
    ? Number(source.f_sun_age)
    : rawNumber('f_sun_age', 0);
  return host * age * getAstronomyOccurrenceProxyFromValues(source);
}

function setNumericControlValue(id, value) {
  const el = byId(id);
  if (!el || !Number.isFinite(Number(value))) return;
  el.value = String(value);
}

function setNumericControlBounds(id, bounds) {
  if (!bounds) return;
  const minEl = byId(id + '_min');
  const maxEl = byId(id + '_max');
  if (minEl && Number.isFinite(Number(bounds.min))) minEl.value = String(bounds.min);
  if (maxEl && Number.isFinite(Number(bounds.max))) maxEl.value = String(bounds.max);
}

function applyAstronomyPriorModel(mode) {
  const model = getAstronomyPriorModel(mode);
  if (!model || !model.fields) return;
  // Occurrence-prior overlays (pre/post) touch ONLY their overlay_fields; the scenario's
  // N_GHZ, f_sun_type, f_sun_age, and N_p_star values and bounds are preserved untouched.
  const overlayOnly = Array.isArray(model.overlay_fields) ? model.overlay_fields : null;
  ASTRONOMY_PRIOR_FIELD_IDS.forEach(id => {
    if (overlayOnly && overlayOnly.indexOf(id) === -1) return;
    if (Object.prototype.hasOwnProperty.call(model.fields, id)) {
      setNumericControlValue(id, model.fields[id]);
    }
    setNumericControlBounds(id, model.bounds && model.bounds[id]);
  });
}

const ASTRONOMY_EXPORT_CAVEAT =
  'η⊕ is an astronomy-side occurrence estimate only. It does not estimate abiogenesis, complex life, intelligence, detectability, or civilization lifetime. Biological and civilization terms remain scenario or user assumptions.';

// Match the equation, including replacement modules. A partial product can
// be active without being an estimate of rocky HZ occurrence per star.
function getActiveOccurrenceSummary(full) {
  const equation = getActiveEquationTerms(full);
  const replacement = getTermSources(full).f_composition?.by === 'radiusValley';
  const symbols = { N_p_star: 'N_p_star', f_composition: 'f_rocky', f_orbit: 'f_HZ', adv_P_rocky: 'adv_P_rocky' };
  const terms = equation.filter(term => Object.hasOwn(symbols, term.key));
  const ids = terms.map(term => replacement && term.key === 'f_composition' ? 'adv_P_rocky' : term.key);
  const occurrence = terms.length === 3 ? resolveOccurrenceTerm(full) : null;
  const hostAndAge = ['f_sun_type', 'f_sun_age'].every(id => equation.some(t => t.key === id));
  return {
    active_occurrence_terms: ids,
    occurrence_term_used: ids.length ? ids.join(' × ') : null,
    active_occurrence_term: ids.length ? ids.map(id => symbols[id]).join(' * ') : null,
    eta_earth_factorized_proxy: occurrence,
    host_age_weighted_proxy: hostAndAge && occurrence !== null ? getAstronomyHostWeightedProxyFromValues(full) : null
  };
}

function getAstronomyPriorExportSnapshot(mode = astronomyOverrideMode) {
  const fields = {};
  const bounds = {};

  ASTRONOMY_PRIOR_FIELD_IDS.forEach(id => {
    fields[id] = rawNumber(id, null);
    bounds[id] = {
      min: rawNumber(id + '_min', null),
      max: rawNumber(id + '_max', null)
    };
  });

  // No external override: report the scenario astronomy values truthfully (never "post").
  const model = getAstronomyPriorModel(mode);
  const factorizedOccurrenceProxy = [fields.N_p_star, fields.f_composition, fields.f_orbit].every(Number.isFinite)
    ? getAstronomyOccurrenceProxyFromValues(fields) : null;
  const full = applyAdvancedModules(resolveInputsForCalculation());
  const snapshot = {
    astronomy_override_mode: model.key,
    occurrence_overlay_mode: model.key,
    mode: model.key,
    source_label: model.label,
    label: model.label,
    astronomy_model_type: model.key ? 'rocky_hz_occurrence_overlay' : model.model_type,
    model_type: model.model_type,
    occurrence_mode: getActiveOccurrenceMode(),
    ...getActiveOccurrenceSummary(full),
    scope: model.scope,
    caveat: ASTRONOMY_EXPORT_CAVEAT,
    configured_base_occurrence_proxy: factorizedOccurrenceProxy,
    fields,
    bounds
  };

  if (model.key) {
    snapshot.hz_model = model.hz_model;
    snapshot.occurrence_model = model.occurrence_model;
    snapshot.occurrence_overlay_fields = model.overlay_fields.slice();
    snapshot.scenario_fields_preserved = model.preserved_fields.slice();
  }

  if (ADV.enabled && ADV.modules.radiusValley.enabled) {
    const rockyPrior = clamp01(rawNumber('adv_P_rocky', fields.f_composition));
    snapshot.advanced_occurrence_replacement = {
      module: 'radiusValley',
      replaced_field: 'f_composition',
      replacement_source: 'adv_P_rocky',
      replacement_value: rockyPrior,
      occurrence_term_pre_advanced: resolveOccurrenceTerm(getInputs()),
      occurrence_term_final_used: resolveOccurrenceTerm(full)
    };
  }

  return snapshot;
}


const simbad = ident =>
  `https://simbad.u-strasbg.fr/simbad/sim-id?Ident=${encodeURIComponent(ident)}`;

const cat = ident => ({
  catalogLabel: "Check in catalogue",
  catalogLink: simbad(ident)
});

const noCat = {
  catalogLabel: "No single catalog object",
  catalogLink: null
};

const STAR_DB = [

  { d: 4.24, name: "Proxima Centauri", note: "the closest known star to the Sun, a red dwarf with 2 confirmed exoplanets, including Proxima b in the temperate zone", ...cat("Proxima Centauri") },
  { d: 4.37, name: "Alpha Centauri A/B", note: "the nearest Sun-like stellar system, a bright binary pair that anchors our immediate interstellar neighbourhood", ...cat("alf Cen") },
  { d: 5.96, name: "Barnard's Star", note: "the star with the largest known proper motion in the sky, an old nearby red dwarf with 4 confirmed exoplanets", ...cat("Barnard's star") },
  { d: 7.86, name: "Wolf 359", note: "one of the faintest nearby stars visible only with a telescope, a very low-mass red dwarf", ...cat("Wolf 359") },
  { d: 8.31, name: "Lalande 21185", note: "a nearby red dwarf and one of the closest stellar systems beyond Alpha Centauri and Barnard's Star", ...cat("Lalande 21185") },
  { d: 8.73, name: "Luyten 726-8", note: "a binary red-dwarf system, also known as UV Ceti, famous for strong stellar flare activity", ...cat("UV Ceti") },
  { d: 9.68, name: "Ross 154", note: "a nearby flare star and active red dwarf, likely a harsh environment for close-in planets", ...cat("Ross 154") },
  { d: 10.32, name: "Ross 248", note: "a red dwarf moving toward the Sun that is expected to become our nearest stellar neighbour for a time in the distant future", ...cat("Ross 248") },
  { d: 10.5, name: "Epsilon Eridani", note: "one of the nearest Sun-like stars, surrounded by a debris disk and hosting 1 confirmed exoplanet", ...cat("eps Eri") },
  { d: 10.74, name: "Lacaille 9352", note: "a nearby red dwarf with very high proper motion in the southern sky", ...cat("Lacaille 9352") },
  { d: 11.0, name: "Ross 128", note: "a relatively quiet nearby red dwarf with 1 confirmed exoplanet, often discussed in habitability studies because of its comparatively low flare activity", ...cat("Ross 128") },
  { d: 11.3, name: "EZ Aquarii", note: "a compact triple red-dwarf system bound in a tight gravitational configuration", ...cat("EZ Aqr") },
  { d: 11.4, name: "61 Cygni", note: "the first star system whose distance was measured by stellar parallax, a landmark in 19th-century astronomy", ...cat("61 Cyg") },
  { d: 11.46, name: "Procyon", note: "a bright nearby binary consisting of a subgiant primary and a white dwarf companion", ...cat("Procyon") },
  { d: 11.5, name: "Struve 2398", note: "a nearby binary red-dwarf system, intrinsically faint but close to the Sun", ...cat("Struve 2398") },
  { d: 11.6, name: "Groombridge 34", note: "a nearby binary of red dwarfs notable for high proper motion", ...cat("Groombridge 34") },
  { d: 11.8, name: "DX Cancri", note: "a very faint nearby red dwarf emitting most of its energy outside the visible range", ...cat("DX Cnc") },
  { d: 11.87, name: "Epsilon Indi", note: "a nearby K-dwarf system with brown-dwarf companions and 1 confirmed exoplanet", ...cat("eps Ind") },
  { d: 11.91, name: "Tau Ceti", note: "a nearby Sun-like star; the NASA archive flags planets f, g and h as controversial and lists the proposed e signal as refuted", catalogLabel: "NASA Exoplanet Archive", catalogLink: "https://exoplanetarchive.ipac.caltech.edu/overview/tau%20Cet" },
  { d: 12.0, name: "GJ 1061", note: "a nearby red dwarf with 3 confirmed exoplanets in a compact system including temperate-orbit candidates", ...cat("GJ 1061") },
  { d: 12.1, name: "YZ Ceti", note: "a red dwarf with 3 confirmed exoplanets in a tightly packed ultra-compact system", ...cat("YZ Cet") },
  { d: 12.35, name: "Luyten's Star", note: "a nearby red dwarf with 2 confirmed exoplanets, including GJ 273 b in the broader temperate-zone discussion", ...cat("GJ 273") },
  { d: 12.83, name: "Kapteyn's Star", note: "a very old nearby halo star with 1 archive-listed but controversial exoplanet claim, often cited in discussions of ancient planetary systems", ...cat("Kapteyn's star") },
  { d: 12.9, name: "AX Microscopii", note: "also known as Lacaille 8760, a nearby red dwarf visible to the naked eye from dark southern skies", ...cat("Lacaille 8760") },
  { d: 13.15, name: "Kruger 60", note: "a nearby binary red-dwarf system, one component being an active flare star", ...cat("Kruger 60") },
  { d: 13.42, name: "Ross 614", note: "a nearby binary red-dwarf system, historically important in astrometric studies of unseen companions", ...cat("Ross 614") },
  { d: 14.05, name: "Wolf 1061", note: "a nearby red dwarf with 3 confirmed exoplanets, including one often discussed near the habitable zone", ...cat("Wolf 1061") },
  { d: 15.2, name: "Gliese 876", note: "a nearby red dwarf with 4 confirmed exoplanets in one of the best-known resonant multiplanet systems", ...cat("GJ 876") },
  { d: 15.3, name: "Gliese 687", note: "a nearby red dwarf with 2 confirmed exoplanets", ...cat("GJ 687") },
  { d: 16.2, name: "Gliese 832", note: "a nearby red dwarf with 1 confirmed exoplanet; the formerly discussed GJ 832 c is now treated as a false positive in the archive", ...cat("GJ 832") },
  { d: 16.3, name: "40 Eridani", note: "a nearby triple system including a famous white dwarf, long known in the history of stellar astrophysics", ...cat("40 Eri") },
  { d: 16.7, name: "Altair", note: "a nearby bright star rotating so rapidly that it is measurably flattened", ...cat("Altair") },
  { d: 19.6, name: "82 Eridani", note: "a nearby Sun-like star, also catalogued as HD 20794, with 3 confirmed exoplanets in a compact system", ...cat("HD 20794") },
  { d: 19.9, name: "Delta Pavonis", note: "one of the most Sun-like nearby stars and a frequent target in discussions of nearby habitable systems", ...cat("del Pav") },
  { d: 22.7, name: "Gliese 667 C", note: "the M-dwarf component of a triple system hosting 5 archive-listed exoplanets in a historically complex and debated system", ...cat("GJ 667 C") },
  { d: 24.3, name: "Beta Hydri", note: "a nearby solar-type subgiant often used as a glimpse of the Sun's future evolutionary state", ...cat("bet Hyi") },
  { d: 25.0, name: "Vega", note: "one of the brightest stars in the northern sky and historically important as a photometric reference star", ...cat("Vega") },
  { d: 25.1, name: "Fomalhaut", note: "a nearby bright star with a famous debris ring; the once-claimed planet Fomalhaut b is now treated as refuted", ...cat("Fomalhaut") },
  { d: 27.8, name: "61 Virginis", note: "a nearby G-type star with 3 confirmed exoplanets in a compact low-mass multiplanet system", ...cat("61 Vir") },
  { d: 35.7, name: "Beta Virginis", note: "a nearby F-type star slightly hotter and more massive than the Sun", ...cat("bet Vir") },
  { d: 36.0, name: "Denebola", note: "the star marking the tail of Leo, a nearby A-type main-sequence star", ...cat("Denebola") },
  { d: 36.7, name: "Arcturus", note: "the brightest star in the northern celestial hemisphere, a nearby red giant", ...cat("Arcturus") },
  { d: 38.1, name: "Gamma Virginis (Porrima)", note: "a binary of two very similar Sun-like stars orbiting each other on a timescale of centuries", ...cat("gam Vir") },
  { d: 41.0, name: "55 Cancri", note: "a nearby multiplanet system with 5 confirmed exoplanets around the primary star, including the famous transiting super-Earth 55 Cnc e", ...cat("55 Cnc") },
  { d: 42.0, name: "HD 40307", note: "an orange dwarf with 6 archive-listed exoplanets, including the widely discussed HD 40307 g", ...cat("HD 40307") },
  { d: 44.0, name: "Upsilon Andromedae", note: "a multiplanet system with confirmed planets b, c and d; the proposed e signal is listed as refuted", catalogLabel: "NASA Exoplanet Archive", catalogLink: "https://exoplanetarchive.ipac.caltech.edu/overview/ups%20And" },
  { d: 45.0, name: "18 Scorpii", note: "one of the closest and best-known solar twins", ...cat("18 Sco") },
  { d: 45.3, name: "47 Ursae Majoris", note: "a nearby solar-type star with 3 confirmed giant exoplanets in relatively wide orbits", ...cat("47 UMa") },
  { d: 49.0, name: "Gliese 163", note: "a red dwarf with 3 confirmed exoplanets in a compact system", ...cat("GJ 163") },
  { d: 50.9, name: "Mu Arae", note: "a nearby Sun-like star with 4 confirmed exoplanets in a well-studied multiplanet system", ...cat("mu Ara") },
  { d: 51.6, name: "Castor", note: "visually a bright single star but in reality a complex multiple-star system", ...cat("Castor") },
  { d: 56.5, name: "Iota Horologii", note: "a young Sun-like star with 1 confirmed giant exoplanet, often discussed as an analogue of a younger solar system", ...cat("iot Hor") },
  { d: 635.0, name: "Kepler-22", note: "the host star of Kepler-22b, with 1 confirmed exoplanet and one of the first famous habitable-zone transiting planets around a Sun-like star", ...cat("Kepler-22") },
  { d: 65.0, name: "Aldebaran", note: "a bright orange giant, offering a preview of the Sun's far-future red-giant phase", ...cat("Aldebaran") },
  { d: 77.0, name: "Regulus", note: "a rapidly rotating bright star in Leo, visibly oblate and much hotter than the Sun", ...cat("Regulus") },
  { d: 78.0, name: "Mizar", note: "historically famous as an early telescopic double star, now known to be part of a multiple system", ...cat("Mizar") },
  { d: 79.0, name: "Merak", note: "one of the Big Dipper's pointer stars, used with Dubhe to locate the North Star", ...cat("Merak") },
  { d: 81.0, name: "Alioth", note: "the brightest star in the Big Dipper, chemically peculiar and relatively nearby", ...cat("Alioth") },
  { d: 93.0, name: "Algol", note: "the classic eclipsing binary whose brightness visibly changes as one star passes in front of the other", ...cat("Algol") },
  { d: 124.0, name: "Dubhe", note: "the brighter of the Big Dipper's two pointer stars, a multiple-star system rather than a simple single star", ...cat("Dubhe") },
  { d: 127.0, name: "HD 10180", note: "a Sun-like star with 6 confirmed exoplanets in the current archive, making it one of the richer nearby radial-velocity systems", ...cat("HD 10180") },
  { d: 129.0, name: "HR 8799", note: "a young star with 4 confirmed directly imaged giant exoplanets, one of the showpieces of exoplanet imaging", ...cat("HR 8799") },
  { d: 173.0, name: "TOI-2068", note: "an M-type star with one confirmed close-in super-Earth, TOI-2068 b", ...cat("TOI-2068") },
  { d: 180.0, name: "HIP 116454", note: "a nearby K-type star with one confirmed close-in super-Earth, HIP 116454 b", ...cat("HIP 116454") },
  { d: 1799.0, name: "Kepler-452", note: "the host star of Kepler-452b, with 1 archive-listed but controversial exoplanet often nicknamed an 'Earth cousin' in early popular coverage", ...cat("Kepler-452") },
  { d: 250.0, name: "Spica", note: "a luminous close binary of hot stars and the brightest star in Virgo", ...cat("Spica") },
  { d: 280.0, name: "TOI-561", note: "a G-type star hosting TOI-561 b, a confirmed ultra-short-period super-Earth", ...cat("TOI-561") },
  { d: 290.0, name: "Kepler-408", note: "an F-type star hosting Kepler-408 b, a confirmed terrestrial exoplanet with a very short 2.5-day orbit", ...cat("Kepler-408") },
  { d: 310.0, name: "Canopus", note: "the second-brightest star in Earth's night sky and a long-used reference in spacecraft navigation", ...cat("Canopus") },
  { d: 315.97, name: "HD 73526", note: "a G-type planet-host star with 2 confirmed giant exoplanets whose roughly 188-day and 379-day orbits make a classic near-2:1 resonant pair", ...cat("HD 73526") },
  { d: 321.0, name: "Acrux", note: "the brightest star in the Southern Cross, actually a multiple stellar system", ...cat("Acrux") },
  { d: 350.0, name: "Mimosa (Beta Crucis)", note: "a bright blue star in the Southern Cross, hot and intrinsically very luminous", ...cat("bet Cru") },
  { d: 430.0, name: "Polaris (North Star)", note: "the current pole star, a Cepheid variable in a multiple-star system", ...cat("Polaris") },
  { d: 550.0, name: "Betelgeuse", note: "a nearby red supergiant nearing the end of its life, though not expected to explode on human timescales", ...cat("Betelgeuse") },
  { d: 590.0, name: "Mirfak (Alpha Persei)", note: "the bright central star of the Alpha Persei association", ...cat("Mirfak") },
  { d: 600.0, name: "Antares", note: "a huge red supergiant whose size and colour made it the 'rival of Mars' in ancient sky lore", ...cat("Antares") },
  { d: 770.0, name: "Rigel", note: "a blue supergiant in Orion, far more luminous than the Sun", ...cat("Rigel") },
  { d: 817.0, name: "Alnitak", note: "the eastern star of Orion's Belt, part of a multiple system associated with the Flame Nebula region", ...cat("Alnitak") },
  { d: 981.0, name: "Kepler-62", note: "the host star of a 5-planet confirmed system, including the landmark habitable-zone planets Kepler-62e and Kepler-62f", ...cat("Kepler-62") },
  { d: 1194.0, name: "Kepler-442", note: "the host star of Kepler-442b, with 1 confirmed exoplanet and one of the best-known potentially habitable super-Earth cases", ...cat("Kepler-442") },
  { d: 1340.0, name: "Alnilam", note: "the middle star of Orion's Belt, a very luminous blue supergiant", ...cat("Alnilam") },
  { d: 1500.0, name: "Deneb", note: "one of the most luminous first-magnitude stars in the sky, with distance estimates still somewhat uncertain", ...cat("Deneb") },
  { d: 7500.0, name: "Eta Carinae", note: "an extremely massive unstable stellar system expected to end violently on astronomical timescales", ...cat("eta Car") },
  { d: 25000.0, name: "the Pistol Star", note: "an extremely luminous massive star embedded in the dusty central regions of the Milky Way", ...cat("Pistol Star") },
  { d: 26000.0, name: "the Sagittarius A* region", note: "the neighbourhood of the Milky Way's central supermassive black hole", ...cat("Sgr A*") },
  { d: 26000.0, name: "the Galactic Centre", note: "the rotational hub of the Milky Way, where stellar density is vastly higher than in our local neighbourhood", ...cat("Galactic Center") },
  { d: 74000.0, name: "the far side of the Milky Way disk", note: "an approximate line-of-sight scale toward the opposite outer side of a galaxy roughly 100,000 light-years across", ...noCat },
  { d: 160000.0, name: "the Large Magellanic Cloud", note: "a major satellite galaxy of the Milky Way and home of the Tarantula Nebula", ...cat("LMC") },
  { d: 200000.0, name: "the Small Magellanic Cloud", note: "an irregular dwarf companion galaxy of the Milky Way interacting with both the LMC and our Galaxy", ...cat("SMC") },
  { d: 2537000.0, name: "the Andromeda Galaxy (M31)", note: "the nearest large spiral galaxy; a merger with the Milky Way within 10 billion years is uncertain", catalogLabel: "Sawala et al. 2025", catalogLink: "https://doi.org/10.1038/s41550-025-02563-1" },
  { d: 2730000.0, name: "the Triangulum Galaxy (M33)", note: "the third-largest major member of the Local Group", ...cat("M 33") },
  { d: 4300000.0, name: "NGC 3109", note: "a small nearby dwarf galaxy near the outskirts of the Local Group environment", ...cat("NGC 3109") },
  { d: 10000000.0, name: "the edge of the Local Group", note: "an approximate scale for the gravitational domain of our home galaxy group", ...noCat },
  { d: 54000000.0, name: "the Virgo Cluster", note: "the nearest major galaxy cluster, a key mass concentration in our local cosmic web", ...cat("Virgo Cluster") },
  { d: 150000000.0, name: "the Great Attractor region", note: "a large-scale gravitational concentration influencing the motion of many nearby galaxy groups", ...cat("Great Attractor") },
  { d: 250000000.0, name: "the Laniakea Supercluster scale", note: "the rough distance scale associated with the broader supercluster structure in which the Local Group resides", ...cat("Laniakea Supercluster") },
  { d: 250000000.0, name: "the Pisces-Perseus supercluster filament", note: "one of the major nearby large-scale galaxy filaments in the cosmic web", ...cat("Pisces-Perseus Supercluster") },
  { d: 46500000000.0, name: "the radius of the observable universe", note: "the present-day comoving distance to the edge of the observable universe, not the simple light-travel time since the Big Bang", ...noCat }
];

const HISTORY_DB = [
    {y:-10000, text:"near the transition from the Late Pleistocene to the Holocene, as the last glacial period drew to a close"},
    {y:-9900, text:"the very dawn of the Neolithic revolution - wild grasses were beginning to be harvested in the Fertile Crescent and the first proto-agricultural communities were experimenting with settled life"},
    {y:-9800, text:"when Jericho was among the earliest known permanent settlements on Earth, housing a few hundred people beside a perennial spring in the Jordan Valley"},
    {y:-9700, text:"when the Younger Dryas cold reversal had just ended and a warmer, wetter climate was enabling the spread of wild cereal grasses across the Near East"},
    {y:-9600, text:"when Göbekli Tepe in southeastern Turkey was being constructed - the world's oldest known monumental stone structure, built by hunter-gatherers before farming existed"},
    {y:-9500, text:"when the first domesticated dogs were living alongside humans across Eurasia and the Near East - humanity's oldest partnership with another species"},
    {y:-9400, text:"when early Natufian communities in the Levant were storing surplus wild grain - the first tentative steps toward food storage and sedentary life"},
    {y:-9300, text:"when figs may have been the first deliberately cultivated plant, grown in early settlements in the Jordan Valley centuries before wheat or barley"},
    {y:-9200, text:"when humans were beginning to manage wild sheep and goat herds across the Zagros Mountains of what is now Iran"},
    {y:-9100, text:"when the last land bridge between Britain and continental Europe still existed, and hunter-gatherers roamed what would become the floor of the North Sea"},
    {y:-9000, text:"when farming was independently beginning in multiple regions - the Fertile Crescent, China, and possibly New Guinea - one of the most consequential transitions in human history"},
    {y:-8900, text:"when the first mudbrick buildings were appearing in the Levant and Anatolia, replacing temporary shelters with permanent structures"},
    {y:-8800, text:"when cattle were being domesticated in the Near East from wild aurochs - large, dangerous animals tamed over generations of selective herding"},
    {y:-8700, text:"when emmer wheat and einkorn wheat were being deliberately cultivated in the Fertile Crescent, marking the definitive beginning of agriculture"},
    {y:-8600, text:"when the earliest known pottery was being made in East Asia - among the first human-made containers for storing and cooking food"},
    {y:-8500, text:"when pigs were being domesticated independently in the Near East and China, and the human population of Earth was perhaps 5 million people"},
    {y:-8400, text:"when early farming villages were spreading across Anatolia and the Levant, each housing dozens to hundreds of people in a new way of living"},
    {y:-8300, text:"when increasingly organised water management was beginning to support farming communities in Mesopotamia and nearby regions - humans were starting to reshape landscapes more deliberately"},
    {y:-8100, text:"when large Pre-Pottery Neolithic communities were expanding across Anatolia and the Levant, with dense mud-brick settlements becoming a new social form"},
    {y:-8000, text:"when early farming villages across southwest Asia were growing denser and more permanent, prefiguring later large Neolithic settlements"},
    {y:-7900, text:"when farming communities were spreading into Europe along the Danube River corridor, bringing agriculture to populations who had been hunter-gatherers for tens of thousands of years"},
    {y:-7800, text:"when obsidian from volcanic sources in Anatolia was being traded across hundreds of kilometres - evidence of the first long-distance exchange networks"},
    {y:-7700, text:"when the Black Sea basin may have been flooded catastrophically as Mediterranean waters broke through the Bosporus - a possible origin of ancient flood myths"},
    {y:-7600, text:"when linen textiles were being woven in the Near East - among the earliest known woven fabrics, made from cultivated flax"},
    {y:-7500, text:"when native copper was beginning to be worked into small ornaments in parts of southwest Asia and southeastern Europe - long before full metallurgy transformed society"},
    {y:-7400, text:"when farming had reached southeastern Europe and Çatalhöyük in central Anatolia was emerging as one of the earliest and largest Neolithic settlements"},
    {y:-7300, text:"when the first known temples dedicated to ritual worship were being built in the Near East, suggesting organised religious practice"},
    {y:-7200, text:"when herding societies were expanding across southwest Asia and the Eurasian steppe was still millennia away from true horse domestication"},
    {y:-7100, text:"when rice cultivation was beginning in the Yangtze River valley of China - an independent agricultural revolution that would sustain billions of people"},
    {y:-7000, text:"when Çatalhöyük was among the great Neolithic settlements of Anatolia, while the first proto-urban communities were developing in Mesopotamia"},
    {y:-6900, text:"when the Ubaid culture was emerging in southern Mesopotamia - the foundation on which Sumerian civilization would eventually be built"},
    {y:-6800, text:"when millet farming was beginning in northern China and Africa, extending the agricultural revolution to new regions and crops"},
    {y:-6700, text:"when the first known evidence of wine production appears in Georgia - grapes were being fermented in clay jars as early as 6,700 BC"},
    {y:-6600, text:"when irrigation canals were being dug in Mesopotamia to bring water to fields far from rivers - the beginnings of large-scale landscape engineering"},
    {y:-6500, text:"when megalithic tomb construction was beginning in Europe - massive stone monuments that required coordinated labour and reflected complex beliefs about death"},
    {y:-6400, text:"when the Vinča culture in the Balkans was producing some of the earliest known symbolic writing-like markings - possibly proto-script"},
    {y:-6300, text:"when sailing vessels were first being used in the Persian Gulf and Mediterranean - humanity was beginning to use the sea as a highway"},
    {y:-6200, text:"the 8.2 kiloyear climate event, an abrupt cooling recorded in Greenland ice cores"},
    {y:-6100, text:"when the Sahara was still green and fertile, supporting large populations of pastoralists and hunter-gatherers across what is now barren desert"},
    {y:-6000, text:"when copper smelting was beginning to appear in southeastern Europe and Anatolia, and the earliest known cheese-making was occurring in Poland"},
    {y:-5800, text:"when the first known writing-like symbols were being incised on clay tokens in Mesopotamia to track goods and transactions"},
    {y:-5700, text:"when agriculture was spreading into the Nile Valley and the foundations of what would become Egyptian civilisation were being laid"},
    {y:-5600, text:"when the first known beer was being brewed in Mesopotamia - fermented grain drinks became central to ancient urban life"},
    {y:-5500, text:"when the Cucuteni-Trypillia culture in Eastern Europe was building some of the largest settlements in the world at that time - proto-urban villages of up to 15,000 people"},
    {y:-5400, text:"when late Neolithic societies across Eurasia were expanding exchange networks and experimenting with new technologies, though wheeled vehicles still lay in the future"},
    {y:-5300, text:"when Ötzi the Iceman's ancestors were living in the Alps and the Bronze Age was still two millennia away"},
    {y:-5200, text:"when the earliest known hieroglyphic precursors were appearing in Egypt and complex societies were emerging in the Nile Valley"},
    {y:-5000, text:"when the earliest wheel and wheeled-vehicle traditions were still in the future, while the Sahara was beginning its long transition toward the desert we know today"},
    {y:-4800, text:"when megalithic culture was spreading across Atlantic Europe and massive stone tombs were being built from Portugal to Scandinavia"},
    {y:-4700, text:"when increasingly intensive agriculture was spreading across Mesopotamia and other early farming regions, setting the stage for later plough-based cultivation"},
    {y:-4600, text:"when gold was first being worked in the Balkans and trade networks were connecting communities across thousands of kilometres"},
    {y:-4500, text:"when rows of standing stones were being erected at Le Plasker, part of the Carnac megalithic complex in Brittany"},
    {y:-4400, text:"when steppe pastoral societies were expanding across the Pontic-Caspian world, centuries before horse domestication transformed Eurasia"},
    {y:-4100, text:"when the earliest known wheeled carts were in use and bronze was beginning to be alloyed from copper and tin"},
    {y:-4000, text:"when the wheel and the ox-drawn plough were transforming agriculture across Eurasia and the first bronze tools were appearing"},
    {y:-3600, text:"when megalithic passage-tomb traditions were flourishing in Atlantic Europe, aligned with the sky and embedded in elaborate ritual landscapes"},
    {y:-3500, text:"when the settlement of Uruk in southern Mesopotamia was growing into a major urban centre"},
    {y:-3400, text:"during the late fourth millennium BCE, when urban settlements and long-distance exchange were developing in the Near East"},
    {y:-3300, text:"when Ötzi the Iceman was alive in the Alps - his frozen body, discovered in 1991, gives us a vivid snapshot of late Neolithic European life"},
    {y:-3200, text:"near the beginning of occupation at Skara Brae in Orkney, before the surviving stone houses were built, and around the time of the Newgrange passage tomb in Ireland"},
    {y:-3100, text:"near the start of Egypt's First Dynasty, when Uruk in Mesopotamia may have had tens of thousands of inhabitants"},

    {y:-3000, text:"the dawn of recorded history - Sumerian city-states flourished in Mesopotamia, cuneiform writing was invented, and the Bronze Age had just begun"},
    {y:-2900, text:"the Early Dynastic Period in Egypt, when the first pharaohs unified the Nile valley and proto-hieroglyphic writing spread"},
    {y:-2800, text:"the beginning of Stonehenge construction in Britain and the height of the early Sumerian city-states"},
    {y:-2700, text:"the Old Kingdom of Egypt, when Pharaoh Djoser commissioned the first stepped pyramid at Saqqara"},
    {y:-2600, text:"the construction of the Great Pyramid of Giza and the peak of the Indus Valley civilization at Mohenjo-daro"},
    {y:-2500, text:"when the Sphinx was built, copper tools were widespread, and the Indus Valley cities reached their greatest extent"},
    {y:-2400, text:"the rise of the Akkadian Empire in Mesopotamia under Sargon of Akkad - the world's first true empire"},
    {y:-2300, text:"the Akkadian Empire at its height, when Sargon's armies controlled territory from the Persian Gulf to the Mediterranean"},
    {y:-2200, text:"a period of dramatic collapse - prolonged drought destabilized the Old Kingdom of Egypt and several Bronze Age civilizations simultaneously"},
    {y:-2100, text:"the Third Dynasty of Ur in Mesopotamia, when the earliest known formal law code, attributed to Ur-Nammu, was written"},
    {y:-2000, text:"the Middle Bronze Age - Minoan civilization on Crete was flourishing and Babylon was rising as a major city"},
    {y:-1900, text:"the completion of Stonehenge and the beginning of Babylon's dominance over Mesopotamian city-states"},
    {y:-1800, text:"the era of Hammurabi's famous law code and the earliest fully alphabetic writing systems"},
    {y:-1700, text:"the Hyksos invasion of Egypt, which introduced horse-drawn chariots and transformed Bronze Age warfare"},
    {y:-1600, text:"the emergence of Mycenaean civilization in Greece and the massive Thera volcanic eruption, possibly linked to the decline of Minoan Crete"},
    {y:-1500, text:"the New Kingdom of Egypt at its height, with Pharaoh Tuthmosis III commanding the largest Egyptian empire in history"},
    {y:-1400, text:"the Amarna Period in Egypt, when Akhenaten briefly introduced a form of monotheism centred on the sun disk"},
    {y:-1300, text:"the Battle of Kadesh between Egypt and the Hittites - the earliest known peace treaty was signed shortly after"},
    {y:-1200, text:"the Late Bronze Age Collapse, when nearly every major civilization around the Mediterranean simultaneously fell - one of history's great unsolved mysteries"},
    {y:-1100, text:"the beginning of the Iron Age and the spread of the Phoenician alphabet, which would become the ancestor of nearly all modern scripts"},
    {y:-1000, text:"when King David unified the Kingdom of Israel and the Zhou Dynasty governed China - an era of parallel civilizations across Eurasia"},
    {y:-900, text:"the expansion of the Assyrian Empire and the founding of Carthage by Phoenician settlers in North Africa"},
    {y:-800, text:"when Homer composed the Iliad and Odyssey and the first Olympic Games were held in Greece in 776 BC"},
    {y:-700, text:"the Assyrian Empire at its peak and the introduction of the first metal coins in Lydia in western Anatolia"},
    {y:-600, text:"when Babylon destroyed Jerusalem, and within a few decades, both the Buddha and Confucius were born on opposite sides of Asia"},
    {y:-500, text:"the height of the Persian Empire and Athenian democracy, when Greek philosophy began reshaping how humans understood the world"},
    {y:-400, text:"when Plato was writing his dialogues, Alexander the Great was born, and Celtic cultures spread across Europe"},
    {y:-300, text:"when Alexander the Great had already conquered from Greece to India, and Euclid was laying the foundations of geometry"},
    {y:-200, text:"the Roman Republic's rapid expansion and the beginning of construction on the Great Wall of China"},
    {y:-100, text:"when Julius Caesar was born, the Roman Republic neared its end, and the Silk Road began connecting East and West"},
    {y:0, text:"the beginning of the Common Era - the Roman Empire dominated the Mediterranean world, the population of Earth was roughly 300 million, and major civilizations across Eurasia were linked by trade and empire"},
    {y:100, text:"the height of the Roman Empire under Trajan, when the Colosseum stood complete and early Christianity was spreading across the Mediterranean"},
    {y:200, text:"when the Roman Empire began to fragment and China was divided in the Three Kingdoms period"},
    {y:300, text:"when Emperor Constantine legalised Christianity and founded Constantinople, reshaping the future of European civilisation"},
    {y:400, text:"the collapse of the Western Roman Empire - Alaric sacked Rome in 410, Huns swept across Europe, and Augustine of Hippo wrote his Confessions"},
    {y:500, text:"just after the fall of the Western Roman Empire in 476, when the Byzantine Empire thrived and the Maya Classic Period reached its peak"},
    {y:600, text:"when Muhammad founded Islam and the Tang Dynasty began in China, opening two of the most transformative centuries in world history"},
    {y:700, text:"the beginning of the Islamic Golden Age and Arab armies reaching as far as Spain and India within a single generation"},
    {y:800, text:"when Charlemagne was crowned Holy Roman Emperor and the Viking Age began - Europe was being reshaped from both north and south"},
    {y:900, text:"when Vikings reached North America centuries before Columbus and the classic Maya civilisation was mysteriously collapsing"},
    {y:1000, text:"when Leif Eriksson reached Vinland, the Song Dynasty flourished in China, and the global human population stood at roughly 300 million"},
    {y:1100, text:"the era of the First Crusade, the construction of Notre-Dame cathedral, and the spread of the magnetic compass to Europe"},
    {y:1200, text:"when Genghis Khan united the Mongol tribes and went on to create the largest contiguous empire in human history"},
    {y:1300, text:"when the Black Death killed 30 to 60 percent of Europe's population and the Little Ice Age began cooling the northern hemisphere"},
    {y:1400, text:"the peak of the Renaissance, the invention of Gutenberg's printing press, and the height of the Aztec Empire"},
    {y:1500, text:"when Columbus reached the Americas, Copernicus proposed the heliocentric model, and the world was suddenly much larger and smaller at once"},
    {y:1600, text:"when Galileo first turned a telescope to the sky, Kepler discovered the laws of planetary motion, and global trade networks were transforming human society"},
    {y:1700, text:"when Newton's Principia Mathematica had already transformed science and the Industrial Revolution was just beginning in Britain"},
    {y:1800, text:"the age of Napoleon, the steam engine, and the first billion-person milestone in global human population"},
    {y:1900, text:"when the Wright Brothers achieved powered flight, Einstein published his theory of relativity, and the first human-made radio signals began radiating outward into space"},
    {y:2000, text:"the dawn of the internet age, when the human genome draft had just been announced, the International Space Station had become continuously inhabited, and the global population reached six billion"},

    {y:1e6, text:"roughly 1 million years ago, when Homo erectus was spreading across Africa and Asia and the first controlled use of fire was beginning"},
    {y:2e6, text:"roughly 2 million years ago, when Homo habilis was using the first stone tools and the Pleistocene glaciations had just begun"},
    {y:3e6, text:"roughly 3 million years ago, when Australopithecus afarensis - the species of the famous fossil Lucy - was walking upright across the African savanna"},
    {y:4e6, text:"roughly 4 million years ago, when the earliest bipedal hominins roamed Africa and the Pliocene climate was warmer than today"},
    {y:5e6, text:"roughly 5 million years ago, when hominins and chimpanzees diverged from their last common ancestor and grasslands were spreading across Africa"},
    {y:6e6, text:"roughly 6 million years ago, when Sahelanthropus tchadensis - possibly the oldest known hominin - was living in what is now Chad"},
    {y:7e6, text:"roughly 7 million years ago, when great apes were still diversifying and the African continent's landscapes were undergoing major ecological shifts"},
    {y:8e6, text:"roughly 8 million years ago, during the late Miocene, when ape species were widespread across Eurasia and Africa"},
    {y:9e6, text:"roughly 9 million years ago, when Sivapithecus - a possible ancestor of orangutans - was foraging in the forests of Asia"},
    {y:10e6, text:"roughly 10 million years ago, at the start of the late Miocene global cooling that would drive grassland expansion and ultimately favour bipedal hominins"},

    {y:20e6, text:"roughly 20 million years ago, in the early Miocene, when whales had become fully aquatic, kelp forests appeared, and apes were rapidly diversifying"},
    {y:30e6, text:"roughly 30 million years ago, in the Oligocene, when Antarctica had become fully glaciated and the first grasses were beginning to spread globally"},
    {y:40e6, text:"roughly 40 million years ago, in the Eocene, when early horses were the size of dogs, the climate was much warmer than today, and primates were diversifying across the northern continents"},
    {y:50e6, text:"roughly 50 million years ago, when India collided with Asia and the Himalayas began to rise, and the earliest whales were still semi-terrestrial creatures"},
    {y:60e6, text:"roughly 60 million years ago, in the Paleocene, when mammals were rapidly diversifying into the ecological roles left vacant by the extinction of non-avian dinosaurs"},
    {y:65e6, text:"roughly 65 million years ago, when the Chicxulub asteroid impact ended the reign of non-avian dinosaurs and eliminated roughly 75 percent of all species on Earth"},
    {y:70e6, text:"roughly 70 million years ago, in the late Cretaceous, when Tyrannosaurus rex was the apex predator of North America and flowering plants were dominating terrestrial ecosystems"},
    {y:80e6, text:"roughly 80 million years ago, in the Cretaceous, when mosasaurs ruled the seas, the first snakes were evolving, and giant pterosaurs soared above a very different Earth"},
    {y:90e6, text:"roughly 90 million years ago, when warm shallow seas covered much of what is now North America and massive marine reptiles patrolled the depths"},
    {y:100e6, text:"roughly 100 million years ago, in the mid-Cretaceous, when flowering plants were diversifying explosively and the first bees were evolving alongside them"},

    {y:200e6, text:"roughly 200 million years ago, in the early Jurassic, when Pangaea was beginning to break apart and the first mammals - tiny, shrew-like creatures - were appearing alongside the dominant dinosaurs"},
    {y:300e6, text:"roughly 300 million years ago, in the Carboniferous, when vast coal forests covered the continents, giant dragonflies with 70-centimetre wingspans filled the air, and the first reptiles were evolving"},
    {y:400e6, text:"roughly 400 million years ago, in the Devonian, when the first land vertebrates were hauling themselves onto shore, forests appeared for the first time, and the first seeds evolved"},
    {y:500e6, text:"roughly 500 million years ago, just after the Cambrian explosion - the most dramatic burst of animal diversification in Earth's history - when the first vertebrates, jawless fish, were just appearing"},
    {y:600e6, text:"roughly 600 million years ago, in the Ediacaran period, when the first multicellular animals were leaving their soft impressions in seafloor sediments"},
    {y:700e6, text:"roughly 700 million years ago, during the Snowball Earth episodes, when the entire planet may have been covered in ice and only hardy cyanobacteria kept the biosphere alive"},
    {y:800e6, text:"roughly 800 million years ago, when eukaryotes were diversifying and sexual reproduction evolved - one of the most consequential innovations in the history of life"},
    {y:900e6, text:"roughly 900 million years ago, when the first multicellular organisms were appearing and atmospheric oxygen was slowly accumulating to levels that would eventually make complex life possible"},
    {y:1000e6, text:"roughly 1 billion years ago, when the supercontinent Rodinia existed, simple algae dominated the oceans, and Earth's atmosphere still contained far less oxygen than today"},
    {y:1100e6, text:"roughly 1.1 billion years ago, in the Proterozoic, when stromatolites - layered microbial mats - dominated Earth's shallow seas and the continents were bare and lifeless"}
];

const HISTORICAL_SIGNAL_CONTEXT_V2 = [
  [2020, 'the early 2020s', 'roughly the pandemic, mRNA-vaccine, remote-work and early generative-AI era, when cloud infrastructure and handheld platforms were already central to daily life'],
  [2010, 'the early 2010s', 'roughly the smartphone, cloud-computing and social-platform era, when high-energy LHC physics had begun and digital life was becoming app-first'],
  [2000, 'around 2000', 'roughly the human-genome draft, continuous International Space Station habitation and mass-internet era, when the global population was near six billion'],
  [1990, 'the 1990s', 'roughly the World Wide Web, GPS civilian-use and post-Cold-War globalization era, when digital networks were moving from laboratories into ordinary life'],
  [1980, 'the 1980s', 'roughly the personal-computer, early cellular-phone and space-shuttle era, when microelectronics were reshaping work and communications'],
  [1970, 'the 1970s', 'roughly the Apollo-afterglow, Voyager-launch and first-microprocessor era, when modern planetary exploration and computing were accelerating'],
  [1960, 'the 1960s', 'roughly the space-race and civil-rights era, when humans first reached the Moon and radio astronomy was rapidly expanding'],
  [1950, 'the 1950s', 'roughly the early space-age and transistor era, when nuclear physics, radio astronomy and electronic computing were entering modern form'],
  [1940, 'the 1940s', 'roughly the Second World War and early nuclear age, when radar, rocketry and electronic computation advanced with extraordinary speed'],
  [1930, 'the 1930s', 'roughly the Great Depression era, when quantum mechanics was maturing and radio broadcasting had become a mass medium'],
  [1920, 'the 1920s', 'roughly the early radio, relativity-confirmation and expanding-universe era, when modern cosmology was taking shape'],
  [1910, 'the 1910s', 'roughly the First World War and early aviation era, when radio, automobiles and industrialized conflict transformed society'],
  [1900, 'around 1900', 'roughly the first powered-flight, early radio and relativity-prelude era, when global industrial civilization was becoming electrically connected'],
  [1890, 'the 1890s', 'roughly the X-ray, wireless-telegraphy and early-motion-picture era, when laboratory physics and mass communication were changing quickly'],
  [1880, 'the 1880s', 'roughly the electric-light, telephone-expansion and germ-theory era, when cities were being rewired by modern infrastructure'],
  [1870, 'the 1870s', 'roughly the second industrial revolution, periodic-table and telephone-prototype era, when chemistry, steel and communications were accelerating'],
  [1860, 'the 1860s', 'roughly the American Civil War and Maxwell-electromagnetism era, when industrial warfare and field theory reshaped the modern world'],
  [1850, 'the 1850s', 'roughly the telegraph, rail and early-photography era, when information and people began moving across continents much faster'],
  [1840, 'the 1840s', 'roughly the railway boom and early telegraph era, when industrial networks began compressing practical distance'],
  [1830, 'the 1830s', 'roughly the steam-railway and early-electromagnetism era, when mechanized transport and electrical science were becoming public realities'],
  [1820, 'the 1820s', 'roughly the post-Napoleonic industrial era, when steam power, geology and electromagnetism were expanding scientific horizons'],
  [1810, 'the 1810s', 'roughly the Napoleonic-war era, when industrial Britain was growing and modern chemistry was being formalized'],
  [1800, 'around 1800', 'roughly the age of Napoleon, Voltaic electricity and early steam industry, when global population approached one billion'],
  [1790, 'the 1790s', 'roughly the French Revolutionary era, when political modernity and industrial production were both accelerating'],
  [1780, 'the 1780s', 'roughly the American Revolution aftermath and early Industrial Revolution, when steam engines and Enlightenment politics were changing the Atlantic world'],
  [1770, 'the 1770s', 'roughly the American Revolutionary era, when Enlightenment political ideas and industrial technology were spreading'],
  [1760, 'the 1760s', 'roughly the early Industrial Revolution, when improved steam engines and mechanized textile production began changing Britain'],
  [1750, 'around 1750', 'roughly the Enlightenment and early industrialization era, when global trade, coal power and scientific societies were expanding'],

  [1700, 'around 1700 CE', 'roughly the era of Newtonian science and the early Enlightenment, when Newton’s laws of motion, universal gravitation, calculus, celestial mechanics, and expanding global trade networks were reshaping humanity’s understanding of nature, the sky, and the universe.'],
  [1650, 'around 1650 CE', 'roughly the scientific-revolution era, when telescopes, microscopes and mathematical physics were transforming European science'],
  [1600, 'around 1600 CE', 'roughly the Galileo, Kepler and early-telescope era, when the heliocentric view was becoming experimentally grounded'],
  [1550, 'around 1550 CE', 'roughly the late Renaissance and Reformation era, when print culture, oceanic empires and religious conflict reshaped Eurasia'],
  [1500, 'around 1500 CE', 'roughly the Columbus, da Vinci and Copernican-threshold era, when world maps and cosmology were about to change profoundly'],
  [1450, 'around 1450 CE', 'roughly the Gutenberg printing and late-medieval transition era, when movable type began changing the spread of knowledge'],
  [1400, 'around 1400 CE', 'roughly the early Renaissance and Ming-voyage era, when art, navigation and urban commerce were expanding'],
  [1350, 'around 1350 CE', 'roughly the Black Death era, when plague transformed European demography and social structure'],
  [1300, 'around 1300 CE', 'roughly the late medieval era, when universities, cathedrals and long-distance trade networks linked much of Eurasia'],
  [1250, 'around 1250 CE', 'roughly the Mongol Empire and scholastic-university era, when Eurasian exchange reached an extraordinary scale'],
  [1200, 'around 1200 CE', 'roughly the Genghis Khan and high-medieval era, when trade routes, castles and manuscript culture shaped much of Eurasia'],
  [1150, 'around 1150 CE', 'roughly the cathedral-building and crusading era, when European urban life and long-distance religious conflict intensified'],
  [1100, 'around 1100 CE', 'roughly the First Crusade and Song-dynasty innovation era, when compasses, printing and urban markets were spreading'],
  [1050, 'around 1050 CE', 'roughly the high-medieval transition, when agricultural expansion, castles and manuscript scholarship were growing'],
  [1000, 'around 1000 CE', 'roughly the Leif Eriksson, Song China and late-Viking era, when the global population was still a few hundred million'],
  [950, 'around 950 CE', 'roughly the late Viking and early medieval state-formation era, when trade and kingdoms were consolidating across Eurasia'],
  [900, 'around 900 CE', 'roughly the Viking expansion and Classic Maya decline era, when regional powers were shifting across the Atlantic and Mesoamerica'],
  [850, 'around 850 CE', 'roughly the Carolingian successor and Abbasid scientific era, when manuscript learning and translation flourished'],
  [800, 'around 800 CE', 'roughly the Charlemagne and early Viking era, when the Islamic Golden Age and medieval Europe were both developing'],
  [750, 'around 750 CE', 'roughly the Abbasid revolution and Tang-dynasty era, when Baghdad was becoming a major intellectual centre'],
  [700, 'around 700 CE', 'roughly the early Islamic expansion and Tang China era, when new trade and scholarly networks connected vast regions'],
  [650, 'around 650 CE', 'roughly the first Islamic caliphates, when Arabic political and religious power spread rapidly beyond Arabia'],
  [600, 'around 600 CE', "shortly before the rise of Islam and the founding of China's Tang dynasty, two of history's major cultural transformations"],
  [550, 'around 550 CE', 'roughly the Justinian and post-Roman era, when plague, empire and migration reshaped the Mediterranean world'],
  [500, 'around 500 CE', 'roughly the post-Western-Roman and Classic Maya era, when Byzantium endured and new kingdoms formed in Europe'],
  [450, 'around 450 CE', 'roughly the late Roman collapse era, when Huns, Goths and imperial fragmentation reshaped Europe'],
  [400, 'around 400 CE', 'roughly the Augustine and late Roman era, when Christianity, migration and imperial crisis transformed the Mediterranean'],
  [350, 'around 350 CE', 'roughly the post-Constantine era, when Christianity was moving toward imperial dominance in the Roman world'],
  [300, 'around 300 CE', 'roughly the Constantine-threshold era, when the Roman Empire was reorganizing and late antiquity was beginning'],
  [250, 'around 250 CE', 'roughly the Roman third-century crisis, when empire, disease and frontier pressure destabilized the Mediterranean'],
  [200, 'around 200 CE', 'roughly the late Han and Roman imperial era, when large agrarian empires dominated opposite ends of Eurasia'],
  [150, 'around 150 CE', 'roughly the high Roman Empire and Han China era, when trans-Eurasian trade and classical urban life were flourishing'],
  [100, 'around 100 CE', 'roughly the Trajanic Roman and Eastern Han era, when the Colosseum stood complete and Silk Road exchange expanded'],
  [50, 'around 50 CE', 'roughly the early Roman Empire, Han China and early Christian movement era, when Mediterranean and East Asian empires were stable'],
  [1, 'around the 1 BCE / 1 CE boundary', 'roughly the Augustan Roman and Han-dynasty era, when major Eurasian civilizations were linked by trade and empire'],

  [-100, 'around 100 BCE', 'roughly the late Roman Republic and Han-dynasty era, when Julius Caesar was born and Silk Road exchange was expanding'],
  [-200, 'around 200 BCE', 'roughly the Roman Republic\'s expansion and early Han era, when Mediterranean and Chinese state systems were growing'],
  [-300, 'around 300 BCE', 'roughly the Hellenistic era after Alexander, when Euclid, Alexandria and Mauryan India shaped ancient knowledge'],
  [-400, 'around 400 BCE', 'roughly the Plato, Persian and late-classical Greek era, when philosophy and imperial politics were deeply intertwined'],
  [-500, 'around 500 BCE', 'roughly the Athenian democracy, Persian Empire, Buddha and Confucius era, when several major intellectual traditions formed'],
  [-600, 'around 600 BCE', 'roughly the Neo-Babylonian, early Greek and axial-age era, when new religious and philosophical movements were emerging'],
  [-700, 'around 700 BCE', 'roughly the Assyrian Empire and early coinage era, when iron-age states and trade networks expanded'],
  [-800, 'around 800 BCE', 'roughly the Homeric and early Olympic era, when Phoenician writing and Greek city-states were developing'],
  [-900, 'around 900 BCE', 'roughly the early Iron Age, Assyrian expansion and Phoenician maritime era, when alphabetic writing spread'],
  [-1000, 'around 1000 BCE', 'roughly the early Israelite monarchy, Zhou China and late Bronze-to-Iron transition era'],
  [-1100, 'around 1100 BCE', 'roughly the post-Bronze-Age-collapse era, when iron use and Phoenician alphabetic writing spread'],
  [-1200, 'around 1200 BCE', 'roughly the Late Bronze Age collapse, when major palace economies around the eastern Mediterranean failed'],
  [-1300, 'around 1300 BCE', 'roughly the Kadesh and New Kingdom Egypt era, when chariot empires dominated the eastern Mediterranean'],
  [-1400, 'around 1400 BCE', 'roughly the Amarna, Mycenaean and Hittite era, when Bronze Age diplomacy connected powerful courts'],
  [-1500, 'around 1500 BCE', 'roughly the New Kingdom Egypt and early Vedic era, when chariot warfare and bronze technology were widespread'],
  [-1600, 'around 1600 BCE', 'roughly the Thera eruption and early Mycenaean era, when Aegean and Near Eastern Bronze Age systems were changing'],
  [-1700, 'around 1700 BCE', 'roughly the Hyksos and Old Babylonian era, when chariots and law codes were reshaping Bronze Age kingdoms'],
  [-1800, 'around 1800 BCE', 'roughly the Hammurabi and Middle Bronze Age era, when Babylon became a major Mesopotamian power'],
  [-1900, 'around 1900 BCE', 'roughly the Middle Bronze Age, when Stonehenge was nearing completion and Babylonian city-states were rising'],
  [-2000, 'around 2000 BCE', 'roughly the Ur III, Minoan and early Babylonian era, when palace economies and long-distance trade were growing'],
  [-2100, 'around 2100 BCE', 'roughly the Third Dynasty of Ur era, when formal law codes and state bureaucracy were expanding'],
  [-2200, 'around 2200 BCE', 'roughly the 4.2-kiloyear disruption, when drought and political collapse affected several Bronze Age societies'],
  [-2300, 'around 2300 BCE', 'roughly the Akkadian Empire era, when Sargon and his successors ruled one of history\'s earliest empires'],
  [-2400, 'around 2400 BCE', 'roughly the Early Dynastic Mesopotamian and Old Kingdom Egyptian era, when cities and pyramids defined state power'],
  [-2500, 'around 2500 BCE', 'roughly the Great Pyramid, Sphinx and Indus urban era, when monumental architecture and planned cities flourished'],
  [-2600, 'around 2600 BCE', 'roughly the pyramid-building and mature Indus Valley era, when large urban societies expanded'],
  [-2700, 'around 2700 BCE', 'roughly the early Old Kingdom Egypt and Sumerian city-state era, when kingship and writing were institutionalized'],
  [-2800, 'around 2800 BCE', 'roughly the early Stonehenge and Sumerian urban era, when ceremonial monuments and city-states developed'],
  [-2900, 'around 2900 BCE', 'roughly the Early Dynastic Egypt and Mesopotamian city-state era, when proto-hieroglyphic and cuneiform systems spread'],
  [-3000, 'around 3000 BCE', 'roughly the dawn of recorded history, when Sumerian city-states, cuneiform writing and the early Bronze Age were emerging']
].map(([year, periodLabel, summary]) => ({ year, periodLabel, summary }));

function formatHistoricalYear(year) {
  if (!Number.isFinite(year)) return 'unknown period';
  if (year >= 1) return `${Math.round(year)} CE`;
  if (year > -1) return 'around the 1 BCE / 1 CE boundary';
  return `${Math.max(1, Math.round(Math.abs(year)))} BCE`;
}

function getCurrentDecimalYear(date = new Date()) {
  const year = date.getFullYear();
  const start = new Date(year, 0, 1);
  const end = new Date(year + 1, 0, 1);
  return year + (date - start) / (end - start);
}

function getHistoricalAnchorYear(anchor, currentDecimalYear = getCurrentDecimalYear()) {
  if (!anchor) return NaN;
  if (Number.isFinite(anchor.year)) return anchor.year;
  if (Number.isFinite(anchor.lookbackYears)) return currentDecimalYear - anchor.lookbackYears;
  if (Number.isFinite(anchor.y) && anchor.y < -3000) return anchor.y;
  if (Number.isFinite(anchor.y) && anchor.y > 2020) return currentDecimalYear - anchor.y;
  return NaN;
}

const HISTORICAL_SIGNAL_CONTEXT = [
  ...HISTORICAL_SIGNAL_CONTEXT_V2,
  ...HISTORY_DB
    .filter(anchor => Number.isFinite(anchor.y) && (anchor.y < -3000 || anchor.y > 2020))
    .map(anchor =>
      anchor.y < -3000
        ? {
            year: anchor.y,
            periodLabel: 'around ' + formatHistoricalYear(anchor.y),
            summary: anchor.text
          }
        : {
            lookbackYears: anchor.y,
            periodLabel: anchor.text.split(',')[0],
            summary: anchor.text
          }
    )
];

function findNearestHistoricalAnchor(targetYear, anchors = HISTORICAL_SIGNAL_CONTEXT, currentDecimalYear = getCurrentDecimalYear()) {
  if (!Number.isFinite(targetYear) || !Array.isArray(anchors) || !anchors.length) return null;

  return anchors.reduce((best, item) => {
    const anchorYear = getHistoricalAnchorYear(item, currentDecimalYear);
    if (!Number.isFinite(anchorYear)) return best;
    const distance = Math.abs(targetYear - anchorYear);
    // Display tolerances, not dating errors. Never extrapolate the nearest
    // named event through an unsampled interval of geological time.
    const tolerance = Number.isFinite(item.lookbackYears) ? item.lookbackYears * 0.01 : 50;
    if (distance > tolerance) return best;
    if (!best || distance < best.distance) {
      return { ...item, anchorYear, distance };
    }
    return best;
  }, null);
}

function buildHistoricalContextText(periodLabel, summary) {
  const label = String(periodLabel || '').trim();
  let cleanSummary = String(summary || '').trim();

  // Avoid duplicating the same time phrase: if the summary repeats the period
  // label as a prefix (e.g. "roughly 900 million years ago, when ..."), drop it.
  if (label && cleanSummary.toLowerCase().startsWith(label.toLowerCase())) {
    cleanSummary = cleanSummary.slice(label.length).replace(/^[\s,:;–—-]+/, '').trim();
  }

  if (!label) {
    return cleanSummary
      ? `In historical terms, this corresponds to ${cleanSummary}`
      : 'In historical terms, no contextual anchor is available for this lookback';
  }

  // "this corresponds to" never prepends "roughly", so a periodLabel that already
  // begins with "roughly" can never produce "roughly to roughly".
  return `In historical terms, this corresponds to ${label}${cleanSummary ? ', ' + cleanSummary : ''}`;
}
globalThis.buildHistoricalContextText = buildHistoricalContextText;

// Guarantee a fragment ends with exactly one sentence-ending mark so it can be
// safely concatenated before another sentence without producing "x. This..." gaps
// or "x This..." run-ons.
function ensureSentenceEnd(text) {
  const t = String(text == null ? '' : text).trim();
  if (!t) return t;
  return /[.!?]$/.test(t) ? t : t + '.';
}
globalThis.ensureSentenceEnd = ensureSentenceEnd;

// Approximate periods for a model travel time. Dates and sources: Methods §6.6.
function describeLookbackPeriod(years) {
  if (years < 11700 || years >= 2580000) return '';
  if (years >= 774000) return 'in the Early Pleistocene';
  if (years >= 129000) return 'in the Middle Pleistocene (Chibanian)';
  if (years >= 57000 && years <= 71000) return 'in the Late Pleistocene, during the glacial interval known as Marine Isotope Stage 4';
  if (years >= 40000) return 'in the Late Pleistocene, when Neanderthals lived in Eurasia';
  if (years > 26500 && years <= 33000) return 'in the Late Pleistocene, as ice sheets were expanding towards their maximum extent';
  if (years >= 19000 && years <= 26500) return 'in the Late Pleistocene, around the Last Glacial Maximum';
  return 'in the Late Pleistocene';
}

function getHistoricalContextForLookback(yearsAgo, currentDecimalYear = getCurrentDecimalYear()) {
  const lookback = Number(yearsAgo);
  if (!Number.isFinite(lookback) || lookback < 0 || !Number.isFinite(currentDecimalYear)) return null;

  const targetYear = currentDecimalYear - lookback;
  const anchor = findNearestHistoricalAnchor(targetYear, HISTORICAL_SIGNAL_CONTEXT, currentDecimalYear);
  const periodLabel = anchor
    ? anchor.periodLabel || formatHistoricalYear(anchor.anchorYear)
    : 'about ' + lookback.toLocaleString('en-US', { maximumSignificantDigits: 3 }) + ' years ago';
  const summary = anchor ? (anchor.summary || anchor.text || '') : describeLookbackPeriod(lookback);

  return {
    yearsAgo: lookback,
    targetYear,
    formattedTargetYear: formatHistoricalYear(targetYear),
    nearestAnchor: anchor,
    text: buildHistoricalContextText(periodLabel, summary)
  };
}

globalThis.HISTORICAL_SIGNAL_CONTEXT = HISTORICAL_SIGNAL_CONTEXT;
globalThis.findNearestHistoricalAnchor = findNearestHistoricalAnchor;
globalThis.formatHistoricalYear = formatHistoricalYear;
globalThis.getCurrentDecimalYear = getCurrentDecimalYear;
globalThis.getHistoricalContextForLookback = getHistoricalContextForLookback;

function getNearestStar(dist) {
  let best = STAR_DB[0];
  let bestDiff = Math.abs(dist - best.d);

  for (const s of STAR_DB) {
    const diff = Math.abs(dist - s.d);
    if (diff < bestDiff) {
      best = s;
      bestDiff = diff;
    }
  }

  return best;
}

function getHistoricalContext(years) {
  const context = getHistoricalContextForLookback(years);
  if (!context) return null;
  return {
    ...context.nearestAnchor,
    y: context.nearestAnchor?.year ?? context.nearestAnchor?.lookbackYears ?? null,
    text: context.text
  };
}

function getConfigurationWarnings() {
  const warnings = [];
  const validationWarnings = getInputValidationWarnings();
  const intervalWarnings = getBoundIntervalWarnings();
  const normalizedBounds = getBoundValidationWarnings();

  const mcBlockingErrors = getMonteCarloBoundsBlockingErrors();
  if (mcBlockingErrors.length) {
    warnings.push({
      label: 'Monte Carlo blocked',
      text: getMonteCarloBlockingWarningText(mcBlockingErrors)
    });
  }

  const simulationOptions = getSimulationOptions();
  const requestedMcBasis = normalizeMonteCarloBasisMode(simulationOptions.mcMode);
  const resolvedMcBasis = resolveMonteCarloBasisMode(simulationOptions);
  if (resolvedMcBasis === MONTE_CARLO_BASIS_MODES.modifiedPresetLocal && getScenarioState().isModified) {
    warnings.push({ label: 'Modified preset', text: getModifiedPresetWarningText() });
  }
  if (requestedMcBasis === MONTE_CARLO_BASIS_MODES.presetLocal && resolvedMcBasis !== requestedMcBasis) {
    warnings.push({
      label: 'Monte Carlo basis resolved',
      text:
        `Baseline-local Monte Carlo was requested, but the current research-card state differs from the starting reference state. ` +
        `The run will use ${monteCarloBasisPlainLabel(resolvedMcBasis)} instead.`
    });
  }

  if (typeof detectionPresetMatches === 'function' && !detectionPresetMatches(DETECTION_PRESETS.optimistic)) {
    warnings.push({
      label: 'Detection assumptions preserved',
      text:
        'Scenario preset switches reset the model parameters and Monte Carlo basis, but detection horizon and transmitter-fraction assumptions are preserved until changed in the detection controls.'
    });
  }

  if (lastMonteCarloRunMetadata && lastMonteCarloRunMetadata.error) {
    warnings.push({
      label: lastMonteCarloRunMetadata.error,
      text: (lastMonteCarloRunMetadata.warnings || []).map(w => w.text || w.code).join(' ') || 'The last Monte Carlo run did not produce valid samples.'
    });
  }

  if (validationWarnings.length) {
    warnings.push({
      label: 'Input validation',
      text:
        'Input was outside the allowed range and was clamped to the nearest valid value. ' +
        validationWarnings.map(w => `${w.label}: ${w.originalValue} -> ${w.normalizedValue}`).join('; ')
    });
  }

  if (intervalWarnings.length) {
    warnings.push({
      label: 'Monte Carlo interval expanded',
      text:
        'Central value lies outside the configured Monte Carlo interval; the sampler expands the interval to include the central value. ' +
        intervalWarnings.map(w => `${w.label}: ${w.centralValue} outside [${w.min}, ${w.max}]`).join('; ')
    });
  }

  if (normalizedBounds.length) {
    warnings.push({
      label: 'Monte Carlo bounds normalized',
      text:
        'Monte Carlo min/max fields were outside their allowed domain or had min greater than max, and were normalized before sampling. ' +
        normalizedBounds.map(w => `${w.id}: ${w.originalValue} -> ${w.normalizedValue}`).join('; ')
    });
  }

  if (ADV.enabled && ADV.modules.hostChannels.enabled) {
    const rawSum =
      clamp01(rawNumber('adv_f_G', 0)) +
      clamp01(rawNumber('adv_f_K', 0)) +
      clamp01(rawNumber('adv_f_M', 0));

    if (rawSum > 1 + 1e-9) {
      warnings.push({
        label: 'Host fractions normalized',
        text:
          `G + K + M host fractions currently sum to ${rawSum.toFixed(2)}, ` +
          'so the calculator renormalizes them back to 1.00 before applying channel weights.'
      });
    }
  }

  if (typeof allDistanceModelsDisabled === 'function' && allDistanceModelsDisabled()) {
    warnings.push({
      label: 'Distance models disabled',
      text:
        'All geometric distance models are currently switched off. The distance panel cannot derive a nearest-neighbour estimate until at least one model is enabled.'
    });
  }

  if (isComplexLifeEnabled && pf('f_complex_life', 1) > 0 && pf('f_complex_life', 1) <= 1e-6) {
    warnings.push({
      label: 'Ultra-low complex-life prior',
      text:
        `Complex life is enabled with f_life = ${pf('f_complex_life', 0).toExponential(2)}. ` +
        'This single term will strongly dominate the final result and can suppress otherwise optimistic astrophysical settings.'
    });
  }

  const densityProfile = getActiveGalacticDensityProfile();
  if (densityProfile) warnings.push({
    code: 'OBSERVATIONAL_PROFILE_SHAPE_TRANSFER',
    label: 'Conditional density-profile transfer',
    text: `${densityProfile.label}. ${densityProfile.transferAssumption} Input N_total refers to the modelled 3-20 kpc disk. ${densityProfile.validity} The current Monte Carlo interval does not include uncertainty in this profile or its population transfer.`
  });
  const densityError = getGalacticDensityConfigurationError();
  if (densityError && getSimpleGalaxyInputError()) warnings.push({
    code: 'INVALID_SIMPLE_GALAXY', label: 'Invalid Galaxy X scaling', text: densityError
  });
  else if (densityError) warnings.push(readRadialBounds().error || readRadialShape().error
    ? { code: 'INVALID_RADIAL_BOUNDS', label: 'Invalid radial controls', text: densityError }
    : { code: 'DENSITY_PROFILE_OUTSIDE_SUPPORT', label: 'Profile support exceeded', text: densityError });

  [...getFactorOverlapFindings(), ...getModelEvidenceFindings()].forEach(finding => {
    warnings.push({
      label: finding.label,
      code: finding.code,
      text: [finding.explanation, finding.impactText, finding.fixText].filter(Boolean).join(' ')
    });
  });

  return warnings;
}

// ---------------------------------------------------------------------------
// Factor-overlap audit
// ---------------------------------------------------------------------------
// Each rule inspects the inputs that computePlanetsAdvanced() really multiplies
// (applyAdvancedModules(getInputs()), i.e. after every module replacement), so a
// pair is reported only when both terms are live multipliers below 1 in the actual
// product. A term that a module neutralized to 1 can never trigger a finding, and
// the displayed equation is not consulted at all.
//
// severity 'duplicate': the definitions can apply the same selection twice;
//                       the warning asks the user to check that interpretation.
// severity 'overlap':   the terms may share a selection mechanism. Their product
//                       needs a conditional definition or an explicit independence assumption.
// Rule detection establishes simultaneous active penalties, not a measured dependence.
const FACTOR_OVERLAP_LIVE_EPS = 1e-12;

function isLiveMultiplier(value) {
  return Number.isFinite(value) && value >= 0 && value < 1 - FACTOR_OVERLAP_LIVE_EPS;
}

// Neutralizing a host penalty also changes the composition of the spin sample.
function computeHostChannelTotalVariant({ neutralizeActivity = false, neutralizeLock = false } = {}) {
  const spin = ADV.modules.spinObliquity.enabled;
  const channels = computeHostChannels(neutralizeLock || spin, neutralizeActivity);
  return spin
    ? channels.total * computeSpinSurvival(channels, pf('f_lunar_stability')).conditional
    : channels.total;
}

function hostChannelPenaltyRatio(options) {
  const actual = computeHostChannelTotalVariant();
  const neutral = computeHostChannelTotalVariant(options);
  return neutral > 0 ? actual / neutral : 1;
}

const FACTOR_OVERLAP_RULES = Object.freeze([
  Object.freeze({
    code: 'OVERLAP_MOON_TILT',
    severity: 'duplicate',
    title: 'f_moon × f_ε',
    filterIds: ['f_lunar_stability', 'f_tilt'],
    termKeys: ['f_lunar_stability', 'f_tilt'],
    redundantKey: 'f_lunar_stability',
    applies: ctx => isLiveMultiplier(ctx.full.f_lunar_stability) && isLiveMultiplier(ctx.full.f_tilt),
    multiplier: ctx => ctx.full.f_lunar_stability,
    explanation:
      'The lunar stabilizer and favorable tilt describe related outcomes, so their independent product ' +
      'may over-penalize the model. A large moon is not established as universally necessary for favorable ' +
      'obliquity; the size of the dependence is unknown. The Spin~Obliquity module combines these terms.',
    fixText: 'If tilt is the only requirement, review the lunar filter. Otherwise consider the Spin~Obliquity~Tide module or a joint scenario.',
    fixFilterId: 'f_lunar_stability'
  }),
  Object.freeze({
    code: 'OVERLAP_HOST_LOCK_ROTATION',
    severity: 'duplicate',
    title: 'M tidal-lock penalty × f_ω',
    filterIds: ['hostChannels', 'f_rotation'],
    termKeys: ['host', 'f_rotation'],
    redundantKey: 'host',
    applies: ctx =>
      ctx.moduleOn('hostChannels') &&
      !ctx.moduleOn('spinObliquity') &&
      isLiveMultiplier(ctx.full.f_rotation) &&
      isLiveMultiplier(hostChannelPenaltyRatio({ neutralizeLock: true })),
    multiplier: () => hostChannelPenaltyRatio({ neutralizeLock: true }),
    explanation:
      'Tidal locking is a rotation state. The M-type tidal-lock penalty inside f_host and the base ' +
      'rotation filter f_ω can penalize the same systems unless the latter is conditional on the host selection.',
    fixText: 'Define f_ω as a residual condition, or explore a scenario with one rotation penalty set to 1.',
    fixFilterId: null
  }),
  Object.freeze({
    code: 'OVERLAP_HOST_ACTIVITY_XUV',
    severity: 'overlap',
    title: 'Host activity penalty × f_xuv',
    filterIds: ['hostChannels', 'spaceWeather'],
    termKeys: ['host', 'xuv'],
    redundantKey: 'host',
    applies: ctx =>
      ctx.moduleOn('hostChannels') &&
      ctx.moduleOn('spaceWeather') &&
      isLiveMultiplier(ctx.full._f_xuv_quiet) &&
      isLiveMultiplier(hostChannelPenaltyRatio({ neutralizeActivity: true })),
    multiplier: () => hostChannelPenaltyRatio({ neutralizeActivity: true }),
    explanation:
      'The G/K/M activity penalties in f_host and the Space Weather factor f_xuv both penalize stellar ' +
      'activity (flares, XUV, CMEs).',
    fixText: 'Use only residual activity effects after the first cut. Omit a penalty only if it duplicates the same requirement.',
    fixFilterId: null
  }),
  Object.freeze({
    code: 'OVERLAP_RADIAL_GHZ_RADIATION',
    severity: 'overlap',
    title: 'N_GHZ,radial × f_rad',
    filterIds: ['radialGHZ', 'radiation'],
    termKeys: ['radialGHZ', 'rad'],
    redundantKey: 'rad',
    applies: ctx => ctx.radialSourceActive && isLiveMultiplier(ctx.full._f_rad),
    multiplier: ctx => ctx.full._f_rad,
    explanation:
      'The Radial GHZ integrator already weights every annulus by a supernova-survival term, and f_rad ' +
      'is GRB/SN radiation survival, so supernova exposure may be counted twice (the GRB share is not).',
    fixText: 'Use a separate residual risk only if it is known for this population. The combined GRB/SN factor cannot be split from these inputs.',
    fixFilterId: null
  }),
  Object.freeze({
    code: 'OVERLAP_ROCKY_CHNOPS',
    severity: 'duplicate',
    title: 'Rocky selection × f_CHNOPS',
    filterIds: ctx => [ctx.moduleOn('radiusValley') ? 'radiusValley' : 'f_composition', 'f_CHNOPS'],
    termKeys: ['rocky', 'f_CHNOPS'],
    redundantKey: 'f_CHNOPS',
    applies: ctx => isLiveMultiplier(ctx.full.f_composition) && isLiveMultiplier(ctx.full.f_CHNOPS),
    multiplier: ctx => ctx.full.f_CHNOPS,
    explanation:
      'Rocky planet formation already implies some chemical enrichment. Counting elemental abundance ' +
      'again may artificially reduce the estimate. A rocky composition does not guarantee surface accessibility.',
    fixText: 'Use only residual planetary bioavailability constraints not captured by previous filters.',
    fixFilterId: 'f_CHNOPS'
  }),
  Object.freeze({
    code: 'OVERLAP_RADIAL_GHZ_CHNOPS',
    severity: 'overlap',
    title: 'N_GHZ,radial × f_CHNOPS',
    filterIds: ['radialGHZ', 'f_CHNOPS'],
    termKeys: ['radialGHZ', 'f_CHNOPS'],
    redundantKey: 'f_CHNOPS',
    applies: ctx => ctx.radialSourceActive && isLiveMultiplier(ctx.full.f_CHNOPS),
    multiplier: ctx => ctx.full.f_CHNOPS,
    explanation:
      'The Radial GHZ integrator already weights stars by metallicity [Fe/H]. ' +
      'Using f_CHNOPS as another stellar abundance cut may count this enrichment twice.',
    fixText: 'Use f_CHNOPS only for residual accessibility on the planet, or remove it.',
    fixFilterId: null
  }),
  Object.freeze({
    code: 'OVERLAP_ATMOSPHERE_MAGNETOSPHERE',
    severity: 'overlap',
    title: 'f_atm × f_B',
    filterIds: ['atmRet', 'f_magnetosphere'],
    termKeys: ['atm', 'f_magnetosphere'],
    redundantKey: 'atm',
    applies: ctx =>
      ctx.moduleOn('atmRet') &&
      isLiveMultiplier(ctx.full._f_atm_ret) &&
      isLiveMultiplier(ctx.full.f_magnetosphere),
    multiplier: ctx => ctx.full._f_atm_ret,
    explanation:
      'Magnetic Field and Atmospheric Retention may represent some of the same atmospheric-loss pathways. ' +
      'A magnetic field is not a universal guarantee of atmospheric retention, and the dependence is not calibrated.',
    fixText: 'Define the magnetic filter as a residual condition given retained atmosphere, or document a joint scenario.',
    fixFilterId: null
  }),
  Object.freeze({
    code: 'OVERLAP_ATMOSPHERE_WATER',
    severity: 'overlap',
    title: 'f_atm × water retention',
    filterIds: ctx => ['atmRet', ctx.moduleOn('volatileSplit') ? 'volatileSplit' : 'f_H2O'],
    termKeys: ['atm', 'water'],
    redundantKey: 'atm',
    applies: ctx => {
      if (!ctx.moduleOn('atmRet') || !isLiveMultiplier(ctx.full._f_atm_ret) || !isH2OEnabled) return false;
      return ctx.moduleOn('volatileSplit')
        ? isLiveMultiplier(clamp01(pf('adv_f_wat_ret', 1)))
        : isLiveMultiplier(ctx.full.f_H2O);
    },
    multiplier: ctx => ctx.full._f_atm_ret,
    explanation:
      'Surface-water retention and atmospheric retention can share escape and persistence constraints. ' +
      'If the water factor already includes atmospheric survival, multiplying two marginal fractions can repeat that selection.',
    fixText: 'Define water retention conditional on the retained atmosphere, or document the product as a compound-stress scenario.',
    fixFilterId: null
  }),
  Object.freeze({
    code: 'OVERLAP_ATMOSPHERE_XUV',
    severity: 'overlap',
    title: 'f_atm × f_xuv',
    filterIds: ['atmRet', 'spaceWeather'],
    termKeys: ['atm', 'xuv'],
    redundantKey: 'atm',
    applies: ctx =>
      ctx.moduleOn('atmRet') && ctx.moduleOn('spaceWeather') &&
      isLiveMultiplier(ctx.full._f_atm_ret) && isLiveMultiplier(ctx.full._f_xuv_quiet),
    multiplier: ctx => ctx.full._f_atm_ret,
    explanation:
      'XUV-driven atmospheric escape may already be included in Atmospheric Retention. Space Weather ' +
      'also filters high-energy stellar exposure, so the two selections may overlap; the magnitude is not calibrated.',
    fixText: 'Define Space Weather as a residual condition given retained atmosphere, or document an explicit joint scenario.',
    fixFilterId: null
  }),
  Object.freeze({
    code: 'OVERLAP_XUV_MAGNETOSPHERE',
    severity: 'overlap',
    title: 'f_xuv × f_B',
    filterIds: ['spaceWeather', 'f_magnetosphere'],
    termKeys: ['xuv', 'f_magnetosphere'],
    redundantKey: 'xuv',
    applies: ctx =>
      ctx.moduleOn('spaceWeather') &&
      isLiveMultiplier(ctx.full._f_xuv_quiet) &&
      isLiveMultiplier(ctx.full.f_magnetosphere),
    multiplier: ctx => ctx.full._f_xuv_quiet,
    explanation:
      'Magnetic Field and Space Weather can share responses to stellar particle exposure. Magnetic protection ' +
      'depends on the process and is not equivalent to shielding XUV photons; a universal independent penalty is not established.',
    fixText: 'Interpret a strongly suppressed result as a compound-stress scenario, not an independent probability.',
    fixFilterId: null
  }),
  Object.freeze({
    code: 'OVERLAP_BINARY_STABILITY',
    severity: 'overlap',
    title: 'f_bin × f_stab',
    filterIds: ['binary', 'f_stability'],
    termKeys: ['binary', 'f_stability'],
    redundantKey: 'binary',
    applies: ctx =>
      ctx.moduleOn('binary') &&
      isLiveMultiplier(ctx.full._f_binary) &&
      isLiveMultiplier(ctx.full.f_stability),
    multiplier: ctx => ctx.full._f_binary,
    explanation:
      'Orbital Stability may already exclude systems destabilized by stellar companions. The Binary Star ' +
      'Filter also selects stable habitable-zone orbits in binaries, so the two definitions can overlap.',
    fixText: 'Interpret f_stab as the single-star part only when the Binary module is active.',
    fixFilterId: null
  }),
  Object.freeze({
    code: 'OVERLAP_ROCKY_SIZE',
    severity: 'overlap',
    title: 'f_rocky × f_size',
    filterIds: ['f_composition', 'f_size'],
    termKeys: ['rocky', 'f_size'],
    redundantKey: 'f_size',
    applies: ctx =>
      isLiveMultiplier(ctx.full.f_composition) &&
      isLiveMultiplier(ctx.full.f_size),
    multiplier: ctx => ctx.full.f_size,
    explanation:
      'Rocky composition and planet size are related: in the short-period sample studied by Rogers (2015), ' +
      'most planets at about 1.6 R⊕ were not purely rocky. This is not a universal sharp radius threshold. ' +
      'Two marginal fractions may repeat part of the selection; a size fraction conditional on rocky planets can be valid.',
    fixText: 'Enable the Radius-Valley module, or interpret f_size as the residual cut within rocky planets.',
    fixFilterId: null
  })
]);

function formatOverlapFactor(multiplier) {
  const factor = 1 / multiplier;
  if (!Number.isFinite(factor)) return '∞';
  if (factor >= 1000) return factor.toExponential(1);
  return factor.toPrecision(3).replace(/\.?0+$/, '');
}

function getFactorOverlapContext(resolvedInputs) {
  let full;
  try {
    full = resolvedInputs ?? applyAdvancedModules(getInputs());
  } catch (_) {
    return null;
  }
  if (!full) return null;
  const moduleOn = key => (key === 'atmRet' && getConditionalStatus('atmosphere') === 'active') ||
    !!(ADV.enabled && ADV.modules[key] && ADV.modules[key].enabled);
  return {
    full,
    occurrenceMode: getActiveOccurrenceMode(),
    moduleOn,
    radialSourceActive: getNGHZSource() === 'radial_ghz_integrator' &&
      (isResearchFilterEnabled('N_GHZ') || moduleOn('radialGHZ'))
  };
}

function getOverlapFilterMetadata(id, ctx) {
  const definition = RESEARCH_FILTER_DEFINITIONS.find(filter => filter.id === id);
  if (definition) return { id, label: definition.label, targetId: 'card-' + id };
  if (id === 'radialGHZ') {
    return { id, label: 'Radial GHZ star count', targetId: ctx.moduleOn(id) ? 'adv-' + id : 'distance-geometry-controls' };
  }
  return { id, label: ADV.modules[id].label, targetId: 'adv-' + id };
}

// A change is only defensible if the user confirms the stated interpretation.
// Neither the publications nor these rules supply a percentage discount.
const OVERLAP_REVIEW_OPTIONS = Object.freeze({
  OVERLAP_MOON_TILT: {
    omit: 'f_lunar_stability', label: 'Lunar stabilizer',
    condition: 'Omit the lunar requirement only if you require a suitable tilt, not a large moon in its own right. This also stops the joint moon and tilt adjustment.'
  },
  OVERLAP_ROCKY_CHNOPS: {
    omit: 'f_CHNOPS', label: 'Bioelement accessibility',
    condition: 'Omit this filter only if you used it to repeat the rocky selection. Keep it if you require accessible nutrients at the surface.'
  },
  OVERLAP_RADIAL_GHZ_CHNOPS: {
    omit: 'f_CHNOPS', label: 'Bioelement accessibility',
    condition: 'Omit this filter only if it repeats the Galactic metallicity cut. That cut does not guarantee surface nutrients.'
  },
  OVERLAP_ATMOSPHERE_MAGNETOSPHERE: {
    omit: 'f_magnetosphere', label: 'Magnetic field',
    condition: 'Omit the field requirement only if you used it solely as a proxy for retaining the atmosphere. Keep it for a separate shielding requirement.'
  },
  OVERLAP_ROCKY_SIZE: {
    joint: 'radiusValley', label: 'Radius-Valley',
    condition: 'Use the joint Radius-Valley prior only if it describes your intended rocky and size selection. It replaces both factors. Its value is a model input, not a measured overlap.'
  }
});

// Evaluate the same central product on two copies, including the conditional
// moon multiplier. Never divide by the removed filter (it may be zero).
function compareOverlapChoice(code, full, applied = false) {
  const option = OVERLAP_REVIEW_OPTIONS[code];
  if (!option || !full) return null;
  const { omit, joint } = option;
  const separate = { ...full };
  const revised = { ...full };
  if (joint) {
    if (!isResearchFilterEnabled('f_composition') || !isResearchFilterEnabled('f_size')) return null;
    separate.f_composition = rawNumber('f_composition');
    separate.f_size = rawNumber('f_size');
    revised.f_composition = rawNumber('adv_P_rocky');
    revised.f_size = 1;
    if (![separate.f_composition, separate.f_size, revised.f_composition].every(v => v >= 0 && v <= 1)) return null;
  } else {
    if (omit === 'f_lunar_stability' && (isAdvancedResearchModuleEnabled('spinObliquity') || getConditionalStatus('tilt') !== 'off')) return null;
    if (omit === 'f_magnetosphere' && getConditionalStatus('atmosphere') !== 'off') return null;
    separate[omit] = rawNumber(omit);
    if (!(separate[omit] >= 0 && separate[omit] <= 1)) return null;
    revised[omit] = 1;
  }
  const original = computePlanetsAdvanced(separate);
  const alternative = computePlanetsAdvanced(revised);
  if (![original, alternative].every(Number.isFinite)) return null;
  const relative = original > 0 ? (alternative - original) / original * 100 : null;
  return {
    applied, original, alternative,
    change_percent: Number.isFinite(relative) ? relative : null,
    original_factor: joint ? separate.f_composition * separate.f_size
      : omit === 'f_lunar_stability' ? getMoonTiltConditionalMoonFactor(separate) : separate[omit],
    revised_factor: joint ? revised.f_composition : 1
  };
}

function getFactorOverlapFindings(ctx = getFactorOverlapContext()) {
  if (!ctx) return [];

  const findings = [];
  FACTOR_OVERLAP_RULES.forEach(rule => {
    let applies = false;
    try {
      applies = rule.applies(ctx);
    } catch (_) {
      applies = false;
    }
    if (!applies) return;

    const baseMultiplier = rule.multiplier(ctx);
    if (!isLiveMultiplier(baseMultiplier)) return;
    const multiplier = rule.code === 'OVERLAP_MOON_TILT'
      ? getMoonTiltConditionalMoonFactor(ctx.full)
      : baseMultiplier;

    const factorText = formatOverlapFactor(multiplier);
    const moonTiltScenario = rule.code === 'OVERLAP_MOON_TILT'
      ? getMoonTiltJointDetails(ctx.full.f_lunar_stability, ctx.full.f_tilt,
        ctx.full._moon_tilt_dependence_percent ?? null)
      : null;
    const filterIds = typeof rule.filterIds === 'function' ? rule.filterIds(ctx) : rule.filterIds;
    const filters = filterIds.map(id => getOverlapFilterMetadata(id, ctx));
    const filterTitle = filters.map(filter => filter.label).join(' ↔ ');
    let impactText = multiplier === 0
      ? 'The flagged factor is zero. Neutralizing it can remove this zero, but other zero factors may still keep N at zero. The size of the overlap is unknown.'
      : `Neutralizing the flagged factor would give N ×${factorText} at fixed other inputs. This removes a whole penalty; it is a sensitivity check, not an estimate of the overlap or a recommended correction.`;
    if (moonTiltScenario) {
      const s = moonTiltScenario;
      const ratio = s.ratioToIndependent === null ? 'undefined from a zero baseline' :
        `×${s.ratioToIndependent.toFixed(3)}`;
      impactText = s.enteredPercent === null
        ? `The current independent product is ${s.independentJoint.toFixed(3)}. Maximal positive dependence would give ${s.maximalPositiveJoint.toFixed(3)}; the numerical effect is not measured.`
        : `Assumed dependence ${s.enteredPercent}% sets this pair's joint factor to ${s.selectedJoint.toFixed(3)} instead of ${s.independentJoint.toFixed(3)} under independence (${ratio} at fixed other factors).`;
    }

    findings.push({
      code: rule.code,
      severity: moonTiltScenario?.enteredPercent > 0 ? 'overlap' : rule.severity,
      title: rule.title,
      filters,
      filterTitle,
      label: `${moonTiltScenario
        ? moonTiltScenario.enteredPercent > 0 ? 'Joint scenario' : 'Possible double counting'
        : rule.severity === 'duplicate' ? 'Possible double counting' : 'Potentially overlapping filters'}: ${filterTitle} (${rule.title})`,
      termKeys: rule.termKeys.slice(),
      redundantKey: rule.redundantKey,
      multiplier,
      inflationFactor: 1 / multiplier,
      explanation: rule.explanation,
      impactText,
      moonTiltScenario,
      fixText: rule.fixText,
      fixFilterId: rule.fixFilterId && isResearchFilterEnabled(rule.fixFilterId) ? rule.fixFilterId : null
    });
  });

  return findings;
}

globalThis.getFactorOverlapFindings = getFactorOverlapFindings;

// ---------------------------------------------------------------------------
// Evidence audit
// ---------------------------------------------------------------------------
// Calibration class of every equation term, mirroring the badges on the cards
// (LC direct literature, LI literature-informed, MS mechanism-supported, MP speculative;
// see docs/PARAMETER_REGISTRY.md). tools/test-equation-consistency.mjs checks the base
// entries against the badges in index.html.
const TERM_EVIDENCE_CLASS = Object.freeze({
  N_GHZ: 'LI',
  f_sun_type: 'LI',
  f_sun_age: 'LI',
  N_p_star: 'LI',
  f_composition: 'LI',
  f_orbit: 'LI',
  f_stability: 'MS',
  f_magnetosphere: 'MS',
  f_lunar_stability: 'MS',
  f_size: 'LI',
  f_rotation: 'MS',
  f_tilt: 'MS',
  f_H2O: 'MS',
  f_H2O_delivery: 'MS',
  f_H2O_retention: 'MS',
  f_CHNOPS: 'MS',
  f_complex_life: 'MP',
  f_x: 'MP',
  _f_atm_ret: 'MS',
  _f_tect: 'MS',
  _f_radio: 'MS',
  _f_clim: 'MS',
  _f_xuv_quiet: 'MS',
  _f_uv: 'MS',
  _f_binary: 'LI',
  _f_rad: 'LI'
});

// Module-supplied terms take the weakest class among their inputs.
const MODULE_EVIDENCE_CLASS = Object.freeze({
  hostChannels: 'MS',
  radialGHZ: 'MS',
  spinObliquity: 'MS',
  radiusValley: 'LI'
});

function getTermEvidenceClass(term, full) {
  const source = getTermSources(full)[term.key];
  if (source && source.status === 'supplied' && MODULE_EVIDENCE_CLASS[source.by]) {
    return MODULE_EVIDENCE_CLASS[source.by];
  }
  // An unmapped term is reported as unclassified rather than guessed; the equation-consistency
  // test requires every term getActiveEquationTerms can emit to be mapped.
  return TERM_EVIDENCE_CLASS[term.key] || 'unclassified';
}

// How many orders of magnitude each evidence class removes from N. Only reducing
// fractions (value < 1) count; star and planet counts set the scale and are excluded.
function getEquationEvidenceBreakdown(full) {
  const breakdown = { data: 0, mechanism: 0, speculative: 0, total: 0 };
  getActiveEquationTerms(full).forEach(term => {
    if (!isLiveMultiplier(term.value) || term.value <= 0) return;
    const orders = -Math.log10(term.value);
    const cls = getTermEvidenceClass(term, full);
    if (cls === 'LC' || cls === 'LI') breakdown.data += orders;
    else if (cls === 'MS') breakdown.mechanism += orders;
    else breakdown.speculative += orders;
    breakdown.total += orders;
  });
  return breakdown;
}

// Filters whose cited literature does not establish them as habitability requirements.
const CONTESTED_FILTER_NOTES = Object.freeze({
  f_rotation:
    'Climate models of slowly rotating planets (Way & Del Genio 2020, cited for this card) find they can ' +
    'remain habitable, partly through dayside cloud feedback, so slow rotation is not an established ' +
    'habitability barrier.',
  f_lunar_stability:
    'Lissauer et al. 2012 (cited for this card) found that a moonless Earth’s obliquity would vary far less ' +
    'than the chaotic 0-85° range assumed earlier, so a large moon is not an established requirement.',
  f_magnetosphere:
    'Whether a global magnetic field is needed to keep an atmosphere is debated: Venus keeps a thick ' +
    'atmosphere without one, and some studies find a magnetosphere can increase escape (Gunell et al. 2018).'
});

const CONTESTED_FILTER_TITLES = Object.freeze({
  f_rotation: 'f_ω (rotation)',
  f_lunar_stability: 'f_moon (lunar stabilizer)',
  f_magnetosphere: 'f_B (magnetic field)'
});

function getModelEvidenceFindings() {
  const ctx = getFactorOverlapContext();
  if (!ctx) return [];
  const findings = [];

  Object.keys(CONTESTED_FILTER_NOTES).forEach(key => {
    const value = ctx.full[key];
    if (!isLiveMultiplier(value) || !isResearchFilterEnabled(key)) return;
    findings.push({
      code: `CONTESTED_${key.toUpperCase()}`,
      severity: 'contested',
      title: CONTESTED_FILTER_TITLES[key],
      label: `Contested filter: ${CONTESTED_FILTER_TITLES[key]}`,
      termKeys: [key],
      multiplier: value,
      explanation: CONTESTED_FILTER_NOTES[key],
      impactText: `This hypothesis alone lowers N by ×${formatOverlapFactor(value)}.`,
      fixText: 'Keep it only as an explicit hypothesis, or remove it.',
      fixFilterId: key
    });
  });

  // Literature comparison only: these two central estimates never enter the product.
  const comparable = ['N_p_star', 'f_composition', 'f_orbit', 'f_size'].every(isResearchFilterEnabled) &&
    !ctx.moduleOn('radiusValley');
  if (comparable) {
    const occurrence = resolveOccurrenceTerm(ctx.full) * ctx.full.f_size;
    const low = 0.37;
    const high = 0.60;
    if (Number.isFinite(occurrence) && occurrence > 0 && (occurrence < low || occurrence > high)) {
      const below = occurrence < low;
      const factor = below ? low / occurrence : occurrence / high;
      const comparison = below ? `below the lower estimate by a factor of ${factor.toPrecision(2)}` : `above the higher estimate by a factor of ${factor.toPrecision(2)}`;
      findings.push({
        code: 'CALIBRATION_OCCURRENCE_VS_ETA_EARTH',
        severity: 'calibration',
        title: `Occurrence ${below ? 'below' : 'above'} the Bryson conservative HZ estimates`,
        label: `Consistency check: occurrence ${below ? 'below' : 'above'} the Bryson conservative HZ estimates`,
        termKeys: [],
        multiplier: below ? occurrence / low : 1,
        explanation:
          `The factorized occurrence N_p × f_rocky × f_HZ × f_size = ${occurrence.toPrecision(2)} planets per star is ${comparison}. ` +
          `Bryson et al. 2021 (doi:10.3847/1538-3881/abc418) estimate ${low}-${high} planets per star for the conservative HZ, ` +
          '0.5-1.5 R⊕ and Teff 4800-6300 K. The endpoints reflect different completeness extrapolations, not a confidence interval. ' +
          'This comparison does not validate the model: selected hosts, radii and HZ boundaries may differ.',
        impactText: '',
        fixText: 'Compare the size, HZ and host definitions before interpreting the difference. No substitution is made.',
        fixFilterId: null
      });
    }
  }

  return findings;
}

globalThis.getModelEvidenceFindings = getModelEvidenceFindings;
globalThis.getEquationEvidenceBreakdown = getEquationEvidenceBreakdown;
globalThis.getTermEvidenceClass = getTermEvidenceClass;

const MC_STABILITY_LABELS = {
  mean: 'mean', q025: 'q2.5', q50: 'median', q975: 'q97.5',
  marginalExistenceProbability: 'mean P(≥1)'
};

function monteCarloCheckpoint(values, sum, probabilitySum) {
  // Only checkpoint prefixes are sorted. Do not disturb the draw order.
  const sorted = Float64Array.from(values).sort();
  const n = sorted.length;
  return {
    n, mean: sum / n, q025: percentile(sorted, .025), q50: percentile(sorted, .5),
    q975: percentile(sorted, .975),
    marginalExistenceProbability: probabilitySum === null ? null : probabilitySum / n
  };
}

function summarizeConvergence(checkpoints, finalMean) {
  if (!checkpoints.length) return null;
  const last = checkpoints[checkpoints.length - 1];
  const prev = checkpoints[checkpoints.length - 2];
  const statistics = {};
  const relTol = .02;
  for (const [key, label] of Object.entries(MC_STABILITY_LABELS)) {
    const finalValue = key === 'mean' ? finalMean : last[key];
    if (!Number.isFinite(finalValue)) continue;
    const scale = Math.abs(finalValue);
    let start = checkpoints.length;
    while (start > 0 && Math.abs(checkpoints[start - 1][key] - finalValue) <= scale * relTol) start--;
    statistics[key] = {
      label, finalValue,
      stableAt: checkpoints.length - start >= 3 ? checkpoints[start].n : null,
      tailDriftPct: prev && scale > 0 ? Math.abs(last[key] - prev[key]) / scale * 100 : null
    };
  }
  const unsettled = Object.keys(statistics).filter(key => statistics[key].stableAt === null);
  const stableAt = unsettled.length ? null : Math.max(...Object.values(statistics).map(s => s.stableAt));
  return { checkpoints, relTolPct: 100 * relTol, stableAt, finalMean,
    tailDriftPct: statistics.mean?.tailDriftPct ?? null, statistics, unsettled };
}

function getConvergenceAlert(summary) {
  if (!summary?.checkpoints.length || summary.stableAt !== null) return null;
  const total = summary.checkpoints[summary.checkpoints.length - 1].n;
  const suggested = Math.min(MONTE_CARLO_ITERATIONS_MAX, Math.max(total + 1000, total * 2));
  return {
    level: 'warning',
    text: total < suggested
      ? `Check the mean and quantiles across independent seeds and try <strong>${suggested.toLocaleString('en-US')}</strong> iterations.`
      : 'At the iteration limit, compare the mean and quantiles across independent seeds.'
  };
}

// Source selection is separate from the catalogue-inventory display. The three
// usable profiles change a conditional spatial prior, never the input total into
// a catalogue size. The original exponential model remains the startup default.
let selectedGalacticDataSource = null;
let appliedGalacticDensitySource = null;
let galacticProfileCountCache = null;
let galacticDiagnosticsComparisonCache = null;

function getActiveGalacticDensityProfileId() {
  const radialOn = (ADV.enabled && ADV.modules.radialGHZ.enabled) ||
    (isGalaxySettingsEnabled && galaxyScalingMode === 'radial');
  return radialOn && appliedGalacticDensitySource && globalThis.GalacticDensityProfiles
    ? appliedGalacticDensitySource : null;
}

function getActiveGalacticDensityProfile() {
  const id = getActiveGalacticDensityProfileId();
  return id ? globalThis.GalacticDensityProfiles.getProfile(id) : null;
}

function resetGalacticDataSourceSelection() {
  selectedGalacticDataSource = null;
  appliedGalacticDensitySource = null;
  galacticProfileCountCache = null;
  galacticDiagnosticsComparisonCache = null;
}

// All counts, densities, distance models and the map use the same annulus.
// Retain the documented order-independent pair; never turn a blank into 0 or 7.
function readRadialBounds(sampled = null) {
  const first = sampled?.adv_ghz_inner ?? rawNumber('adv_ghz_inner');
  const second = sampled?.adv_ghz_outer ?? rawNumber('adv_ghz_outer');
  const innerKpc = Math.min(first, second);
  const outerKpc = Math.max(first, second);
  const error = !Number.isFinite(first) || !Number.isFinite(second)
    ? 'Enter both annulus radii in kpc. A blank radius cannot define a research region.'
    : innerKpc < 0 || innerKpc > 20 || outerKpc > 30
      ? 'Enter an inner radius of 0-20 kpc and an outer radius of up to 30 kpc.'
      : innerKpc === outerKpc
        ? 'The annulus must have positive width. Enter two different radii in kpc.' : '';
  return { innerKpc, outerKpc, reversed: first > second, error };
}

// A fitted density profile replaces R_d; its disabled input is not a model parameter.
function readRadialShape(sampled = null, densitySource = getActiveGalacticDensityProfileId()) {
  const Rd = sampled?.adv_scale_length ?? (densitySource ? 2.6 : rawNumber('adv_scale_length'));
  const metThresh = sampled?.adv_met_thresh ?? rawNumber('adv_met_thresh');
  const error = !Number.isFinite(Rd) || Rd < 0.5 || Rd > 10
    ? 'Enter a disk scale length between 0.5 and 10 kpc.'
    : !Number.isFinite(metThresh) || metThresh < -3 || metThresh > 1
      ? 'Enter a metallicity threshold between −3 and 1 dex.' : '';
  return { Rd, metThresh, error };
}

function getSimpleGalaxyInputError() {
  if (getNGHZSource() !== 'simple_galaxy_scaling' || !isResearchFilterEnabled('N_GHZ')) return '';
  if (!(rawNumber('galaxy-total-stars') >= 1)) return 'Enter a Galaxy X total of at least one star. Simple scaling cannot substitute the manual star count.';
  const fraction = rawNumber('galaxy-ghz-fraction');
  return fraction >= 0 && fraction <= 1 ? '' : 'Enter a Galaxy X GHZ fraction between 0 and 1.';
}

const RADIAL_BINS_ERROR = 'Enter a whole number of radial bins between 20 and 500.';
function readRadialBins(sampled = null) {
  const bins = sampled?.adv_radial_bins ?? rawNumber('adv_radial_bins');
  return Number.isInteger(bins) && bins >= 20 && bins <= 500 ? bins : NaN;
}

function getGalaxyXThicknessError() {
  return isGalaxySettingsEnabled && !(rawNumber('galaxy-thickness') > 0)
    ? 'Enter a positive Galaxy X disk thickness in light-years for the 3D disk model.' : '';
}

function getGalacticDensityConfigurationError() {
  const simpleError = getSimpleGalaxyInputError();
  if (simpleError) return simpleError;
  const g = readRadialBounds();
  if (g.error) return g.error;
  // A diameter mismatch invalidates a radial population, not an independent simple count.
  const diskError = getNGHZSource() === 'radial_ghz_integrator' && getGalaxyXDiskError(g.outerKpc);
  if (diskError) return diskError;
  const shape = readRadialShape();
  if (shape.error) return shape.error;
  if (getNGHZSource() === 'radial_ghz_integrator' && !Number.isFinite(readRadialBins())) return RADIAL_BINS_ERROR;
  if (!getActiveGalacticDensityProfileId()) return '';
  return g.innerKpc < 3 || g.outerKpc > 20
    ? 'The selected density profile is defined only on the modelled 3-20 kpc disk. Set both annulus boundaries within this support, or restore the reference exponential model.' : '';
}

function getGalaxyXDiskError(outerKpc) {
  if (!isGalaxySettingsEnabled) return '';
  const radius = rawNumber('galaxy-diameter') / (2 * KPC_TO_LY);
  if (!(radius > 0)) return 'Enter a positive Galaxy X diameter for the disk geometry.';
  if (outerKpc > radius + 1e-12) {
    return `Galaxy X radius is ${radius.toFixed(3)} kpc. The GHZ outer radius (${outerKpc} kpc) must fit inside the disk. Increase the diameter to at least ${Math.ceil(2 * outerKpc * KPC_TO_LY)} ly or change the annulus.`;
  }
  return '';
}

function getGalacticDensitySourceSnapshot() {
  const profile = getActiveGalacticDensityProfile();
  return {
    displayed_source: selectedGalacticDataSource || 'gaia',
    applied_source: getActiveGalacticDensityProfileId(),
    profile: profile ? JSON.parse(JSON.stringify(profile)) : null,
    normalization_stars: profile ? pf('adv_N_total_stars') : null,
    normalization_support_kpc: profile ? [3, 20] : null,
    normalization_is_user_assumption: !!profile,
    profile_uncertainty_propagated: false,
    valid: !getGalacticDensityConfigurationError(),
    validation_error: getGalacticDensityConfigurationError() || null
  };
}

function getGalacticDataSourceState() {
  const id = selectedGalacticDataSource || 'gaia';
  const profile = globalThis.GalacticDensityProfiles?.getProfile(id);
  const appliedId = getActiveGalacticDensityProfileId();
  const g = getRadialDistanceGeometry();
  const inSupport = !g.error && g.innerKpc >= 3 && g.outerKpc <= 20;
  const supported = !!profile && inSupport;
  const details = supported && appliedId === id ? computeRadialGHZDetails() : null;
  return {
    selectedId: id, appliedId, supported,
    status: !profile ? 'unsupported-source' : !inSupport ? 'outside-profile-support' : appliedId === id ? 'applied-profile' : 'overview-only',
    profileLabel: profile?.label || '',
    quantityLabel: 'Conditional weighted star-count estimate',
    count: details && Number.isFinite(details.N_GHZ) ? details.N_GHZ : null,
    unweightedCount: details && Number.isFinite(details.N_geometric) ? details.N_geometric : null,
    normalizationText: profile ? `The adopted total ${fmtN(pf('adv_N_total_stars'))} means stars on the modelled 3-20 kpc disk, not the catalogue inventory or a measured whole-Galaxy census. No bulge or halo is included.` : '',
    supportText: profile ? `${profile.label}. ${profile.transferAssumption} ${profile.validity} The existing metallicity and supernova-survival weights remain separate.` : '',
    profileLimitations: profile?.limitations || [],
    uncertaintyText: details && getRadialSamplingPlan().total
      ? 'Monte Carlo is configured to sample the disk star-count normalization over the user-defined range. The profile shape is fixed. Profile-fit and tracer-transfer uncertainty are not propagated; this is not a full observational uncertainty interval.'
      : details
        ? 'The profile shape and star-count normalization are fixed. The sampled interval excludes profile-fit, tracer-transfer and normalization uncertainty; it is not a full observational uncertainty interval.'
        : 'No uncertainty from this profile is propagated into the current calculation.',
    reason: !profile ? id === 'vvv'
      ? 'No full-disc number-density calibration is included for VVV/VVVX. Its calibrated inner-bulge profiles cannot be used to redistribute the whole disk-star total.'
      : 'The selected density-profile data are unavailable. No substitute profile is silently applied.'
      : !inSupport ? 'This profile calculation requires annulus boundaries within 3-20 kpc. No partial or extrapolated count is silently substituted.' : appliedId !== id ? 'Select this tab explicitly to apply its profile to the count.' : ''
  };
}

globalThis.getGalacticDataSourceState = getGalacticDataSourceState;
globalThis.getGalacticDensitySourceSnapshot = getGalacticDensitySourceSnapshot;

function getStellarSurfaceDensity(R, Rd, id = getActiveGalacticDensityProfileId()) {
  return id ? globalThis.GalacticDensityProfiles.surfaceDensity(id, R) : Math.exp(-R / Rd);
}

function getStellarDiskMass(a, b, Rd, id = getActiveGalacticDensityProfileId()) {
  return id ? globalThis.GalacticDensityProfiles.integral(id, a, b) : exponentialDiskMass(a, b, Rd);
}

// A fixed reference support makes disjoint annuli additive even when Rd is sampled.
function getStellarDiskSupport(id = getActiveGalacticDensityProfileId()) {
  return id
    ? { minKpc: 3, maxKpc: 20 }
    : { minKpc: 0, maxKpc: 30 };
}

function getNGHZSource() {
  if (ADV.enabled && ADV.modules.radialGHZ.enabled) return 'radial_ghz_integrator';
  if (isGalaxySettingsEnabled && galaxyScalingMode === 'radial') return 'radial_ghz_integrator';
  if (isGalaxySettingsEnabled && galaxyScalingMode === 'simple') return 'simple_galaxy_scaling';
  return 'manual_raw_N_GHZ';
}

function getEffectiveNGHZ() {
  const rawValue = sanitizePositiveInput('N_GHZ');
  const source = getNGHZSource();

  if (source === 'radial_ghz_integrator') {
    const details = computeRadialGHZDetails();
    return {
      value: details.N_GHZ,
      source,
      metadata: {
        innerKpc: details.innerKpc,
        outerKpc: details.outerKpc,
        N_total: details.N_total,
        N_geometric: details.N_geometric,
        metallicityFactor: details.metallicityFactor,
        snSurvivalFactor: details.snSurvivalFactor,
        supportKpc: details.supportKpc,
        supportInnerKpc: details.supportInnerKpc ?? 0,
        density_source: getGalacticDensitySourceSnapshot()
      }
    };
  }

  if (source === 'simple_galaxy_scaling') {
    const totalStars = rawNumber('galaxy-total-stars');
    const ghzFrac = rawNumber('galaxy-ghz-fraction');
    return {
      value: totalStars >= 1 && ghzFrac >= 0 && ghzFrac <= 1 ? totalStars * ghzFrac : NaN,
      source,
      metadata: { totalStars, ghzFrac, raw_N_GHZ: rawValue }
    };
  }

  return { value: rawValue, source, metadata: null };
}

function getInputs() {
  beginInputValidationPass();
  return {
    _moon_tilt_dependence_percent: getMoonTiltDependencePercent(),
    N_GHZ: isResearchFilterEnabled('N_GHZ') ? getEffectiveNGHZ().value : 1,
    f_sun_type: isResearchFilterEnabled('f_sun_type') ? sanitizeProbabilityInput('f_sun_type') : 1,
    f_sun_age: isResearchFilterEnabled('f_sun_age') ? sanitizeProbabilityInput('f_sun_age') : 1,
    N_p_star: isResearchFilterEnabled('N_p_star') ? sanitizePositiveInput('N_p_star') : 1,
    f_composition: isResearchFilterEnabled('f_composition') ? sanitizeProbabilityInput('f_composition') : 1,
    f_orbit: isResearchFilterEnabled('f_orbit') ? sanitizeProbabilityInput('f_orbit') : 1,
    f_stability: isResearchFilterEnabled('f_stability') ? sanitizeProbabilityInput('f_stability') : 1,
    f_magnetosphere: isResearchFilterEnabled('f_magnetosphere') ? sanitizeProbabilityInput('f_magnetosphere') : 1,
    f_lunar_stability: isResearchFilterEnabled('f_lunar_stability') ? sanitizeProbabilityInput('f_lunar_stability') : 1,
    f_size: isResearchFilterEnabled('f_size') ? sanitizeProbabilityInput('f_size') : 1,
    f_rotation: isResearchFilterEnabled('f_rotation') ? sanitizeProbabilityInput('f_rotation') : 1,
    f_tilt: isResearchFilterEnabled('f_tilt') ? sanitizeProbabilityInput('f_tilt') : 1,
    f_H2O: isResearchFilterEnabled('f_H2O') ? sanitizeProbabilityInput('f_H2O') : 1,
    f_CHNOPS: isResearchFilterEnabled('f_CHNOPS') ? sanitizeProbabilityInput('f_CHNOPS') : 1,
    f_complex_life: isResearchFilterEnabled('f_complex_life')
      ? sanitizeProbabilityInput('f_complex_life')
      : 1,
    f_x: isResearchFilterEnabled('f_x') ? sanitizeProbabilityInput('f_x') : 1
  };
}

function computePlanetsBase(inp) {
  return (
    inp.N_GHZ *
    inp.f_sun_type *
    inp.f_sun_age *
    resolveOccurrenceTerm(inp) *
    inp.f_stability *
    inp.f_magnetosphere *
    getMoonTiltConditionalMoonFactor(inp) *
    inp.f_size *
    inp.f_rotation *
    inp.f_tilt *
    inp.f_H2O *
    inp.f_CHNOPS *
    inp.f_complex_life *
    inp.f_x
  );
}

function computePlanetsAdvanced(inp) {
  let N = computePlanetsBase(inp);
  N *= inp._f_atm_ret ?? 1;
  N *= inp._f_longterm ?? 1;
  N *= inp._f_xuv_quiet ?? 1;
  N *= inp._f_uv ?? 1;
  N *= inp._f_binary ?? 1;
  N *= inp._f_rad ?? 1;
  return Math.max(0, N);
}

function logistic(x) {
  // Avoid overflow in exp(-x) and cancellation for probabilities near one.
  const tail = Math.exp(-Math.abs(x));
  const small = tail / (1 + tail);
  return x < 0 ? small : 1 - small;
}

function logit(p) {
  return Math.log(p) - Math.log1p(-p);
}

function hashSeed(seed) {
  const text = String(seed);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRng(seed) {
  // Mulberry32 gives repeatable browser-side draws from a numeric seed.
  let state = Number.isFinite(Number(seed)) ? Number(seed) >>> 0 : hashSeed(seed);
  return function seededRng() {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizeMonteCarloSeed(value) {
  if (String(value ?? '').trim() === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n)) return null;
  if (n < MONTE_CARLO_SEED_MIN || n > MONTE_CARLO_SEED_MAX) return null;
  return n >>> 0;
}

function generateMonteCarloSeed() {
  const cryptoProvider = typeof globalThis !== 'undefined' ? globalThis.crypto : null;
  if (cryptoProvider && typeof cryptoProvider.getRandomValues === 'function') {
    const values = new Uint32Array(1);
    cryptoProvider.getRandomValues(values);
    return values[0] >>> 0;
  }
  return Math.floor(Math.random() * (MONTE_CARLO_SEED_MAX + 1)) >>> 0;
}

function getMonteCarloSeedMode() {
  const mode = ((byId('monte-carlo-seed-mode') || {}).value || 'random').toLowerCase();
  return mode === 'fixed' ? 'fixed' : 'random';
}

function showMonteCarloSeedWarning(message = MONTE_CARLO_SEED_WARNING_MESSAGE) {
  const warning = byId('monte-carlo-seed-warning');
  if (warning) {
    warning.textContent = message;
    warning.style.display = 'block';
  } else if (typeof console !== 'undefined' && typeof console.warn === 'function') {
    console.warn(message);
  }
  return message;
}

function clearMonteCarloSeedWarning() {
  const warning = byId('monte-carlo-seed-warning');
  if (!warning) return;
  warning.textContent = '';
  warning.style.display = 'none';
}

function updateMonteCarloSeedControlState() {
  const mode = getMonteCarloSeedMode();
  const input = byId('monte-carlo-seed');
  if (!input) return;
  const fixed = mode === 'fixed';
  input.disabled = !fixed;
  input.style.display = fixed ? '' : 'none';
  if (!fixed) clearMonteCarloSeedWarning();
}

function resolveMonteCarloSeedForRun(options = {}) {
  const explicitSeed = Object.prototype.hasOwnProperty.call(options, 'seed');
  const explicitMode = String(options.seedMode || options.seed_mode || '').toLowerCase();

  if (explicitSeed) {
    const seed = normalizeMonteCarloSeed(options.seed);
    if (seed === null) {
      return { ok: false, message: MONTE_CARLO_SEED_WARNING_MESSAGE };
    }
    return {
      ok: true,
      seed,
      seedMode: explicitMode === 'random' ? 'random' : 'fixed',
      prng: MONTE_CARLO_PRNG,
      prngDescription: MONTE_CARLO_PRNG_DESCRIPTION
    };
  }

  const mode = getMonteCarloSeedMode();
  if (mode === 'fixed') {
    const seedInput = byId('monte-carlo-seed');
    const seed = normalizeMonteCarloSeed(seedInput ? seedInput.value : '');
    if (seed === null) {
      return { ok: false, message: MONTE_CARLO_SEED_WARNING_MESSAGE };
    }
    return {
      ok: true,
      seed,
      seedMode: 'fixed',
      prng: MONTE_CARLO_PRNG,
      prngDescription: MONTE_CARLO_PRNG_DESCRIPTION
    };
  }

  return {
    ok: true,
    seed: generateMonteCarloSeed(),
    seedMode: 'random',
    prng: MONTE_CARLO_PRNG,
    prngDescription: MONTE_CARLO_PRNG_DESCRIPTION
  };
}

function getSamplingUncertaintyFraction() {
  return clamp(rawNumber('sampling_uncertainty', 50), 1, 100) / 100;
}

function getSimulationOptions() {
  return {
    engine: ((byId('simulation-engine') || {}).value || 'standard').toLowerCase(),
    correlation: ((byId('correlation-model') || {}).value || 'independent').toLowerCase(),
    robustBounds: !!((byId('robust-bounds') || {}).checked),
    mcMode: ((byId('mc-basis-mode') || {}).value || 'auto')
  };
}

function getSamplingDistributionLabels(dist = ((byId('distribution') || {}).value || 'lognormal')) {
  if (dist === 'uniform') {
    return {
      short: 'Uniform',
      long: 'uniform interval sampling'
    };
  }

  if (dist === 'normal') {
    return {
      short: 'Normal',
      long: 'bounded normal sampling'
    };
  }

  return {
    short: 'Log-normal',
    long: 'probability-aware logit/log sampling'
  };
}

function describeSimulationOptions(options = getSimulationOptions(), dist = ((byId('distribution') || {}).value || 'lognormal')) {
  const distLabels = getSamplingDistributionLabels(dist);
  const bounds = getMonteCarloBoundsDescriptor(options);

  return {
    engineLabel: SIM_ENGINE_LABELS[options.engine] || SIM_ENGINE_LABELS.standard,
    correlationLabel: SIM_CORRELATION_LABELS[options.correlation] || SIM_CORRELATION_LABELS.heuristic,
    distributionShort: distLabels.short,
    distributionLong: distLabels.long,
    boundsMode: bounds.mode,
    boundsLabel: bounds.label,
    uncertaintyBasisLabel: bounds.uncertaintyBasisLabel
  };
}

// ---------------------------------------------------------------------------
// Resolved Monte Carlo display configuration (single source of truth).
//
// Every place that shows, charts, exports, copies, or stores a stochastic
// result must derive its labels from getResolvedMonteCarloDisplayConfig() so
// that the active sampling engine and all major MC settings are explicit and
// never stale. The numerical engine is unchanged; this is labelling only.
// ---------------------------------------------------------------------------
const MC_SIMULATION_CLASS_LABEL = 'Monte Carlo uncertainty propagation';

const MC_SAMPLING_ENGINE_FULL_LABELS = {
  standard: 'Standard Monte Carlo',
  lhs: 'Latin Hypercube Sampling'
};

const MC_SAMPLING_ENGINE_SHORT_LABELS = {
  standard: 'Standard Monte Carlo',
  lhs: 'Latin Hypercube'
};

// Uppercase engine token used in the main result labels (q50 / mean / interval).
const MC_ENGINE_RESULT_PREFIX = {
  standard: 'STANDARD MONTE CARLO',
  lhs: 'LATIN HYPERCUBE'
};

// Mixed-case engine token used in the distance count-basis line.
const MC_ENGINE_DISTANCE_PREFIX = {
  standard: 'Standard Monte Carlo',
  lhs: 'Latin Hypercube'
};

const MC_DISTRIBUTION_DISPLAY_LABELS = {
  lognormal: 'Log-normal / logit-normal',
  normal: 'Bounded normal',
  uniform: 'Uniform'
};

const MC_CORRELATION_DISPLAY_LABELS = {
  independent: 'Independent factors',
  heuristic: 'Exploratory heuristic correlation scaffold'
};

// Clean, readable basis labels (no trailing "/ ..." descriptor).
const MC_BASIS_DISPLAY_LABELS = {
  presetLocal: 'Baseline-local uncertainty',
  modifiedPresetLocal: 'Research-local uncertainty',
  customInput: 'Custom input uncertainty',
  globalEnvelope: 'Global exploratory envelope'
};

// What the user actually requested (auto is shown explicitly alongside the resolved basis).
const MC_BASIS_REQUESTED_LABELS = {
  auto: 'Auto: baseline-local/custom',
  presetLocal: 'Baseline-local uncertainty',
  modifiedPresetLocal: 'Research-local uncertainty',
  customInput: 'Custom input uncertainty',
  globalEnvelope: 'Global exploratory envelope'
};

// Compact uppercase token folded into the interval label when the basis is not the plain preset-local default.
const MC_BASIS_INTERVAL_TOKENS = {
  modifiedPresetLocal: 'RESEARCH-LOCAL',
  customInput: 'CUSTOM-INPUT',
  globalEnvelope: 'GLOBAL-ENVELOPE'
};

const MC_UNCERTAINTY_PROFILE_LABELS = {
  conservative: 'Conservative/narrow',
  baseline: 'Balanced/default',
  broad: 'Broad exploratory',
  stress: 'Stress-test extremes'
};

const MC_INTERVAL_INTERPRETATION_LABEL =
  'sampled model interval; not an observational confidence interval';

function normalizeMcEngine(engine) {
  return String(engine || 'standard').toLowerCase() === 'lhs' ? 'lhs' : 'standard';
}

function normalizeMcCorrelation(correlation) {
  const v = String(correlation || 'independent').toLowerCase();
  return (v === 'heuristic' || v === 'scaffold') ? 'heuristic' : 'independent';
}

function normalizeMcDistribution(dist) {
  const v = String(dist || 'lognormal').toLowerCase();
  return (v === 'normal' || v === 'uniform') ? v : 'lognormal';
}

// Returns every label needed to render/chart/export/store a stochastic result.
// Reads only from the supplied config objects (falling back to live DOM as a
// last resort for pre-run previews), so previously saved results stay correctly
// labelled even after the live controls change.
function getResolvedMonteCarloDisplayConfig(simulationOptions = {}, resolvedModelState = null, mcDiagnostics = {}) {
  simulationOptions = simulationOptions || {};
  mcDiagnostics = mcDiagnostics || {};

  const engine = normalizeMcEngine(
    simulationOptions.engine ?? mcDiagnostics.engine ?? ((byId('simulation-engine') || {}).value)
  );
  const correlation = normalizeMcCorrelation(
    simulationOptions.correlation ?? mcDiagnostics.correlationModel ?? mcDiagnostics.correlation ?? ((byId('correlation-model') || {}).value)
  );
  const distribution = normalizeMcDistribution(
    simulationOptions.distribution ?? mcDiagnostics.distribution ?? ((byId('distribution') || {}).value)
  );
  const profileRaw = String(
    simulationOptions.profile ?? mcDiagnostics.profile ?? ((byId('uncertainty-profile') || {}).value) ?? 'baseline'
  ).toLowerCase();
  const profile = MC_UNCERTAINTY_PROFILE_LABELS[profileRaw] ? profileRaw : 'baseline';

  // Requested basis can be 'auto' or one of the explicit modes.
  const requestedRaw = mcDiagnostics.requestedBasisMode ?? mcDiagnostics.requestedBasis ?? simulationOptions.mcMode ?? ((byId('mc-basis-mode') || {}).value) ?? 'auto';
  const requestedBasis = String(requestedRaw).toLowerCase() === 'auto'
    ? 'auto'
    : normalizeMonteCarloBasisMode(requestedRaw);

  // Effective/resolved basis: prefer stored diagnostics, then a supplied bounds
  // descriptor, then a live resolution (pre-run preview only).
  let effectiveBasis = mcDiagnostics.effectiveBasis
    || (mcDiagnostics.boundsDescriptor && mcDiagnostics.boundsDescriptor.mode)
    || null;
  if (!effectiveBasis) {
    if (typeof getMonteCarloBoundsDescriptor === 'function') {
      effectiveBasis = getMonteCarloBoundsDescriptor({
        engine, correlation,
        robustBounds: !!(simulationOptions.robustBounds ?? mcDiagnostics.robustEnvelopeEnabled),
        mcMode: requestedRaw
      }).mode;
    } else {
      effectiveBasis = requestedBasis === 'auto' ? MONTE_CARLO_BASIS_MODES.customInput : requestedBasis;
    }
  }

  const seedMode = String(
    simulationOptions.seedMode ?? mcDiagnostics.seedMode ?? ((byId('monte-carlo-seed-mode') || {}).value) ?? 'random'
  ).toLowerCase() === 'fixed' ? 'fixed' : 'random';
  const seedValue = mcDiagnostics.seed ?? simulationOptions.seed ?? null;

  const iterationsRaw = mcDiagnostics.iterations
    ?? simulationOptions.iterations
    ?? parseInt((byId('iterations') || {}).value || '2000', 10);
  const iterations = Number.isFinite(iterationsRaw) ? iterationsRaw : 2000;

  const robustEnvelopeEnabled = !!(
    simulationOptions.robustBounds ?? mcDiagnostics.robustEnvelopeEnabled ?? ((byId('robust-bounds') || {}).checked)
  );

  const samplingEngineLabel = MC_SAMPLING_ENGINE_FULL_LABELS[engine];
  const shortSamplingEngineLabel = MC_SAMPLING_ENGINE_SHORT_LABELS[engine];
  const distributionLabel = MC_DISTRIBUTION_DISPLAY_LABELS[distribution];
  const correlationLabel = MC_CORRELATION_DISPLAY_LABELS[correlation];
  const mcBasisLabel = MC_BASIS_REQUESTED_LABELS[requestedBasis] || MC_BASIS_DISPLAY_LABELS[requestedBasis] || requestedBasis;
  const resolvedBasisLabel = MC_BASIS_DISPLAY_LABELS[effectiveBasis] || effectiveBasis;
  const uncertaintyProfileLabel = MC_UNCERTAINTY_PROFILE_LABELS[profile];
  const seedModeLabel = seedMode === 'fixed' ? 'Fixed' : 'Random';
  const seedValueLabel = seedMode === 'fixed'
    ? (seedValue === null || seedValue === undefined ? 'Fixed (unset)' : String(seedValue))
    : 'Random';
  const iterationCountLabel = Number(iterations).toLocaleString('en-US');
  const robustEnvelopeLabel = robustEnvelopeEnabled ? 'Enabled' : 'Disabled';

  const resultPrefixLabel = MC_ENGINE_RESULT_PREFIX[engine];
  const intervalBasisToken = MC_BASIS_INTERVAL_TOKENS[effectiveBasis] || '';
  const intervalPrefixLabel = [resultPrefixLabel, intervalBasisToken, 'SAMPLED MODEL INTERVAL']
    .filter(Boolean).join(' ');
  const distanceBasisLabel = `${MC_ENGINE_DISTANCE_PREFIX[engine]} q50 count basis`;
  const intervalInterpretationLabel = MC_INTERVAL_INTERPRETATION_LABEL;

  const fullMethodLine =
    `${MC_SIMULATION_CLASS_LABEL} / ${samplingEngineLabel} / ${distributionLabel} / ` +
    `${correlationLabel} / ${resolvedBasisLabel}`;
  const compactMethodBadgeText =
    `${shortSamplingEngineLabel} - ${resolvedBasisLabel} - ${distributionLabel} - ${correlationLabel}`;
  const seedSummaryLabel = seedMode === 'fixed'
    ? `Fixed seed: ${seedValue === null || seedValue === undefined ? 'unset' : seedValue}`
    : 'Random seed';
  // Single compact "MC CONFIG" line shown under the main result interval.
  const compactMethodLine =
    `${samplingEngineLabel} - ${distributionLabel} - ${resolvedBasisLabel} - ` +
    `${correlationLabel} - ${seedSummaryLabel} - ${iterationCountLabel} runs`;

  return {
    // raw resolved values (diagnostics)
    profile,
    engine,
    distribution,
    correlationModel: correlation,
    requestedBasis,
    effectiveBasis,
    seedMode,
    seed: seedValue,
    iterations,
    robustEnvelopeEnabled,
    intervalType: `q2.5-q97.5 ${MC_INTERVAL_INTERPRETATION_LABEL}`,
    // display labels
    simulationClassLabel: MC_SIMULATION_CLASS_LABEL,
    samplingEngineLabel,
    shortSamplingEngineLabel,
    distributionLabel,
    mcBasisLabel,
    resolvedBasisLabel,
    correlationLabel,
    uncertaintyProfileLabel,
    seedModeLabel,
    seedValueLabel,
    iterationCountLabel,
    robustEnvelopeLabel,
    intervalInterpretationLabel,
    resultPrefixLabel,
    intervalPrefixLabel,
    intervalBasisToken,
    distanceBasisLabel,
    fullMethodLine,
    compactMethodBadgeText,
    compactMethodLine,
    seedSummaryLabel
  };
}

function shuffleInPlace(values, rng = Math.random) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function getPresetLocalSourcePreset() {
  const origin = getScenarioOriginPreset();
  if (origin) return origin;
  if (activePreset && activePreset !== 'custom' && PRESETS[activePreset]) return activePreset;
  return null;
}

// Plain-text readable label for a Monte Carlo basis enum (no markup), for warning copy etc.
// Display-only; the internal enum values are unchanged.
function monteCarloBasisPlainLabel(mode) {
  switch (mode) {
    case 'auto': return 'auto';
    case MONTE_CARLO_BASIS_MODES.presetLocal: return 'baseline-local';
    case MONTE_CARLO_BASIS_MODES.modifiedPresetLocal: return 'research-local';
    case MONTE_CARLO_BASIS_MODES.customInput: return 'custom input';
    case MONTE_CARLO_BASIS_MODES.globalEnvelope: return 'global envelope';
    default: return mode ? String(mode).replace(/_/g, ' ') : '-';
  }
}

function normalizeMonteCarloBasisMode(mode) {
  const value = String(mode || 'auto').trim();
  if (/^presetlocal$/i.test(value)) return MONTE_CARLO_BASIS_MODES.presetLocal;
  if (/^modifiedpresetlocal$/i.test(value)) return MONTE_CARLO_BASIS_MODES.modifiedPresetLocal;
  if (/^custominput$/i.test(value)) return MONTE_CARLO_BASIS_MODES.customInput;
  if (/^globalenvelope$/i.test(value)) return MONTE_CARLO_BASIS_MODES.globalEnvelope;
  return 'auto';
}

function isCleanPresetLocalState(scenario = getScenarioState()) {
  if (!scenario.isPreset) return false;
  if (!activePreset || activePreset === 'custom' || !PRESETS[activePreset]) return false;
  if (astronomyOverrideMode !== null) return false;
  if (isGalaxySettingsEnabled) return false;
  if (ADV.enabled || Object.values(ADV.modules).some(module => module.enabled)) return false;
  return isVisibleStateEquivalentToPreset(activePreset);
}

function resolveModifiedOrCustomBasis() {
  return getPresetLocalSourcePreset()
    ? MONTE_CARLO_BASIS_MODES.modifiedPresetLocal
    : MONTE_CARLO_BASIS_MODES.customInput;
}

function resolveMonteCarloBasisMode(options = getSimulationOptions()) {
  const requested = normalizeMonteCarloBasisMode(options.mcMode);
  const scenario = getScenarioState();

  // User-picked modes win.
  if (requested === MONTE_CARLO_BASIS_MODES.globalEnvelope) return requested;
  if (requested === MONTE_CARLO_BASIS_MODES.customInput) return requested;
  if (requested === MONTE_CARLO_BASIS_MODES.modifiedPresetLocal) return resolveModifiedOrCustomBasis();
  if (requested === MONTE_CARLO_BASIS_MODES.presetLocal) {
    return isCleanPresetLocalState(scenario)
      ? requested
      : resolveModifiedOrCustomBasis();
  }

  // Auto mode keeps clean presets local; edited presets use edited fields only where changed; true custom uses custom input.
  if (isCleanPresetLocalState(scenario)) return MONTE_CARLO_BASIS_MODES.presetLocal;
  if (scenario.isModified) return MONTE_CARLO_BASIS_MODES.modifiedPresetLocal;
  if (getPresetLocalSourcePreset()) return MONTE_CARLO_BASIS_MODES.modifiedPresetLocal;
  return MONTE_CARLO_BASIS_MODES.customInput;
}

function getMonteCarloBoundsDescriptor(options = getSimulationOptions()) {
  const scenario = getScenarioState();
  const mode = resolveMonteCarloBasisMode(options);
  const sourcePreset = getPresetLocalSourcePreset();

  if (mode === MONTE_CARLO_BASIS_MODES.presetLocal) {
    return {
      mode,
      label: MONTE_CARLO_BOUNDS_LABELS.presetLocal,
      sourcePreset,
      scenarioLabel: scenario.label,
      uncertaintyBasisLabel: PRESET_LOCAL_UNCERTAINTY_BASIS
    };
  }

  if (mode === MONTE_CARLO_BASIS_MODES.modifiedPresetLocal) {
    return {
      mode,
      label: MONTE_CARLO_BOUNDS_LABELS.modifiedPresetLocal,
      sourcePreset,
      scenarioLabel: scenario.label,
      uncertaintyBasisLabel: MODIFIED_PRESET_LOCAL_BASIS
    };
  }

  if (mode === MONTE_CARLO_BASIS_MODES.globalEnvelope) {
    return {
      mode,
      label: MONTE_CARLO_BOUNDS_LABELS.globalEnvelope,
      scenarioLabel: scenario.label,
      uncertaintyBasisLabel: GLOBAL_ENVELOPE_BASIS
    };
  }

  return {
    mode: MONTE_CARLO_BASIS_MODES.customInput,
    label: MONTE_CARLO_BOUNDS_LABELS.customInput,
    scenarioLabel: scenario.label,
    uncertaintyBasisLabel: CUSTOM_INPUT_BASIS
  };
}

// Optional factors join the sampled set only when their switch is on.
function parameterEnabledForBoundsDescriptor(id, boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  if (RESEARCH_FILTER_DEFINITIONS.some(definition => definition.id === id) && !isResearchFilterEnabled(id)) {
    return false;
  }
  const sourcePreset =
    boundsDescriptor.mode === MONTE_CARLO_BASIS_MODES.presetLocal
      ? boundsDescriptor.sourcePreset
      : null;
  const preset = sourcePreset && PRESETS[sourcePreset] ? PRESETS[sourcePreset] : null;

  if (id === 'f_H2O') return preset ? preset.enableH2O !== false : isH2OEnabled;
  if (id === 'f_CHNOPS') return preset ? preset.enableCHNOPS === true : isCHNOPSEnabled;
  if (id === 'f_complex_life') return preset ? !!preset.enableComplex : isComplexLifeEnabled;
  if (id === 'f_x') return preset ? !!preset.enableX : isXEnabled;
  return true;
}

const RADIAL_SAMPLING_FIELDS = {
  adv_N_total_stars: { key: 'total', min: 1, max: 1e15, unit: 'stars' },
  adv_scale_length: { key: 'scale', min: 0.5, max: 10, unit: 'kpc' }
};

function getRadialSamplingPlan() {
  const active = getNGHZSource() === 'radial_ghz_integrator' &&
    (isResearchFilterEnabled('N_GHZ') || (ADV.enabled && ADV.modules.radialGHZ.enabled));
  const fitted = active && !!getActiveGalacticDensityProfileId();
  return {
    active, fitted,
    total: active && !!byId('mc-radial-total')?.checked,
    scale: active && !fitted && !!byId('mc-radial-scale')?.checked
  };
}

function getRadialSamplingState(id) {
  const { key } = RADIAL_SAMPLING_FIELDS[id];
  return {
    meanVal: rawNumber(id, NaN), lo: rawNumber('mc-' + key + '-min', NaN),
    hi: rawNumber('mc-' + key + '-max', NaN), isPositive: true, isProbability: false,
    hasBounds: true, basis: 'explicit-radial-scenario'
  };
}

function getComplexLifeSampling() {
  return byId('mc-life-sampling')?.value === 'splitLog' ? 'splitLog' : 'logit';
}

function getStatisticalControlErrors(boundsDescriptor, dist = byId('distribution')?.value || 'lognormal') {
  const errors = [];
  const plan = getRadialSamplingPlan();
  for (const [id, field] of Object.entries(RADIAL_SAMPLING_FIELDS)) {
    const control = 'mc-radial-' + field.key;
    if (!byId(control)?.checked) continue;
    const { lo, hi, meanVal } = getRadialSamplingState(id);
    if (!plan[field.key]) {
      errors.push({ id: control, kind: 'inactive-radial-parameter', text: !plan.active
        ? 'To sample disk parameters, enable a radial star count or switch off disk sampling.'
        : 'Scale length cannot vary for a fitted profile. Use the reference disk or switch off scale sampling.' });
    } else if (![lo, hi, meanVal].every(Number.isFinite) || lo < field.min || hi > field.max ||
        lo >= hi || meanVal < lo || meanVal > hi) {
      errors.push({ id: 'mc-' + field.key + '-min', kind: 'invalid-radial-range',
        text: `${SENS_LABELS[id]}: enter increasing bounds within ${field.min}-${field.max} ${field.unit} containing the central value.` });
    }
  }
  if (dist === 'lognormal' && getComplexLifeSampling() === 'splitLog' &&
      parameterEnabledForBoundsDescriptor('f_complex_life', boundsDescriptor)) {
    const { lo, hi, meanVal } = getParamSamplingState('f_complex_life', boundsDescriptor);
    if (hi > lo && (!(lo > 0) || meanVal < lo || meanVal > hi)) {
      errors.push({ id: 'mc-life-sampling', kind: 'invalid-life-range',
        text: 'For split-log Complex Life sampling, select a strictly positive lower limit and a central value inside the interval, or use logit-normal.' });
    }
  }
  if (byId('sobol-extended')?.checked) {
    for (const [id, min, max] of [['sobol-designs', 3, 8], ['sobol-bootstraps', 50, 500]]) {
      const value = rawNumber(id, NaN);
      if (!Number.isInteger(value) || value < min || value > max) {
        errors.push({ id, kind: 'invalid-sobol-count', text: `${id}: choose an integer from ${min} to ${max}.` });
      }
    }
  }
  return errors;
}

function getMonteCarloSampledParameterIds(boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  const ids = [
    'N_GHZ', 'f_sun_type', 'f_sun_age', 'N_p_star', 'f_composition', 'f_orbit',
    'f_stability', 'f_magnetosphere', 'f_lunar_stability', 'f_size', 'f_rotation', 'f_tilt'
  ].filter(id => parameterEnabledForBoundsDescriptor(id, boundsDescriptor));
  const removeId = id => {
    const idx = ids.indexOf(id);
    if (idx !== -1) ids.splice(idx, 1);
  };
  if (getNGHZSource() !== 'manual_raw_N_GHZ') removeId('N_GHZ');
  if (getConditionalStatus('tilt') === 'active') removeId('f_tilt');
  const radial = getRadialSamplingPlan();
  if (radial.total) ids.push('adv_N_total_stars');
  if (radial.scale) ids.push('adv_scale_length');
  if (parameterEnabledForBoundsDescriptor('f_H2O', boundsDescriptor)) ids.push('f_H2O');
  if (parameterEnabledForBoundsDescriptor('f_CHNOPS', boundsDescriptor)) ids.push('f_CHNOPS');
  if (parameterEnabledForBoundsDescriptor('f_complex_life', boundsDescriptor)) ids.push('f_complex_life');
  if (parameterEnabledForBoundsDescriptor('f_x', boundsDescriptor)) ids.push('f_x');
  if (ADV.enabled && typeof ADV_SOBOL_CONFIG !== 'undefined') {
    // Exclude replaced inputs from validation, uncertainty coverage and
    // sensitivity. A Moon card can still enter the channel-specific boost.
    if (ADV.modules.hostChannels.enabled) removeId('f_sun_type');
    if (ADV.modules.radiusValley.enabled) ['f_composition', 'f_size'].forEach(removeId);
    if (ADV.modules.volatileSplit.enabled) removeId('f_H2O');
    if (ADV.modules.spinObliquity.enabled) {
      ['f_rotation', 'f_tilt'].forEach(removeId);
      if (pf('adv_moon_boost') <= 1) removeId('f_lunar_stability');
    }
    for (const id of ADV_SAMPLE_IDS) {
      const cfg = ADV_SOBOL_CONFIG[id];
      if (cfg?.module === 'volatileSplit' && !isH2OEnabled) continue;
      if (cfg?.module === 'atmRet' && getConditionalStatus('atmosphere') === 'active') continue;
      if (cfg && ADV.modules[cfg.module] && ADV.modules[cfg.module].enabled) ids.push(id);
    }
  }
  return ids;
}

const ADV_ROBUST_FIXED_CONTROL_IDS_BY_MODULE = Object.freeze({
  hostChannels: Object.freeze(['adv_f_G', 'adv_w_G_hz', 'adv_w_G_act', 'adv_f_K', 'adv_w_K_hz', 'adv_w_K_act', 'adv_f_M', 'adv_w_M_hz', 'adv_w_M_act', 'adv_w_M_lock']),
  spinObliquity: Object.freeze(['adv_f_spin_G', 'adv_f_spin_K', 'adv_f_spin_M', 'adv_moon_boost']),
  radialGHZ: Object.freeze(['adv_N_total_stars', 'adv_scale_length', 'adv_ghz_inner', 'adv_ghz_outer', 'adv_met_thresh', 'adv_radial_bins'])
});

function getRobustEnvelopeCoverageDescriptor(boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  const sampledParameterIds = getMonteCarloSampledParameterIds(boundsDescriptor);
  const fixedActiveAdvancedControls = [];
  for (const [key, controls] of Object.entries(CONDITIONAL_PHYSICS)) {
    if (getConditionalStatus(key) === 'active') fixedActiveAdvancedControls.push(controls.withId, controls.withoutId);
  }

  if (isGalaxySettingsEnabled && getNGHZSource() === 'simple_galaxy_scaling') {
    fixedActiveAdvancedControls.push('galaxy-total-stars', 'galaxy-ghz-fraction');
  }

  const radial = getRadialSamplingPlan();
  for (const [moduleId, controlIds] of Object.entries(ADV_ROBUST_FIXED_CONTROL_IDS_BY_MODULE)) {
    const active = moduleId === 'radialGHZ' ? radial.active : ADV.enabled && ADV.modules[moduleId]?.enabled;
    if (active) fixedActiveAdvancedControls.push(...controlIds.filter(id =>
      !sampledParameterIds.includes(id) && !(radial.fitted && id === 'adv_scale_length')));
  }

  return {
    scope: 'sampled_parameters_only',
    sampledParameterIds,
    fixedActiveAdvancedControls
  };
}
globalThis.getRobustEnvelopeCoverageDescriptor = getRobustEnvelopeCoverageDescriptor;

// Validate the effective model before a blank can be coerced to zero by the
// preview or replaced by a sampling fallback. SETI is validated independently.
function getPopulationInputError(boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  const stage = getCurrentResultSemantics();
  if (stage.key === 'empty-model') return { id: null, text: stage.shortDescription };
  const { sampledParameterIds, fixedActiveAdvancedControls } = getRobustEnvelopeCoverageDescriptor(boundsDescriptor);
  const ids = new Set([...sampledParameterIds, ...fixedActiveAdvancedControls]);
  if (getRadialSamplingPlan().active) {
    if (!Number.isFinite(readRadialBins())) return { id: 'adv_radial_bins', text: RADIAL_BINS_ERROR };
    ids.add('adv_N_total_stars');
    if (getActiveGalacticDensityProfileId()) ids.delete('adv_scale_length');
  }
  if (!isResearchFilterEnabled('N_GHZ')) {
    ids.delete('galaxy-total-stars');
    ids.delete('galaxy-ghz-fraction');
  }
  for (const id of ids) {
    const el = byId(id);
    const n = rawNumber(id);
    const min = getControlBound(el, 'min', -Infinity);
    const max = getControlBound(el, 'max', Infinity);
    if (!Number.isFinite(n) || n < min || n > max) {
      return { id, text: `${getValidationLabel(id)}: enter a number within the allowed range. A blank is not zero.` };
    }
  }
  return null;
}

function getMissingSamplingBounds(boundsDescriptor) {
  const origin = getScenarioOriginPreset();
  for (const id of getMonteCarloSampledParameterIds(boundsDescriptor)) {
    // Radial controls use mc-total-* / mc-scale-*; their own validator
    // checks both endpoints and the central value.
    if (Object.hasOwn(RADIAL_SAMPLING_FIELDS, id)) continue;
    if (!parameterUsesVisibleBoundsForSampling(id, boundsDescriptor.mode, origin)) continue;
    for (const suffix of ['_min', '_max']) {
      const field = id + suffix;
      if (byId(field) && !Number.isFinite(rawNumber(field))) {
        return { id: field, kind: 'missing-bound', text: `${getValidationLabel(id)}: enter both sampling bounds.` };
      }
    }
  }
  return null;
}

// Visible bounds matter only in custom/global modes, or on edited fields.
// Clean preset fields keep their scenario-local bands.
function parameterUsesVisibleBoundsForSampling(id, mode, origin) {
  if (mode === MONTE_CARLO_BASIS_MODES.customInput) return true;
  if (mode === MONTE_CARLO_BASIS_MODES.globalEnvelope) return true;
  if (mode === MONTE_CARLO_BASIS_MODES.modifiedPresetLocal) {
    return origin ? isParameterEditedFromPreset(id, origin) : true;
  }
  return false;
}

// Block Monte Carlo only when a sampled visible-bound field has impossible bounds.
function getMonteCarloBoundsBlockingErrors(boundsDescriptor = getMonteCarloBoundsDescriptor(), distribution) {
  const mode = boundsDescriptor.mode;
  const origin = getScenarioOriginPreset();
  const errors = getStatisticalControlErrors(boundsDescriptor, distribution);
  const missing = getMissingSamplingBounds(boundsDescriptor);
  if (missing) errors.push(missing);

  for (const id of getMonteCarloSampledParameterIds(boundsDescriptor)) {
    if (!parameterUsesVisibleBoundsForSampling(id, mode, origin)) continue;
    const minEl = byId(id + '_min');
    const maxEl = byId(id + '_max');
    if (!minEl || !maxEl) continue;

    const central = rawNumber(id, NaN);
    const lo = rawNumber(id + '_min', NaN);
    const hi = rawNumber(id + '_max', NaN);
    if (!Number.isFinite(central) || !Number.isFinite(lo) || !Number.isFinite(hi)) continue;

    const label = getValidationLabel(id);
    if (lo > hi) {
      errors.push({
        id,
        kind: 'min-gt-max',
        text: `${label}: minimum ${formatValidationValue(lo)} is greater than maximum ${formatValidationValue(hi)}.`
      });
    } else if (central < lo || central > hi) {
      errors.push({
        id,
        kind: 'central-outside',
        text: `${label}: central value ${formatValidationValue(central)} is outside its min/max range [${formatValidationValue(lo)}, ${formatValidationValue(hi)}].`
      });
    }
  }

  return errors;
}

function getMonteCarloBlockingWarningText(errors) {
  return (
    'Monte Carlo cannot run until these bounds are corrected: ' +
    errors.map(e => e.text).join(' ') +
    ' Deterministic output is still shown.'
  );
}

function getPresetLocalWidth(id) {
  const key = PRESET_LOCAL_PARAM_WIDTHS[id] || 'medium';
  return PRESET_LOCAL_WIDTH_PROFILES[key] || PRESET_LOCAL_WIDTH_PROFILES.medium;
}

function buildPresetLocalBounds(id, meanVal, isProbability, isPositive) {
  const width = getPresetLocalWidth(id);

  if (isProbability) {
    const m = clamp01(meanVal);
    if (m <= 0 || m >= 1) return { lo: m, hi: m, basis: 'scenario-local' };

    const halfWidth = width.probabilityLogitHalfWidth;
    const center = logit(m);
    return {
      lo: logistic(center - halfWidth),
      hi: logistic(center + halfWidth),
      basis: 'scenario-local'
    };
  }

  if (isPositive) {
    const m = Math.max(0, meanVal);
    if (m <= 0) return { lo: 0, hi: 0, basis: 'scenario-local' };
    const halfWidth = width.positiveLogHalfWidth;
    return {
      lo: m / Math.exp(halfWidth),
      hi: m * Math.exp(halfWidth),
      basis: 'scenario-local'
    };
  }

  return { lo: meanVal, hi: meanVal, basis: 'fixed' };
}

function getPresetLocalCentralValue(id, boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  if (boundsDescriptor.mode !== MONTE_CARLO_BASIS_MODES.presetLocal) return NaN;
  const sourcePreset = boundsDescriptor.sourcePreset || getPresetLocalSourcePreset();
  const preset = sourcePreset && PRESETS[sourcePreset] ? PRESETS[sourcePreset] : null;
  if (!preset || !Object.prototype.hasOwnProperty.call(preset, id)) return NaN;
  const value = Number(preset[id]);
  return Number.isFinite(value) ? value : NaN;
}

function getInputsForBoundsDescriptor(boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  const sourcePreset =
    boundsDescriptor.mode === MONTE_CARLO_BASIS_MODES.presetLocal
      ? boundsDescriptor.sourcePreset || getPresetLocalSourcePreset()
      : null;
  const preset = sourcePreset && PRESETS[sourcePreset] ? PRESETS[sourcePreset] : null;

  if (!preset) return getInputs();

  const inputs = {
    _moon_tilt_dependence_percent: getMoonTiltDependencePercent(),
    N_GHZ: Number(preset.N_GHZ),
    f_sun_type: Number(preset.f_sun_type),
    f_sun_age: Number(preset.f_sun_age),
    N_p_star: Number(preset.N_p_star),
    f_composition: Number(preset.f_composition),
    f_orbit: Number(preset.f_orbit),
    f_stability: Number(preset.f_stability),
    f_magnetosphere: Number(preset.f_magnetosphere),
    f_lunar_stability: Number(preset.f_lunar_stability),
    f_size: Number(preset.f_size),
    f_rotation: Number(preset.f_rotation),
    f_tilt: Number(preset.f_tilt),
    f_H2O: preset.enableH2O !== false ? Number(preset.f_H2O) : 1,
    f_CHNOPS: preset.enableCHNOPS === true ? Number(preset.f_CHNOPS) : 1,
    f_complex_life: preset.enableComplex ? Number(preset.f_complex_life) : 1,
    f_x: preset.enableX ? Number(preset.f_x) : 1
  };
  RESEARCH_FILTER_DEFINITIONS.forEach(definition => {
    if (!isResearchFilterEnabled(definition.id)) inputs[definition.id] = 1;
  });
  return inputs;
}

// Single source of truth for the inputs used by every deterministic calculation.
// Preset-local behaviour is preserved for all non-N_GHZ parameters, but N_GHZ is
// always replaced with the resolved effective value whenever the active source is
// not manual (i.e. simple Galaxy X scaling or the radial GHZ integrator). This keeps
// calculateDeterministic(), getCurrentDeterministicPlanets() and the Monte Carlo
// deterministic-at-run figure consistent with how N_GHZ is actually sampled.
function resolveInputsForCalculation(boundsDescriptor = null) {
  const base = boundsDescriptor
    ? getInputsForBoundsDescriptor(boundsDescriptor)
    : getInputs();
  const occurrenceMode = getActiveOccurrenceMode();
  const resolved = {
    ...base,
    _occurrence_mode: occurrenceMode
  };

  if (isResearchFilterEnabled('N_GHZ') && getNGHZSource() !== 'manual_raw_N_GHZ') {
    return { ...resolved, N_GHZ: getEffectiveNGHZ().value };
  }
  return resolved;
}
globalThis.resolveInputsForCalculation = resolveInputsForCalculation;

function resolveNGHZForSimulationDraw(draw) {
  if (!isResearchFilterEnabled('N_GHZ')) return 1;
  const effective = getEffectiveNGHZ();
  if (effective && effective.source !== 'manual_raw_N_GHZ') {
    return Number(effective.value); // Never switch an invalid replacement to the manual prior.
  }
  return draw('N_GHZ');
}

function buildRawInputValueSnapshot(ids = BASE_SAMPLE_IDS) {
  const snapshot = {};
  ids.forEach(id => {
    snapshot[id] = {
      value: rawNumber(id, null),
      min: rawNumber(id + '_min', null),
      max: rawNumber(id + '_max', null)
    };
  });
  return snapshot;
}

function buildResolvedModelState(options = {}) {
  const scenario = getScenarioState();
  const simulationOptions = options.simulationOptions || getSimulationOptions();
  const boundsDescriptor = options.boundsDescriptor || getMonteCarloBoundsDescriptor(simulationOptions);
  const requestedMcMode = normalizeMonteCarloBasisMode(simulationOptions.mcMode);
  const resolvedMcMode = boundsDescriptor.mode || resolveMonteCarloBasisMode(simulationOptions);
  const visibleInputs = getInputs();
  const preAdvancedCalculationInputs = resolveInputsForCalculation(boundsDescriptor);
  const finalCalculationInputs = applyAdvancedModules(preAdvancedCalculationInputs);
  const effectiveNGHZ = getEffectiveNGHZ();
  const occurrenceMode = getActiveOccurrenceMode();
  const occurrenceTermPreAdvanced = resolveOccurrenceTerm(preAdvancedCalculationInputs);
  const occurrenceTermFinal = resolveOccurrenceTerm(finalCalculationInputs);
  const activeOccurrence = getActiveOccurrenceSummary(finalCalculationInputs);
  const factorizedOccurrenceTerm = resolveOccurrenceTerm(visibleInputs);
  const warnings = [];

  if (requestedMcMode === MONTE_CARLO_BASIS_MODES.presetLocal && resolvedMcMode !== requestedMcMode) {
    warnings.push({
      code: 'MC_PRESET_LOCAL_DOWNGRADED',
      text: 'Requested preset-local Monte Carlo was resolved to the modified/current-input basis because the visible scenario is not a clean named preset.'
    });
  }

  if (isGalaxySettingsEnabled) {
    warnings.push({
      code: 'GALAXY_SETTINGS_OVERRIDE_ACTIVE',
      text: 'Custom Galaxy X settings are enabled; resolved N_GHZ may differ from the visible raw N_GHZ field.'
    });
  }

  return {
    version: '2.22.2',
    baseScenarioId: scenario.originPreset || (scenario.isPreset ? activePreset : 'custom'),
    baseScenarioLabel: scenario.label,
    scenarioState: scenario.state,
    scenarioModified: !!scenario.isModified,
    rawInputValues: buildRawInputValueSnapshot(),
    visibleInputValues: visibleInputs,
    preAdvancedCalculationInputValues: preAdvancedCalculationInputs,
    finalEffectiveCalculationInputValues: finalCalculationInputs,
    calculationInputValues: finalCalculationInputs,
    N_GHZ_used: finalCalculationInputs.N_GHZ,
    N_GHZ_source: isResearchFilterEnabled('N_GHZ') || getRadialSamplingPlan().active
      ? effectiveNGHZ.source : 'excluded_research_filter',
    N_GHZ_metadata: effectiveNGHZ.metadata,
    conditionalPhysics: getConditionalPhysicsSnapshot(),
    moonTiltDependence: getConditionalStatus('tilt') === 'active' ? null : getMoonTiltJointDetails(
      finalCalculationInputs.f_lunar_stability,
      finalCalculationInputs.f_tilt,
      finalCalculationInputs._moon_tilt_dependence_percent ?? null
    ),
    radialGHZ: getRadialGHZExportSummary(),
    galacticDensitySource: getGalacticDensitySourceSnapshot(),
    modelDiagnostics: getGalacticModelDiagnostics(),
    radialDistanceGeometry: getRadialDistanceGeometry(),
    distanceComparisonGeometry: getComparisonDistanceGeometry(),
    distanceApplicability: getDistanceApplicability(),
    distanceStatistic: getDistanceApplicability().applicable ? 'finite-region Poisson E[D | N >= 1]' : null,
    detectionGeometry: getDetectionGeometry(),
    detectionReachRule: 'independent assumed sharp search radius H (light-years), not derived from the emission duration L',
    detectionTemporalRule: 'p_arrive(d) = max(0, min(L, T_gal - d)) / T_gal, with T_gal = 13.5e9 years and d in light-years; integrated over distance when nonconstant',
    enabledResearchFilters: getResearchFilterState(),
    occurrenceMode,
    occurrenceOverlayMode: getAstronomyPriorModel().key,
    activeOccurrenceTerms: activeOccurrence.active_occurrence_terms,
    activeOccurrenceLabel: activeOccurrence.active_occurrence_term?.replaceAll(' * ', ' × ') || null,
    occurrenceTerm_preAdvanced: occurrenceTermPreAdvanced,
    occurrenceTerm_finalUsed: occurrenceTermFinal,
    occurrenceTerm_used: occurrenceTermFinal,
    etaEarth_used: null,
    factorizedOccurrenceTerm_visible: factorizedOccurrenceTerm,
    replacedTerms: [],
    absorbedTerms: [],
    galaxyOverrideActive: !!isGalaxySettingsEnabled,
    galaxyScalingMode,
    monteCarlo: {
      requestedBasisMode: requestedMcMode,
      resolvedBasisMode: resolvedMcMode,
      boundsLabel: boundsDescriptor.label,
      uncertaintyBasisLabel: boundsDescriptor.uncertaintyBasisLabel,
      sourcePreset: boundsDescriptor.sourcePreset || null,
      engine: simulationOptions.engine,
      correlation: simulationOptions.correlation,
      robustBounds: !!simulationOptions.robustBounds
    },
    warnings
  };
}
globalThis.buildResolvedModelState = buildResolvedModelState;

function normalizeSamplingControlValue(controlId, value, fallback, isProbability, isPositive) {
  const el = byId(controlId);
  const original = el ? el.value : value;
  let normalized = Number.isFinite(value) ? value : fallback;
  let changed = !Number.isFinite(value);
  let reason = changed ? 'Non-numeric input was replaced by the fallback value.' : '';

  if (isProbability && normalized < 0) {
    normalized = 0;
    changed = true;
    reason = 'Probability-like bounds must remain in [0, 1].';
  }
  if (isProbability && normalized > 1) {
    normalized = 1;
    changed = true;
    reason = 'Probability-like bounds must remain in [0, 1].';
  }
  if (isPositive && normalized < 0) {
    normalized = 0;
    changed = true;
    reason = 'Count-like bounds must remain non-negative.';
  }

  if (changed) {
    recordBoundValidationWarning(controlId, original, normalized, reason);
  }

  return normalized;
}

function normalizeProbabilitySamplingState(meanVal, lo, hi) {
  const fallback = Number.isFinite(meanVal) ? meanVal : 0;
  const central = clamp01(fallback);
  let lower = clamp01(Number.isFinite(lo) ? lo : central);
  let upper = clamp01(Number.isFinite(hi) ? hi : central);

  if (lower > upper) [lower, upper] = [upper, lower];

  const fixed = lower === upper;
  const fixedValue = fixed ? clamp(central, lower, upper) : null;
  const boundaryWithWidth = !fixed && (central === 0 || central === 1);
  // Only true 0 and 1 need finite substitutes. Keep those substitutes
  // outside the central value even in very narrow rare-event intervals.
  const guard = distance => Math.max(Number.MIN_VALUE, Math.min(1e-9, distance / 2));
  const logitLo = lower === 0 ? guard(central > 0 ? central : upper) : lower;
  const logitHi = upper === 1
    ? Math.min(1 - Number.EPSILON / 2, 1 - guard(central < 1 ? 1 - central : 1 - lower))
    : upper;

  return {
    meanVal: central,
    lo: lower,
    hi: upper,
    fixed,
    fixedValue,
    boundaryWithWidth,
    logitLo,
    logitHi,
    canUseLogit: logitHi > logitLo
  };
}
globalThis.normalizeProbabilitySamplingState = normalizeProbabilitySamplingState;

function recordProbabilityBoundaryWithWidthWarning(id, meanVal, lo, hi) {
  recordBoundValidationWarning(
    id,
    meanVal,
    `${lo}..${hi}`,
    'Central probability is exactly at a 0/1 boundary while the interval has width; sampling uses the declared interval, but this is a boundary-width probabilistic assumption rather than an ordinary interior logit-normal case.',
    'PROBABILITY_BOUNDARY_WITH_WIDTH'
  );
}

function getParamSamplingState(id, boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  if (Object.hasOwn(RADIAL_SAMPLING_FIELDS, id)) return getRadialSamplingState(id);
  const isProbability = PROBABILITY_FIELDS.has(id);
  const isPositive = POSITIVE_FIELDS.has(id);
  const presetLocalCentralValue = getPresetLocalCentralValue(id, boundsDescriptor);

  if (Number.isFinite(presetLocalCentralValue)) {
    const meanVal = isProbability
      ? clamp01(presetLocalCentralValue)
      : isPositive
        ? Math.max(0, presetLocalCentralValue)
        : presetLocalCentralValue;
    const local = buildPresetLocalBounds(id, meanVal, isProbability, isPositive);
    return {
      meanVal,
      lo: local.lo,
      hi: local.hi,
      isProbability,
      isPositive,
      hasBounds: true,
      basis: local.basis || 'scenario-local'
    };
  }

  let meanVal = rawNumber(id, NaN);
  const minEl = byId(id + '_min');
  const maxEl = byId(id + '_max');

  if (!Number.isFinite(meanVal)) meanVal = 0;

  if (!minEl || !maxEl) {
    meanVal = normalizeSamplingControlValue(id, meanVal, 0, isProbability, isPositive);
    return {
      meanVal,
      lo: meanVal,
      hi: meanVal,
      isProbability,
      isPositive,
      hasBounds: false,
      basis: 'fixed'
    };
  }

  meanVal = normalizeSamplingControlValue(id, meanVal, 0, isProbability, isPositive);
  let lo = normalizeSamplingControlValue(id + '_min', rawNumber(id + '_min', meanVal), meanVal, isProbability, isPositive);
  let hi = normalizeSamplingControlValue(id + '_max', rawNumber(id + '_max', meanVal), meanVal, isProbability, isPositive);

  if (lo > hi) {
    recordBoundValidationWarning(
      id,
      `${lo} > ${hi}`,
      `${hi}..${lo}`,
      'Minimum was greater than maximum; the interval endpoints were swapped before sampling.'
    );
    [lo, hi] = [hi, lo];
  }

  const configuredLo = lo;
  const configuredHi = hi;
  if (meanVal < lo) {
    recordBoundIntervalWarning(id, meanVal, configuredLo, configuredHi);
    lo = meanVal;
  }
  if (meanVal > hi) {
    recordBoundIntervalWarning(id, meanVal, configuredLo, configuredHi);
    hi = meanVal;
  }

  let basis = 'visible-input-bounds';
  if (boundsDescriptor.mode === MONTE_CARLO_BASIS_MODES.presetLocal) {
    const local = buildPresetLocalBounds(id, meanVal, isProbability, isPositive);
    lo = local.lo;
    hi = local.hi;
    basis = local.basis || 'scenario-local';
  } else if (boundsDescriptor.mode === MONTE_CARLO_BASIS_MODES.modifiedPresetLocal) {
    // Edited fields use visible bounds; untouched preset fields keep their preset-local bands.
    const origin = getScenarioOriginPreset();
    if (origin && !isParameterEditedFromPreset(id, origin)) {
      const local = buildPresetLocalBounds(id, meanVal, isProbability, isPositive);
      lo = local.lo;
      hi = local.hi;
      basis = local.basis || 'scenario-local';
    } else {
      basis = 'visible-input-bounds';
    }
  } else if (boundsDescriptor.mode === MONTE_CARLO_BASIS_MODES.globalEnvelope) {
    basis = 'global-envelope';
  }

  if (lo > hi) [lo, hi] = [hi, lo];

  if (isProbability) {
    const probabilityState = normalizeProbabilitySamplingState(meanVal, lo, hi);
    if (probabilityState.boundaryWithWidth) {
      recordProbabilityBoundaryWithWidthWarning(id, probabilityState.meanVal, probabilityState.lo, probabilityState.hi);
    }
  }

  return {
    meanVal,
    lo,
    hi,
    isProbability,
    isPositive,
    hasBounds: true,
    basis
  };
}

function erfApprox(x) {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t);
  return sign * (1 - poly * Math.exp(-ax * ax));
}

function normalCdf(x) {
  return 0.5 * (1 + erfApprox(x / Math.SQRT2));
}

function inverseNormalCdf(p) {
  const q = clamp(p, 1e-12, 1 - 1e-12);
  const a = [
    -3.969683028665376e1,
    2.209460984245205e2,
    -2.759285104469687e2,
    1.38357751867269e2,
    -3.066479806614716e1,
    2.506628277459239
  ];
  const b = [
    -5.447609879822406e1,
    1.615858368580409e2,
    -1.556989798598866e2,
    6.680131188771972e1,
    -1.328068155288572e1
  ];
  const c = [
    -7.784894002430293e-3,
    -3.223964580411365e-1,
    -2.400758277161838,
    -2.549732539343734,
    4.374664141464968,
    2.938163982698783
  ];
  const d = [
    7.784695709041462e-3,
    3.224671290700398e-1,
    2.445134137142996,
    3.754408661907416
  ];
  const plow = 0.02425;
  const phigh = 1 - plow;

  if (q < plow) {
    const r = Math.sqrt(-2 * Math.log(q));
    return (
      (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) /
      ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1)
    );
  }

  if (q > phigh) {
    const r = Math.sqrt(-2 * Math.log(1 - q));
    return -(
      (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) /
      ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1)
    );
  }

  const r = q - 0.5;
  const s = r * r;
  return (
    (((((a[0] * s + a[1]) * s + a[2]) * s + a[3]) * s + a[4]) * s + a[5]) *
    r /
    (((((b[0] * s + b[1]) * s + b[2]) * s + b[3]) * s + b[4]) * s + 1)
  );
}

function sampleNormalBounded(meanVal, lo, hi, rng = Math.random) {
  return sampleNormalQuantile(meanVal, lo, hi, rng());
}

const medianAnchoredCenterCache = new Map();

// In a remote tail both endpoint CDFs can round to 0 or 1. Work with
// Q(z+t)/Q(z) instead, where z >= 3 is the nearer endpoint in standard
// deviations, Q is the normal survival function and t points into the tail.
function normalMillsRatio(z) {
  // Laplace continued fraction for Q(z) / phi(z).
  let rest = 0;
  for (let k = 36; k > 0; k--) rest = k / (z + rest);
  return 1 / (z + rest);
}

function logNormalTailRatio(z, t, mills) {
  return -t * (z + 0.5 * t) + Math.log(normalMillsRatio(z + t) / mills);
}

function normalTailQuantile(z, width, u) {
  const mills = normalMillsRatio(z);
  const mass = -Math.expm1(logNormalTailRatio(z, width, mills));
  const logTarget = Math.log1p(-u * mass);
  // Invert the Gaussian exponent first, then use d log Q(x)/dx = -phi(x)/Q(x).
  let t = -2 * logTarget / (z + Math.hypot(z, Math.sqrt(-2 * logTarget)));
  for (let i = 0; i < 5; i++) {
    const atT = normalMillsRatio(z + t);
    const error = -t * (z + 0.5 * t) + Math.log(atT / mills) - logTarget;
    t = clamp(t + error * atT, 0, width);
    if (Math.abs(error) < 1e-14) break;
  }
  return t;
}

function truncatedNormalMedianBalance(center, medianZ, loZ, hiZ, spread) {
  const fromUpper = center >= hiZ;
  const z = (fromUpper ? center - hiZ : loZ - center) / spread;
  if (z >= 3) {
    const d = (fromUpper ? hiZ - medianZ : medianZ - loZ) / spread;
    const mills = normalMillsRatio(z);
    const half = -Math.expm1(logNormalTailRatio(z, d, mills));
    const mass = -Math.expm1(logNormalTailRatio(z, (hiZ - loZ) / spread, mills));
    return (fromUpper ? -1 : 1) * (2 * half / mass - 1);
  }
  return (
    2 * normalCdf((medianZ - center) / spread) -
    normalCdf((loZ - center) / spread) -
    normalCdf((hiZ - center) / spread)
  );
}

function medianAnchoredTruncatedNormalCenter(medianZ, loZ, hiZ, spread) {
  if (
    !Number.isFinite(medianZ) ||
    !Number.isFinite(loZ) ||
    !Number.isFinite(hiZ) ||
    !Number.isFinite(spread) ||
    spread <= 0 ||
    hiZ <= loZ
  ) {
    return medianZ;
  }

  const cacheKey = [medianZ, loZ, hiZ, spread]
    .map(value => Number(value).toPrecision(17))
    .join('|');
  if (medianAnchoredCenterCache.has(cacheKey)) return medianAnchoredCenterCache.get(cacheKey);

  const target = clamp(medianZ, loZ, hiZ);
  // A continuous non-degenerate distribution cannot have an endpoint median.
  // Only for an exact endpoint, use it as the untruncated location.
  if (target === loZ || target === hiZ) {
    medianAnchoredCenterCache.set(cacheKey, target);
    return target;
  }

  const fTarget = truncatedNormalMedianBalance(target, target, loZ, hiZ, spread);
  if (Math.abs(fTarget) < 1e-12) {
    medianAnchoredCenterCache.set(cacheKey, target);
    return target;
  }

  let low = target;
  let high = target;
  const direction = fTarget > 0 ? 1 : -1;
  const initialStep = Math.max(spread, (hiZ - loZ) / 4, 1e-6);

  for (let i = 0; i < 100; i++) {
    const candidate = target + direction * initialStep * Math.pow(2, i);
    const fCandidate = truncatedNormalMedianBalance(candidate, target, loZ, hiZ, spread);
    if (!Number.isFinite(fCandidate)) break;

    if (direction > 0) {
      low = target;
      high = candidate;
      if (fCandidate <= 0) break;
    } else {
      low = candidate;
      high = target;
      if (fCandidate >= 0) break;
    }
  }

  const fLow = truncatedNormalMedianBalance(low, target, loZ, hiZ, spread);
  const fHigh = truncatedNormalMedianBalance(high, target, loZ, hiZ, spread);

  if (!(fLow >= 0 && fHigh <= 0)) {
    throw new RangeError('Unable to bracket the median of this bounded distribution. Check its interval and center.');
  }

  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    const fMid = truncatedNormalMedianBalance(mid, target, loZ, hiZ, spread);
    if (!Number.isFinite(fMid)) throw new RangeError('Non-finite bounded median residual.');
    if (Math.abs(fMid) < 1e-12) {
      if (medianAnchoredCenterCache.size > 1000) medianAnchoredCenterCache.clear();
      medianAnchoredCenterCache.set(cacheKey, mid);
      return mid;
    }
    if (fMid > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const center = (low + high) / 2;
  if (medianAnchoredCenterCache.size > 1000) medianAnchoredCenterCache.clear();
  medianAnchoredCenterCache.set(cacheKey, center);
  return center;
}

function sampleMedianAnchoredTruncatedNormalZ(medianZ, loZ, hiZ, spread, u) {
  if (hiZ <= loZ) return clamp(medianZ, loZ, hiZ);

  const center = medianAnchoredTruncatedNormalCenter(medianZ, loZ, hiZ, spread);
  const q = clamp(u, 1e-12, 1 - 1e-12);
  const fromUpper = center >= hiZ;
  const z = (fromUpper ? center - hiZ : loZ - center) / spread;
  if (z >= 3) {
    const t = normalTailQuantile(z, (hiZ - loZ) / spread, fromUpper ? 1 - q : q);
    return clamp(fromUpper ? hiZ - spread * t : loZ + spread * t, loZ, hiZ);
  }
  const cdfLo = normalCdf((loZ - center) / spread);
  const cdfHi = normalCdf((hiZ - center) / spread);
  const span = cdfHi - cdfLo;
  if (!(span > 0)) throw new RangeError('Unresolvable input interval for bounded sampling.');

  const p = cdfLo + q * span;
  return clamp(center + spread * inverseNormalCdf(p), loZ, hiZ);
}

function sampleLogNormalBounded(meanVal, lo, hi, rng = Math.random) {
  if (meanVal <= 0) return 0;
  return sampleLogNormalQuantile(meanVal, lo, hi, rng());
}

function sampleLogitNormalBounded(meanVal, lo, hi, rng = Math.random) {
  return sampleLogitNormalQuantile(meanVal, lo, hi, lo === hi ? 0.5 : rng());
}

function sampleNormalQuantile(meanVal, lo, hi, u) {
  if (hi <= lo) return clamp(meanVal, lo, hi);
  // Work in interval units. An absolute SD floor can overwhelm small priors.
  const width = hi - lo;
  const center = (meanVal - lo) / width;
  const sd = getSamplingUncertaintyFraction() / 2;
  const cdfLo = normalCdf(-center / sd);
  const cdfHi = normalCdf((1 - center) / sd);
  const p = cdfLo + u * (cdfHi - cdfLo);
  return clamp(meanVal + width * (sd * inverseNormalCdf(p)), lo, hi);
}

function sampleLogNormalQuantile(meanVal, lo, hi, u) {
  if (meanVal <= 0) return 0;
  if (hi <= lo) return clamp(meanVal, lo, hi);

  // Compute log(1 + CV²) without squaring dimensional values. The relative
  // spread floor is 10%; zero as a lower limit means machine-positive support.
  const medianZ = Math.log(meanVal);
  const loZ = Math.log(lo > 0 ? lo : Number.MIN_VALUE);
  const hiZ = Math.log(hi);
  const logCv = Math.max(Math.log(hi - lo) - medianZ + Math.log(getSamplingUncertaintyFraction() / 2), Math.log(0.1));
  const sigma = Math.sqrt(2 * Math.max(logCv, 0) + Math.log1p(Math.exp(-2 * Math.abs(logCv))));

  return clamp(Math.exp(sampleMedianAnchoredTruncatedNormalZ(medianZ, loZ, hiZ, sigma, u)), lo, hi);
}

function sampleLogitNormalQuantile(meanVal, lo, hi, u) {
  const state = normalizeProbabilitySamplingState(meanVal, lo, hi);
  if (state.fixed) return state.fixedValue;
  if (u === 0.5 && meanVal > state.lo && meanVal < state.hi) return meanVal;
  if (!state.canUseLogit) return clamp(state.meanVal, state.lo, state.hi);
  const lo2 = state.logitLo;
  const hi2 = state.logitHi;
  const m = clamp(state.meanVal, lo2, hi2);
  const uncertaintyFraction = getSamplingUncertaintyFraction();

  const spread = Math.max((logit(hi2) - logit(lo2)) * uncertaintyFraction / 2, 1e-6);
  const medianZ = logit(m);
  const loZ = logit(lo2);
  const hiZ = logit(hi2);

  return clamp(logistic(sampleMedianAnchoredTruncatedNormalZ(medianZ, loZ, hiZ, spread, u)), state.lo, state.hi);
}

function sampleUniformCentered(meanVal, lo, hi, isProbability, isPositive, u) {
  if (isProbability && lo > 0 && hi < 1) {
    const center = logit(clamp(meanVal, lo, hi));
    const loZ = logit(lo);
    const hiZ = logit(hi);
    const spanLo = Math.abs(center - loZ);
    const spanHi = Math.abs(hiZ - center);
    const halfWidth = Math.min(spanLo, spanHi);
    if (halfWidth > 0) {
      return logistic(center - halfWidth + u * 2 * halfWidth);
    }
  }

  if (isPositive && meanVal > 0 && lo > 0 && hi > lo) {
    const center = Math.log(meanVal);
    const loZ = Math.log(lo);
    const hiZ = Math.log(hi);
    const spanLo = Math.abs(center - loZ);
    const spanHi = Math.abs(hiZ - center);
    const halfWidth = Math.min(spanLo, spanHi);
    if (halfWidth > 0) {
      return Math.exp(center - halfWidth + u * 2 * halfWidth);
    }
  }

  return lo + u * (hi - lo);
}

// A half-normal in log distance to the chosen centre, truncated at each
// endpoint. Use just the supported side at a boundary, never a point mass.
function sampleSplitLogProbability(m, lo, hi, u) {
  if (lo === hi) return lo;
  if (!(0 < lo && lo <= m && m <= hi && hi <= 1)) throw new RangeError('Invalid split-log probability range.');
  if (u <= 0) return lo;
  if (u >= 1) return hi;
  if (u === 0.5 && lo < m && m < hi) return m;
  const left = m === hi || (m !== lo && u < 0.5);
  const rank = m === hi ? 1 - u : m === lo ? u : Math.abs(2 * u - 1);
  const width = getSamplingUncertaintyFraction() / 2;
  const z = Math.max(0, inverseNormalCdf(0.5 + rank * (normalCdf(1 / width) - 0.5)));
  const logM = Math.log(m);
  return clamp(Math.exp(logM + (Math.log(left ? lo : hi) - logM) * width * z), lo, hi);
}

function sampleParam(id, dist, rng = Math.random, boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  const { meanVal, lo, hi, isProbability, isPositive, hasBounds, basis } = getParamSamplingState(id, boundsDescriptor);

  if (!hasBounds) return meanVal;
  if (hi <= lo) return clamp(meanVal, lo, hi);

  if (dist === 'uniform') {
    if (basis === 'scenario-local') return sampleUniformCentered(meanVal, lo, hi, isProbability, isPositive, rng());
    return lo + rng() * (hi - lo);
  }

  if (isProbability) {
    if (dist === 'lognormal' && id === 'f_complex_life' && getComplexLifeSampling() === 'splitLog') {
      return sampleSplitLogProbability(meanVal, lo, hi, rng());
    }
    if (dist === 'lognormal') return sampleLogitNormalBounded(meanVal, lo, hi, rng);
    return sampleNormalBounded(meanVal, lo, hi, rng);
  }

  if (dist === 'lognormal' && lo >= 0) {
    return sampleLogNormalBounded(meanVal, lo, hi, rng);
  }

  return sampleNormalBounded(meanVal, lo, hi, rng);
}

function sampleParamFromQuantile(id, dist, u, boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  const { meanVal, lo, hi, isProbability, isPositive, hasBounds, basis } = getParamSamplingState(id, boundsDescriptor);

  if (!hasBounds) return meanVal;
  if (hi <= lo) return clamp(meanVal, lo, hi);

  if (dist === 'uniform') {
    if (basis === 'scenario-local') return sampleUniformCentered(meanVal, lo, hi, isProbability, isPositive, u);
    return lo + u * (hi - lo);
  }

  if (isProbability) {
    if (dist === 'lognormal' && id === 'f_complex_life' && getComplexLifeSampling() === 'splitLog') {
      return sampleSplitLogProbability(meanVal, lo, hi, u);
    }
    if (dist === 'lognormal') return sampleLogitNormalQuantile(meanVal, lo, hi, u);
    return sampleNormalQuantile(meanVal, lo, hi, u);
  }

  if (dist === 'lognormal' && lo >= 0) {
    return sampleLogNormalQuantile(meanVal, lo, hi, u);
  }

  return sampleNormalQuantile(meanVal, lo, hi, u);
}

function buildLatinHypercubeSequence(iterations, rng = Math.random) {
  return shuffleInPlace(
    Array.from({ length: iterations }, (_, idx) => (idx + rng()) / iterations),
    rng
  );
}

function createParameterSampler(engine, dist, iterations, rng = Math.random, boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  const activeIds = new Set(getMonteCarloSampledParameterIds(boundsDescriptor));
  if (engine !== 'lhs') {
    return {
      activeIds,
      startIteration() {},
      sample(id) {
        return sampleParam(id, dist, rng, boundsDescriptor);
      }
    };
  }

  const plans = {};
  // Reserve the legacy per-ID strata in their original order for replay.
  // No replaced card is evaluated, regardless of its bounds.
  SAMPLABLE_PARAM_IDS.forEach(id => {
    plans[id] = buildLatinHypercubeSequence(iterations, rng);
  });
  const radial = getRadialSamplingPlan();
  if (radial.total) plans.adv_N_total_stars = buildLatinHypercubeSequence(iterations, rng);
  if (radial.scale) plans.adv_scale_length = buildLatinHypercubeSequence(iterations, rng);

  let iterationIndex = 0;

  return {
    activeIds,
    startIteration(index) {
      iterationIndex = index;
    },
    sample(id) {
      const plan = plans[id];
      const u = plan && Number.isFinite(plan[iterationIndex]) ? plan[iterationIndex] : rng();
      return sampleParamFromQuantile(id, dist, u, boundsDescriptor);
    }
  };
}

function getParamBoundValue(id, side, boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  const { lo, hi } = getParamSamplingState(id, boundsDescriptor);
  return side === 'low' ? lo : hi;
}

function getGalaxyEarthDistance() {
  return Math.max(0, rawNumber('galaxy-earth-distance', 0));
}

function applyBaseCorrelationModel(sampledInputs, meanInp, correlationModel = 'independent', boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  const s = { ...sampledInputs };
  if (isResearchFilterEnabled('f_magnetosphere')) s.f_magnetosphere = clamp01(s.f_magnetosphere);
  if (isResearchFilterEnabled('f_tilt')) s.f_tilt = clamp01(s.f_tilt);

  if (correlationModel === 'independent') {
    return s;
  }

  const shift = (target, driver, slope) => {
    if (!parameterEnabledForBoundsDescriptor(target, boundsDescriptor) ||
        !parameterEnabledForBoundsDescriptor(driver, boundsDescriptor)) return;
    const { lo, hi, hasBounds } = getParamSamplingState(target, boundsDescriptor);
    if (!hasBounds || hi <= lo) return;
    const delta = s[driver] - meanInp[driver];
    s[target] = clamp(s[target] + slope * delta, lo, hi);
  };
  if (!isAdvancedResearchModuleEnabled('radiusValley')) {
    shift('f_magnetosphere', 'f_size', 0.1);
  }
  if (!isAdvancedResearchModuleEnabled('spinObliquity') && getConditionalStatus('tilt') !== 'active') {
    shift('f_tilt', 'f_lunar_stability', 0.2);
  }

  return s;
}

function sampleBaseInputs(dist, sampler = null, correlationModel = 'independent', boundsDescriptor = getMonteCarloBoundsDescriptor(), radialCentralInputs = null) {
  // Avoid re-integrating the central disk twice per draw. The advanced stage
  // replaces this central count with the actual draw's matched integral.
  const meanInp = radialCentralInputs || getInputsForBoundsDescriptor(boundsDescriptor);
  const draw = id => (sampler ? sampler.sample(id) : sampleParam(id, dist, Math.random, boundsDescriptor));
  const active = sampler?.activeIds || new Set(getMonteCarloSampledParameterIds(boundsDescriptor));
  const drawActive = id => active.has(id) ? draw(id) : 1;
  const occurrenceMode = getActiveOccurrenceMode();

  const s = {
    _moon_tilt_dependence_percent: getMoonTiltDependencePercent(),
    N_GHZ: radialCentralInputs?.N_GHZ ?? resolveNGHZForSimulationDraw(draw),
    f_sun_type: drawActive('f_sun_type'),
    f_sun_age: drawActive('f_sun_age'),
    N_p_star: drawActive('N_p_star'),
    f_composition: drawActive('f_composition'),
    f_orbit: drawActive('f_orbit'),
    f_stability: drawActive('f_stability'),
    f_magnetosphere: drawActive('f_magnetosphere'),
    f_size: drawActive('f_size'),
    f_lunar_stability: drawActive('f_lunar_stability'),
    f_rotation: drawActive('f_rotation'),
    f_tilt: getConditionalStatus('tilt') === 'active' ? 1 : drawActive('f_tilt'),
    f_H2O: drawActive('f_H2O'),
    f_CHNOPS: drawActive('f_CHNOPS'),
    f_complex_life: drawActive('f_complex_life'),
    f_x: drawActive('f_x'),
    _occurrence_mode: occurrenceMode
  };

  return applyBaseCorrelationModel(s, meanInp, correlationModel, boundsDescriptor);
}

function sampleAdvanced(dist, sampler = null, boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  const s = {};
  const draw = id => (sampler ? sampler.sample(id) : sampleParam(id, dist, Math.random, boundsDescriptor));
  const radial = getRadialSamplingPlan();
  if (radial.total) s.adv_N_total_stars = draw('adv_N_total_stars');
  if (radial.scale) s.adv_scale_length = draw('adv_scale_length');
  if (!ADV.enabled) return s;

  if (ADV.modules.atmRet.enabled && getConditionalStatus('atmosphere') !== 'active') s._f_atm_ret = draw('adv_f_atm_ret');

  if (ADV.modules.volatileSplit.enabled && parameterEnabledForBoundsDescriptor('f_H2O', boundsDescriptor)) {
    s.f_H2O = draw('adv_f_vol_del');
    s.f_H2O_ret = draw('adv_f_wat_ret');
  }

  if (ADV.modules.longterm.enabled) {
    s._f_tect = draw('adv_f_tect');
    s._f_radio = draw('adv_f_radio');
    s._f_clim = draw('adv_f_clim');
  }

  if (ADV.modules.spaceWeather.enabled) s._f_xuv_quiet = draw('adv_f_xuv');
  if (ADV.modules.prebioticUV.enabled) s._f_uv = draw('adv_f_uv');
  if (ADV.modules.binary.enabled) s._f_binary = draw('adv_f_binary');
  if (ADV.modules.radiation.enabled) s._f_rad = draw('adv_f_rad');
  if (ADV.modules.radiusValley.enabled) {
    s.f_composition = draw('adv_P_rocky');
  }

  return s;
}

// Use exactly the same active/replaced inputs and transformations as the
// sampler. Do not reverse a weight for decreasing mixtures: these are input
// scenarios, not optimizations over the admissible parameter space.
function endpointSampler(side, boundsDescriptor) {
  return {
    activeIds: new Set(getMonteCarloSampledParameterIds(boundsDescriptor)),
    sample: id => getParamBoundValue(id, side, boundsDescriptor)
  };
}

function buildEnvelopeBaseInputs(side, correlationModel = 'independent', boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  return sampleBaseInputs(null, endpointSampler(side, boundsDescriptor), correlationModel, boundsDescriptor);
}

function buildEnvelopeAdvancedInputs(side, boundsDescriptor = getMonteCarloBoundsDescriptor()) {
  return sampleAdvanced(null, endpointSampler(side, boundsDescriptor), boundsDescriptor);
}

function computeSimulationEnvelope(options = getSimulationOptions()) {
  const descriptor = getMonteCarloBoundsDescriptor(options);
  const lowBase = buildEnvelopeBaseInputs('low', options.correlation, descriptor);
  const highBase = buildEnvelopeBaseInputs('high', options.correlation, descriptor);
  const lowAdv = buildEnvelopeAdvancedInputs('low', descriptor);
  const highAdv = buildEnvelopeAdvancedInputs('high', descriptor);

  const low = computePlanetsAdvanced(applyAdvancedModules(lowBase, lowAdv));
  const high = computePlanetsAdvanced(applyAdvancedModules(highBase, highAdv));

  return {
    kind: 'two_endpoint_scenarios',
    isBound: false,
    allLower: low,
    allUpper: high,
    // Historical ordered keys, not extrema of the model.
    low: Math.min(low, high),
    high: Math.max(low, high),
    coverage: getRobustEnvelopeCoverageDescriptor(descriptor)
  };
}

function getHostChannelFractions() {
  let fG = clamp01(pf('adv_f_G'));
  let fK = clamp01(pf('adv_f_K'));
  let fM = clamp01(pf('adv_f_M'));

  const sum = fG + fK + fM;

  
  if (sum > 1 && sum > 0) {
    fG /= sum;
    fK /= sum;
    fM /= sum;
  }

  return { fG, fK, fM };
}

function computeHostChannels(omitMLock = false, omitActivity = false) {
  const { fG, fK, fM } = getHostChannelFractions();

  const activity = type => omitActivity ? 1 : pf(`adv_w_${type}_act`);
  const sG = clamp(pf('adv_w_G_hz') * activity('G'), 0, 1);
  const sK = clamp(pf('adv_w_K_hz') * activity('K'), 0, 1);
  const sM = clamp(
    pf('adv_w_M_hz') * activity('M') * (omitMLock ? 1 : pf('adv_w_M_lock')),
    0,
    1
  );

  return {
    G: fG * sG,
    K: fK * sK,
    M: fM * sM,
    total: clamp01(fG * sG + fK * sK + fM * sM),
    fractions: { fG, fK, fM }
  };
}

// P(spin | host survives) uses the post-selection host mix. Cap each
// channel separately: a boost cannot transfer excess survival to other types.
function computeSpinSurvival(channels, lunarStability) {
  const moon = isResearchFilterEnabled('f_lunar_stability') ? clamp01(lunarStability || 0) : 0;
  const boost = 1 + (Math.max(1, pf('adv_moon_boost')) - 1) * moon;
  const survival = type => clamp01(clamp01(pf(`adv_f_spin_${type}`)) * boost);
  const G = survival('G');
  if (!channels) return { moon, boost, G, conditional: G };
  const K = survival('K');
  const M = survival('M');
  const joint = channels.G * G + channels.K * K + channels.M * M;
  const conditional = channels.total > 0 ? clamp01(joint / channels.total) : 0;
  return { moon, boost, G, K, M, conditional };
}

const RADIAL_GHZ_METALLICITY_INTERCEPT_DEX = 0.5;
const RADIAL_GHZ_METALLICITY_GRADIENT_DEX_PER_KPC = -0.07;
const RADIAL_GHZ_METALLICITY_TRANSITION_DEX = 0.05;
const RADIAL_GHZ_SN_SURVIVAL_SLOPE_PER_KPC = 0.8;
const RADIAL_GHZ_SN_SURVIVAL_MIDPOINT_KPC = 4;

function radialGHZMetallicityDex(R) {
  return RADIAL_GHZ_METALLICITY_INTERCEPT_DEX + RADIAL_GHZ_METALLICITY_GRADIENT_DEX_PER_KPC * R;
}

function radialGHZMetallicityWeight(R, metThresh) {
  const feH = radialGHZMetallicityDex(R);
  return 1 / (1 + Math.exp(-(feH - metThresh) / RADIAL_GHZ_METALLICITY_TRANSITION_DEX));
}

function radialGHZSupernovaSurvival(R) {
  return 1 / (1 + Math.exp(-RADIAL_GHZ_SN_SURVIVAL_SLOPE_PER_KPC * (R - RADIAL_GHZ_SN_SURVIVAL_MIDPOINT_KPC)));
}

// Exponential-disk star mass between radii a <= b, in units of the central surface density:
// integral of exp(-R/Rd) 2 pi R dR = 2 pi Rd^2 [G(a) - G(b)] with G(R) = (1 + R/Rd) exp(-R/Rd).
function exponentialDiskMass(a, b, Rd) {
  const G = R => (1 + R / Rd) * Math.exp(-R / Rd);
  return Math.max(0, 2 * Math.PI * Rd * Rd * (G(a) - G(b)));
}

// Five-point Gauss-Legendre nodes and weights on [-1, 1].
const RADIAL_GHZ_GAUSS_NODES = Object.freeze([-0.9061798459386640, -0.5384693101056831, 0, 0.5384693101056831, 0.9061798459386640]);
const RADIAL_GHZ_GAUSS_WEIGHTS = Object.freeze([0.2369268850561891, 0.4786286704993665, 0.5688888888888889, 0.4786286704993665, 0.2369268850561891]);

// Rings of the grid i * Rmax / bins, clipped to [Rinner, Router] so that moving a boundary
// changes the count continuously (a ring counts only the part inside the annulus). Each ring
// carries its exact disk mass and the mass-weighted mean of the metallicity weight (zWeight)
// and of the metallicity × supernova-survival weight (zsWeight) over the clipped interval.
function buildRadialGHZRings(Rd, Rinner, Router, metThresh, bins, Rmax, densitySource = getActiveGalacticDensityProfileId()) {
  const dr = Rmax / bins;
  const rings = [];
  for (let i = Math.max(0, Math.floor(Rinner / dr)); i < bins; i++) {
    const a = Math.max(i * dr, Rinner);
    const b = Math.min((i + 1) * dr, Router);
    if (i * dr >= Router) break;
    if (!(b > a)) continue;
    let m0 = 0;
    let mZ = 0;
    let mS = 0;
    let mZS = 0;
    for (let k = 0; k < RADIAL_GHZ_GAUSS_NODES.length; k++) {
      const R = 0.5 * (a + b) + 0.5 * (b - a) * RADIAL_GHZ_GAUSS_NODES[k];
      const density = RADIAL_GHZ_GAUSS_WEIGHTS[k] * getStellarSurfaceDensity(R, Rd, densitySource) * R;
      const z = radialGHZMetallicityWeight(R, metThresh);
      const s = radialGHZSupernovaSurvival(R);
      m0 += density;
      mZ += density * z;
      mS += density * s;
      mZS += density * z * s;
    }
    rings.push({
      a,
      b,
      R: 0.5 * (a + b),
      mass: getStellarDiskMass(a, b, Rd, densitySource),
      zWeight: m0 > 0 ? mZ / m0 : 0,
      sWeight: m0 > 0 ? mS / m0 : 0,
      zsWeight: m0 > 0 ? mZS / m0 : 0
    });
  }
  return rings;
}

// Radial GHZ star count. adv_N_total_stars refers to the fixed 0–30 kpc reference
// disk or 3–20 kpc fitted support. The annulus never changes the normalization.
//   N_geometric      all modelled disk stars in the annulus (exact exponential-disk integral),
//                    before any host-star selection;
//   metallicityFactor  mean metallicity weight of those stars;
//   snSurvivalFactor   mean supernova-survival weight of the metallicity-weighted stars;
// so N_geometric × metallicityFactor × snSurvivalFactor = N_weighted = E[N_GHZ].
function computeRadialGHZDetails(sampled = null, densitySourceOverride = undefined) {
  const Ntot = Math.max(0, sampled?.adv_N_total_stars ?? pf('adv_N_total_stars'));
  const densitySource = densitySourceOverride === undefined
    ? getActiveGalacticDensityProfileId() : densitySourceOverride;
  const { Rd, metThresh, error: shapeError } = readRadialShape(sampled, densitySource);
  const { innerKpc: Rinner, outerKpc: Router, error } = readRadialBounds(sampled);
  const bins = readRadialBins(sampled);

  // These source-profile inputs are fixed during the present MC mode. Reuse the
  // deterministic integral rather than repeating it for every downstream draw.
  // A full value key prevents reuse after a source, bound, weight or total edit.
  // A diagnostic can evaluate an explicit profile without selecting it, altering
  // the active model, or evicting the Monte Carlo's deterministic count cache.
  const profileCacheKey = densitySource && densitySourceOverride === undefined
    ? [densitySource, Ntot, Rinner, Router, metThresh, bins].join('|') : null;
  const diskError = getGalaxyXDiskError(Router);
  if (!diskError && !shapeError && !error && profileCacheKey && galacticProfileCountCache?.key === profileCacheKey) return { ...galacticProfileCountCache.details };
  const support = getStellarDiskSupport(densitySource);
  const Rmax = support.maxKpc;
  const validProfile = !densitySource || !!globalThis.GalacticDensityProfiles?.getProfile(densitySource);
  const supportMass = validProfile ? getStellarDiskMass(support.minKpc, Rmax, Rd, densitySource) : NaN;
  if (error || shapeError || diskError || !validProfile || ![Ntot, Rd, Rinner, Router, metThresh, bins, supportMass].every(Number.isFinite) ||
      Rinner < support.minKpc || Router > Rmax) {
    return { N_GHZ: NaN, N_weighted: NaN, N_geometric: NaN, N_metallicityWeighted: NaN, N_supernovaWeighted: NaN,
      metallicityFactor: null, snSurvivalFactor: null, supportKpc: Rmax,
      innerKpc: Rinner, outerKpc: Router, N_total: Ntot, valid: false,
      densitySource };
  }
  const rings = buildRadialGHZRings(Rd, Rinner, Router, metThresh, bins, Rmax, densitySource);

  let geometric = 0;
  let metallicityWeighted = 0;
  let supernovaWeighted = 0;
  let weighted = 0;
  rings.forEach(ring => {
    const stars = supportMass > 0 ? (Ntot * ring.mass) / supportMass : 0;
    geometric += stars;
    metallicityWeighted += stars * ring.zWeight;
    supernovaWeighted += stars * ring.sWeight;
    weighted += stars * ring.zsWeight;
  });

  const details = {
    N_GHZ: Math.min(Ntot, Math.max(0, weighted)),
    N_weighted: weighted,
    N_geometric: geometric,
    N_metallicityWeighted: metallicityWeighted,
    N_supernovaWeighted: supernovaWeighted,
    metallicityFactor: geometric > 0 ? metallicityWeighted / geometric : null,
    snSurvivalFactor: metallicityWeighted > 0 ? weighted / metallicityWeighted : null,
    supportKpc: Rmax,
    innerKpc: Rinner,
    outerKpc: Router,
    N_total: Ntot,
    valid: true,
    densitySource,
    supportInnerKpc: support.minKpc
  };
  if (profileCacheKey) galacticProfileCountCache = { key: profileCacheKey, details: { ...details } };
  return details;
}

// Radial GHZ decomposition for exports, present whenever the integrator supplies N_GHZ (the
// radial GHZ module or radial galaxy scaling); null otherwise.
function getRadialGHZExportSummary() {
  const moduleOn = ADV.enabled && ADV.modules.radialGHZ.enabled;
  if (!moduleOn && getNGHZSource() !== 'radial_ghz_integrator') return null;
  const d = computeRadialGHZDetails();
  return {
    quantity: 'metallicity- and supernova-survival-weighted star count (not a host-star selection)',
    N_GHZ: d.N_GHZ,
    N_geometric: d.N_geometric,
    N_metallicity_only: d.N_metallicityWeighted,
    N_supernova_only: d.N_supernovaWeighted,
    metallicity_factor: d.metallicityFactor,
    sn_survival_factor_given_metallicity: d.snSurvivalFactor,
    N_weighted: d.N_weighted,
    inner_kpc: d.innerKpc,
    outer_kpc: d.outerKpc,
    disk_support_kpc: [d.supportInnerKpc ?? (getActiveGalacticDensityProfileId() ? 3 : 0), d.supportKpc],
    N_total_on_support: d.N_total,
    density_source: getGalacticDensitySourceSnapshot()
  };
}

// Read-only scientific diagnostics. These are counterfactual star-count
// comparisons, not alternative live selections, MC samples, or an empirical CI.
// The three source shapes are deliberately normalized on the SAME 3–20 kpc
// support. The reference disk has a different support and is not mixed into it.
function getGalacticModelDiagnostics() {
  const geometry = getRadialDistanceGeometry();
  const total = rawNumber('adv_N_total_stars', NaN);
  const threshold = rawNumber('adv_met_thresh', NaN);
  const bins = readRadialBins();
  const api = globalThis.GalacticDensityProfiles;
  const activeId = getActiveGalacticDensityProfileId();
  const countSource = getNGHZSource();
  // Check disk fit BEFORE cache lookup, including while the live count uses simple scaling.
  const diskError = getGalaxyXDiskError(geometry.outerKpc);
  const validInputs = !geometry.error && !diskError && [total, threshold, bins].every(Number.isFinite) && total >= 0;
  let available = !!api && validInputs && geometry.innerKpc >= 3 && geometry.outerKpc <= 20;
  let reason = geometry.error || diskError || (!api ? 'Source-density profiles are unavailable.' : !validInputs
    ? 'A finite non-negative total and finite radial controls are required.' : !available
      ? 'Comparison requires both annulus boundaries within the common 3-20 kpc support. No clipped or extrapolated comparison is substituted.' : '');
  const comparisonKey = [total, threshold, bins, geometry.innerKpc, geometry.outerKpc].join('|');
  if (available && galacticDiagnosticsComparisonCache?.key !== comparisonKey) {
    const rows = api.getAvailableIds().map(id => {
      const profile = api.getProfile(id);
      const d = computeRadialGHZDetails(null, id);
      return {
        id, label: profile.label, doi: profile.doi, dataVersion: profile.dataVersion,
        profileKind: profile.profileKind, transferAssumption: profile.transferAssumption,
        geometricCount: d.N_geometric,
        metallicityOnlyCount: d.N_metallicityWeighted,
        supernovaOnlyCount: d.N_supernovaWeighted,
        weightedCount: d.N_weighted,
        // These are model retention fractions, not observed survival rates.
        metallicityRetention: d.N_geometric > 0 ? d.N_metallicityWeighted / d.N_geometric : null,
        supernovaRetention: d.N_geometric > 0 ? d.N_supernovaWeighted / d.N_geometric : null,
        jointRetention: d.N_geometric > 0 ? d.N_weighted / d.N_geometric : null
      };
    });
    galacticDiagnosticsComparisonCache = { key: comparisonKey, rows };
  }
  if (available && galacticDiagnosticsComparisonCache.rows.some(row =>
    ![row.geometricCount, row.metallicityOnlyCount, row.supernovaOnlyCount, row.weightedCount].every(Number.isFinite))) {
    available = false;
    reason = 'The profile integration is unavailable for these inputs. No partial comparison is reported.';
  }
  const rawRows = available ? galacticDiagnosticsComparisonCache.rows : [];
  const selectedCount = rawRows.find(row => row.id === activeId)?.weightedCount;
  // Return independent rows: a consumer cannot corrupt the cached comparison.
  const rows = rawRows.map(row => ({ ...row, selected: row.id === activeId,
    relativeToSelected: selectedCount > 0 ? row.weightedCount / selectedCount : null }));
  const values = rows.map(row => row.weightedCount);
  const minCount = values.length ? Math.min(...values) : null;
  const maxCount = values.length ? Math.max(...values) : null;

  const lowText = String(byId('galaxy-normalization-low')?.value ?? '').trim();
  const highText = String(byId('galaxy-normalization-high')?.value ?? '').trim();
  const low = lowText === '' ? NaN : Number(lowText);
  const high = highText === '' ? NaN : Number(highText);
  const rangeConfigured = lowText !== '' || highText !== '';
  const validRange = available && total > 0 && Number.isFinite(low) && Number.isFinite(high) &&
    low >= 0 && low <= total && high >= total;
  const normalizationSensitivity = {
    status: !rangeConfigured ? 'not-configured' : validRange ? 'valid' : 'invalid',
    reason: !rangeConfigured ? 'No user-defined normalization range supplied.' : validRange
      ? 'Deterministic what-if only; not sampled by Monte Carlo and not a confidence interval.'
      : !available ? reason : 'Enter finite lower and upper totals with 0 ≤ lower ≤ the positive assumed total ≤ upper. The main calculation is unchanged.',
    minTotal: Number.isFinite(low) ? low : null,
    maxTotal: Number.isFinite(high) ? high : null,
    rows: validRange ? rows.map(row => ({ id: row.id,
      minCount: (row.weightedCount / total) * low,
      maxCount: (row.weightedCount / total) * high })) : [],
    affectsMainCalculation: false,
    propagatedByMonteCarlo: false
  };

  // This list describes the current configuration, not an older saved run.
  // Planned sampled controls may be overwritten by modules; never label their
  // complete list as independent/effective contributions to output uncertainty.
  const coverage = getRobustEnvelopeCoverageDescriptor();
  const correlation = byId('correlation-model')?.value || 'independent';
  const included = [
    'Configured input-distribution assumptions are propagated for the active controls sampled by Monte Carlo. Module-replaced base draws are not additional independent uncertainties.',
    correlation === 'independent'
      ? 'The current sampling setting assumes independent input draws; this does not establish physical independence of the filters.'
      : 'The selected heuristic input-correlation transform is applied; it is not an empirically fitted joint distribution.'
  ];
  const excluded = [
    'Density-profile fit errors and covariances, and tracer-to-living-star population conversion uncertainty.',
    'Structural differences between the spatial profiles; their comparison range is not a sampled interval.',
    'Uncertainty in the heuristic radial metallicity and supernova-survival functions.',
    'Uncalibrated event dependencies between overlapping filters; warnings alone are not a probability correction.'
  ];
  if (countSource === 'radial_ghz_integrator') {
    const plan = getRadialSamplingPlan();
    if (plan.total) included.push('The radial stellar normalization is drawn from your sampling range, separate from the diagnostic what-if range.');
    if (plan.scale) included.push('The reference scale length varies in the star-count integral. Distance shapes use the central scale length.');
    excluded.unshift(plan.total || plan.scale
      ? 'Annulus boundaries and environmental weights are fixed. The normalization range below remains a separate what-if scenario.'
      : 'The radial star-count normalization and geometry are fixed during Monte Carlo. The optional normalization range below is a separate what-if scenario.');
  } else if (countSource === 'manual_raw_N_GHZ' && isResearchFilterEnabled('N_GHZ')) {
    included.push('The active manual N_GHZ input is sampled from its configured distribution. The separately assumed total in this profile comparison is not used to replace it.');
  } else {
    excluded.unshift('The main star-count scale is not sampled as a manual N_GHZ draw. The profile comparison is separate from that main-count source.');
  }
  if (coverage.fixedActiveAdvancedControls.length) {
    const fixedLabels = {
      adv_N_total_stars: 'assumed total stars', adv_scale_length: 'reference-disk scale length',
      adv_ghz_inner: 'inner annulus boundary', adv_ghz_outer: 'outer annulus boundary',
      adv_met_thresh: 'metallicity threshold', adv_radial_bins: 'integration resolution',
      adv_f_G: 'G-star fraction', adv_f_K: 'K-star fraction', adv_f_M: 'M-star fraction',
      adv_w_G_hz: 'G-star HZ weight', adv_w_K_hz: 'K-star HZ weight', adv_w_M_hz: 'M-star HZ weight',
      adv_w_G_act: 'G-star activity weight', adv_w_K_act: 'K-star activity weight', adv_w_M_act: 'M-star activity weight',
      adv_w_M_lock: 'M-star tidal-lock weight', adv_f_spin_G: 'G-star spin factor',
      adv_f_spin_K: 'K-star spin factor', adv_f_spin_M: 'M-star spin factor',
      adv_moon_boost: 'moon-spin boost', 'galaxy-total-stars': 'custom galaxy total stars',
      'galaxy-ghz-fraction': 'custom galaxy GHZ fraction'
    };
    const relevantFixed = coverage.fixedActiveAdvancedControls.filter(id => !activeId || id !== 'adv_scale_length');
    excluded.push('Fixed active advanced controls: ' + relevantFixed.map(id => fixedLabels[id] || id).join(', ') + '.');
  }
  return {
    schemaVersion: 1, scope: 'current_configuration_counterfactual_star_counts',
    available, reason, activeProfileId: activeId, countSource,
    assumedTotalStars: Number.isFinite(total) ? total : null,
    targetPopulation: 'Modelled living disk stars; transfer from source tracer or mass shapes remains assumed, not calibrated.',
    normalizationSupportKpc: [3, 20], annulusKpc: [geometry.innerKpc, geometry.outerKpc],
    comparisonRows: rows,
    comparisonInterpretation: 'Alternative spatial-shape assumptions at the same total and support; not independent stellar censuses or a confidence interval. Viewing this comparison does not select a source.',
    weightInterpretation: 'None, metallicity only, supernova only, and both are counterfactual integrations of the same population. The weights are heuristic. Individual reductions must not be added, and the average joint weight need not equal the product of the separate average weights.',
    betweenModelRange: { min: minCount, max: maxCount,
      ratio: minCount > 0 ? maxCount / minCount : null, isConfidenceInterval: false },
    uncertaintyBudget: { scope: 'current_configuration_not_retrospective_run', included, excluded,
      plannedSampledControlIds: coverage.sampledParameterIds.slice(),
      plannedControlsMayBeReplaced: true,
      fixedActiveAdvancedControls: coverage.fixedActiveAdvancedControls.slice(),
      profileUncertaintyPropagated: false,
      empiricalCalibration: false },
    normalizationSensitivity
  };
}
globalThis.getGalacticModelDiagnostics = getGalacticModelDiagnostics;

// Records, per resolved input object, which module supplied or neutralized each term:
//   { status: 'supplied', by }  - the value comes from a module, not the base card
//   { status: 'neutral', by }   - the term was set to 1 because another term contains it
// getActiveEquationTerms() reads this so the displayed equation is derived from the same
// decisions the calculation made, never from a second copy of the replacement rules.
const TERM_SOURCES = new WeakMap();

function markTerm(inp, key, status, by, parts = null) {
  const sources = TERM_SOURCES.get(inp);
  if (sources) sources[key] = parts ? { status, by, parts } : { status, by };
}

function getTermSources(inp) {
  return TERM_SOURCES.get(inp) || {};
}

// The weighted mass fraction is independent of the stellar normalisation.
// Cache inside a single run/design only; repeating the integral for every
// hybrid Sobol row would grow work by the number of unrelated parameters.
function makeRadialCountEvaluator(cacheScales = false) {
  if (!getRadialSamplingPlan().active) return null;
  const fractions = new Map();
  const fixed = computeRadialGHZDetails();
  return sampled => {
    const scale = sampled.adv_scale_length;
    const total = sampled.adv_N_total_stars ?? fixed.N_total;
    if (scale === undefined && total === fixed.N_total) return fixed;
    let fraction = fractions.get(scale);
    if (fraction === undefined) {
      fraction = computeRadialGHZDetails({ adv_N_total_stars: 1, adv_scale_length: scale }).N_weighted;
      if (cacheScales || scale === undefined) fractions.set(scale, fraction);
    }
    return { N_total: total, N_GHZ: total * clamp01(fraction) };
  };
}

// The branch probabilities are fixed scenario assumptions. Only the prevalence
// is sampled. Disabled cards remove a branch rather than feigning 100% prevalence.
const CONDITIONAL_PHYSICS = Object.freeze({
  atmosphere: { weightId: 'f_magnetosphere', withId: 'f_atm_with_magnetosphere', withoutId: 'f_atm_without_magnetosphere' },
  tilt: { weightId: 'f_lunar_stability', withId: 'f_tilt_with_moon', withoutId: 'f_tilt_without_moon' }
});

function getConditionalStatus(key) {
  if (!byId('conditional-' + key)?.checked) return 'off';
  if (key === 'tilt') {
    if (isAdvancedResearchModuleEnabled('spinObliquity')) return 'paused_by_spin';
    if (!isResearchFilterEnabled('f_tilt') || !isResearchFilterEnabled('f_lunar_stability')) return 'requires_tilt_and_moon';
  } else if (!isResearchFilterEnabled('f_magnetosphere')) return 'requires_magnetic_field';
  return 'active';
}

function resolveConditionalPhysics(key, inputs) {
  const { weightId, withId, withoutId } = CONDITIONAL_PHYSICS[key];
  const weight = inputs ? inputs[weightId] : rawNumber(weightId, null);
  const withValue = rawNumber(withId, null);
  const withoutValue = rawNumber(withoutId, null);
  const invalid = [[weightId, weight], [withId, withValue], [withoutId, withoutValue]]
    .find(([, v]) => !Number.isFinite(v) || v < 0 || v > 1);
  let status = getConditionalStatus(key);
  if (status === 'active' && invalid) status = 'invalid_probability';
  const active = status === 'active';
  return {
    requested: status !== 'off', active, status, weightId, weight, withValue, withoutValue,
    invalidId: status === 'invalid_probability' ? invalid[0] : null,
    effective: active ? weight * withValue + (1 - weight) * withoutValue : null,
    formula: 'weight * withValue + (1 - weight) * withoutValue',
    branch_uncertainty: 'fixed_scenario_assumptions'
  };
}

function getConditionalPhysicsSnapshot() {
  return Object.fromEntries(Object.keys(CONDITIONAL_PHYSICS).map(key => [key, resolveConditionalPhysics(key)]));
}

function applyConditionalPhysics(inp) {
  if (getConditionalStatus('atmosphere') === 'active') {
    const atm = resolveConditionalPhysics('atmosphere', inp);
    if (atm.active) {
      inp.f_magnetosphere = 1;
      inp._f_atm_ret = atm.effective;
      markTerm(inp, 'f_magnetosphere', 'neutral', 'conditionalAtmosphere');
      markTerm(inp, '_f_atm_ret', 'supplied', 'conditionalAtmosphere', atm);
    }
  }
  if (getConditionalStatus('tilt') === 'active') {
    const tilt = resolveConditionalPhysics('tilt', inp);
    if (tilt.active) {
      inp.f_lunar_stability = 1;
      inp.f_tilt = tilt.effective;
      inp._moon_tilt_dependence_percent = null;
      markTerm(inp, 'f_lunar_stability', 'neutral', 'conditionalTilt');
      markTerm(inp, 'f_tilt', 'supplied', 'conditionalTilt', tilt);
    }
  }
}

function applyAdvancedModules(baseInputs, sampledAdv = {}, radialCount = null) {
  const inp = { ...baseInputs };
  TERM_SOURCES.set(inp, {});
  if (radialCount || getRadialSamplingPlan().active) {
    const radial = radialCount ? radialCount(sampledAdv) : computeRadialGHZDetails(sampledAdv);
    inp.N_GHZ = radial.N_GHZ;
    inp._disk_total_stars = radial.N_total;
    if (ADV.enabled && ADV.modules.radialGHZ.enabled) markTerm(inp, 'N_GHZ', 'supplied', 'radialGHZ');
  }
  applyConditionalPhysics(inp);
  if (!ADV.enabled) return inp;

  const getAdv = (key, id, kind = 'number') => {
    const v = sampledAdv[key];
    if (Number.isFinite(v)) return v;
    if (kind === 'probability') return sanitizeProbabilityInput(id);
    if (kind === 'positive') return sanitizePositiveInput(id);
    return pf(id);
  };

  const channels = ADV.modules.hostChannels.enabled
    ? computeHostChannels(ADV.modules.spinObliquity.enabled) : null;
  if (channels) {
    inp.f_sun_type = channels.total;
    markTerm(inp, 'f_sun_type', 'supplied', 'hostChannels');
  }

  if (ADV.modules.atmRet.enabled && getConditionalStatus('atmosphere') !== 'active') {
    inp._f_atm_ret = clamp01(getAdv('_f_atm_ret', 'adv_f_atm_ret', 'probability'));
    markTerm(inp, '_f_atm_ret', 'supplied', 'atmRet');
  }

  if (ADV.modules.volatileSplit.enabled) {
    if (isH2OEnabled) {
      const delivery = clamp01(getAdv('f_H2O', 'adv_f_vol_del', 'probability'));
      const retention = clamp01(getAdv('f_H2O_ret', 'adv_f_wat_ret', 'probability'));
      inp.f_H2O = delivery * retention;
      markTerm(inp, 'f_H2O', 'supplied', 'volatileSplit', { delivery, retention });
    } else {
      inp.f_H2O = 1;
    }
  }

  if (ADV.modules.longterm.enabled) {
    const tect = clamp01(getAdv('_f_tect', 'adv_f_tect', 'probability'));
    const radio = clamp01(getAdv('_f_radio', 'adv_f_radio', 'probability'));
    const clim = clamp01(getAdv('_f_clim', 'adv_f_clim', 'probability'));
    inp._f_longterm = tect * radio * clim;
    markTerm(inp, '_f_longterm', 'supplied', 'longterm', { tect, radio, clim });
  }

  if (ADV.modules.spinObliquity.enabled) {
    const spin = computeSpinSurvival(channels, inp.f_lunar_stability);
    inp.f_rotation = 1;
    inp.f_tilt = spin.conditional;
    inp.f_lunar_stability = 1;
    markTerm(inp, 'f_rotation', 'neutral', 'spinObliquity');
    markTerm(inp, 'f_tilt', 'supplied', 'spinObliquity');
    markTerm(inp, 'f_lunar_stability', 'neutral', 'spinObliquity');
  }

  if (ADV.modules.radiusValley.enabled) {
    inp.f_composition = clamp01(getAdv('f_composition', 'adv_P_rocky', 'probability'));
    inp.f_size = 1;
    markTerm(inp, 'f_composition', 'supplied', 'radiusValley');
    markTerm(inp, 'f_size', 'neutral', 'radiusValley');
  }

  if (ADV.modules.spaceWeather.enabled) {
    inp._f_xuv_quiet = clamp01(getAdv('_f_xuv_quiet', 'adv_f_xuv', 'probability'));
    markTerm(inp, '_f_xuv_quiet', 'supplied', 'spaceWeather');
  }

  if (ADV.modules.prebioticUV.enabled) {
    inp._f_uv = clamp01(getAdv('_f_uv', 'adv_f_uv', 'probability'));
    markTerm(inp, '_f_uv', 'supplied', 'prebioticUV');
  }

  if (ADV.modules.binary.enabled) {
    inp._f_binary = clamp01(getAdv('_f_binary', 'adv_f_binary', 'probability'));
    markTerm(inp, '_f_binary', 'supplied', 'binary');
  }

  if (ADV.modules.radiation.enabled) {
    inp._f_rad = clamp01(getAdv('_f_rad', 'adv_f_rad', 'probability'));
    markTerm(inp, '_f_rad', 'supplied', 'radiation');
  }

  return inp;
}

// Ordered factors of computePlanetsAdvanced(full), derived only from the resolved inputs and
// the term sources recorded by applyAdvancedModules(). The product of `value` over the
// returned terms equals computePlanetsAdvanced(full) before its final max(0, N), so the
// displayed equation cannot drift from the calculation. `overlapKey` links a term to the
// factor-overlap rules. `stage` is 'base' for the computePlanetsBase() factors and
// 'advanced' for the extra multipliers computePlanetsAdvanced() applies after them.
function getActiveEquationTerms(full) {
  const sources = getTermSources(full);
  const terms = [];
  let stage = 'base';
  const push = (key, latex, value, overlapKey = null) => terms.push({ key, latex, value, overlapKey, stage });
  const supplied = key => !!sources[key] && sources[key].status === 'supplied';
  const neutral = key => !!sources[key] && sources[key].status === 'neutral';
  const active = key => !neutral(key) && (supplied(key) || isResearchFilterEnabled(key));

  if (supplied('N_GHZ')) push('N_GHZ', 'N_{\\mathrm{GHZ,radial}}', full.N_GHZ, 'radialGHZ');
  else if (active('N_GHZ')) push('N_GHZ', 'N_{\\mathrm{GHZ}}', full.N_GHZ,
    getNGHZSource() === 'radial_ghz_integrator' ? 'radialGHZ' : null);

  if (supplied('f_sun_type')) push('f_sun_type', 'f_{\\mathrm{host}(G,K,M)}', full.f_sun_type, 'host');
  else if (active('f_sun_type')) push('f_sun_type', 'f_{\\odot}', full.f_sun_type);

  if (active('f_sun_age')) push('f_sun_age', 'f_{\\mathrm{age}}', full.f_sun_age);

  if (active('N_p_star')) push('N_p_star', 'N_p', full.N_p_star);
  if (supplied('f_composition')) push('f_composition', 'P_{\\mathrm{rocky,rv}}', full.f_composition, 'rocky');
  else if (active('f_composition')) push('f_composition', 'f_{\\mathrm{rocky}}', full.f_composition, 'rocky');
  if (active('f_orbit')) push('f_orbit', 'f_{\\mathrm{HZ}}', full.f_orbit);

  if (active('f_stability')) push('f_stability', 'f_{\\mathrm{stab}}', full.f_stability, 'f_stability');
  if (active('f_magnetosphere')) push('f_magnetosphere', 'f_B', full.f_magnetosphere, 'f_magnetosphere');

  if (supplied('f_tilt')) {
    if (active('f_size')) push('f_size', 'f_{\\mathrm{size}}', full.f_size, 'f_size');
    const conditionalTilt = sources.f_tilt.by === 'conditionalTilt';
    if (conditionalTilt && active('f_rotation')) push('f_rotation', 'f_{\\omega}', full.f_rotation, 'f_rotation');
    push('f_tilt', conditionalTilt ? 'f_{\\mathrm{tilt,mix}}' : 'f_{\\mathrm{spin/obliq}}', full.f_tilt);
  } else {
    if (active('f_lunar_stability')) {
      const conditionalMoon = active('f_tilt') ? getMoonTiltConditionalMoonFactor(full) : full.f_lunar_stability;
      const adjusted = conditionalMoon !== full.f_lunar_stability;
      push('f_lunar_stability', adjusted ? 'f_{\\mathrm{moon}\\mid\\varepsilon}' : 'f_{\\mathrm{moon}}',
        conditionalMoon, 'f_lunar_stability');
    }
    if (active('f_size')) push('f_size', 'f_{\\mathrm{size}}', full.f_size, 'f_size');
    if (active('f_rotation')) push('f_rotation', 'f_{\\omega}', full.f_rotation, 'f_rotation');
    if (active('f_tilt')) push('f_tilt', 'f_{\\varepsilon}', full.f_tilt, 'f_tilt');
  }

  if (supplied('f_H2O')) {
    const { delivery, retention } = sources.f_H2O.parts;
    push('f_H2O_delivery', 'f_{\\mathrm{vol}}', delivery);
    push('f_H2O_retention', 'f_{\\mathrm{H_2O,ret}}', retention, 'water');
  } else if (active('f_H2O')) {
    push('f_H2O', 'f_{H_2O}', full.f_H2O, 'water');
  }
  if (active('f_CHNOPS')) push('f_CHNOPS', 'f_{\\mathrm{CHNOPS}}', full.f_CHNOPS, 'f_CHNOPS');
  if (active('f_complex_life')) push('f_complex_life', 'f_{\\mathrm{life}}', full.f_complex_life);
  if (active('f_x')) push('f_x', 'f_x', full.f_x);

  stage = 'advanced';
  if (supplied('_f_atm_ret')) {
    const conditionalAtmosphere = sources._f_atm_ret.by === 'conditionalAtmosphere';
    push('_f_atm_ret', conditionalAtmosphere ? 'f_{\\mathrm{atm,mix}}' : 'f_{\\mathrm{atm}}', full._f_atm_ret, 'atm');
  }
  if (supplied('_f_longterm')) {
    const { tect, radio, clim } = sources._f_longterm.parts;
    push('_f_tect', 'f_{\\mathrm{tect}}', tect);
    push('_f_radio', 'f_{\\mathrm{radio}}', radio);
    push('_f_clim', 'f_{\\mathrm{clim}}', clim);
  }
  if (supplied('_f_xuv_quiet')) push('_f_xuv_quiet', 'f_{\\mathrm{xuv}}', full._f_xuv_quiet, 'xuv');
  if (supplied('_f_uv')) push('_f_uv', 'f_{\\mathrm{uv}}', full._f_uv);
  if (supplied('_f_binary')) push('_f_binary', 'f_{\\mathrm{bin}}', full._f_binary, 'binary');
  if (supplied('_f_rad')) push('_f_rad', 'f_{\\mathrm{rad}}', full._f_rad, 'rad');

  return terms;
}

globalThis.getActiveEquationTerms = getActiveEquationTerms;

// ---------------------------------------------------------------------------
// Content layers of the active equation
// ---------------------------------------------------------------------------
// What each term is about. This is independent of its evidence class (LC/LI/MS/MP):
// a layer says which part of the chain a term belongs to, the class says how well the
// displayed value is anchored in literature.
const EQUATION_CONTENT_LAYERS = Object.freeze([
  Object.freeze({ id: 'stellar', label: 'Stellar base' }),
  Object.freeze({ id: 'host', label: 'Host selection' }),
  Object.freeze({ id: 'occurrence', label: 'Planet occurrence' }),
  Object.freeze({ id: 'physical', label: 'Physical and planetary assumptions' }),
  Object.freeze({ id: 'speculative', label: 'Speculative terms' })
]);

const TERM_CONTENT_LAYER = Object.freeze({
  N_GHZ: 'stellar',
  f_sun_type: 'host',
  f_sun_age: 'host',
  N_p_star: 'occurrence',
  f_composition: 'occurrence',
  f_orbit: 'occurrence',
  // The Earth-size window is part of what "occurrence" counts (η⊕ already contains it).
  f_size: 'occurrence',
  f_stability: 'physical',
  f_magnetosphere: 'physical',
  f_lunar_stability: 'physical',
  f_rotation: 'physical',
  f_tilt: 'physical',
  f_H2O: 'physical',
  f_H2O_delivery: 'physical',
  f_H2O_retention: 'physical',
  f_CHNOPS: 'physical',
  _f_atm_ret: 'physical',
  _f_tect: 'physical',
  _f_radio: 'physical',
  _f_clim: 'physical',
  _f_xuv_quiet: 'physical',
  _f_uv: 'physical',
  _f_binary: 'physical',
  _f_rad: 'physical',
  f_complex_life: 'speculative',
  f_x: 'speculative'
});

// Splits the active product into content layers. `product` is the product of every
// active term (equal to computePlanetsAdvanced(full), which only adds max(0, N)).
// Orders of magnitude are reported only for positive factors: a zero term makes the
// layer and every later cumulative value exactly 0, with no log10(0).
const UNCLASSIFIED_LAYER = Object.freeze({ id: 'unclassified', label: 'Unclassified terms' });

function getEquationLayerBreakdown(full) {
  const terms = getActiveEquationTerms(full);
  const makeLayer = layer => ({ id: layer.id, label: layer.label, terms: [], factor: 1, zeroTerms: [] });
  const layers = EQUATION_CONTENT_LAYERS.map(makeLayer);
  const byId = Object.fromEntries(layers.map(layer => [layer.id, layer]));
  const unclassifiedTerms = [];

  terms.forEach(term => {
    let layer = byId[TERM_CONTENT_LAYER[term.key]];
    if (!layer) {
      // A term without a content layer is shown as unclassified, never filed under a
      // scientific layer by default.
      if (!byId.unclassified) {
        byId.unclassified = makeLayer(UNCLASSIFIED_LAYER);
        layers.push(byId.unclassified);
      }
      layer = byId.unclassified;
      unclassifiedTerms.push(term.key);
    }
    const evidenceClass = getTermEvidenceClass(term, full);
    layer.terms.push({ key: term.key, latex: term.latex, value: term.value, evidenceClass });
    layer.factor *= term.value;
    if (term.value === 0) layer.zeroTerms.push(term.key);
  });

  let running = 1;
  layers.forEach(layer => {
    running *= layer.factor;
    layer.orders = layer.factor > 0 ? Math.log10(layer.factor) : null;
    layer.cumulative = running;
    layer.cumulativeOrders = running > 0 ? Math.log10(running) : null;
  });

  // Hypothetical sensitivity analysis: the same product with every mechanism-supported (MS)
  // and speculative (MP) term set to 1. It is not an empirical estimate and not an upper
  // bound: LC/LI terms still carry model choices, and a neutralized term can exceed 1.
  let hypothetical = 1;
  const neutralizedTerms = [];
  terms.forEach(term => {
    const cls = getTermEvidenceClass(term, full);
    if (cls === 'MS' || cls === 'MP') neutralizedTerms.push(term.key);
    else hypothetical *= term.value;
  });
  // Difference of logs, not the log of a ratio, so very large or small products cannot
  // overflow or underflow the division.
  const ordersDelta = hypothetical > 0 && running > 0
    ? Math.log10(hypothetical) - Math.log10(running)
    : null;

  // Index of the last layer holding an active term; later layers are not in the equation.
  let lastActiveLayer = -1;
  layers.forEach((layer, index) => { if (layer.terms.length) lastActiveLayer = index; });

  return {
    layers,
    product: running,
    perStar: !terms.some(term => term.key === 'N_GHZ'),
    zeroTerms: terms.filter(term => term.value === 0).map(term => term.key),
    unclassifiedTerms,
    lastActiveLayer,
    hypotheticalWithoutMsMp: { value: hypothetical, neutralizedTerms, ordersDelta }
  };
}

globalThis.getEquationLayerBreakdown = getEquationLayerBreakdown;
globalThis.EQUATION_CONTENT_LAYERS = EQUATION_CONTENT_LAYERS;
globalThis.TERM_CONTENT_LAYER = TERM_CONTENT_LAYER;

const KPC_TO_LY = 3261.56;

const GHZ_INNER_FRAC = 0.26;
const GHZ_OUTER_FRAC = 0.85;

function getGHZGeometryLy() {
  const thickness = isGalaxySettingsEnabled ? (getGalaxyXThicknessError() ? NaN : rawNumber('galaxy-thickness')) : 1000;

  let innerLy, outerLy;

  if (ADV.enabled && ADV.modules.radialGHZ.enabled) {
    const ghz = computeRadialGHZDetails();
    innerLy = ghz.innerKpc * KPC_TO_LY;
    outerLy = ghz.outerKpc * KPC_TO_LY;
  } else {
    let diameter;
    if (isGalaxySettingsEnabled) {
      diameter = Math.max(1000, pf('galaxy-diameter'));
      
      if (diameter === 100000 && galaxyName !== 'Milky Way (MW)' && galaxyName !== 'Custom Galaxy X') {
        const matchedPreset = Object.values(GALAXY_PRESET_MAP).find(p => p.name === galaxyName);
        if (matchedPreset && matchedPreset.d) diameter = Math.max(1000, matchedPreset.d);
      }
    } else {
      diameter = 100000;
    }
    const radius = diameter / 2;


    innerLy = GHZ_INNER_FRAC * radius;
    outerLy = GHZ_OUTER_FRAC * radius;
  }

  const area = Math.PI * (outerLy * outerLy - innerLy * innerLy);
  const volumeDisk = area * thickness;
  const volumeSphere =
    (4 / 3) * Math.PI * (Math.pow(outerLy, 3) - Math.pow(innerLy, 3));

  return {
    innerLy,
    outerLy,
    thickness,
    area,
    volumeDisk,
    volumeSphere
  };
}

function radialGHZWeight(R, Rd, metThresh) {
  const metallicityWeight = radialGHZMetallicityWeight(R, metThresh);
  const snSurvival = radialGHZSupernovaSurvival(R);
  return getStellarSurfaceDensity(R, Rd) * metallicityWeight * snSurvival;
}

// Observer galactocentric radius for the radial distance model, from its own always-visible
// control (independent of Galaxy settings, so the Milky Way scenario is unchanged). The default
// 8.0 kpc is a rounded model reference (GRAVITY Collaboration 2019 measure 8.178 kpc; 8.0 is not
// their result). The Temporal Habitability Window keeps its own radius and does not affect
// distances.
const DEFAULT_OBSERVER_RADIUS_KPC = 8.0;
const OBSERVER_RADIUS_LIMITS_KPC = Object.freeze({ min: 1, max: 20 });
function getDistanceObserverRadiusKpc() {
  const value = pf('distance-observer-R', DEFAULT_OBSERVER_RADIUS_KPC);
  return Math.min(OBSERVER_RADIUS_LIMITS_KPC.max, Math.max(OBSERVER_RADIUS_LIMITS_KPC.min, value));
}

// Geometry the radial distance model uses: observer radius and GHZ annulus (the annulus comes
// from the Radial GHZ Integrator fields, also while that module is off).
function getRadialDistanceGeometry() {
  const { innerKpc, outerKpc, error, reversed } = readRadialBounds();
  const observerKpc = getDistanceObserverRadiusKpc();
  return {
    observerKpc,
    innerKpc,
    outerKpc,
    error, reversed,
    observerIsDefault: observerKpc === DEFAULT_OBSERVER_RADIUS_KPC,
    observerOutsideAnnulus: observerKpc < innerKpc || observerKpc > outerKpc
  };
}

function buildRadialGHZDensityProfile() {
  const { Rd, metThresh, error: shapeError } = readRadialShape();
  const { innerKpc: Rinner, outerKpc: Router, error } = readRadialBounds();
  if (error || shapeError || getGalaxyXDiskError(Router)) return null;
  const R0 = getDistanceObserverRadiusKpc();
  const resolution = readRadialBins();
  if (!Number.isFinite(resolution)) return null;
  const bins = Math.max(120, resolution * 2);

  const support = getStellarDiskSupport();
  if (Rinner < support.minKpc || Router > support.maxKpc) return null;
  const Rmax = support.maxKpc;
  const dr = Rmax / bins;
  // Ring weights are weighted disk masses in units of the central surface density, so
  // localWeight (a surface density in the same units) and totalWeight share one scale.
  const rings = [];
  let totalWeight = 0;
  buildRadialGHZRings(Rd, Rinner, Router, metThresh, bins, Rmax).forEach(ring => {
    const weight = ring.mass * ring.zsWeight;
    if (!(weight > 0)) return;
    rings.push({ R: ring.R, weight });
    totalWeight += weight;
  });

  if (totalWeight <= 0 || !rings.length) return null;

  return {
    rings,
    totalWeight,
    R0,
    Rinner,
    Router,
    Rd,
    metThresh,
    Rmax,
    dr,
    densitySource: getActiveGalacticDensityProfileId(),
    supportInnerKpc: support.minKpc,
    localWeight: R0 >= Rinner && R0 <= Router ? radialGHZWeight(R0, Rd, metThresh) : 0
  };
}

function ringFractionInsideObserverCircle(R, R0, d) {
  if (d <= 0) return 0;
  if (R0 <= 1e-9) return R <= d ? 1 : 0;
  if (R <= 1e-9) return d >= R0 ? 1 : 0;
  if (d >= R + R0) return 1;
  if (d <= Math.abs(R - R0)) return 0;

  const cosTheta = clamp((R * R + R0 * R0 - d * d) / (2 * R * R0), -1, 1);
  return Math.acos(cosTheta) / Math.PI;
}

// Integral of f(R) over the part of the annulus [Rinner, Router] inside the observer's search
// circle of radius d centred at R0: sum of f(R) 2 pi R dR times the fraction of each ring inside
// the circle. The ring fraction has square-root behaviour at |R0 - d| and R0 + d, so the lens is
// integrated in t with R = c - h cos t (c, h the centre and half-width of the lens), which makes
// the integrand smooth; rings wholly inside the circle (d > R0) are integrated directly.
const RADIAL_LOCAL_SUBINTERVALS = 6;
function integrateGaussLegendre(g, a, b, parts) {
  if (!(b > a)) return 0;
  const width = (b - a) / parts;
  let sum = 0;
  for (let i = 0; i < parts; i++) {
    const mid = a + (i + 0.5) * width;
    for (let k = 0; k < RADIAL_GHZ_GAUSS_NODES.length; k++) {
      sum += RADIAL_GHZ_GAUSS_WEIGHTS[k] * g(mid + 0.5 * width * RADIAL_GHZ_GAUSS_NODES[k]);
    }
  }
  return sum * width / 2;
}

function integrateOverObserverCircle(f, Rinner, Router, R0, d) {
  if (!(d > 0) || !(Router > Rinner)) return 0;
  const ring = R => f(R) * 2 * Math.PI * R;
  let total = integrateGaussLegendre(ring, Rinner, Math.min(Router, d - R0), RADIAL_LOCAL_SUBINTERVALS);
  const lo = Math.abs(R0 - d);
  const hi = R0 + d;
  const a = Math.max(lo, Rinner);
  const b = Math.min(hi, Router);
  if (b > a) {
    const c = 0.5 * (lo + hi);
    const h = 0.5 * (hi - lo);
    const tOf = R => Math.acos(clamp((c - R) / h, -1, 1));
    total += integrateGaussLegendre(t => {
      const R = c - h * Math.cos(t);
      return ring(R) * ringFractionInsideObserverCircle(R, R0, d) * h * Math.sin(t);
    }, tOf(a), tOf(b), RADIAL_LOCAL_SUBINTERVALS);
  }
  return total;
}

// Expected number of candidates within dKpc of the observer: count × (weighted disk mass inside
// the search circle and the annulus) / (weighted disk mass of the annulus). Both masses use the
// surface density exp(-R/Rd) × metallicity × supernova-survival weight, the units of totalWeight.
// Below this radius a search circle lying wholly inside the annulus uses the local surface
// density times pi d^2: the first-order density variation cancels by symmetry, so the relative
// error is of order (d / L)^2 for the shortest weight scale L (about 0.7 kpc), about 2e-6.
const RADIAL_LOCAL_SMALL_CIRCLE_KPC = 1e-3;
function radialMeanWithinDistance(count, profile, dKpc) {
  if (!profile || count <= 0 || dKpc <= 0) return 0;
  if (dKpc <= RADIAL_LOCAL_SMALL_CIRCLE_KPC && profile.R0 - dKpc >= profile.Rinner && profile.R0 + dKpc <= profile.Router) {
    return count * Math.min(1, profile.localWeight * Math.PI * dKpc * dKpc / profile.totalWeight);
  }
  const covered = integrateOverObserverCircle(
    R => radialGHZWeight(R, profile.Rd, profile.metThresh),
    profile.Rinner,
    profile.Router,
    profile.R0,
    dKpc
  );
  return count * Math.min(1, covered / profile.totalWeight);
}

// Mean distance to the nearest candidate, given at least one candidate. The candidates form a
// Poisson process on the finite annulus with mean count mu, so P(N = 0) = exp(-mu) > 0 and the
// unconditional E[D] diverges (D is undefined without a candidate). For r below
// Dmax = R0 + Router, P(D > r | N >= 1) = [exp(-Lambda(r)) - exp(-mu)] / [1 - exp(-mu)], and it is
// 0 beyond Dmax, where the search circle holds the whole annulus and Lambda = mu. Integrating the
// uncorrected exp(-Lambda) up to Dmax would give E[min(D, Dmax)], which assigns Dmax to the
// empty realisations.
// An observer outside the annulus (in its central hole or beyond its outer edge) has no candidate
// within the gap g = distance to the annulus, where Lambda = 0 and the integrand is exactly 1.
// That part is added analytically, and the log grid starts at g, where Lambda begins to rise
// steeply; a log grid from 0 resolved that onset poorly (+0.45 % at R0 = 1 kpc).
function expectedRadialNearestDistanceLy(count) {
  if (!Number.isFinite(count) || count <= 0) return Infinity;

  const profile = buildRadialGHZDensityProfile();
  if (!profile) return Infinity;

  const maxDistanceKpc = Math.max(0.1, profile.R0 + profile.Router);
  const gapKpc = Math.max(0, profile.Rinner - profile.R0, profile.R0 - profile.Router);
  return conditionalNearestDistanceKpc(d => radialMeanWithinDistance(count, profile, d), count, gapKpc, maxDistanceKpc) * KPC_TO_LY;
}

// E[D | N >= 1] in kpc for a Poisson count with mean `count` on a finite region, given the
// expected count within distance d, expectedWithin(d), which reaches `count` at maxDistanceKpc.
// No candidate is closer than gapKpc (Lambda = 0 there), so that part contributes exactly gapKpc
// and the log grid starts at the gap, where Lambda begins to rise.
function conditionalNearestDistanceKpc(expectedWithin, count, gapKpc, maxDistanceKpc) {
  if (!Number.isFinite(count) || count <= 0) return Infinity;
  const gap = Math.min(maxDistanceKpc, Math.max(0, gapKpc));
  const spanKpc = maxDistanceKpc - gap;
  const steps = 1800;
  const minDistanceKpc = 1e-9;
  const pAtLeastOne = -Math.expm1(-count);
  let integralKpc = gap * pAtLeastOne;
  let prevExcess = pAtLeastOne;
  let prevD = gap;

  for (let i = 1; i <= steps && spanKpc > minDistanceKpc; i++) {
    const t = i / steps;
    const d = gap + minDistanceKpc * Math.pow(spanKpc / minDistanceKpc, t);
    const lambda = Math.min(count, Math.max(0, expectedWithin(d)));
    // exp(-Lambda) - exp(-mu), written without cancellation for small mu.
    const excess = Math.exp(-lambda) * -Math.expm1(lambda - count);
    const dd = d - prevD;
    integralKpc += 0.5 * (prevExcess + excess) * dd;
    prevExcess = excess;
    prevD = d;
    // Lambda grows with d, so the rest of the integral is below excess × maxDistanceKpc.
    if (excess < 1e-16 * pAtLeastOne) break;
  }

  return integralKpc / pAtLeastOne;
}

// ---------------------------------------------------------------------------------------------
// Uniform comparison distance models on the radial model's geometry. They share the observer
// radius R0 and the GHZ annulus R_in–R_out of the radial distance model (the Milky Way radial
// approximation, also for Galaxy X; scaling with a galaxy's diameter is a separate model
// decision) and differ from it only in using a uniform density:
//   '2d'        uniform surface density on the annulus;
//   '3d-disk'   uniform density in the annulus × |z| <= T/2 slab, observer at mid-plane;
//   '3d-sphere' uniform density in the spherical shell R_in <= |x| <= R_out (heuristic).
// Detection (getDetectionGeometry) uses the same radial boundaries for the Milky Way; the
// The diameter-scaled getGHZGeometryLy() annulus is used by detection only for Galaxy X manual
// or simple count scaling with the advanced radial module off.
function getComparisonDistanceGeometry() {
  const radial = getRadialDistanceGeometry();
  const thicknessLy = getGHZGeometryLy().thickness;
  const thicknessKpc = thicknessLy / KPC_TO_LY;
  const { innerKpc, outerKpc, observerKpc } = radial;
  const areaKpc2 = Math.PI * (outerKpc * outerKpc - innerKpc * innerKpc);
  return {
    source: 'milky_way_radial_geometry',
    error: radial.error || getGalaxyXDiskError(outerKpc),
    observerKpc,
    innerKpc,
    outerKpc,
    observerOutsideAnnulus: radial.observerOutsideAnnulus,
    gapKpc: Math.max(0, innerKpc - observerKpc, observerKpc - outerKpc),
    thicknessLy,
    thicknessKpc,
    areaKpc2,
    volumeDiskKpc3: areaKpc2 * thicknessKpc,
    volumeShellKpc3: (4 / 3) * Math.PI * (outerKpc ** 3 - innerKpc ** 3)
  };
}

// Area of the circle of radius r centred at distance R0 from the origin inside the disk of
// radius rho (intersection of two circles).
function circleAreaInsideRadius(R0, r, rho) {
  if (r <= 0 || rho <= 0) return 0;
  if (R0 + r <= rho) return Math.PI * r * r;
  if (R0 + rho <= r) return Math.PI * rho * rho;
  if (R0 >= r + rho) return 0;
  const a = Math.acos(clamp((R0 * R0 + r * r - rho * rho) / (2 * R0 * r), -1, 1));
  const b = Math.acos(clamp((R0 * R0 + rho * rho - r * r) / (2 * R0 * rho), -1, 1));
  return r * r * (a - Math.sin(2 * a) / 2) + rho * rho * (b - Math.sin(2 * b) / 2);
}

// Volume of the ball of radius r centred at distance R0 from the origin inside the ball of
// radius rho (intersection of two spheres).
function ballVolumeInsideRadius(R0, r, rho) {
  if (r <= 0 || rho <= 0) return 0;
  if (R0 + r <= rho) return (4 / 3) * Math.PI * r ** 3;
  if (R0 + rho <= r) return (4 / 3) * Math.PI * rho ** 3;
  if (R0 >= r + rho) return 0;
  return Math.PI * (rho + r - R0) ** 2 * (R0 * R0 + 2 * R0 * r - 3 * r * r + 2 * R0 * rho + 6 * r * rho - 3 * rho * rho) / (12 * R0);
}

function annulusAreaWithinCircle(g, r) {
  return Math.max(0, circleAreaInsideRadius(g.observerKpc, r, g.outerKpc) - circleAreaInsideRadius(g.observerKpc, r, g.innerKpc));
}

// Slab volume within distance r: 2 × integral_0^{min(r, T/2)} A(sqrt(r^2 - z^2)) dz with
// z = r sin(theta), which keeps the integrand smooth at z = r. The circle area has kinks where the
// circle of radius r cos(theta) touches an annulus edge, so the theta range is split there.
function slabVolumeWithinDistance(g, r) {
  return integrateSlabCrossSections(g, r, annulusAreaWithinCircle);
}

// For the uniform slab each slice contributes area. The opt-in radial slab
// instead uses its projected expected count divided by the full thickness.
function integrateSlabCrossSections(g, r, measure) {
  if (!(r > 0)) return 0;
  const thetaMax = Math.asin(Math.min(1, g.thicknessKpc / (2 * r)));
  const cuts = [0, thetaMax];
  [Math.abs(g.observerKpc - g.innerKpc), g.observerKpc + g.innerKpc, Math.abs(g.observerKpc - g.outerKpc), g.observerKpc + g.outerKpc]
    .forEach(rho => {
      if (rho > 0 && rho < r) {
        const theta = Math.acos(rho / r);
        if (theta > 0 && theta < thetaMax) cuts.push(theta);
      }
    });
  cuts.sort((x, y) => x - y);
  let total = 0;
  for (let i = 0; i + 1 < cuts.length; i++) {
    total += integrateGaussLegendre(theta => {
      const c = Math.cos(theta);
      return measure(g, r * c) * r * c;
    }, cuts[i], cuts[i + 1], 4);
  }
  return 2 * total;
}

// Independent vertical coordinate, uniform on [-T/2, T/2]; observer at z=0.
// Lambda3(r) = 2/T * integral_0^min(r,T/2) Lambda2(sqrt(r²-z²)) dz.
function radialSlabExpectedWithin(count, profile, g, rKpc) {
  if (!profile || !(g.thicknessKpc > 0) || !(count > 0) || rKpc <= g.gapKpc) return 0;
  if (rKpc >= comparisonMaxDistanceKpc('3d-disk', g)) return count;
  const integrated = integrateSlabCrossSections(g, rKpc, (_, radius) => radialMeanWithinDistance(count, profile, radius));
  return Math.min(count, Math.max(0, integrated / g.thicknessKpc));
}

function expectedRadialSlabNearestDistanceLy(count, g = getComparisonDistanceGeometry()) {
  const profile = buildRadialGHZDensityProfile();
  if (!profile || !(g.thicknessKpc > 0) || !Number.isFinite(g.thicknessKpc)) return Infinity;
  return KPC_TO_LY * conditionalNearestDistanceKpc(
    r => radialSlabExpectedWithin(count, profile, g, r),
    count, g.gapKpc, comparisonMaxDistanceKpc('3d-disk', g)
  );
}

// Fraction of the comparison model's candidates within distance rKpc of the observer.
function comparisonCoveredFraction(model, rKpc, geometry = getComparisonDistanceGeometry()) {
  const g = geometry;
  if (g.error || g.valid === false) return NaN;
  if (!(rKpc > 0)) return 0;
  let fraction;
  if (model === '2d') {
    fraction = g.areaKpc2 > 0 ? annulusAreaWithinCircle(g, rKpc) / g.areaKpc2 : 0;
  } else if (model === '3d-disk') {
    if (!(g.thicknessKpc > 0)) return NaN;
    fraction = g.volumeDiskKpc3 > 0 ? slabVolumeWithinDistance(g, rKpc) / g.volumeDiskKpc3 : 0;
  } else if (model === '3d-sphere') {
    const inside = ballVolumeInsideRadius(g.observerKpc, rKpc, g.outerKpc) - ballVolumeInsideRadius(g.observerKpc, rKpc, g.innerKpc);
    fraction = g.volumeShellKpc3 > 0 ? inside / g.volumeShellKpc3 : 0;
  } else {
    throw new Error(`Unknown comparison distance model: ${model}`);
  }
  return Math.min(1, Math.max(0, fraction));
}

// Lambda(r): expected number of candidates within rKpc of the observer for a comparison model
// ('2d', '3d-disk' or '3d-sphere') with mean total count `count`.
function comparisonExpectedWithin(model, count, rKpc, geometry = getComparisonDistanceGeometry()) {
  if (!(count > 0)) return 0;
  return count * comparisonCoveredFraction(model, rKpc, geometry);
}

function comparisonMaxDistanceKpc(model, g) {
  const planar = g.observerKpc + g.outerKpc;
  return model === '3d-disk' ? Math.hypot(planar, g.thicknessKpc / 2) : planar;
}

// Mean distance to the nearest candidate given at least one, in light-years.
function comparisonNearestDistanceLy(model, count, geometry = getComparisonDistanceGeometry()) {
  if (model === '3d-disk' && !(geometry.thicknessKpc > 0)) return Infinity;
  if (geometry.error || !Number.isFinite(count) || count <= 0 || !(geometry.outerKpc > geometry.innerKpc)) return Infinity;
  const g = geometry;
  return conditionalNearestDistanceKpc(
    d => comparisonExpectedWithin(model, count, d, g),
    count,
    g.gapKpc,
    comparisonMaxDistanceKpc(model, g)
  ) * KPC_TO_LY;
}

// ---------------------------------------------------------------------------------------------
// Detection geometry: a separate uniform 2D model, independent of which distance models are
// displayed; the observer sits at the visible observer radius R0. The annulus is
//   - the editable radial GHZ boundaries (default 7–9 kpc, Lineweaver et al. 2004) for the Milky
//     Way, the same annulus as the distance models, whether or not the radial GHZ module is on;
//   - the active radial GHZ boundaries for Galaxy X while that module is on;
//   - the same radial boundaries for Galaxy X in the radial N_GHZ scaling mode: that count is by
//     construction the number of stars inside them, so it is placed in that annulus (a transfer of
//     the Milky Way-type radial model to Galaxy X, which ignores the galaxy diameter; not an
//     empirically calibrated GHZ);
//   - otherwise the diameter-scaled proxy of getGHZGeometryLy() (0.26–0.85 of the galaxy radius),
//     a model extrapolation without a literature source; for Galaxy X, R0 is also an assumption.
// Cache the spatial CDF for the last slab, never the counts, timing or signal settings.
let detectionSlabCache = null;
const detectionSlabs = new WeakMap();
function getDetectionGeometry() {
  if (byId('detection-geometry')?.value === 'radial3d') {
    const shared = getComparisonDistanceGeometry();
    const shape = readRadialShape();
    const density = getActiveGalacticDensityProfileId();
    const key = JSON.stringify([shared, shape, density, readRadialBins()]);
    if (detectionSlabCache?.key !== key) {
      detectionSlabCache = { key, profile: buildRadialGHZDensityProfile(), cdf: new Map() };
    }
    const g = {
      ...shared, source: 'detection_radial_3d', boundarySource: 'shared_radial_slab',
      error: shared.error || getGalaxyXThicknessError() || (!Number.isFinite(readRadialBins()) ? RADIAL_BINS_ERROR : ''),
      densitySource: density || 'reference_exponential', scaleLengthKpc: density ? null : shape.Rd,
      metallicityThreshold: shape.metThresh, verticalProfile: 'uniform_midplane_observer',
      maxDistanceKpc: comparisonMaxDistanceKpc('3d-disk', shared),
      valid: !shared.error && !!detectionSlabCache.profile && shared.thicknessKpc > 0
    };
    detectionSlabs.set(g, detectionSlabCache);
    return g;
  }
  const moduleOn = ADV.enabled && ADV.modules.radialGHZ.enabled;
  const milkyWay = galaxyName === 'Milky Way (MW)';
  const radialCount = !moduleOn && !milkyWay && getNGHZSource() === 'radial_ghz_integrator';
  let innerKpc;
  let outerKpc;
  let boundarySource;
  if ((milkyWay && !moduleOn) || radialCount) {
    const radial = getRadialDistanceGeometry();
    innerKpc = radial.innerKpc;
    outerKpc = radial.outerKpc;
    boundarySource = radialCount ? 'galaxy_radial_count_boundaries' : 'milky_way_radial_boundaries';
  } else {
    const geom = getGHZGeometryLy();
    innerKpc = geom.innerLy / KPC_TO_LY;
    outerKpc = geom.outerLy / KPC_TO_LY;
    boundarySource = moduleOn ? 'active_radial_ghz_boundaries' : 'galaxy_diameter_fractions';
  }
  const observerKpc = getDistanceObserverRadiusKpc();
  return {
    source: 'detection_annulus_uniform_2d',
    valid: !getGalaxyXDiskError(outerKpc),
    boundarySource,
    observerKpc,
    innerKpc,
    outerKpc,
    observerOutsideAnnulus: observerKpc < innerKpc || observerKpc > outerKpc,
    gapKpc: Math.max(0, innerKpc - observerKpc, observerKpc - outerKpc),
    maxDistanceKpc: observerKpc + outerKpc,
    areaKpc2: Math.PI * (outerKpc * outerKpc - innerKpc * innerKpc)
  };
}

function detectionCoveredFraction(rKpc, geometry) {
  if (geometry.valid === false) return NaN;
  if (geometry.source !== 'detection_radial_3d') return comparisonCoveredFraction('2d', rKpc, geometry);
  const slab = detectionSlabs.get(geometry);
  if (!slab?.profile) return NaN;
  if (!slab.cdf.has(rKpc)) {
    if (slab.cdf.size >= 4096) slab.cdf.clear();
    slab.cdf.set(rKpc, radialSlabExpectedWithin(1, slab.profile, geometry, rKpc));
  }
  return slab.cdf.get(rKpc);
}

function detectionHorizonFraction(horizonLy, geometry = getDetectionGeometry()) {
  return detectionCoveredFraction(horizonLy / KPC_TO_LY, geometry);
}

function buildRadialDistanceModel(count, ciLowCount = null, ciHighCount = null) {
  const profile = buildRadialGHZDensityProfile();
  if (!profile || !Number.isFinite(count) || count <= 0) return null;

  const hasCi = Number.isFinite(ciLowCount) && Number.isFinite(ciHighCount);

  return {
    htmlLabel: 'RADIAL GHZ DENSITY',
    modelLabel: 'radial GHZ density',
    isRadial: true,
    distance: expectedRadialNearestDistanceLy(count),
    // The distance is conditional on at least one candidate; this is that probability.
    pAtLeastOne: -Math.expm1(-count),
    ciLow: hasCi ? expectedRadialNearestDistanceLy(ciHighCount) : null,
    ciHigh: hasCi ? expectedRadialNearestDistanceLy(ciLowCount) : null,
    geometryLabel: 'nonuniform GHZ intensity',
    geometryValue: profile.totalWeight,
    densityValue: count / profile.totalWeight,
    densityUnits: 'weighted kpc<sup>-2</sup>',
    densityFormula: '&Lambda;(r) = integral over the observer-centred circle of lambda(R)dA',
    distanceFormula: 'E[D | N &ge; 1] = integral_0^Dmax [exp(-Lambda(r)) - exp(-N)] dr / [1 - exp(-N)], Dmax = R0 + R_out',
    rSunKpc: profile.R0,
    observerOutsideAnnulus: profile.R0 < profile.Rinner || profile.R0 > profile.Router,
    innerKpc: profile.Rinner,
    outerKpc: profile.Router,
    scaleLengthKpc: profile.Rd
  };
}

function calculateDeterministic() {
  if (getGalacticDensityConfigurationError() || getPopulationInputError()) return null;
  const inp = resolveInputsForCalculation();
  const advInp = applyAdvancedModules(inp);
  renderConfigurationWarnings();
  const N = computePlanetsAdvanced(advInp);

  invalidateResults(false, false);
  deterministicPlanets = N;
  hasDeterministicCalculation = true;

  byId('deterministicResult').innerHTML =
    renderSemanticResultLine('DETERMINISTIC', N);
  renderResultRealityCheck();
  renderCalculationConsole();
  updateShareButtons();
}

function resolveMonteCarloIterations(options = {}) {
  if (Number.isFinite(Number(options.samples))) {
    return Math.max(1, Math.floor(Number(options.samples)));
  }
  return clamp(
    parseInt((byId('iterations') || {}).value || '2000', 10),
    MONTE_CARLO_ITERATIONS_MIN,
    MONTE_CARLO_ITERATIONS_MAX
  );
}

function getMonteCarloOptions(options = {}) {
  const domOptions = getSimulationOptions();
  return {
    engine: (options.engine || domOptions.engine || 'standard').toLowerCase(),
    correlation: (options.correlation || domOptions.correlation || 'independent').toLowerCase(),
    robustBounds: Object.prototype.hasOwnProperty.call(options, 'robustBounds')
      ? !!options.robustBounds
      : !!domOptions.robustBounds,
    mcMode: Object.prototype.hasOwnProperty.call(options, 'mcMode')
      ? options.mcMode
      : domOptions.mcMode
  };
}

const MC_MEDIAN_DIVERGENCE_LOG10_THRESHOLD = 1;

function buildMonteCarloIntervalComparison(
  deterministicValue,
  p025,
  p975,
  boundsDescriptor = getMonteCarloBoundsDescriptor(),
  p500 = null
) {
  const finite =
    Number.isFinite(deterministicValue) &&
    Number.isFinite(p025) &&
    Number.isFinite(p975);

  // Compare each endpoint separately: neither the units nor a long opposite
  // tail should conceal an exceedance. Identical zeros have zero tolerance.
  const tolerance = endpoint => 1e-12 * Math.max(Math.abs(deterministicValue), Math.abs(endpoint));
  const below = finite && p025 - deterministicValue > tolerance(p025);
  const above = finite && deterministicValue - p975 > tolerance(p975);
  const outside = below || above;
  const finiteMedian = Number.isFinite(p500);
  const tiny = 1e-300;
  const medianLog10Delta =
    finite && finiteMedian
      ? Math.abs(Math.log10(Math.max(Math.abs(deterministicValue), tiny)) - Math.log10(Math.max(Math.abs(p500), tiny)))
      : 0;
  const medianDiverges = finite && finiteMedian && medianLog10Delta > MC_MEDIAN_DIVERGENCE_LOG10_THRESHOLD;
  const warnings = [];

  if (outside) {
    warnings.push('The deterministic scenario point lies outside the sampled Monte Carlo interval. This indicates that the selected scenario is near the edge of the configured uncertainty bounds, or that Monte Carlo is sampling a broader global envelope rather than a local uncertainty range around this preset.');
  }

  if (medianDiverges) {
    const basisNote =
      boundsDescriptor.mode === MONTE_CARLO_BASIS_MODES.presetLocal
        ? 'This should be investigated because baseline-local uncertainty is expected to remain centered on the starting reference state.'
        : 'Treat this as broad exploratory/global-envelope sampling unless the scenario and sampling bounds are deliberately aligned.';
    warnings.push(
      `The deterministic central result and Monte Carlo q50 median differ by ${medianLog10Delta.toFixed(2)} log10 units. ${basisNote}`
    );
  }

  return {
    deterministic: deterministicValue,
    p025,
    p500,
    p975,
    below,
    above,
    outside,
    medianLog10Delta,
    medianDiverges,
    medianDivergenceLog10Threshold: MC_MEDIAN_DIVERGENCE_LOG10_THRESHOLD,
    boundsMode: boundsDescriptor.mode,
    boundsLabel: boundsDescriptor.label,
    warning: warnings.join(' ')
  };
}

function createSamplingDiagnostics(ids, descriptor, iterations, dist) {
  const records = ids.map(id => {
    const state = getParamSamplingState(id, descriptor);
    const advKey = ADV_SOBOL_CONFIG[id]?.key || (RADIAL_SAMPLING_FIELDS[id] ? id : null);
    let method = dist;
    if (!state.hasBounds || state.lo === state.hi) method = 'fixed';
    else if (dist === 'lognormal') {
      if (id === 'f_complex_life' && getComplexLifeSampling() === 'splitLog') method = 'split-log';
      else if (state.isProbability) {
        const transform = normalizeProbabilitySamplingState(state.meanVal, state.lo, state.hi);
        method = transform.fixed || !transform.canUseLogit ? 'fixed' : 'bounded-logit-normal';
      } else method = state.meanVal > 0 ? 'bounded-log-normal' : 'fixed';
    }
    else if (dist === 'uniform' && state.basis === 'scenario-local') method = 'scenario-local-uniform';
    return { id, advKey, method, state, samples: new Float64Array(iterations) };
  });
  return {
    record(index, base, advanced, sampledInputs) {
      for (const e of records) {
        const value = e.advKey ? advanced[e.advKey] : base[e.id];
        e.samples[index] = value;
        if (sampledInputs) sampledInputs[e.id] = value;
      }
    },
    summarize(n) {
      return records.map(({ id, method, state, samples }) => {
        const sorted = samples.subarray(0, n).sort();
        return { id, n, method, basis: state.basis, central: state.meanVal, low: state.lo, high: state.hi,
          min: sorted[0], q025: percentile(sorted, .025), median: percentile(sorted, .5),
          q975: percentile(sorted, .975), max: sorted[n - 1], mean: mean(sorted) };
      });
    }
  };
}

// Ascending, finite MC outcomes. A point mass has one bin at the observed
// value, not a fictional range of width 1. Bin in [0,1] to handle tiny spans.
function sampleHistogram(results, logScale = false) {
  const n = results.length;
  if (!n) return { bins: [], centers: [] };
  const transform = logScale && results[0] > 0 ? Math.log10 : x => x;
  const min = transform(results[0]);
  const max = transform(results[n - 1]);
  if (min === max) return { bins: [n], centers: [min] };
  const count = Math.max(20, Math.ceil(1 + Math.log2(n)) * 3);
  const bins = Array(count).fill(0);
  for (const x of results) {
    const position = (transform(x) - min) / (max - min);
    bins[Math.min(count - 1, Math.floor(position * count))]++;
  }
  const centers = bins.map((_, i) => min + (max - min) * ((i + 0.5) / count));
  return { bins, centers };
}

// The reported mode is always on the original scale, regardless of chart zoom
// or axis. A log-histogram peak estimates a different quantity.
function getModeEstimate(results) {
  const { bins, centers } = sampleHistogram(results);
  return bins.length ? centers[bins.indexOf(Math.max(...bins))] : null;
}

function runMonteCarloSimulation(options = {}) {
  // Synchronous programmatic API; the UI drives the same generator in slices
  // without reseeding or rebuilding the Latin hypercube.
  return monteCarloSteps(options, false).next().value;
}

// A sample SD across independently randomized designs estimates the numerical
// scatter of ONE run, not the uncertainty of the astrophysical model.
function summarizeMonteCarloPrecision(runs, iterations) {
  const statistics = {};
  for (const [key, label] of Object.entries(MC_STABILITY_LABELS)) {
    const values = runs.map(run => run[key]);
    if (!values.every(Number.isFinite)) continue;
    const average = mean(values);
    const sd = Math.hypot(...values.map(x => x - average)) / Math.sqrt(values.length - 1);
    statistics[key] = { label, sd, min: Math.min(...values), max: Math.max(...values) };
  }
  return { method: 'between_seed_sample_sd', iterationsPerRun: iterations, runs, statistics };
}

function* monteCarloSteps(options, cooperative) {
  const iterations = resolveMonteCarloIterations(options);
  const designCount = (options.replicatePrecision ?? byId('mc-replicate-precision')?.checked) ? 4 : 1;
  const totalIterations = iterations * designCount;
  const dist = (options.distribution || (byId('distribution') || {}).value || 'lognormal').toLowerCase();
  const simulationOptions = options.simulationOptions || getMonteCarloOptions(options);
  const boundsDescriptor = options.boundsDescriptor || getMonteCarloBoundsDescriptor(simulationOptions);
  if (getGalacticDensityConfigurationError() || getPopulationInputError(boundsDescriptor) ||
      getMonteCarloBoundsBlockingErrors(boundsDescriptor, dist).length) return null;
  const resolvedSeed = normalizeMonteCarloSeed(
    Object.prototype.hasOwnProperty.call(options, 'seed') ? options.seed : generateMonteCarloSeed()
  );
  const seedForRun = resolvedSeed === null ? generateMonteCarloSeed() : resolvedSeed;
  const seedMode = String(options.seedMode || options.seed_mode || 'random').toLowerCase() === 'fixed' ? 'fixed' : 'random';
  const prng = options.prng || MONTE_CARLO_PRNG;
  const prngDescription = options.prngDescription || MONTE_CARLO_PRNG_DESCRIPTION;
  const profileForRun = String(
    options.profile || (byId('uncertainty-profile') || {}).value || 'baseline'
  ).toLowerCase();
  // Resolved configuration snapshot captured at run time. This is the single
  // source of truth that all render/export/history/chart code reads from, so a
  // saved result stays correctly labelled even after live controls change.
  const mcConfig = {
    profile: profileForRun,
    engine: simulationOptions.engine,
    distribution: dist,
    requestedBasisMode: simulationOptions.mcMode,
    effectiveBasis: boundsDescriptor.mode,
    correlationModel: simulationOptions.correlation,
    moonTiltDependencePercent: getMoonTiltDependencePercent(),
    seedMode,
    complexLifeSampling: getComplexLifeSampling(),
    radialSampling: getRadialSamplingPlan(),
    uncertaintyPercent: getSamplingUncertaintyFraction() * 100,
    seed: seedForRun,
    iterations,
    replicatePrecision: designCount > 1,
    robustEnvelopeEnabled: !!simulationOptions.robustBounds,
    boundsLabel: boundsDescriptor.label,
    uncertaintyBasisLabel: boundsDescriptor.uncertaintyBasisLabel,
    intervalType: `q2.5-q97.5 ${MC_INTERVAL_INTERPRETATION_LABEL}`
  };
  const rng = typeof options.rng === 'function' ? options.rng : createSeededRng(seedForRun);
  clearBoundIntervalWarnings();
  const astronomyPriorModelAtRun = getAstronomyPriorExportSnapshot();
  const deterministicInputs = resolveInputsForCalculation(boundsDescriptor);
  const deterministicAtRun = computePlanetsAdvanced(applyAdvancedModules(deterministicInputs));
  const initialValidationWarnings = getInputValidationWarnings();
  const sampler = createParameterSampler(simulationOptions.engine, dist, iterations, rng, boundsDescriptor);
  const radialCount = makeRadialCountEvaluator();
  const modelDraw = (design, index) => {
    design.startIteration(index);
    const baseS = sampleBaseInputs(dist, design, simulationOptions.correlation, boundsDescriptor, radialCount ? deterministicInputs : null);
    const advS = sampleAdvanced(dist, design, boundsDescriptor);
    const full = applyAdvancedModules(baseS, advS, radialCount);
    return { baseS, advS, full, N: computePlanetsAdvanced(full) };
  };
  const sampledIds = getMonteCarloSampledParameterIds(boundsDescriptor);
  const diagnostics = createSamplingDiagnostics(sampledIds, boundsDescriptor, iterations, dist);
  const sensitivity = ADV.enabled && ADV.modules.sensitivity.enabled && typeof SENS !== 'undefined' ? SENS : null;
  if (sensitivity) sensitivity.init(sampledIds);

  const results = [];
  const sampleYields = [];
  const yieldPlan = getUniverseDenominatorPlan();
  const sampledStarCounts = [];
  const checkpoints = [];
  let runningSum = 0;
  let probabilitySum = getPopulationApplicability().applicable ? 0 : null;
  const checkpointEvery = Math.max(25, Math.ceil(iterations / 40));

  let deadline = cooperative ? performance.now() + 24 : 0;
  for (let i = 0; i < iterations; i++) {
    if (cooperative && i % 128 === 0 && (i === 0 || performance.now() >= deadline)) {
      yield { completed: i, iterations: totalIterations };
      deadline = performance.now() + 24;
    }
    const { baseS, advS, full, N } = modelDraw(sampler, i);

    if (Number.isFinite(N) && N >= 0) {
      results.push(N);
      runningSum += N;
      if (probabilitySum !== null) probabilitySum += -Math.expm1(-N);
      const sampledInputs = sensitivity ? {} : null;
      diagnostics.record(results.length - 1, baseS, advS, sampledInputs);

      const sampledStars = Number.isFinite(full.N_GHZ) ? Math.max(0, full.N_GHZ) : 0;
      if (sampledStars > 0) {
        sampledStarCounts.push(sampledStars);
      }
      const denominator = universeDenominatorForSample(yieldPlan, full);
      if (Number.isFinite(denominator) && denominator > 0) sampleYields.push(N / denominator);

      const n = results.length;
      if (n === 1 || n % checkpointEvery === 0) {
        checkpoints.push(monteCarloCheckpoint(results, runningSum, probabilitySum));
      }

      // Rank the same inputs seen by diagnostics, not the derived equation terms.
      if (sensitivity) sensitivity.record(sampledInputs, N);
    }
  }

  if (results.length && (!checkpoints.length || checkpoints[checkpoints.length - 1].n !== results.length)) {
    checkpoints.push(monteCarloCheckpoint(results, runningSum, probabilitySum));
  }

  if (initialValidationWarnings.length) {
    inputValidationWarnings = initialValidationWarnings.slice();
  }

  if (!results.length) {
    return {
      n: 0,
      requestedSamples: iterations,
      results: [],
      mean: NaN,
      median: NaN,
      p025: NaN,
      p500: NaN,
      p975: NaN,
      stdDev: NaN,
      mode: NaN,
      checkpoints: [],
      convergence: null,
      envelope: null,
      sampledN_GHZ: sampledStarCounts,
      yieldSamples: sampleYields,
      yieldStats: null,
      deterministic: deterministicAtRun,
      intervalComparison: null,
      boundsMode: boundsDescriptor.mode,
      boundsLabel: boundsDescriptor.label,
      uncertaintyBasisLabel: boundsDescriptor.uncertaintyBasisLabel,
      distribution: dist,
      simulationOptions,
      seed: seedForRun,
      seedMode,
      prng,
      prngDescription,
      astronomyPriorModel: astronomyPriorModelAtRun,
      resolvedModelState: buildResolvedModelState({ simulationOptions, boundsDescriptor }),
      mcConfig,
      error: 'NO_VALID_MONTE_CARLO_SAMPLES',
      warnings: [{
        code: 'NO_VALID_MONTE_CARLO_SAMPLES',
        text: 'Monte Carlo produced zero finite non-negative samples; no percentile or mean was computed.'
      }]
    };
  }

  results.sort((a, b) => a - b);

  const mcMean = mean(results);
  const p025 = percentile(results, 0.025);
  const p500 = percentile(results, 0.500);
  const p975 = percentile(results, 0.975);
  const mcStdDev = stdev(results, mcMean);
  const modeEstimate = getModeEstimate(results);
  const convergence = summarizeConvergence(checkpoints, mcMean);
  if (convergence && designCount > 1) {
    // Fresh RNG and, for LHS, fresh permutations per replicate. Only the
    // original run contributes to charts, inference, and sensitivity records.
    const runs = [{ seed: seedForRun, ...checkpoints.at(-1), mean: mcMean }];
    if (typeof options.rng !== 'function' && results.length === iterations) {
      for (let j = 1; j < designCount; j++) {
        const seed = (seedForRun + j * 0x9e3779b9) >>> 0;
        const design = createParameterSampler(simulationOptions.engine, dist, iterations, createSeededRng(seed), boundsDescriptor);
        const values = new Float64Array(iterations);
        let probability = probabilitySum === null ? null : 0;
        let n = 0;
        for (let i = 0; i < iterations; i++) {
          if (cooperative && i % 128 === 0 && (i === 0 || performance.now() >= deadline)) {
            yield { completed: j * iterations + i, iterations: totalIterations };
            deadline = performance.now() + 24;
          }
          const { N } = modelDraw(design, i);
          if (!(N >= 0 && Number.isFinite(N))) break;
          values[n++] = N;
          if (probability !== null) probability += -Math.expm1(-N);
        }
        if (n !== iterations) break;
        values.sort();
        runs.push({ seed, n, mean: mean(values), q025: percentile(values, .025), q50: percentile(values, .5),
          q975: percentile(values, .975), marginalExistenceProbability: probability === null ? null : probability / n });
      }
    }
    convergence.precision = runs.length === designCount
      ? summarizeMonteCarloPrecision(runs, iterations)
      : { unavailable: 'Precision requires the built-in seeded generator and four complete runs.' };
  }
  if (convergence && dist === 'lognormal') {
    convergence.adaptiveEndpointIds = getMonteCarloSampledParameterIds(boundsDescriptor).filter(id => {
      const { lo, hi, meanVal, hasBounds, isProbability } = getParamSamplingState(id, boundsDescriptor);
      return hasBounds && hi > lo && (isProbability || meanVal > 0) && (meanVal === lo || meanVal === hi);
    });
  }
  const envelope = simulationOptions.robustBounds
    ? computeSimulationEnvelope(simulationOptions)
    : null;
  const yieldStats = summarizePerStarYields(sampleYields);
  yieldStats.denominator = yieldPlan;
  yieldStats.invalidDraws = results.length - sampleYields.length;
  if (yieldStats.invalidDraws) yieldStats.basis = 'unavailable';
  const intervalComparison = buildMonteCarloIntervalComparison(
    deterministicAtRun,
    p025,
    p975,
    boundsDescriptor,
    p500
  );

  return {
    n: results.length,
    requestedSamples: iterations,
    results,
    mean: mcMean,
    median: p500,
    p025,
    p500,
    p975,
    stdDev: mcStdDev,
    mode: modeEstimate,
    checkpoints,
    convergence,
    marginalExistenceProbability: probabilitySum === null ? null : probabilitySum / results.length,
    inputDiagnostics: diagnostics.summarize(results.length),
    envelope,
    sampledN_GHZ: sampledStarCounts,
    yieldSamples: sampleYields,
    yieldStats,
    deterministic: deterministicAtRun,
    intervalComparison,
    boundsMode: boundsDescriptor.mode,
    boundsLabel: boundsDescriptor.label,
    uncertaintyBasisLabel: boundsDescriptor.uncertaintyBasisLabel,
    distribution: dist,
    simulationOptions,
    seed: seedForRun,
    seedMode,
    prng,
    prngDescription,
    astronomyPriorModel: astronomyPriorModelAtRun,
    resolvedModelState: buildResolvedModelState({ simulationOptions, boundsDescriptor }),
    mcConfig,
    warnings: []
  };
}

function applyMonteCarloSummary(summary) {
  if (typeof renderConfigurationWarnings === 'function') renderConfigurationWarnings();

  if (!summary.results.length) {
    const errorCode = summary.error || 'NO_VALID_MONTE_CARLO_SAMPLES';
    const errorText = (summary.warnings || [])
      .map(w => w.text || w.code)
      .filter(Boolean)
      .join(' ') || 'Monte Carlo produced zero valid finite samples.';
    lastResults = [];
    lastMonteCarloRunMetadata = {
      requestedSamples: summary.requestedSamples,
      validSamples: 0,
      deterministic: summary.deterministic,
      engine: summary.simulationOptions?.engine || null,
      distribution: summary.distribution || null,
      correlation: summary.simulationOptions?.correlation || null,
      robustBounds: !!summary.simulationOptions?.robustBounds,
      mcMode: summary.simulationOptions?.mcMode ?? summary.boundsMode ?? null,
      boundsMode: summary.boundsMode || null,
      boundsLabel: summary.boundsLabel || null,
      uncertaintyBasisLabel: summary.uncertaintyBasisLabel || null,
      robustEnvelopeCoverage: summary.envelope?.coverage || null,
      seed: normalizeMonteCarloSeed(summary.seed),
      seedMode: summary.seedMode || 'random',
      prng: summary.prng || MONTE_CARLO_PRNG,
      prngDescription: summary.prngDescription || MONTE_CARLO_PRNG_DESCRIPTION,
      astronomyPriorModel: summary.astronomyPriorModel || getAstronomyPriorExportSnapshot(),
      resolvedModelState: summary.resolvedModelState || buildResolvedModelState(),
      mcConfig: summary.mcConfig || null,
      error: errorCode,
      warnings: summary.warnings || []
    };
    monteCarloYieldStats = null;
    universeSampledGHZ = [];
    convergenceSummary = null;
    simulationEnvelope = null;
    monteCarloBoundsMode = '';
    monteCarloUncertaintyBasisLabel = '';
    monteCarloIntervalComparison = null;
    lastMonteCarloDisplayConfig = null;
    if (typeof renderActiveMonteCarloConfig === 'function') renderActiveMonteCarloConfig(null);
    simulationCompleted = false;
    monteCarloState = 'not-run';
    if (byId('monteCarloResult')) {
      byId('monteCarloResult').innerHTML =
        `<span class="result-label">${errorCode} /</span> ${escapeHtml(errorText)}`;
    }
    if (byId('monteCarloMedian')) byId('monteCarloMedian').textContent = '';
    if (byId('stats')) byId('stats').innerHTML =
      '<span class="result-label">Monte Carlo interval unavailable /</span> no valid samples';
    if (typeof renderConfigurationWarnings === 'function') renderConfigurationWarnings();
    if (typeof renderConvergenceSummary === 'function') renderConvergenceSummary();
    if (typeof renderSimulationMethodSummary === 'function') renderSimulationMethodSummary();
    if (typeof updateShareButtons === 'function') updateShareButtons();
    return;
  }

  lastResults = summary.results.slice();
  lastMonteCarloRunMetadata = {
    requestedSamples: summary.requestedSamples,
    validSamples: summary.n,
    inputDiagnostics: summary.inputDiagnostics || [],
    convergence: summary.convergence || null,
    marginalExistenceProbability: summary.marginalExistenceProbability ?? null,
    sobol: null,
    deterministic: summary.deterministic,
    engine: summary.simulationOptions?.engine || ((byId('simulation-engine') || {}).value || 'standard').toLowerCase(),
    distribution: summary.distribution || ((byId('distribution') || {}).value || 'lognormal').toLowerCase(),
    correlation: summary.simulationOptions?.correlation || ((byId('correlation-model') || {}).value || 'independent').toLowerCase(),
    robustBounds: !!summary.simulationOptions?.robustBounds,
    mcMode: summary.simulationOptions?.mcMode ?? summary.boundsMode ?? null,
    boundsMode: summary.boundsMode || null,
    boundsLabel: summary.boundsLabel || null,
    uncertaintyBasisLabel: summary.uncertaintyBasisLabel || null,
    robustEnvelopeCoverage: summary.envelope?.coverage || null,
    endpointScenarios: summary.envelope || null,
    seed: normalizeMonteCarloSeed(summary.seed),
    seedMode: summary.seedMode || 'random',
    prng: summary.prng || MONTE_CARLO_PRNG,
    prngDescription: summary.prngDescription || MONTE_CARLO_PRNG_DESCRIPTION,
    astronomyPriorModel: summary.astronomyPriorModel || getAstronomyPriorExportSnapshot(),
    resolvedModelState: summary.resolvedModelState || buildResolvedModelState(),
    mcConfig: summary.mcConfig || null,
    warnings: summary.warnings || [],
    sampleOrder: 'ascending_candidate_count'
  };
  // Resolve the display config from the run-time snapshot (single source of truth).
  lastMonteCarloDisplayConfig = getResolvedMonteCarloDisplayConfig(
    summary.simulationOptions,
    summary.resolvedModelState,
    summary.mcConfig || {
      effectiveBasis: summary.boundsMode,
      seedMode: summary.seedMode,
      seed: summary.seed,
      iterations: summary.requestedSamples,
      distribution: summary.distribution
    }
  );
  const mcDisplay = lastMonteCarloDisplayConfig;
  monteCarloYieldStats = summary.yieldStats || null;
  universeSampledGHZ = summary.yieldStats?.denominator?.editable ? summary.sampledN_GHZ || [] : [];
  mcMedianQ50 = Number.isFinite(summary.median) ? summary.median : summary.mean;
  mcArithmeticMean = summary.mean;
  mcQ025 = summary.p025;
  mcQ975 = summary.p975;
  stdDev = summary.stdDev;
  mostFrequent = summary.mode;
  convergenceSummary = summary.convergence;
  simulationEnvelope = summary.envelope;
  monteCarloBoundsMode = summary.boundsMode || '';
  monteCarloUncertaintyBasisLabel = summary.uncertaintyBasisLabel || '';
  monteCarloIntervalComparison = summary.intervalComparison || null;

  if (byId('monteCarloResult')) {
    byId('monteCarloResult').innerHTML =
      renderSemanticResultLine(
        `${mcDisplay.resultPrefixLabel} Q50 MEDIAN`,
        mcMedianQ50,
        { trailingNote: '<span style="font-size:10px;color:var(--text-dim)">(sample median; methodological primary)</span>' }
      );
  }

  if (byId('monteCarloMedian')) {
    byId('monteCarloMedian').innerHTML =
      renderSemanticResultLine(
        `${mcDisplay.resultPrefixLabel} ARITHMETIC MEAN`,
        mcArithmeticMean,
        { trailingNote: '<span style="font-size:10px;color:var(--text-dim)">(reference only; drifts above median for multiplicative chains due to Jensen&rsquo;s inequality)</span>' }
      );
  }

  if (byId('stats')) {
    byId('stats').innerHTML =
      `<span class="result-label">95% ${mcDisplay.intervalPrefixLabel} /</span> [${fmtN(mcQ025)}, ${fmtN(mcQ975)}] <span style="font-size:10px;color:var(--text-dim)">(q2.5-q97.5; ${mcDisplay.intervalInterpretationLabel})</span>`;
  }

  // Mark the run complete before rendering the MC CONFIG line: renderActiveMonteCarloConfig()
  // hides the compact line when simulationCompleted is false, so on a fresh first run the
  // line must not be rendered until these flags are set.
  simulationCompleted = true;
  monteCarloState = 'current';
  if (typeof renderActiveMonteCarloConfig === 'function') renderActiveMonteCarloConfig(mcDisplay);
  if (typeof renderResultRealityCheck === 'function') renderResultRealityCheck();
  if (byId('distance')) byId('distance').textContent = '';
  if (typeof rebuildCharts === 'function') rebuildCharts(summary.results);
  if (typeof renderConvergenceSummary === 'function') renderConvergenceSummary();
  if (typeof clearMonteCarloExportWarning === 'function') clearMonteCarloExportWarning();
  if (typeof renderSimulationMethodSummary === 'function') renderSimulationMethodSummary();

  if (ADV.enabled && ADV.modules.sensitivity.enabled && typeof SENS !== 'undefined') SENS.render('adv-tornado-container');
  if (ADV.enabled && ADV.modules.ard.enabled && typeof computeARD === 'function') computeARD();
  if (ADV.enabled && ADV.modules.temporal.enabled && typeof computeTemporal === 'function') computeTemporal();

  if (typeof renderTemporalNtPanel === 'function') renderTemporalNtPanel();
  if (typeof renderDetectionPanel === 'function') renderDetectionPanel();

  if (typeof renderCalculationConsole === 'function') renderCalculationConsole();
  if (typeof updateShareButtons === 'function') updateShareButtons();
}

function monteCarloCalculate(options = {}) {
  if (getGalacticDensityConfigurationError() || getPopulationInputError()) return null;
  const hasProgrammaticOptions = !!options && Object.keys(options).length > 0;
  const simulationOptions = getMonteCarloOptions(options);
  const boundsDescriptor = getMonteCarloBoundsDescriptor(simulationOptions);
  const seedResolution = resolveMonteCarloSeedForRun(options);
  const loading = byId('loading');
  if (typeof renderConfigurationWarnings === 'function') renderConfigurationWarnings();

  if (!seedResolution.ok) {
    if (loading) loading.style.display = 'none';
    showMonteCarloSeedWarning(seedResolution.message);
    return null;
  }
  clearMonteCarloSeedWarning();

  // Do not run Monte Carlo on impossible sampled bounds; deterministic output is left alone.
  const blockingErrors = getMonteCarloBoundsBlockingErrors(boundsDescriptor, options.distribution);
  if (blockingErrors.length) {
    if (loading) loading.style.display = 'none';
    if (typeof renderConfigurationWarnings === 'function') renderConfigurationWarnings();
    if (typeof renderSimulationMethodSummary === 'function') renderSimulationMethodSummary();
    return null;
  }

  if (loading) loading.style.display = 'block';

  const execute = () => {
    const config = {
      ...options,
      simulationOptions,
      boundsDescriptor,
      seed: seedResolution.seed,
      seedMode: seedResolution.seedMode,
      prng: seedResolution.prng,
      prngDescription: seedResolution.prngDescription
    };
    const finish = summary => {
      if (summary && options.updateUi !== false) applyMonteCarloSummary(summary);
      if (loading) loading.style.display = 'none';
      return summary;
    };
    if (options.triggeredByUnifiedRun) {
      return runInteractiveSimulation(monteCarloSteps(config, true)).then(finish);
    }
    return finish(runMonteCarloSimulation(config));
  };

  if (hasProgrammaticOptions) {
    return execute();
  }

  setTimeout(execute, 30);
  return null;
}

function getCurrentDeterministicPlanets() {
  if (getGalacticDensityConfigurationError() || getPopulationInputError()) return null;
  const inp = resolveInputsForCalculation();
  const advInp = applyAdvancedModules(inp);
  return computePlanetsAdvanced(advInp);
}

function getDistanceModelSelection() {
  return {
    modelRadial: !!((byId('model-radial') || {}).checked),
    model2d: !!((byId('model-2d') || {}).checked),
    model3dDisk: !!((byId('model-3d-disk') || {}).checked),
    model3dSphere: !!((byId('model-3d-sphere') || {}).checked)
  };
}

function buildDistanceMetrics(count, ciLowCount = null, ciHighCount = null) {
  const comparisonGeometry = getComparisonDistanceGeometry();
  const models = getDistanceModelSelection();
  const hasCi = Number.isFinite(ciLowCount) && Number.isFinite(ciHighCount);
  const ly2 = KPC_TO_LY * KPC_TO_LY;
  const conditionalFormula = 'E[D | N &ge; 1] = integral_0^Dmax [exp(-Lambda(r)) - exp(-N)] dr / [1 - exp(-N)]';
  const comparison = (model, fields) => ({
    ...fields,
    distance: comparisonNearestDistanceLy(model, count, comparisonGeometry),
    pAtLeastOne: -Math.expm1(-count),
    ciLow: hasCi ? comparisonNearestDistanceLy(model, ciHighCount, comparisonGeometry) : null,
    ciHigh: hasCi ? comparisonNearestDistanceLy(model, ciLowCount, comparisonGeometry) : null,
    comparisonModel: model,
    rSunKpc: comparisonGeometry.observerKpc,
    innerKpc: comparisonGeometry.innerKpc,
    outerKpc: comparisonGeometry.outerKpc,
    observerOutsideAnnulus: comparisonGeometry.observerOutsideAnnulus,
    distanceFormula: conditionalFormula
  });

  // No diameter-scaled geometry here: every distance model uses comparisonGeometry (the radial
  // annulus and R0); the detection filter has its own getDetectionGeometry().
  const metrics = {
    comparisonGeometry,
    modelRadial: null,
    model2d: null,
    model3dDisk: null,
    model3dSphere: null
  };
  if (comparisonGeometry.error) return metrics;

  if (models.modelRadial) {
    metrics.modelRadial = buildRadialDistanceModel(count, ciLowCount, ciHighCount);
  }

  if (models.model2d) {
    const area = comparisonGeometry.areaKpc2 * ly2;
    metrics.model2d = comparison('2d', {
      htmlLabel: '2D GHZ ANNULUS',
      modelLabel: '2D GHZ annulus',
      geometryLabel: 'A_GHZ',
      geometryValue: area,
      densityValue: count / area,
      densityUnits: 'ly<sup>-2</sup>',
      densityFormula: '&Lambda;(r) = N &times; |B(r) &cap; A_GHZ| / |A_GHZ| (uniform annulus)'
    });
  }

  if (models.model3dDisk && comparisonGeometry.thicknessKpc > 0) {
    const volume = comparisonGeometry.volumeDiskKpc3 * ly2 * KPC_TO_LY;
    metrics.model3dDisk = comparison('3d-disk', {
      htmlLabel: '3D GHZ DISK',
      modelLabel: '3D GHZ disk',
      geometryLabel: 'V_GHZ,disk',
      geometryValue: volume,
      densityValue: count / volume,
      densityUnits: 'ly<sup>-3</sup>',
      densityFormula: '&Lambda;(r) = N &times; |B(r) &cap; (A_GHZ &times; T)| / |A_GHZ &times; T| (uniform slab)'
    });
  }

  if (models.model3dSphere) {
    const volume = comparisonGeometry.volumeShellKpc3 * ly2 * KPC_TO_LY;
    metrics.model3dSphere = comparison('3d-sphere', {
      htmlLabel: '3D GHZ SHELL',
      modelLabel: '3D GHZ shell',
      geometryLabel: 'V_GHZ,shell',
      geometryValue: volume,
      densityValue: count / volume,
      densityUnits: 'ly<sup>-3</sup>',
      densityFormula: '&Lambda;(r) = N &times; |B(r) &cap; shell| / |shell| (uniform spherical shell)'
    });
  }

  return metrics;
}

function getFermiReferenceModel(metrics) {
  // Prefer a spatial estimate when the finite disk is enabled. Projected
  // comparisons and the independent signal geometry retain their own models.
  return metrics.model3dDisk || metrics.modelRadial || metrics.model2d || metrics.model3dSphere || null;
}

function getDistanceScenarioModelLabel(scenario) {
  if (!scenario) return 'not calculated';
  if (scenario.invalidGeometry) return 'not applicable to invalid geometry';
  if (scenario.incompleteModel) return 'not applicable to an incomplete model';
  if (scenario.kind === 'not-applicable') return 'not applicable to a per-star yield';
  if (scenario.refModel && scenario.refModel.modelLabel) return scenario.refModel.modelLabel;
  if (scenario.kind === 'external') return 'external reference distance';
  if (scenario.kind === 'sparse') return 'sparse expected-count existence probability';
  if (scenario.kind === 'no-model') return 'no active geometric distance model';
  return 'active geometric distance model';
}

function getDistanceScenarioValue(scenario) {
  if (!scenario) return null;
  if (Number.isFinite(scenario.fermiDistance)) return scenario.fermiDistance;
  return null;
}

function getDistanceBasisHtml(scenario, countBasisLabel) {
  if (scenario?.kind === 'not-applicable') {
    if (scenario.incompleteModel || scenario.invalidGeometry) {
      return `<span class="result-label">DISTANCE BASIS /</span> ${getDistanceScenarioModelLabel(scenario)}.<br>`;
    }
    const yieldBasis = String(countBasisLabel || 'current per-star yield').replace(/\bcount\b/gi, 'per-star yield');
    return `<span class="result-label">DISTANCE BASIS /</span> ${yieldBasis}; an absolute population normalization is required.<br>`;
  }
  const modelLabel = getDistanceScenarioModelLabel(scenario);
  const kindLabel =
    scenario && scenario.kind === 'not-applicable'
      ? 'an absolute population normalization is required'
      : scenario && scenario.kind === 'external'
      ? 'reference distance, not a detected planet distance'
      : scenario && scenario.kind === 'sparse'
        ? 'existence probability; nearest-neighbour distance suppressed'
        : scenario && scenario.kind === 'no-model'
          ? 'no nearest-neighbour distance model active'
          : scenario && scenario.refModel && (scenario.refModel.isRadial || scenario.refModel.comparisonModel === '2d')
            ? 'projected 2D nearest-neighbour separation, not a physical 3D distance or a detected planet'
            : 'nearest-neighbour distance scale, not a detected planet distance';

  // When the active stochastic basis is global envelope or modified preset-local,
  // call that out in the explanatory note so the count basis is unambiguous.
  let basisNote = '';
  const effBasis = lastMonteCarloDisplayConfig ? lastMonteCarloDisplayConfig.effectiveBasis : null;
  if (effBasis === MONTE_CARLO_BASIS_MODES.globalEnvelope) {
    basisNote = ` <span style="font-size:10px;color:var(--text-dim)">(count from ${lastMonteCarloDisplayConfig.resolvedBasisLabel.toLowerCase()}, not baseline-local uncertainty)</span>`;
  } else if (effBasis === MONTE_CARLO_BASIS_MODES.modifiedPresetLocal) {
    basisNote = ` <span style="font-size:10px;color:var(--text-dim)">(count from ${lastMonteCarloDisplayConfig.resolvedBasisLabel.toLowerCase()})</span>`;
  }

  return (
    `<span class="result-label">DISTANCE BASIS /</span> ${modelLabel}; ` +
    `${countBasisLabel}; ${kindLabel}.${basisNote}<br>`
  );
}

// Distance block of the results overview: the active reference model's nearest-neighbour
// distance stays visible; the distance basis and every geometric model are in a disclosure.
// Sparse, external and no-model states are short and are shown in full.
function buildDistanceResultHtml(scenario, countBasisLabel) {
  const basisHtml = getDistanceBasisHtml(scenario, countBasisLabel);
  if (!scenario || scenario.kind !== 'geometric' || !scenario.refModel || !scenario.metrics) {
    return basisHtml + (scenario ? scenario.html : '');
  }
  const ref = scenario.refModel;
  const interval = Number.isFinite(ref.ciLow) && Number.isFinite(ref.ciHigh)
    ? ` (95% sampled model interval ${fmtN(ref.ciLow)}-${fmtN(ref.ciHigh)} ly)`
    : '';
  const modelCount = ['modelRadial', 'model3dDisk', 'model2d', 'model3dSphere'].filter(key => scenario.metrics[key]).length;
  const geometryNote = ref.isRadial || ref.comparisonModel === '2d'
    ? ' This is a projected 2D separation; vertical distance is omitted.'
    : ref.comparisonModel === '3d-disk'
      ? ` Assumes a uniform disk ${fmtN(scenario.metrics.comparisonGeometry.thicknessLy)} ly thick, with the observer in its midplane.`
      : '';
  const outsideNote = ref.observerOutsideAnnulus
    ? ` R<sub>0</sub> = ${ref.rSunKpc.toFixed(1)} kpc lies outside the ${ref.innerKpc.toFixed(1)}-${ref.outerKpc.toFixed(1)} kpc annulus.`
    : '';
  const existenceNote = ref.pAtLeastOne < 0.999
    ? ` P(at least one) = ${fmtExistencePct(ref.pAtLeastOne)}.`
    : '';
  const galaxyProxyNote = galaxyName === 'Custom Galaxy X' && typeof getGalaxyXDetectionGeometryNote === 'function'
    ? ` Internal distance uses a Milky Way radial proxy. <span data-signal-geometry-note>${getGalaxyXDetectionGeometryNote()}</span>` : '';
  return (
    `<span class="result-label">NEAREST-NEIGHBOUR DISTANCE /</span> ` +
    `<span class="bold-number">${fmtN(ref.distance)}</span> ly, ${ref.modelLabel}${interval}. ` +
    `<span class="result-note">Mean given at least one modelled object, not the measured distance to a known neighbour.${geometryNote}${outsideNote}${existenceNote}${galaxyProxyNote}</span>` +
    `<details class="result-more distance-more">` +
    `<summary class="result-more-summary">Distance basis and all ${modelCount} geometric model${modelCount === 1 ? '' : 's'}</summary>` +
    `${basisHtml}${scenario.html}` +
    `</details>` +
    (scenario.metrics.modelRadial && !getGalaxyXThicknessError() ? `<details id="radial-slab-comparison" class="result-more">` +
      `<summary class="result-more-summary">Compare the radial model in 3D</summary>` +
      `<output aria-live="polite"></output>` +
      `<div class="result-note">The same radial density is spread uniformly through a slab, with the observer in its midplane. This is a geometric sensitivity check, not a measured vertical distribution. It does not change the main result or signal model.</div></details>` : '')
  );
}

let radialSlabComparison = null;

function attachRadialSlabComparison(scenario, count, mode) {
  const disclosure = byId('radial-slab-comparison');
  if (!scenario.metrics?.modelRadial || !disclosure?.addEventListener) return;
  const geometry = scenario.metrics.comparisonGeometry;
  disclosure.addEventListener('toggle', () => {
    if (!disclosure.open || radialSlabComparison) return;
    const output = disclosure.querySelector('output');
    output.textContent = 'Integrating the radial profile through the slab…';
    setTimeout(() => {
      // Editing the geometry or starting another run replaces the disclosure.
      if (!disclosure.isConnected || !disclosure.open || !distanceCalculated || radialSlabComparison) return;
      const distance = expectedRadialSlabNearestDistanceLy(count, geometry);
      if (!Number.isFinite(distance)) {
        output.textContent = 'No finite radial slab estimate for this geometry.';
        return;
      }
      const projected = scenario.metrics.modelRadial.distance;
      radialSlabComparison = {
        mode, count, thickness_ly: geometry.thicknessLy, distance_ly: distance,
        projected_distance_ly: projected, statistic: 'E[D | N >= 1]',
        geometry: 'Same radial intensity with independent uniform height, observer at z=0'
      };
      output.textContent = `${mode === 'mc' ? 'MC median' : 'Deterministic'} count, conditional mean nearest separation: ${fmtN(projected)} ly projected - ${fmtN(distance)} ly in 3D (full thickness ${fmtN(geometry.thicknessLy)} ly).`;
    }, 0);
  });
}

function resetActiveDistanceSnapshot() {
  radialSlabComparison = null;
  activeDistanceModel = null;
  activeDistanceBasis = 'not calculated';
  activeDistanceCountBasis = 'not calculated';
  displayedDistanceValue = null;
  displayedDistanceLabel = 'not calculated';
}

function updateActiveDistanceSnapshot(scenario, countBasisLabel) {
  activeDistanceModel = getDistanceScenarioModelLabel(scenario);
  if (scenario?.incompleteModel || scenario?.invalidGeometry) {
    activeDistanceBasis = activeDistanceCountBasis = displayedDistanceLabel = activeDistanceModel;
    displayedDistanceValue = null;
    return;
  }
  activeDistanceBasis =
    scenario && scenario.kind === 'not-applicable'
      ? 'not applicable; per-star yield has no absolute population normalization'
      : scenario && scenario.kind === 'external'
      ? 'external reference distance'
      : scenario && scenario.kind === 'sparse'
        ? 'existence probability; distance suppressed'
        : scenario && scenario.kind === 'no-model'
          ? 'no active distance model'
          : 'nearest-neighbour distance scale';
  activeDistanceCountBasis = scenario?.kind === 'not-applicable' ? 'per-star model yield, not a population count' : countBasisLabel;
  displayedDistanceValue = getDistanceScenarioValue(scenario);
  displayedDistanceLabel = Number.isFinite(displayedDistanceValue)
    ? `${activeDistanceModel} (${countBasisLabel})`
    : activeDistanceBasis;
}

function getMonteCarloState() {
  if (simulationCompleted) return 'current';
  return monteCarloState === 'stale' ? 'stale' : 'not-run';
}

function getActiveDistanceSnapshot() {
  const applicability = getDistanceApplicability();
  const unavailable = getDistanceScenarioModelLabel({ kind: 'not-applicable', ...applicability });
  const missingBasis = applicability.incompleteModel || applicability.invalidGeometry ? unavailable : null;
  const value = n => applicability.applicable && Number.isFinite(n) ? n : null;
  return {
    distanceApplicable: applicability.applicable,
    distanceNotApplicableReason: applicability.applicable ? null : applicability.reason,
    activeDistanceModel: applicability.applicable ? activeDistanceModel : unavailable,
    activeDistanceBasis: applicability.applicable ? activeDistanceBasis : missingBasis || 'not applicable; no absolute population normalization',
    activeDistanceCountBasis: applicability.applicable ? activeDistanceCountBasis : missingBasis || 'per-star model yield, not a population count',
    displayedDistanceValue: value(displayedDistanceValue),
    radialSlabComparison: applicability.applicable && radialSlabComparison ? { ...radialSlabComparison } : null,
    displayedDistanceLabel: applicability.applicable ? displayedDistanceLabel : unavailable,
    distanceRadial: value(distanceRadial),
    minDistanceRadial: value(minDistanceRadial),
    maxDistanceRadial: value(maxDistanceRadial),
    distance2D: value(distance2D),
    minDistance2D: value(minDistance2D),
    maxDistance2D: value(maxDistance2D),
    distance3DDisk: value(distance3DDisk),
    minDistance3DDisk: value(minDistance3DDisk),
    maxDistance3DDisk: value(maxDistance3DDisk),
    distance3DSphere: value(distance3DSphere),
    minDistance3DSphere: value(minDistance3DSphere),
    maxDistance3DSphere: value(maxDistance3DSphere)
  };
}

function buildDistanceScenario(count, ciLowCount = null, ciHighCount = null) {
  const applicability = getDistanceApplicability();
  if (!applicability.applicable) {
    return {
      kind: 'not-applicable',
      incompleteModel: applicability.incompleteModel,
      invalidGeometry: applicability.invalidGeometry,
      html: `<span class="result-label">DISTANCE /</span> ${applicability.reason}`,
      reason: applicability.reason,
      refModel: null, fermiDistance: null, metrics: null
    };
  }
  const pAtLeastOne = -Math.expm1(-Math.max(0, count));

  if (count < 1) {
    return {
      kind: 'sparse',
      html:
        `<span class="result-label">DISTANCE /</span> Expected count < 1. ` +
        `P(at least one modelled candidate) = <span class="bold-number">${fmtExistencePct(pAtLeastOne)}</span>. ` +
        `Nearest-distance estimate suppressed in this sparse regime.`,
      refModel: null,
      fermiDistance: null,
      metrics: null
    };
  }

  if (galaxyName !== 'Milky Way (MW)' && galaxyName !== 'Custom Galaxy X') {
    const manualEarthDist = getGalaxyEarthDistance();
    const earthDist = manualEarthDist > 0 ? manualEarthDist : galaxyDistances[galaxyName];

    return {
      kind: 'external',
      html:
        earthDist === null
          ? '<span class="result-label">DISTANCE /</span> Galaxy X / distance from Earth unknown.'
          : `<span class="result-label">DISTANCE /</span> Foreign galaxy / <span class="bold-number">${fmtN(earthDist)}</span> light years from Earth.`,
      refModel: null,
      fermiDistance: earthDist,
      metrics: null
    };
  }

  if (allDistanceModelsDisabled()) {
    return {
      kind: 'no-model',
      html:
        '<span class="result-label">DISTANCE /</span> No geometric distance model selected. Enable at least one distance model to derive a nearest-neighbour estimate.',
      refModel: null,
      fermiDistance: null,
      metrics: null
    };
  }

  const metrics = buildDistanceMetrics(count, ciLowCount, ciHighCount);
  const refModel = getFermiReferenceModel(metrics);

  return {
    kind: 'geometric',
    html: renderDistanceHtml(metrics),
    refModel,
    fermiDistance: refModel ? refModel.distance : null,
    metrics
  };
}

function buildUnnormalizedFermiContext(options = {}) {
  const status = getDistanceApplicability();
  const title = status.invalidGeometry ? 'Invalid distance geometry' : status.incompleteModel ? 'Incomplete model' : 'Population normalization required';
  return {
    mode: options.mode || 'mc', distLy: null,
    html: `<strong>${title}</strong><br><br>${status.reason}`
  };
}

function buildSparseFermiContext(count, options = {}) {
  if (!getDistanceApplicability().applicable) return buildUnnormalizedFermiContext(options);
  const mode = options.mode || 'mc';
  const sourceShort = mode === 'dt' ? 'DT Result' : 'MC Result';
  const pAtLeastOne = -Math.expm1(-Math.max(0, count));
  const hints = [];

  if (isComplexLifeEnabled) {
    hints.push('raise the complex-life prior');
  }
  if (isXEnabled) {
    hints.push('relax the wildcard filter');
  }
  hints.push('switch to a less restrictive preset');

  const hintText =
    hints.length === 1
      ? hints[0]
      : `${hints.slice(0, -1).join(', ')}, or ${hints[hints.length - 1]}`;

  return {
    mode,
    distLy: null,
    html:
      `<strong>${sourceShort} / no stable nearest-neighbour estimate in this sparse regime</strong><br><br>` +
      `➤ The expected count under the current filters is below <strong>1</strong>, so the script does not show a nearest-distance estimate here.<br><br>` +
      `➤ Instead, the most meaningful summary is the existence probability: <strong>${fmtExistencePct(pAtLeastOne)}</strong> for at least one such object in ${galaxyName}.<br><br>` +
      `➤ In plain terms: this scenario implies fewer than one expected on average; the probability is not zero unless the expected count is zero.<br><br>` +
      `➤ Try different settings: ${hintText}.`
  };
}

function buildHypotheticalTravelHtml(distLy) {
  const star = getNearestStar(distLy);

  const starNameHtml = `<strong>${star.name}</strong>`;
  const starCatalogHtml = star.catalogLink
    ? `. <a href="${star.catalogLink}" target="_blank" rel="noopener noreferrer" style="color:var(--text-bright);text-decoration:none;border-bottom:1px solid rgba(255,255,255,0.24);font-weight:700;">${star.catalogLabel || "Check star in catalogue"} ↗</a>`
    : '';

  const starCtx =
    `the closest distance-matching reference object in this catalogue is ${starNameHtml} (~${fmtN(star.d)} ly, ` +
    `${star.note})${starCatalogHtml}`;

  const hist = getHistoricalContext(distLy);
  const historicalContextText = (hist
    ? hist.text
    : 'In historical terms, no contextual anchor is available for this lookback'
  ).replace(/[.!?]\s*$/, '');
  return `➤ If a transmitter were at this reference distance, a light-speed signal would take <strong>${fmtN(distLy)}</strong> years to reach the model observer. An immediate reply would imply a round trip of <strong>${fmtN(2 * distLy)}</strong> years. These are illustrative times, not an estimate of the nearest transmitter or evidence for one.<br><br>` +
    `➤ For scale, ${starCtx}. ${historicalContextText}.<br><br>`;
}

function buildFermiContext(distLy, refModel = null, options = {}) {
  if (!getDistanceApplicability().applicable) return buildUnnormalizedFermiContext(options);
  const count = Math.max(0, options.count ?? mcMedianQ50);
  const mode = options.mode || 'mc';
  if (count < 1) return buildSparseFermiContext(count, options);
  const detection = simulationCompleted ? computeDetectionFilter(count) : null;
  const sourceShort = mode === 'dt' ? 'DT Result' : 'MC Result';
  const distanceMetrics = options.metrics || options.distanceMetrics || null;
  const hasDistance = Number.isFinite(distLy) && distLy > 0;
  const projected = refModel?.isRadial || refModel?.comparisonModel === '2d';
  const travelOmittedReason = !hasDistance
    ? 'No geometric distance is available. The separate signal model does not require a displayed nearest-neighbour distance.'
    : projected
      ? 'This projected 2D separation omits vertical distance and cannot determine signal travel time.'
      : !detection?.N_det
        ? 'No arriving signals are modelled for this result and these settings. A candidate distance alone does not establish a transmitter.'
        : null;

  const fmtSetiWait = y => {
    if (y >= 1e9) return fmtN(y / 1e9) + ' billion years';
    if (y >= 1e6) return fmtN(y / 1e6) + ' million years';
    if (y >= 1000) return fmtN(y / 1000) + ' thousand years';
    return fmtN(y) + ' years';
  };

  let setiDetectabilityText = '';
  const detectionApplicability = getDetectionApplicability();
  if (!detection && simulationCompleted && !detectionApplicability.applicable) {
    setiDetectabilityText = `➤ <div class="fermi-subnote">${detectionApplicability.reason}</div>`;
  }
  if (detection) {
    let waitItem =
      `<div class="fermi-seti-item"><strong>Temporal Poisson view / time to first signal</strong><br>` +
      `Unavailable because the expected number of detectable arriving signals is zero in the current calculator state.<br>` +
      `<span class="fermi-subnote">This waiting time is a temporal Poisson expectation, not a light-travel distance and not a distance to a source.</span></div>`;

    // With start times uniform over T_gal, signal passages begin at Earth at rate 1/T_gal per
    // source, so new signals from within the reach arrive at rate N_tx F(H) / T_gal. While the
    // timing factor is constant, N_det = that rate × L and E[wait] = L / N_det. Where p(d) varies
    // with distance (sources beyond T_gal - L light-years) the arrival rate depends on time and on
    // the sources' distances, so L / N_det is not a waiting time; it is left undefined.
    const timingConstant = (detection.timing_constant_within_reach ?? detection.timing_factor_constant) !== false;
    if (!timingConstant && detection.N_det > 0) {
      waitItem =
        `<div class="fermi-seti-item"><strong>Temporal Poisson view / time to first signal</strong><br>` +
        `Not defined in this regime. Some sources lie beyond T<sub>gal</sub> − L light-years, so the chance that their signal arrives varies with distance and new signals do not arrive at a constant rate; L / λ<sub>det</sub> is not a waiting time here. ` +
        `A waiting time would need an explicit model of future transmission starts.</div>`;
    } else if (detection.N_det > 0 && detection.L > 0) {
      const waitMean = detection.L / detection.N_det;
      const waitMedian = Math.LN2 * waitMean;
      const ratePerYear = detection.N_det / detection.L;
      const ratePer1Myr = 1e6 / waitMean;
      waitItem =
        `<div class="fermi-seti-item"><strong>Temporal Poisson view / time to first signal</strong><br>` +
        `Mean waiting time: <span class="bold-number">${fmtSetiWait(waitMean)}</span><br>` +
        `Median waiting time: <span class="bold-number">${fmtSetiWait(waitMedian)}</span><br>` +
        `<div class="fermi-subnote" style="margin-top:4px;">` +
        `Formula: E[wait] = L / λ<sub>det</sub> = ${fmtN(detection.L)} / ${fmtN(detection.N_det)} ~ <strong>${fmtSetiWait(waitMean)}</strong>.<br>` +
        `λ<sub>det</sub> is the expected count in the assumed reach and timing window.<br>` +
        `μ = λ<sub>det</sub> / L = N<sub>tx</sub> F(H) / T<sub>gal</sub> = rate at which new detectable signals begin to arrive ~ ${fmtN(ratePerYear)} yr<sup>-1</sup> ` +
        `(${ratePer1Myr < 0.001 ? fmtN(ratePer1Myr) : ratePer1Myr.toFixed(4)} per million years of listening).` +
        `</div>` +
        `<div class="fermi-subnote" style="margin-top:4px;">For a source at distance d the next d years of arrivals follow from transmission starts already inside the model window; longer waits assume the start process continues unchanged after the present. The waiting time is a scenario diagnostic, not an observed waiting time or a distance to a source.</div></div>`;
    }

    let distanceItem =
      `<div class="fermi-seti-item"><strong>Spatial model / arriving signal source</strong><br>` +
      `No finite nearest arriving-signal source distance is available in the current calculator state.</div>`;

    if (detection.is_external_reference && Number.isFinite(detection.earth_distance)) {
      distanceItem = `<div class="fermi-seti-item"><strong>Earth-reference distance gate</strong><br>` +
        `${fmtN(detection.earth_distance)} light years to the selected external galaxy. This is an input reference distance, not a Poisson nearest-neighbour result.</div>`;
    } else if (Number.isFinite(detection.d_nearest_arriving) && detection.d_nearest_arriving > 0) {
      const horizonText = Number.isFinite(detection.d_horizon)
        ? ` The assumed search reach is <strong>${fmtN(detection.H)}</strong> light years. The effective radius within the model is <strong>${fmtN(detection.d_horizon)}</strong> light years.`
        : '';
      const horizonNote = detection.nearest_beyond_horizon
        ? ` The conditional mean lies beyond that reach; the expected number of arriving signals inside it is ${fmtN(detection.N_det)}.`
        : ` The conditional mean lies inside that reach, but it is not a located source.`;

      distanceItem =
        `<div class="fermi-seti-item"><strong>Spatial Poisson view / nearest arriving-signal source</strong><br>` +
        `<span class="bold-number">${fmtN(detection.d_nearest_arriving)}</span> light years: mean distance to the nearest source whose signal arrives now, anywhere on the finite detection annulus, given at least one (P = ${fmtExistencePct(detection.p_arriving_exists, true)}). The source need not still be transmitting.${horizonText}${horizonNote}</div>`;
    }

    const priorTerm = Math.max(1e-30, detection.f_tx);
    // Same horizon fraction as computeDetectionFilter (range gate for an external reference).
    const detectionFraction = detection.is_external_reference
      ? (detection.nearest_beyond_horizon ? 0 : 1)
      : detection.horizon_fraction;
    const distanceTerm = Math.max(1e-30, detectionFraction);
    // Timing fraction: the constant L / T_gal, or, where p(d) varies, its mean over the sources
    // inside the reach (mean_arrival_probability_within_H, independent of f_tx).
    const effectiveTiming = !timingConstant && !detection.is_external_reference && Number.isFinite(detection.mean_arrival_probability_within_H)
      ? detection.mean_arrival_probability_within_H
      : detection.p_temporal_pct / 100;
    const temporalTerm = Math.max(1e-30, effectiveTiming);

    const bottleneck = [
      { key: 'prior', value: priorTerm },
      { key: 'distance', value: distanceTerm },
      { key: 'temporal', value: temporalTerm }
    ].sort((a, b) => a.value - b.value)[0];

    let diagnosis = 'distance and timing constraints acting together.';
    if (bottleneck.key === 'prior') {
      diagnosis = 'the low assumed transmitter fraction. Only a small fraction of modelled candidate worlds are assumed to produce detectable SETI signals.';
    } else if (bottleneck.key === 'distance') {
      diagnosis = 'the assumed reach geometry. The reach circle covers only part of the modelled Galactic Habitable Zone.';
    } else if (bottleneck.key === 'temporal') {
      diagnosis = 'the assumed temporal-overlap factor. The chosen lifetime is short compared with the modelled Galactic timescale.';
    }

    const interpretationItem =
      `<div class="fermi-seti-item"><strong>Model interpretation / smallest factor</strong><br>` +
      `Among f<sub>tx</sub>, reach fraction and timing fraction, the smallest is ${ensureSentenceEnd(diagnosis)} This factor comparison is a scenario diagnostic, not evidence about observed non-detections.</div>`;

    const pTemporal = Math.max(0, detection.p_temporal_pct / 100);
    const horizonFraction = detectionFraction;
    const expectedAtFullFTx = detection.N_planets * horizonFraction * pTemporal;
    // N_det is linear in f_tx, so f_tx for N_det = 1 is 1 / (N_planets × arriving share within the
    // reach); the constant-regime expression is kept where the factor is constant in the reach.
    // (N_det = f_tx × N_planets × arriving share; the share does not depend on f_tx, so this also
    // works at f_tx = 0.)
    const expectedAtFullFTxExact = detection.N_planets * (detection.arriving_share_within_reach ?? 0);
    const requiredFTx = timingConstant
      ? (expectedAtFullFTx > 0 ? 1 / expectedAtFullFTx : Infinity)
      : (expectedAtFullFTxExact > 0 ? 1 / expectedAtFullFTxExact : Infinity);

    const thresholdText = Number.isFinite(requiredFTx) && requiredFTx <= 1
      ? `To reach λ<sub>det</sub> ≈ 1 under the current geometry, the model would require <span class="bold-number">f<sub>tx</sub> ≈ ${fmtN(requiredFTx)}</span>.`
      : `Even <span class="bold-number">f<sub>tx</sub> = 1</span> would not yield one expected detectable arriving signal within the assumed reach under the current assumptions.`;

    const subPoissonText = detection.N_det < 1
      ? `<div style="margin-top:5px;color:var(--text-dim);"><strong>Mean below one:</strong> the expected count in the assumed scenario window is below one. P(0) = ${fmtPct(Math.exp(-detection.N_det) * 100)}; the probability of at least one can still exceed 50% when the mean exceeds ln 2.</div>`
      : '';

    const distanceFrameParts = [];
    const addDistanceFrame = (label, model) => {
      if (!model) return;
      distanceFrameParts.push(
        `${label} <span class="bold-number">${Number.isFinite(model.distance) ? fmtN(model.distance) : '∞'}</span> light years`
      );
    };
    if (distanceMetrics) {
      addDistanceFrame('uniform 3D GHZ disk', distanceMetrics.model3dDisk);
      addDistanceFrame('projected radial GHZ density', distanceMetrics.modelRadial);
      addDistanceFrame('2D annulus', distanceMetrics.model2d);
      addDistanceFrame('shell-style reference', distanceMetrics.model3dSphere);
    }

    const distanceFrameText = distanceFrameParts.length
      ? `<div style="margin-top:5px;">Distance-frame comparison: ${distanceFrameParts.join('; ')}.</div>` +
        `<div class="fermi-subnote" style="margin-top:4px;">The radial model uses ${getActiveGalacticDensityProfile() ? escapeHtml(getActiveGalacticDensityProfile().label) : 'an exponential-disk GHZ intensity'} and a non-homogeneous Poisson void-probability integral. The uniform 2D/3D models remain comparison geometries, not catalogue predictions.</div>`
      : '';

    const diagnosticsItem =
      `<div class="fermi-diagnostics">` +
      `<div class="fermi-context-label">Technical SETI diagnostics</div><div>` +
      `<div>Conditional probability of at least one transmitter in the assumed reach and timing window: <span class="bold-number">${fmtPct(detection.p_detect_pct)}</span>.</div>` +
      `<div>λ<sub>det</sub> = <span class="bold-number">${fmtN(detection.N_det)}</span>, the expected count under that scenario.</div>` +
      `<div>Temporal overlap term: <span class="bold-number">${fmtPct(detection.p_temporal_pct)}</span>. This reflects the ratio between the assumed detectable-transmitter lifetime and the galactic timescale used by the model.</div>` +
      `<div style="margin-top:5px;">${thresholdText}</div>` +
      subPoissonText +
      `</div>` +
      (distanceFrameText ? `<div>${distanceFrameText}</div>` : '') +
      `</div>`;

    setiDetectabilityText =
      `<div class="fermi-seti">` +
      `<div class="fermi-context-label">SETI signal context</div>` +
      `<div class="fermi-subnote">These panels describe the same SETI signal result from three complementary angles: temporal Poisson waiting time, spatial Poisson distance scale, and model-level bottleneck interpretation.</div>` +
      `<div class="fermi-seti-grid">` +
      waitItem +
      distanceItem +
      interpretationItem +
      `</div>` +
      diagnosticsItem +
      `</div><br><br>`;
  }

  const title = hasDistance
    ? `${refModel?.modelLabel || 'external distance reference'}: ~${fmtN(distLy)} light years`
    : 'no nearest-neighbour distance';
  const travel = travelOmittedReason ? `${travelOmittedReason}<br><br>` : buildHypotheticalTravelHtml(distLy);
  return {
    mode,
    distLy: hasDistance ? distLy : null,
    signalTravelYears: travelOmittedReason ? null : distLy,
    travelOmittedReason,
    html: `<strong>${sourceShort} / ${title}</strong><br><br>${travel}${setiDetectabilityText}` +
      '<span class="fermi-subnote">Distance alone cannot quantify Fermi-paradox tension. This model does not measure survey completeness or the probability of the observed non-detections.</span>'
  };
}

// Detection settings do not alter the population samples or nearest-neighbour
// metrics. Rebuild both narratives with those same inputs when L, H or f_tx changes.
function makeFermiContext(scenario, mode, count) {
  const options = { mode, count, metrics: scenario.metrics };
  const { fermiDistance, refModel } = scenario;
  return { ...buildFermiContext(fermiDistance, refModel, options), inputs: { fermiDistance, refModel, metrics: scenario.metrics, count } };
}

function calculateDistanceToNearestPlanet() {
  if (getGalacticDensityConfigurationError()) return null;
  const loading = byId('loading');
  renderConfigurationWarnings();
  loading.style.display = 'block';

  byId('distance').innerHTML = '';
  fermiContexts = { mc: null, dt: null };
  distanceCalculated = false;
  resetActiveDistanceSnapshot();
  distance2D = minDistance2D = maxDistance2D = Infinity;
  distance3DDisk = minDistance3DDisk = maxDistance3DDisk = Infinity;
  distance3DSphere = minDistance3DSphere = maxDistance3DSphere = Infinity;
  distanceRadial = minDistanceRadial = maxDistanceRadial = Infinity;
  renderFermiBox();

  setTimeout(() => {
    if (getGalacticDensityConfigurationError() || !hasDeterministicCalculation) {
      loading.style.display = 'none';
      return;
    }
    deterministicPlanets = getCurrentDeterministicPlanets();

    const hasCurrentMc = simulationCompleted && Number.isFinite(mcMedianQ50);
    const mcScenario = hasCurrentMc ? buildDistanceScenario(mcMedianQ50, mcQ025, mcQ975) : null;
    const dtScenario = buildDistanceScenario(deterministicPlanets);
    const primaryScenario = hasCurrentMc ? mcScenario : dtScenario;
    const primaryCountBasis = hasCurrentMc
      ? (lastMonteCarloDisplayConfig ? lastMonteCarloDisplayConfig.distanceBasisLabel : 'Monte Carlo q50 count basis')
      : 'deterministic central count basis';

    byId('distance').innerHTML = buildDistanceResultHtml(primaryScenario, primaryCountBasis);
    updateActiveDistanceSnapshot(primaryScenario, primaryCountBasis);
    attachRadialSlabComparison(primaryScenario, hasCurrentMc ? mcMedianQ50 : deterministicPlanets, hasCurrentMc ? 'mc' : 'dt');

    if (primaryScenario.metrics) {
      distance2D = primaryScenario.metrics.model2d ? primaryScenario.metrics.model2d.distance : Infinity;
      minDistance2D = primaryScenario.metrics.model2d ? primaryScenario.metrics.model2d.ciLow : Infinity;
      maxDistance2D = primaryScenario.metrics.model2d ? primaryScenario.metrics.model2d.ciHigh : Infinity;

      distance3DDisk = primaryScenario.metrics.model3dDisk ? primaryScenario.metrics.model3dDisk.distance : Infinity;
      minDistance3DDisk = primaryScenario.metrics.model3dDisk ? primaryScenario.metrics.model3dDisk.ciLow : Infinity;
      maxDistance3DDisk = primaryScenario.metrics.model3dDisk ? primaryScenario.metrics.model3dDisk.ciHigh : Infinity;

      distance3DSphere = primaryScenario.metrics.model3dSphere ? primaryScenario.metrics.model3dSphere.distance : Infinity;
      minDistance3DSphere = primaryScenario.metrics.model3dSphere ? primaryScenario.metrics.model3dSphere.ciLow : Infinity;
      maxDistance3DSphere = primaryScenario.metrics.model3dSphere ? primaryScenario.metrics.model3dSphere.ciHigh : Infinity;

      distanceRadial = primaryScenario.metrics.modelRadial ? primaryScenario.metrics.modelRadial.distance : Infinity;
      minDistanceRadial = primaryScenario.metrics.modelRadial ? primaryScenario.metrics.modelRadial.ciLow : Infinity;
      maxDistanceRadial = primaryScenario.metrics.modelRadial ? primaryScenario.metrics.modelRadial.ciHigh : Infinity;
    }

    fermiContexts = {
      mc: hasCurrentMc ? makeFermiContext(mcScenario, 'mc', mcMedianQ50) : null,
      dt: makeFermiContext(dtScenario, 'dt', deterministicPlanets)
    };

    loading.style.display = 'none';
    distanceCalculated = true;
    if (pendingFermiMode && fermiContexts[pendingFermiMode]) {
      renderFermiBox(pendingFermiMode);
      pendingFermiMode = null;
    } else {
      renderFermiBox(hasCurrentMc ? 'mc' : 'dt');
    }
    if (typeof renderDetectionPanel === 'function') renderDetectionPanel();
    saveHistoryEntry();
    updateShareButtons();
    setTimeout(() => {
      runSobolAnalysis({ scrollIntoView: false });
    }, 20);
  }, 30);
}

function computeModelHealthSummary() {
  const cov = mcArithmeticMean > 0 ? stdDev / mcArithmeticMean : Infinity;
  const checkpoints =
    convergenceSummary && Array.isArray(convergenceSummary.checkpoints)
      ? convergenceSummary.checkpoints
      : [];
  const total = checkpoints.length ? checkpoints[checkpoints.length - 1].n : null;
  const stableAt = convergenceSummary ? convergenceSummary.stableAt : null;

  let level = 'warning';
  let label = 'High uncertainty';

  if (Number.isFinite(cov) && cov <= 0.35 && stableAt && total && stableAt < total) {
    level = 'stable';
    label = 'Stable';
  } else if (Number.isFinite(cov) && cov <= 1 && stableAt) {
    level = 'caution';
    label = 'Broad';
  }

  let convergenceNote = 'No convergence checkpoints available yet.';
  if (stableAt && total && stableAt < total) {
    convergenceNote = `From checkpoint ${stableAt.toLocaleString('en-US')}, all monitored summaries stayed within ±2% of their final values. This retrospective test cannot establish convergence.`;
  } else if (convergenceSummary) {
    convergenceNote = 'At least one monitored statistic did not settle across the last three checkpoints.';
  }

  let note = `CoV = ${Number.isFinite(cov) ? cov.toFixed(2) : '∞'} (MC standard deviation / MC arithmetic mean). `;
  if (Number.isFinite(cov) && cov <= 0.35) {
    note += 'The Monte Carlo cloud is fairly tight around the mean. ';
  } else if (Number.isFinite(cov) && cov <= 1) {
    note += 'The mean is usable, but the sampled model distribution is still broad. ';
  } else {
    note += 'Dispersion exceeds the mean, so this scenario sits in a high-uncertainty regime. ';
  }
  note += convergenceNote;

  return { cov, level, label, note };
}

// Van Looveren et al. (2025), doi:10.1051/0004-6361/202452998.
// Selected comparisons from the text accompanying Figs. 3 and 5, not a
// numerical reconstruction of HaZARD. No interpolation or age power law.
function ardReferenceCheck(mass, atmosphere, age) {
  const invalid = !Number.isFinite(mass) || !Number.isFinite(age) ||
    mass < 0.1 || mass > 1.2 || age < 0.5 || age > 12 || !['co2', 'n2'].includes(atmosphere);
  if (invalid) {
    return { status: 'invalid', note: 'Enter 0.1-1.2 M☉, 0.5-12 Gyr and a supported atmosphere. No extrapolation.' };
  }

  const references = [];
  if (atmosphere === 'co2' && (mass === 0.1 || mass === 0.4)) {
    const [slow, fast] = mass === 0.1 ? [7, 9] : [1, 2];
    const phase = age < slow ? 'before both' : age > fast ? 'after both' : 'within the span of the two';
    references.push(`Fig. 5: for 99% CO₂, the ARD crosses the outer HZ edge at about ${slow} Gyr (initially slow rotation) or ${fast} Gyr (fast). Your age is ${phase} model benchmarks.`);
  }
  if (mass === 1 || (mass === 0.5 && atmosphere === 'n2')) {
    const outcome = mass === 1
      ? 'the model finds negligible losses across the tested atmospheric compositions'
      : 'the N₂-rich atmosphere is stable near the outer HZ edge but not the inner edge';
    references.push(`Fig. 3: at 4 Gyr for a slow rotator, ${outcome}.`);
  } else if (atmosphere === 'co2' && (mass < 0.3 || mass > 0.6)) {
    const position = mass < 0.3 ? 'beyond the outer HZ edge' : 'inside the inner HZ edge';
    references.push(`Fig. 3: at 2 Gyr for a slow rotator with a CO₂-rich planet, the ARD is ${position}.`);
  }

  const note = references.length
    ? `Selected age: ${age} Gyr. ${references.join(' ')} These reference epochs do not predict survival at the selected age. Earlier loss matters.`
    : 'No tabulated comparison here for that mass and atmosphere. Try 0.4 M☉ with CO₂ or 0.5 M☉ with N₂. No interpolation.';
  return { status: references.length ? 'reference-only' : 'unavailable', note };
}

function computeARD() {
  const result = ardReferenceCheck(pf('adv_ard_mass'), byId('adv_ard_atm')?.value, pf('adv_ard_age'));
  const el = byId('adv-ard-result');
  if (el) el.textContent = result.note;
  return result;
}

function computeTemporal() {
  const R = Math.max(1, pf('adv_temporal_R') || 8.0);

  const gAge = 13.5;
  const sunAge = 4.6;
  const tMet = 2.0 + 0.6 * R;
  const tSN = Math.max(1.0, 4.0 + (8 - R) * 0.5);
  const tStart = Math.max(tMet, tSN);
  const tComplex = tStart + 4.0;
  const window = Math.max(0, gAge - tStart);
  const cWindow = Math.max(0, gAge - tComplex);
  const headStart = Math.max(0, (gAge - sunAge) - tComplex);

  const w = 660,
    h = 100,
    m = 30;
  const sc = t => m + (Math.min(gAge, t) / gAge) * (w - 2 * m);

  let svg = `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;font-family:Nunito,sans-serif;">`;
  svg += `<rect x="${m}" y="35" width="${w - 2 * m}" height="20" rx="3" fill="#1c1e23" stroke="rgba(255,255,255,0.08)"/>`;
  svg += `<rect x="${sc(0)}" y="35" width="${sc(tStart) - sc(0)}" height="20" rx="3" fill="rgba(224,92,92,0.20)"/>`;

  if (tStart < gAge && tComplex > tStart) {
    svg += `<rect x="${sc(tStart)}" y="35" width="${sc(Math.min(tComplex, gAge)) - sc(tStart)}" height="20" fill="rgba(86,201,122,0.25)"/>`;
  }
  if (tComplex < gAge) {
    svg += `<rect x="${sc(tComplex)}" y="35" width="${sc(gAge) - sc(tComplex)}" height="20" fill="rgba(86,201,122,0.55)"/>`;
  }

  const sunT = gAge - sunAge;
  svg += `<line x1="${sc(sunT)}" y1="28" x2="${sc(sunT)}" y2="62" stroke="#d4a843" stroke-width="1.5"/>`;
  svg += `<text x="${sc(sunT)}" y="24" text-anchor="middle" fill="#d4a843" font-size="7" font-weight="700">Sun (${sunT.toFixed(1)})</text>`;
  svg += `<text x="${sc(gAge) - 2}" y="24" text-anchor="end" fill="#5b9cf6" font-size="7" font-weight="700">Now</text>`;
  svg += `<text x="${m}" y="${h - 5}" fill="#6b7280" font-size="7">0 Gyr</text>`;
  if (tStart < gAge) svg += `<text x="${sc(tStart)}" y="70" text-anchor="middle" fill="#6b7280" font-size="6.5">Start (${tStart.toFixed(1)})</text>`;

  if (tComplex < gAge) {
    svg += `<text x="${sc(tComplex)}" y="80" text-anchor="middle" fill="#56c97a" font-size="6.5">Complex (${tComplex.toFixed(1)})</text>`;
  }

  svg += `</svg>`;

  byId('adv-temporal-timeline').innerHTML = svg;
  byId('adv-temporal-text').innerHTML =
    `R=${R.toFixed(1)} kpc - Assumed start: ${tStart.toFixed(1)} Gyr - Window to model present: ${window.toFixed(1)} Gyr. ` +
    (cWindow ? `After the assumed delay: ${tComplex.toFixed(1)} Gyr (${cWindow.toFixed(1)} Gyr remaining).` :
      'No time remains after the assumed delay.') + ' This does not predict life.';

  return { tStart, tComplex, window, cWindow, headStart };
}

// A bootstrap replicate keeps the A, B and all hybrid rows together and
// recomputes both the pooled centre and variance. It adds no model evaluations.
function makeSobolBootstrap(a, b, count, rng) {
  const plans = [];
  for (let i = 0; i < count; i++) {
    const rows = new Uint32Array(a.length);
    let mu = 0;
    for (let j = 0; j < rows.length; j++) {
      const k = rows[j] = Math.floor(rng() * rows.length);
      mu += a[k] + b[k];
    }
    mu /= 2 * rows.length;
    let variance = 0;
    for (const k of rows) variance += (a[k] - mu) ** 2 + (b[k] - mu) ** 2;
    variance /= 2 * rows.length - 1;
    if (variance > 0 && Number.isFinite(variance)) plans.push({ rows, mu, variance });
  }
  return hybrid => {
    const s = [], t = [];
    for (const { rows, mu, variance } of plans) {
      let first = 0, total = 0;
      for (const k of rows) {
        const diff = hybrid[k] - a[k];
        first += (b[k] - mu) * diff;
        total += .5 * diff * diff;
      }
      first /= variance * rows.length;
      total /= variance * rows.length;
      if (Number.isFinite(first) && Number.isFinite(total)) { s.push(first); t.push(total); }
    }
    const interval = v => {
      if (v.length < 50) return null;
      v.sort((x, y) => x - y);
      return [percentile(v, .025), percentile(v, .975)];
    };
    return { valid: s.length, requested: count, first: interval(s), total: interval(t) };
  };
}

function computeSobolIndices(N_samples, rng = Math.random, options = {}) {
  const unavailable = reason => {
    if (options.onUnavailable) options.onUnavailable(reason);
    return null;
  };
  const simulation = getMonteCarloOptions(options);
  if (simulation.correlation !== 'independent') {
    return unavailable('Classical Sobol indices assume independent inputs. Disable the heuristic correlation transform to run this analysis.');
  }
  N_samples = N_samples || 300;
  if (!Number.isInteger(N_samples) || N_samples < 2) {
    return unavailable('At least two independent base samples are required.');
  }
  const dist = options.distribution || (byId('distribution') || {}).value || 'lognormal';
  const boundsDescriptor = getMonteCarloBoundsDescriptor(simulation);
  const inputError = getGalacticDensityConfigurationError() || getPopulationInputError(boundsDescriptor);
  if (inputError) return unavailable(inputError.text || inputError);
  const errors = getMonteCarloBoundsBlockingErrors(boundsDescriptor, dist);
  if (errors.length) return unavailable(errors[0].text);
  const candidateIds = getMonteCarloSampledParameterIds(boundsDescriptor);
  const activeIds = candidateIds.filter(id => {
    const { lo, hi, meanVal, hasBounds, isProbability } = getParamSamplingState(id, boundsDescriptor);
    if (!hasBounds || hi <= lo) return false;
    if (dist !== 'lognormal') return true;
    if (!isProbability) return meanVal > 0;
    if (id === 'f_complex_life' && getComplexLifeSampling() === 'splitLog') return true;
    const state = normalizeProbabilitySamplingState(meanVal, lo, hi);
    return !state.fixed && state.canUseLogit;
  });
  if (activeIds.length < 2) return unavailable('A ranking requires at least two active, varying inputs.');

  
  function buildMatrix() {
    const mat = [];
    for (let i = 0; i < N_samples; i++) {
      const row = {};
      for (const id of activeIds) {
        row[id] = sampleParam(id, dist, rng, boundsDescriptor);
      }
      mat.push(row);
    }
    return mat;
  }

  const A = buildMatrix();
  const B = buildMatrix();
  const baseInp = resolveInputsForCalculation(boundsDescriptor);
  const radialCount = makeRadialCountEvaluator(true);

  function evalRow(overrides) {
    const baseOverrides = {};
    const advOverrides = {};

    Object.entries(overrides).forEach(function(entry) {
      const id = entry[0];
      const value = entry[1];
      const cfg = ADV_SOBOL_CONFIG[id];

      if (cfg) advOverrides[cfg.key] = value;
      else if (RADIAL_SAMPLING_FIELDS[id]) advOverrides[id] = value;
      else baseOverrides[id] = value;
    });

    const inp = Object.assign({}, baseInp, baseOverrides);
    const fullInp = applyAdvancedModules(inp, advOverrides, radialCount);
    const N = computePlanetsAdvanced(fullInp);
    return (Number.isFinite(N) && N >= 0) ? N : NaN;
  }

  const f_A = A.map(row => evalRow(row));
  const f_B = B.map(row => evalRow(row));
  const f_all = f_A.concat(f_B);
  if (!f_all.every(Number.isFinite)) return unavailable('A sensitivity evaluation was non-finite.');
  if (f_all.every(y => y === f_all[0])) {
    return unavailable('The sampled output is constant (zero variance). Sobol indices are undefined.');
  }
  const muY = mean(f_all);
  const varY = f_all.reduce((sum, y) => sum + (y - muY) ** 2, 0) / (f_all.length - 1);
  if (!(varY > 0) || !Number.isFinite(varY)) {
    return unavailable('The output variance cannot be resolved numerically.');
  }

  const indices = {};
  const bootstrap = options.bootstrapCount > 0
    ? makeSobolBootstrap(f_A, f_B, Math.min(500, options.bootstrapCount), createSeededRng(options.bootstrapSeed))
    : null;

  for (let p = 0; p < activeIds.length; p++) {
    const id = activeIds[p];

    
    const f_ABi = A.map(function(aRow, j) {
      const overrides = Object.assign({}, aRow);
      overrides[id] = B[j][id];
      return evalRow(overrides);
    });

    // Center the first-order estimator to reduce cancellation. Estimate
    // Monte Carlo standard errors from independent (A,B) row pairs using
    // the delta method for the ratio of sample means (numerator/variance).
    let rawS = 0;
    let T = 0;
    for (let j = 0; j < N_samples; j++) {
      const diff = f_ABi[j] - f_A[j];
      rawS += (f_B[j] - muY) * diff / varY;
      T += 0.5 * diff ** 2 / varY;
    }
    rawS /= N_samples;
    T /= N_samples;
    let errS = 0;
    let errT = 0;
    for (let j = 0; j < N_samples; j++) {
      const diff = f_ABi[j] - f_A[j];
      const pairVar = ((f_A[j] - muY) ** 2 + (f_B[j] - muY) ** 2) * N_samples / (2 * N_samples - 1);
      errS += (((f_B[j] - muY) * diff - rawS * pairVar) / varY) ** 2;
      errT += ((0.5 * diff ** 2 - T * pairVar) / varY) ** 2;
    }
    if (![rawS, T, errS, errT].every(Number.isFinite)) return unavailable('A sensitivity estimate was non-finite.');
    const divisor = N_samples * (N_samples - 1);
    indices[id] = {
      S: Math.max(0, rawS), // Legacy non-negative bar width; report the signed estimate separately.
      rawS, T, seS: Math.sqrt(errS / divisor), seT: Math.sqrt(errT / divisor)
    };
    if (bootstrap) indices[id].bootstrap = bootstrap(f_ABi);
  }

  return {
    indices: indices,
    activeIds: activeIds,
    N_samples: N_samples,
    varY: varY,
    ranking: summarizeSobolRanking([{ indices, activeIds, N_samples }]),
    occurrenceMode: getActiveOccurrenceMode(),
    bypassedIds: []
  };
}

// Two-sided 95% Student critical values indexed by degrees of freedom.
const SOBOL_T95 = [null, 12.706205, 4.302653, 3.182446, 2.776445, 2.570582, 2.446912, 2.364624];

function sobolDesignSeed(seed, index) {
  const base = Number.isFinite(Number(seed)) ? Number(seed) >>> 0 : hashSeed(seed);
  return (base + Math.imul(index, 0x9e3779b9)) >>> 0;
}

// Keep the same two IDs in every subtraction. Subtracting per-design
// maxima and runners-up instead would hide reversals and bias the gap up.
function summarizeSobolRanking(runs) {
  const designs = runs.length;
  const { activeIds = [], N_samples } = runs[0] || {};
  if (designs > 8 || activeIds.length < 2 || !Number.isInteger(N_samples) || N_samples < 2 || runs.some(run =>
    run.N_samples !== N_samples || run.activeIds.length !== activeIds.length ||
    activeIds.some(id => !Number.isFinite(run.indices[id]?.T)))) {
    throw new Error('Compare matching Sobol designs at one fixed sample size.');
  }
  const means = Object.fromEntries(activeIds.map(id => [id, mean(runs.map(run => run.indices[id].T))]));
  const [leader, runnerUp] = [...activeIds].sort((a, b) => means[b] - means[a]);
  const topIdsByDesign = runs.map(run => {
    const max = Math.max(...activeIds.map(id => run.indices[id].T));
    return activeIds.filter(id => run.indices[id].T === max);
  });
  const topChanged = new Set(topIdsByDesign.filter(ids => ids.length === 1).map(ids => ids[0])).size > 1;
  const pairedGap = id => {
    const differences = runs.map(run => run.indices[leader].T - run.indices[id].T);
    const estimate = mean(differences);
    // Repeated identical differences can still have a rounding residual
    // around their computed mean. Do not infer precision from that noise.
    const constant = differences.every(value => value === differences[0]);
    const se = designs === 1 ? null : constant ? 0 : stdev(differences, estimate) / Math.sqrt(designs);
    const halfWidth = se > 0 ? SOBOL_T95[designs - 1] * se : null;
    const interval95 = Number.isFinite(halfWidth)
      ? [estimate - halfWidth, estimate + halfWidth] : null;
    return { differences, estimate, se, interval95 };
  };
  const gap = pairedGap(runnerUp);
  const unresolvedAgainst = activeIds.filter(id => {
    if (id === leader) return false;
    const comparison = id === runnerUp ? gap : pairedGap(id);
    return !comparison.interval95 || comparison.interval95[0] <= 0;
  });
  // Conservative display guardrails, not a sufficient sample size theorem.
  const reasons = [];
  if (designs === 1) reasons.push('One design cannot measure between-design variation.');
  else if (designs < 4) reasons.push('Fewer than four designs give limited evidence.');
  if (N_samples < 1000) reasons.push('Fewer than 1,000 pairs per design.');
  if (topChanged) reasons.push('The largest estimate changed across designs.');
  if (topIdsByDesign.some(ids => ids.length > 1)) reasons.push('At least one design had a tie.');
  if (designs > 1 && unresolvedAgainst.length) reasons.push('At least one paired gap interval includes zero or is unavailable.');
  return {
    status: reasons.length ? 'unresolved' : 'consistent',
    leader, runnerUp, gap, topIdsByDesign, topChanged, unresolvedAgainst, reasons,
    method: 'Paired T differences at fixed n; approximate 95% t intervals after selection, not simultaneous confidence bounds.'
  };
}

function computeReplicatedSobol(samples, seed, designs, bootstraps, options = {}) {
  if (!Number.isInteger(designs) || designs < 3 || designs > 8 ||
      !Number.isInteger(bootstraps) || bootstraps < 50 || bootstraps > 500 ||
      !Number.isInteger(samples) || samples < 2 || samples > 1000) {
    options.onUnavailable?.('Extended analysis needs 3-8 designs, 50-500 bootstrap draws and up to 1,000 pairs.');
    return null;
  }
  const runs = [];
  const bootstrapSeed = (seed ^ 0x85ebca6b) >>> 0;
  for (let i = 0; i < designs; i++) {
    const designSeed = sobolDesignSeed(seed, i);
    const run = computeSobolIndices(samples, createSeededRng(designSeed), {
      ...options, bootstrapSeed, bootstrapCount: i === 0 ? bootstraps : 0
    });
    if (!run) return null;
    runs.push({ ...run, seed: designSeed });
  }
  const indices = {};
  const critical = SOBOL_T95[designs - 1];
  for (const id of runs[0].activeIds) {
    const first = runs.map(run => run.indices[id].rawS);
    const total = runs.map(run => run.indices[id].T);
    const rawS = mean(first), T = mean(total);
    const seS = stdev(first, rawS) / Math.sqrt(designs), seT = stdev(total, T) / Math.sqrt(designs);
    indices[id] = {
      S: Math.max(0, rawS), rawS, T, seS, seT,
      first95: [rawS - critical * seS, rawS + critical * seS],
      total95: [T - critical * seT, T + critical * seT],
      bootstrapFirstDesign: runs[0].indices[id].bootstrap
    };
  }
  return { ...runs[0], indices, designs, bootstrapSeed, bootstraps,
    ranking: summarizeSobolRanking(runs),
    method: 'Mean and approximate 95% t intervals across independent designs; paired percentile bootstrap for first design only',
    varY: mean(runs.map(run => run.varY)), runs };
}

function runSobolAnalysis(options = {}) {
  if (!simulationCompleted) return null;

  const sampleCount = Math.max(100, Math.floor(Number(options.samples) || SOBOL_BASE_SAMPLE_COUNT));
  const seed = options.seed ?? SOBOL_DEFAULT_SEED;
  let unavailableReason = '';
  const config = {
    correlation: lastMonteCarloRunMetadata?.correlation,
    distribution: lastMonteCarloRunMetadata?.distribution,
    mcMode: lastMonteCarloRunMetadata?.mcMode ?? getSimulationOptions().mcMode,
    onUnavailable: reason => { unavailableReason = reason; }
  };
  const result = byId('sobol-extended')?.checked
    ? computeReplicatedSobol(sampleCount, seed, rawNumber('sobol-designs'), rawNumber('sobol-bootstraps'), config)
    : computeSobolIndices(sampleCount, options.rng || createSeededRng(seed), config);
  if (lastMonteCarloRunMetadata) lastMonteCarloRunMetadata.sobol = result
    ? { ...result, seed: options.rng && !result.designs ? null : seed }
    : { available: false, reason: unavailableReason };
  renderSobolPanel(result, unavailableReason);

  if (options.scrollIntoView && byId('sobol-panel')) {
    byId('sobol-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return result;
}

function computeTemporalNt() {
  const T_gal = 13.5;    
  const T_min_met = 1.8; 
  const T_complex = T_min_met + 4.0; 
  const T_sun = T_gal - 4.6; 
  const steps = 300;
  const dt = T_gal / steps;

  
  function sfr(t) {
    if (t <= 0) return 0;
    const t_peak = 3.0;
    const sigma = 1.9;
    const lng = Math.log(t / t_peak);
    return Math.exp(-lng * lng / (2 * sigma * sigma)) / t;
  }

  
  function metFactor(t) {
    if (t < T_min_met) return 0;
    return Math.tanh((t - T_min_met) / 2.5);
  }

  const pts = [];
  let cum = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    cum += sfr(t) * metFactor(t) * dt;
    pts.push({ t: t, cum: cum });
  }

  const norm = cum || 1;
  return {
    pts: pts.map(function(p){ return { t: p.t, frac: p.cum / norm }; }),
    T_gal: T_gal, T_min_met: T_min_met, T_complex: T_complex, T_sun: T_sun
  };
}

// Separate from population validation: SETI controls can be edited after a run.
function getDetectionInputError() {
  for (const [id, label] of [['detection-L', 'Emission duration L (years)'], ['detection-H', 'Search reach H (ly)'], ['detection-f_tx', 'Transmitter fraction f_tx']]) {
    const field = byId(id);
    if (!field) continue;
    const value = rawNumber(id);
    const maximum = id === 'detection-f_tx' ? 1 : Number(field.max || Infinity);
    if (!(value >= 0 && value <= maximum)) {
      return 'Signal calculation unavailable. ' + label + ' must be ' +
        (Number.isFinite(maximum) ? 'between 0 and ' + maximum.toLocaleString('en-US') : 'non-negative') + '.';
    }
  }
  return '';
}

function getDetectionConfigurationError() {
  const error = getDetectionInputError() || getGalacticDensityConfigurationError();
  if (error) return error;
  const g = getDetectionGeometry();
  return g.error || getGalaxyXDiskError(g.outerKpc) ||
    (g.valid === false || !(g.areaKpc2 > 0) ? 'No valid signal geometry for these settings.' : '');
}

// The transmitter fraction f_tx is a prior per modelled Earth-like candidate (a rocky
// habitable-zone model output). The detection filter therefore applies only when the active result counts such
// planets (Exo-Earth stage or later) as an absolute number: multiplying f_tx into a count of
// stars, of all planets or of rocky planets before the habitable-zone filter, or into a
// per-star yield, would apply a planet-level prior to a different quantity.
function getDetectionApplicability() {
  const stage = getCurrentResultSemantics();
  if (stage.incompleteModel) return { applicable: false, reason: getDistanceApplicability().reason, stageKey: stage.key };
  const geometryError = getDetectionConfigurationError();
  if (geometryError) return { applicable: false, reason: geometryError, stageKey: stage.key };
  const perStar = /-per-star-yield$/.test(stage.key);
  if (stage.exoEarthStage && !perStar) return { applicable: true, reason: '', stageKey: stage.key };
  const reason = perStar
    ? 'No transmitter probability is computed: without the N_GHZ star count the result is a per-star yield, and the detection filter needs an absolute count of modelled Earth-like candidates.'
    : `No transmitter probability is computed: the transmitter fraction f_tx is defined per modelled Earth-like candidate, but the active equation currently counts ${stage.nounPlural}. ` +
      'Add planet occurrence, rocky and habitable-zone terms to reach the Exo-Earth stage.';
  return { applicable: false, reason, stageKey: stage.key };
}

// Exact timing factor for the arriving-signal estimand with start times uniform over [0, T]
// (present = T, c = 1 ly/yr): a source at distance d (ly) is received now with probability
// p(d) = max(0, min(L, T - d)) / T. It equals the constant min(1, L / T) only while
// d <= T - min(L, T); beyond that it falls linearly and is 0 for d > T.
function arrivalProbabilityAtDistance(dLy, L, T) {
  return Math.max(0, Math.min(Math.min(L, T), T - dLy)) / T;
}

// integral_a^b F(s) ds in light-years, F = covered fraction of the detection annulus; the range is
// split where the search circle touches an annulus edge (kinks of F).
function integrateDetectionCoveredFractionLy(aLy, bLy, geometry) {
  if (!(bLy > aLy)) return 0;
  const cuts = [aLy, bLy];
  const g = geometry;
  const edges = [Math.abs(g.observerKpc - g.innerKpc), g.observerKpc + g.innerKpc, Math.abs(g.observerKpc - g.outerKpc), g.observerKpc + g.outerKpc];
  if (g.source === 'detection_radial_3d') {
    edges.push(...edges.map(r => Math.hypot(r, g.thicknessKpc / 2)), g.thicknessKpc / 2);
  }
  edges
    .map(rho => rho * KPC_TO_LY)
    .forEach(x => { if (x > aLy && x < bLy) cuts.push(x); });
  cuts.sort((x, y) => x - y);
  let total = 0;
  for (let i = 0; i + 1 < cuts.length; i++) {
    total += integrateGaussLegendre(sLy => detectionCoveredFraction(sLy / KPC_TO_LY, g), cuts[i], cuts[i + 1], 16);
  }
  return total;
}

// Expected share of transmitters whose signal arrives now from within rLy:
// integral_0^r p(s) dF(s) = p(r) F(r) + (1/T) integral_{T - min(L,T)}^{min(r, T)} F(s) ds
// (integration by parts; p is constant below T - min(L, T) and falls with slope -1/T above).
function arrivingFractionWithin(rLy, L, T, geometry) {
  const r = Math.max(0, rLy);
  const a = T - Math.min(L, T);
  const F = x => detectionCoveredFraction(x / KPC_TO_LY, geometry);
  if (r <= a) return (Math.min(L, T) / T) * F(r);
  return arrivalProbabilityAtDistance(r, L, T) * F(r) + integrateDetectionCoveredFractionLy(a, Math.min(r, T), geometry) / T;
}

// Monte Carlo mixture of the arriving-signal probability. N_det is linear in the candidate count,
// N_det = c N with c = f_tx × arriving share within H (independent of N), and no sampled input
// changes c. Averaging over the count samples N_i gives the probability of at least one signal
// arriving now from inside H with the count uncertainty marginalised:
//   P_mix = (1/n) sum_i [1 - exp(-c N_i)].
// Because 1 - exp(-c x) is concave, P_mix <= 1 - exp(-c mean(N)) (Jensen); its relation to the
// probability at the median count has no fixed direction. Pure: reads no DOM or global state.
function detectionMixtureProbability(samples, coefficient) {
  // Strict types: null, booleans and numeric strings are not converted into counts.
  const c = typeof coefficient === 'number' ? coefficient : NaN;
  const list = Array.isArray(samples) || ArrayBuffer.isView(samples) ? samples : [];
  let n = 0;
  let sum = 0;
  let compensation = 0;
  // Running mean: a plain sum of large finite counts (for example 1e308 + 1e308) would overflow.
  let meanCount = 0;
  for (let i = 0; i < list.length; i++) {
    const N = list[i];
    if (typeof N !== 'number' || !Number.isFinite(N) || N < 0) continue;
    n += 1;
    meanCount += (N - meanCount) / n;
    // Neumaier summation of the probability terms keeps P_mix accurate when many terms are tiny;
    // the mean count uses the running mean above.
    const term = Number.isFinite(c) && c > 0 ? -Math.expm1(-c * N) : 0;
    const t = sum + term;
    compensation += Math.abs(sum) >= Math.abs(term) ? (sum - t) + term : (term - t) + sum;
    sum = t;
  }
  // input_count: all entries given; sample_count: finite non-negative counts used;
  // skipped_count: entries excluded as non-finite, negative or not of type number.
  const counts = { input_count: list.length, sample_count: n, skipped_count: list.length - n };
  if (!n || !Number.isFinite(c) || c < 0) {
    return { ...counts, coefficient: Number.isFinite(c) ? c : null, p_at_least_one_mc_mixture: null, mean_count: n ? meanCount : null, expected_signals_mc_mean: null, jensen_upper_bound: null };
  }
  return {
    ...counts,
    coefficient: c,
    p_at_least_one_mc_mixture: (sum + compensation) / n,
    mean_count: meanCount,
    expected_signals_mc_mean: c * meanCount,
    jensen_upper_bound: -Math.expm1(-c * meanCount)
  };
}

// Sampled model interval of the arriving-signal probability P_i = 1 - exp(-c N_i) over the count
// samples (the spread of the modelled conditional probability, not a confidence or posterior
// interval). P is non-decreasing in N, so its population quantiles are P(quantile of N); the
// empirical quantiles are taken the same way, P(percentile(N, p)), with the linearly interpolated
// percentile() used for every Monte Carlo percentile. The 50 % value therefore equals the
// probability at the Monte Carlo median count exactly; interpolating the P_i directly would give a
// slightly smaller value between samples (P is concave). Pure: reads no DOM or global state.
function detectionProbabilityQuantiles(samples, coefficient, levels = [0.025, 0.5, 0.975]) {
  const c = typeof coefficient === 'number' ? coefficient : NaN;
  const list = Array.isArray(samples) || ArrayBuffer.isView(samples) ? samples : [];
  const valid = [];
  let sorted = true;
  for (let i = 0; i < list.length; i++) {
    const N = list[i];
    if (typeof N !== 'number' || !Number.isFinite(N) || N < 0) continue;
    if (valid.length && N < valid[valid.length - 1]) sorted = false;
    valid.push(N);
  }
  if (!sorted) valid.sort((a, b) => a - b);
  const counts = { input_count: list.length, sample_count: valid.length, skipped_count: list.length - valid.length };
  const usable = valid.length > 0 && Number.isFinite(c) && c >= 0;
  const quantiles = levels.map(level => {
    const countQuantile = valid.length ? percentile(valid, level) : null;
    return {
      level,
      count: countQuantile,
      probability: usable ? -Math.expm1(-c * countQuantile) : null
    };
  });
  return {
    ...counts,
    coefficient: Number.isFinite(c) ? c : null,
    convention: 'P(percentile(N, p)); percentile() interpolates linearly at index (n - 1) p',
    quantiles
  };
}

// Mixture for the current Monte Carlo run: null unless a run has completed with valid samples and
// the detection scenario applies. The q50 probability of computeDetectionFilter is unchanged.
function computeDetectionMixtureForCurrentRun(samples = lastResults) {
  if (!simulationCompleted || !Array.isArray(samples) || !samples.length) return null;
  if (!getDetectionApplicability().applicable) return null;
  const perCandidate = computeDetectionEstimateForCount(1);
  if (!perCandidate) return null;
  const share = perCandidate.arriving_share_within_reach;
  const coefficient = perCandidate.f_tx * (Number.isFinite(share) ? share : 0);
  const interval = detectionProbabilityQuantiles(samples, coefficient);
  return {
    ...detectionMixtureProbability(samples, coefficient),
    probability_quantiles: interval.quantiles,
    probability_quantile_convention: interval.convention,
    estimand: 'signal_arriving_now_mc_mixture',
    f_tx: perCandidate.f_tx,
    arriving_share_within_reach: share
  };
}

// UI wrapper: no detection estimate before a calculation or when the equation does not count
// Earth-like candidates. The computation itself is computeDetectionEstimateForCount.
function computeDetectionFilter(countOverride = mcMedianQ50) {
  if (!simulationCompleted) return null;
  if (!getDetectionApplicability().applicable) return null;
  return computeDetectionEstimateForCount(countOverride);
}

// Pure detection estimate for a given candidate count, independent of the Monte Carlo state (the
// calculation console uses it for the deterministic preview). A zero population is
// a valid Poisson mean, whereas a missing or negative count is not.
function computeDetectionEstimateForCount(countOverride) {
  if (!Number.isFinite(countOverride) || countOverride < 0 || getDetectionConfigurationError()) return null;

  // Estimand: a signal arriving now within the search reach H. Transmitters start at uniformly
  // distributed times over T_gal and transmit for L years; a source at distance d is received now
  // with probability min(1, L / T_gal) for any d << c T_gal, because the emitted signal keeps
  // travelling as a shell of thickness cL (Grimaldi et al. 2018). L therefore sets only the
  // timing factor; the reach H is a separate assumption about search sensitivity and transmitter
  // power. A source whose signal arrives now need not still be transmitting.
  const L = rawNumber('detection-L', DEFAULT_DETECTION_LIFETIME_YR);
  const H = rawNumber('detection-H', DEFAULT_SEARCH_REACH_LY);
  const f_tx = rawNumber('detection-f_tx', 0.01);
  const T_gal_yr = 13.5e9;
  const geometry = getDetectionGeometry();
  const manualEarthDist = getGalaxyEarthDistance();
  const isExternalReference = galaxyName !== 'Milky Way (MW)' && galaxyName !== 'Custom Galaxy X';
  const earthDist = isExternalReference
    ? (manualEarthDist > 0 ? manualEarthDist : galaxyDistances[galaxyName])
    : null;

  const N_planets = countOverride;

  
  const N_tx_total = N_planets * f_tx;
  const p_temporal = Math.min(1, L / T_gal_yr);

  if (isExternalReference && Number.isFinite(earthDist) && earthDist > 0) {
    // Arriving-signal estimand: the galaxy is within reach when H covers its Earth distance;
    // L enters only through the timing factor.
    const withinRange = H >= earthDist;
    const N_within = withinRange ? N_tx_total : 0;
    // Exact at the Earth distance; equals min(1, L / T) while L <= T - d.
    const p_arrival = arrivalProbabilityAtDistance(earthDist, L, T_gal_yr);
    const N_det = N_within * p_arrival;
    const p_detect = -Math.expm1(-Math.max(0, N_det));

    return {
      estimand: 'signal_arriving_now',
      L: L,
      H: H,
      f_tx: f_tx,
      N_planets: N_planets,
      N_tx_total: N_tx_total,
      d_horizon: Math.round(Math.min(H, earthDist)),
      N_within: N_within,
      p_temporal_pct: p_arrival * 100,
      timing_factor_constant: earthDist <= T_gal_yr - Math.min(L, T_gal_yr),
      timing_constant_within_reach: earthDist <= T_gal_yr - Math.min(L, T_gal_yr),
      arriving_share_within_reach: withinRange ? p_arrival : 0,
      // Mean arrival probability over the transmitters inside H (independent of f_tx); null when
      // no transmitter lies inside H.
      mean_arrival_probability_within_H: withinRange ? p_arrival : null,
      N_det: N_det,
      p_detect_pct: p_detect * 100,
      d_nearest_det: N_det > 0 ? earthDist : Infinity,
      nearest_beyond_horizon: !withinRange,
      is_external_reference: true,
      earth_distance: earthDist
    };
  }

  
  // The far edge includes half the disk thickness in the 3D option.
  const maxDistanceLy = geometry.maxDistanceKpc * KPC_TO_LY;
  const d_horizon = Math.min(H, maxDistanceLy);
  const horizon_fraction = detectionHorizonFraction(d_horizon, geometry);
  const N_within = N_tx_total * horizon_fraction;
  // The constant timing factor is exact while every source distance d <= T - min(L, T). That
  // holds for ordinary galaxies; otherwise (for example a very large Galaxy X, or L near T_gal)
  // the distance-dependent p(d) is integrated exactly.
  const timing_factor_constant = maxDistanceLy <= T_gal_yr - Math.min(L, T_gal_yr);
  // Within the reach alone the factor is constant when d_horizon <= T - min(L, T); that decides
  // whether L / N_det is a waiting time. The share of transmitters arriving from within the reach
  // (per transmitter, independent of f_tx) sets the f_tx needed for N_det = 1.
  const timing_constant_within_reach = d_horizon <= T_gal_yr - Math.min(L, T_gal_yr);
  const arriving_share_within_reach = timing_factor_constant
    ? horizon_fraction * p_temporal
    : arrivingFractionWithin(d_horizon, L, T_gal_yr, geometry);
  const N_det = timing_factor_constant
    ? N_within * p_temporal
    : N_tx_total * arriving_share_within_reach;
  const p_detect = -Math.expm1(-Math.max(0, N_det));

  // Nearest source whose signal arrives now, anywhere on the annulus (not limited to the reach),
  // as the mean given at least one: such sources are Poisson with mean mu_arriving
  // (= N_tx_total × p_temporal while the timing factor is constant) on the finite annulus.
  const mu_arriving = timing_factor_constant
    ? N_tx_total * p_temporal
    : N_tx_total * arrivingFractionWithin(maxDistanceLy, L, T_gal_yr, geometry);
  const p_arriving_exists = -Math.expm1(-Math.max(0, mu_arriving));
  const arrivingWithin = timing_factor_constant
    ? d => mu_arriving * detectionCoveredFraction(d, geometry)
    : d => N_tx_total * arrivingFractionWithin(d * KPC_TO_LY, L, T_gal_yr, geometry);
  const d_nearest_arriving = mu_arriving > 0
    ? conditionalNearestDistanceKpc(
      arrivingWithin,
      mu_arriving,
      geometry.gapKpc,
      geometry.maxDistanceKpc
    ) * KPC_TO_LY
    : Infinity;
  const nearest_beyond_horizon = Number.isFinite(d_nearest_arriving) && d_nearest_arriving > d_horizon;

  return {
    estimand: 'signal_arriving_now',
    L: L,
    H: H,
    f_tx: f_tx,
    N_planets: N_planets,
    N_tx_total: N_tx_total,
    d_horizon: Math.round(d_horizon),
    horizon_fraction: horizon_fraction,
    N_within: N_within,
    p_temporal_pct: p_temporal * 100,
    timing_factor_constant: timing_factor_constant,
    timing_constant_within_reach: timing_constant_within_reach,
    arriving_share_within_reach: arriving_share_within_reach,
    // Mean arrival probability over the transmitters inside H, share / F(H), independent of f_tx;
    // null when F(H) = 0 (no part of the annulus inside H).
    mean_arrival_probability_within_H: horizon_fraction > 0
      ? (timing_factor_constant ? p_temporal : arriving_share_within_reach / horizon_fraction)
      : null,
    N_det: N_det,
    p_detect_pct: p_detect * 100,
    mu_arriving: mu_arriving,
    p_arriving_exists: p_arriving_exists,
    d_nearest_arriving: d_nearest_arriving,
    // Temporary aliases for the UI and export until they use the arriving-signal names.
    mu_active: mu_arriving,
    p_active_exists: p_arriving_exists,
    d_nearest_det: d_nearest_arriving,
    nearest_beyond_horizon: nearest_beyond_horizon,
    detection_geometry: geometry,
    is_external_reference: false,
    earth_distance: null
  };
}
