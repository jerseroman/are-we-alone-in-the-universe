(function (root, factory) {
  'use strict';
  const nodeData = typeof module === 'object' && module.exports
    ? require('../assets/data/apogee-imig2025-profiles.json') : null;
  const api = factory(() => nodeData || root.APOGEE_IMIG2025_DATA);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.GalacticDensityProfiles = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (readApogeeData) {
  'use strict';

  // Source-derived SHAPES only. The caller supplies a separately declared number
  // of stars on this fixed disk support. Catalogue totals never normalize a fit.
  const MIN_R = 3;
  const MAX_R = 20;
  const GRID_STEP = 0.005;
  const GRID_CELLS = Math.round((MAX_R - MIN_R) / GRID_STEP);
  const TWO_PI = 2 * Math.PI;
  const GAIA_I1 = 10.794068240802623;
  const GAIA_I2 = 3.350530388756677;

  function freeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  }

  const descriptors = {
    gaia: freeze({
      id: 'gaia', label: 'Gaia DR3 / AllWISE red-clump shape',
      doi: '10.1051/0004-6361/202452798',
      citationUrl: 'https://arxiv.org/html/2410.22036v2',
      sourceUrls: ['https://arxiv.org/html/2410.22036v2',
        'https://raw.githubusercontent.com/shouryakhanna/RedClumpSF_fit-demo/560f96d4ec54fcc450a1cf7126fb780ab6d14777/rcdemo/dtools.py'],
      dataVersion: 'Khanna et al. 2025, Table 4 Model 2; arXiv 2410.22036v2',
      profileKind: 'selection-corrected red-clump tracer number-density shape',
      unit: 'arbitrary surface-density units; caller normalizes over 3-20 kpc',
      validity: 'Red-clump coverage is strongest at 3 < R < 14 kpc and |z| < 2 kpc; extension to 20 kpc and integration over all heights are model extrapolations.',
      validityBounds: { minKpc: 3, maxKpc: 14 },
      referenceRadiusKpc: 8.275,
      support: { minKpc: MIN_R, maxKpc: MAX_R },
      normalizationSupport: [MIN_R, MAX_R],
      transferAssumption: 'The spatial shape of the selected red-clump tracers is assumed to describe the modelled living-star population; the total number is supplied independently by the user.',
      limitations: [
        'This is a fitted Gaia DR3 / AllWISE tracer model, not an imported census of every star.',
        'The 34% and 66% weights represent fitted red-clump mass shares beyond 3 kpc, not observed number fractions of all stars. The components are normalized separately.',
        'Vertical flare and warp do not add an extra multiplier after integration over all heights.',
        'Published marginal parameter errors are retained as metadata; no joint fit uncertainty is propagated by this fixed-shape mode.'
      ],
      components: [
        { scaleLengthKpc: 4.24, scaleLengthErrorKpc: 0.32, weight: 0.34, weightError: 0.02,
          innerCutKpc: 3, radialNormalizationKpc2: GAIA_I1 },
        { scaleLengthKpc: 2.66, scaleLengthErrorKpc: 0.11, weight: 0.66,
          innerCutKpc: 3, radialNormalizationKpc2: GAIA_I2 }
      ]
    }),
    twomass: freeze({
      id: 'twomass', label: '2MASS two-disc star-count shape',
      doi: '10.1088/0004-637X/740/1/34',
      citationUrl: 'https://arxiv.org/pdf/1107.3884',
      sourceUrls: ['https://arxiv.org/pdf/1107.3884'],
      dataVersion: 'Chang, Ko & Peng 2011, Equation 2 and Table 3; arXiv 1107.3884v1',
      profileKind: 'star-count-constrained two-disc number-density shape',
      unit: 'arbitrary surface-density units; caller normalizes over 3-20 kpc',
      validity: 'The fit uses |b| > 30 degrees and 5 <= Ks <= 14; its smooth disk extension over 3-20 kpc is a model assumption, not a measured radial completeness interval.',
      validityBounds: null,
      referenceRadiusKpc: 8,
      support: { minKpc: MIN_R, maxKpc: MAX_R },
      normalizationSupport: [MIN_R, MAX_R],
      transferAssumption: 'The source apparent-magnitude-limited stellar-count shape is transferred to the modelled population with a separately supplied total; no catalogue inventory or local-density amplitude sets that total.',
      limitations: [
        'Only the two disk components are used; the source halo is excluded and the source does not model the bulge.',
        'Radial scale lengths are weakly constrained by the high-latitude sample and parameters are degenerate.',
        'The source does not apply a binary-star correction; faint-population and luminosity-function systematics remain.',
        'Published marginal parameter errors are retained as metadata, not propagated as a calibrated joint posterior.'
      ],
      components: [
        { scaleLengthKpc: 3.7, scaleLengthErrorKpc: 1, scaleHeightKpc: 0.360,
          scaleHeightErrorKpc: 0.010, localNumberRatio: 1, solarHeightKpc: 0.025 },
        { scaleLengthKpc: 5, scaleLengthErrorKpc: 1, scaleHeightKpc: 1.020,
          scaleHeightErrorKpc: 0.030, localNumberRatio: 0.07, localNumberRatioError: 0.01,
          solarHeightKpc: 0.025 }
      ]
    })
  };
  let apogeeCompiled = null;
  let apogeeTable = null;

  function compileApogee() {
    if (apogeeCompiled) return apogeeCompiled;
    const data = readApogeeData();
    if (!data || !Array.isArray(data.rows) || data.rows.length === 0) return null;
    const r0 = data.reconstruction?.solar_radius_kpc;
    const zLimit = data.reconstruction?.vertical_limit_kpc;
    if (!Number.isFinite(r0) || !(zLimit > 0)) return null;
    const rows = [];
    for (const row of data.rows) {
      const a = 1 / row.HR_IN;
      const b = 1 / row.HR_OUT;
      const h = row.H_Z;
      const flare = row.A_FLARE;
      const split = row.R_BREAK;
      const weight = row.SMD_0;
      if (![a, b, h, flare, split, weight].every(Number.isFinite) || !(weight > 0) ||
          !(h > 0) || !(h + flare * (MIN_R - r0) > 0) || !(h + flare * (MAX_R - r0) > 0)) return null;
      const g0 = r0 <= split ? (a - b) * (split - r0) : 0;
      const vertical0 = -2 * h * Math.expm1(-zLimit / h);
      rows.push({ a, b, h, flare, split, weight, g0, vertical0 });
    }
    apogeeCompiled = { rows, r0, zLimit };
    descriptors.apogee = freeze({
      id: 'apogee', label: 'APOGEE / Imig 2025 population-mass-shape proxy',
      doi: data.provenance?.paper_doi || '10.3847/1538-4357/adf723',
      citationUrl: data.provenance?.paper_url || 'https://arxiv.org/abs/2507.17629',
      sourceUrls: [data.provenance?.paper_url, data.provenance?.fits_url, data.provenance?.archive_url].filter(Boolean),
      dataVersion: `${data.provenance?.paper_version || '2507.17629v2'}; FITS ${data.provenance?.fits_sha256 || 'hash unavailable'}`,
      profileKind: 'initial-stellar-population-mass-shape proxy, not absolute stellar number density',
      unit: 'initial stellar population solar masses per pc^2, integrated over |Z| <= 5 kpc; shape only',
      validity: 'The source sample extends to R <= 20 kpc. A 3 kpc inner boundary is a conservative calculator policy, not a measured completeness threshold.',
      validityBounds: { minKpc: 3, maxKpc: 20 },
      referenceRadiusKpc: r0,
      support: { minKpc: MIN_R, maxKpc: MAX_R },
      normalizationSupport: [MIN_R, MAX_R],
      transferAssumption: data.reconstruction?.conversion_assumption || 'A spatially constant conversion from initial population mass shape to living-star number shape is assumed.',
      limitations: data.cautions || [],
      components: { populationRows: rows.length, verticalLimitKpc: zLimit,
        interpolationStepKpc: GRID_STEP, noAdditionalAgeOrMetallicityCut: true }
    });
    return apogeeCompiled;
  }

  function apogeeDirect(radius) {
    const data = compileApogee();
    if (!data) return NaN;
    let sum = 0;
    for (const row of data.rows) {
      const delta = radius - data.r0;
      const g = radius <= row.split
        ? -row.a * delta + (row.a - row.b) * (row.split - data.r0)
        : -row.b * delta;
      const height = row.h + row.flare * delta;
      const vertical = -2 * height * Math.expm1(-data.zLimit / height);
      sum += row.weight * Math.exp(g - row.g0) * vertical / row.vertical0;
    }
    return sum;
  }

  // Exact integral of 2*pi*R times one piecewise-linear surface-density cell.
  function cellIntegral(radius, q0, slope, width) {
    return TWO_PI * (q0 * radius * width + (q0 + slope * radius) * width * width / 2 +
      slope * width * width * width / 3);
  }

  function getApogeeTable() {
    if (apogeeTable) return apogeeTable;
    if (!compileApogee()) return null;
    const values = new Float64Array(GRID_CELLS + 1);
    const prefix = new Float64Array(GRID_CELLS + 1);
    for (let i = 0; i <= GRID_CELLS; i++) {
      values[i] = apogeeDirect(MIN_R + i * GRID_STEP);
      if (i > 0) prefix[i] = prefix[i - 1] + cellIntegral(MIN_R + (i - 1) * GRID_STEP,
        values[i - 1], (values[i] - values[i - 1]) / GRID_STEP, GRID_STEP);
    }
    apogeeTable = { values, prefix };
    return apogeeTable;
  }

  function inSupport(value) {
    return typeof value === 'number' && Number.isFinite(value) && value >= MIN_R && value <= MAX_R;
  }

  function getProfile(id) {
    if (typeof id !== 'string') return null;
    if (id === 'apogee') compileApogee();
    return Object.prototype.hasOwnProperty.call(descriptors, id) ? descriptors[id] : null;
  }

  function surfaceDensity(id, radius) {
    if (!inSupport(radius)) return NaN;
    if (id === 'gaia') {
      return Math.exp(-3 / radius) *
        (0.34 * Math.exp(-radius / 4.24) / GAIA_I1 + 0.66 * Math.exp(-radius / 2.66) / GAIA_I2);
    }
    if (id === 'twomass') {
      return 0.360 * Math.exp(0.025 / 0.360 - (radius - 8) / 3.7) +
        0.07 * 1.020 * Math.exp(0.025 / 1.020 - (radius - 8) / 5);
    }
    if (id !== 'apogee') return NaN;
    const table = getApogeeTable();
    if (!table) return NaN;
    const position = (radius - MIN_R) / GRID_STEP;
    const i = Math.min(GRID_CELLS - 1, Math.floor(position));
    return table.values[i] + (position - i) * (table.values[i + 1] - table.values[i]);
  }

  const GAUSS_NODES = [-0.906179845938664, -0.5384693101056831, 0, 0.5384693101056831, 0.906179845938664];
  const GAUSS_WEIGHTS = [0.2369268850561891, 0.4786286704993665, 0.5688888888888889, 0.4786286704993665, 0.2369268850561891];
  const supportIntegrals = Object.create(null);

  function apogeeCdf(radius) {
    const table = getApogeeTable();
    if (!table) return NaN;
    if (radius === MAX_R) return table.prefix[GRID_CELLS];
    const i = Math.floor((radius - MIN_R) / GRID_STEP);
    const left = MIN_R + i * GRID_STEP;
    const slope = (table.values[i + 1] - table.values[i]) / GRID_STEP;
    return table.prefix[i] + cellIntegral(left, table.values[i], slope, radius - left);
  }

  function integral(id, lower, upper) {
    if (!getProfile(id) || !inSupport(lower) || !inSupport(upper) || lower > upper) return NaN;
    if (lower === upper) return 0;
    if (id === 'apogee') return apogeeCdf(upper) - apogeeCdf(lower);
    const wholeSupport = lower === MIN_R && upper === MAX_R;
    if (wholeSupport && Number.isFinite(supportIntegrals[id])) return supportIntegrals[id];
    // Fixed maximum segment width makes the quadrature accurate for narrow strips
    // and broad intervals alike, without coupling it to any UI bin count.
    const segments = Math.max(1, Math.ceil((upper - lower) / 0.25));
    const width = (upper - lower) / segments;
    let total = 0;
    for (let i = 0; i < segments; i++) {
      const centre = lower + (i + 0.5) * width;
      for (let k = 0; k < GAUSS_NODES.length; k++) {
        const radius = centre + width * GAUSS_NODES[k] / 2;
        total += GAUSS_WEIGHTS[k] * TWO_PI * radius * surfaceDensity(id, radius) * width / 2;
      }
    }
    if (wholeSupport) supportIntegrals[id] = total;
    return total;
  }

  return freeze({ getProfile, surfaceDensity, integral,
    support: { minKpc: MIN_R, maxKpc: MAX_R },
    getAvailableIds: () => ['gaia', 'twomass', ...(getProfile('apogee') ? ['apogee'] : [])]
  });
});
