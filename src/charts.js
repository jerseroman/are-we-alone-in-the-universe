let monteCarloChart = null;

// Second chart renders the empirical exceedance-probability curve P(N >= threshold)
// from the same Monte Carlo candidate-count samples (formerly a redundant KDE/Gaussian
// relative-density view). The DOM container id is exceedanceChart.
let exceedanceChart = null;

// Closure state for the exceedance chart's custom tooltip: numeric thresholds,
// exceedance percentages, and the resolved runtime sampling-engine label.
let exceedanceState = { thresholds: [], exceedance: [], labels: [], refFlags: [], points: [], refMarkers: [], engineLabel: '' };

const EXCEEDANCE_REFERENCE_THRESHOLDS = [10, 100, 1000, 10000, 100000, 1000000, 10000000];
const EXCEEDANCE_EMPTY_MESSAGE = 'Click Calculate to generate exceedance probabilities.';
const EXCEEDANCE_INVALID_MESSAGE = 'Exceedance chart unavailable: too few finite model outputs.';

function getChartOutputSemantics() {
  return typeof getCurrentResultSemantics === 'function'
    ? getCurrentResultSemantics()
    : { nounPlural: 'model outputs', objectPlural: 'model outputs' };
}

function getChartOutputPlural() {
  const semantics = getChartOutputSemantics();
  return semantics.objectPlural || semantics.nounPlural || 'model outputs';
}

// Count of samples (sorted ascending) with value >= x, via binary search.
function countSamplesAtLeast(sortedAsc, x) {
  let lo = 0;
  let hi = sortedAsc.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sortedAsc[mid] < x) lo = mid + 1;
    else hi = mid;
  }
  return sortedAsc.length - lo;
}

// Count of samples (sorted ascending) with value > x, via binary search.
function countSamplesAbove(sortedAsc, x) {
  let lo = 0;
  let hi = sortedAsc.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sortedAsc[mid] <= x) lo = mid + 1;
    else hi = mid;
  }
  return sortedAsc.length - lo;
}

// Quantile of a sorted-ascending array (nearest-rank, p in [0,1]).
function exceedanceQuantile(sortedAsc, p) {
  if (!sortedAsc.length) return NaN;
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, Math.floor(p * (sortedAsc.length - 1))));
  return sortedAsc[idx];
}

// Format a real candidate-count threshold for axis labels and tooltips. The numeric
// x-axis stores log10(threshold); this converts a real value back to display units.
// Display only; the numeric thresholds are unchanged. The step curve uses actual sample values,
// so a threshold of 1.49 must not read as 1: four significant digits below 1000 (plain
// between 1 and 1000, exponent form below 1), whole numbers from 1000 up (relative rounding
// error below 0.05 %).
function formatExceedanceThreshold(v) {
  if (!Number.isFinite(v)) return '';
  if (v >= 1000) return Math.round(v).toLocaleString('en-US');
  if (v >= 1) return v.toLocaleString('en-US', { maximumSignificantDigits: 4 });
  if (v === 0) return '0';
  // Mantissa in the same locale as the plain numbers above (decimal comma or point).
  const [mantissa, exponent] = v.toExponential(3).split('e');
  return `${parseFloat(mantissa).toLocaleString('en-US', { maximumSignificantDigits: 4 })}e${exponent}`;
}

// Build the exceedance series from raw Monte Carlo candidate-count samples.
// Independent of the chart so it can be unit-tested. Returns { ok, reason, ... }.
function buildExceedanceSeries(rawResults) {
  const samples = (Array.isArray(rawResults) ? rawResults : [])
    .filter(v => Number.isFinite(v) && v >= 0)
    .sort((a, b) => a - b);
  const n = samples.length;

  if (n < 20) {
    // Distinguish "no/too-few finite samples at all" from a populated-but-degenerate run.
    const reason = n === 0 ? 'invalid' : 'few';
    return { ok: false, reason, samples, thresholds: [], exceedance: [], labels: [], refFlags: [], points: [], refMarkers: [] };
  }

  const maxSample = samples[n - 1];
  const minPositive = samples.find(v => v > 0);
  if (!(maxSample > 0) || minPositive === undefined) {
    return { ok: false, reason: 'invalid', samples, thresholds: [], exceedance: [], labels: [], refFlags: [], points: [], refMarkers: [] };
  }

  // Log-spaced thresholds across the useful range q0.5% .. q99.5% of the samples (falling
  // back to the positive min / finite max). No artificial floor: outputs below 1 (per-star
  // yields, sparse scenarios) are plotted in their own range.
  const qLow = exceedanceQuantile(samples, 0.005);
  const qHigh = exceedanceQuantile(samples, 0.995);
  // Which rule set each end of the plotted range; the caption reports it.
  const rangeRule = { lo: 'quantile', hi: 'quantile' };
  let lo = qLow;
  if (!(qLow > 0)) { lo = minPositive; rangeRule.lo = 'minPositive'; }
  let hi = qHigh;
  if (!(qHigh > lo)) { hi = maxSample; rangeRule.hi = 'max'; }
  if (!(hi > lo)) {
    // Every plotted positive sample has the same value: show one decade around it, centred
    // where possible and anchored at the value where the centred decade would leave the
    // positive finite doubles (underflow to 0 near Number.MIN_VALUE, overflow near MAX_VALUE).
    const centre = lo;
    rangeRule.lo = 'decade';
    rangeRule.hi = 'decade';
    lo = centre / Math.sqrt(10);
    hi = centre * Math.sqrt(10);
    if (!(lo > 0)) { lo = centre; hi = centre * 10; }
    if (!Number.isFinite(hi)) { hi = centre; lo = centre / 10; }
  }

  const numPts = 60;
  const logLo = Math.log10(lo);
  const logHi = Math.log10(hi);
  const step = (logHi - logLo) / (numPts - 1) || 1;

  // Relative dedupe key: a fixed number of decimals would merge distinct thresholds below 1.
  // The ends are the exact range values; 10 ** log10(hi) can round past the largest double.
  const thresholdSet = new Map(); // key -> numeric threshold (dedupe)
  for (let i = 0; i < numPts; i++) {
    const x = i === 0 ? lo : i === numPts - 1 ? hi : Math.pow(10, logLo + i * step);
    thresholdSet.set(x.toPrecision(12), x);
  }
  // Merge in reference markers that fall inside the plotted range.
  const refsInRange = EXCEEDANCE_REFERENCE_THRESHOLDS.filter(x => x >= lo && x <= hi);
  const refKeys = new Set(refsInRange.map(x => Number(x).toPrecision(12)));
  refsInRange.forEach(x => thresholdSet.set(Number(x).toPrecision(12), x));

  const thresholds = Array.from(thresholdSet.values()).sort((a, b) => a - b);
  // ok: true promises finite, positive, strictly increasing thresholds and a finite range.
  const validThresholds = thresholds.length >= 2 &&
    Number.isFinite(lo) && Number.isFinite(hi) && lo > 0 && hi > lo &&
    thresholds.every((t, i) => Number.isFinite(t) && t > 0 && Number.isFinite(Math.log10(t)) && (i === 0 || t > thresholds[i - 1]));
  if (!validThresholds) {
    return { ok: false, reason: 'range', samples, thresholds: [], exceedance: [], labels: [], refFlags: [], points: [], refMarkers: [] };
  }
  const exceedance = thresholds.map(x =>
    parseFloat(((100 * countSamplesAtLeast(samples, x)) / n).toFixed(2))
  );
  const labels = thresholds.map(x => formatExceedanceThreshold(x));
  const refFlags = thresholds.map(x => refKeys.has(x.toPrecision(12)));

  // Numeric log10 x-axis points: x = log10(threshold) for true log spacing,
  // while threshold/exceedancePercent are kept in real candidate-count units for
  // labels, tooltips and export.
  const points = thresholds.map((t, i) => ({
    x: Math.log10(t),
    y: exceedance[i],
    threshold: t,
    logThreshold: Math.log10(t),
    exceedancePercent: exceedance[i]
  }));

  // Reference markers positioned by log10(threshold), displaying the real threshold.
  const refMarkers = refsInRange
    .slice()
    .sort((a, b) => a - b)
    .map(r => ({
      x: Math.log10(r),
      threshold: r,
      label: '≥' + formatExceedanceThreshold(r)
    }));

  // Mass the logarithmic axis cannot show: exact zeros, and samples outside the plotted range.
  const zeroCount = samples.length - countSamplesAtLeast(samples, Number.MIN_VALUE);
  const belowRangeCount = n - zeroCount - countSamplesAtLeast(samples, lo);
  const aboveRangeCount = countSamplesAbove(samples, hi);
  const share = count => (100 * count) / n;

  return {
    ok: true, reason: 'ok', samples, thresholds, exceedance, labels, refFlags, points, refMarkers,
    range: { lo, hi },
    rangeRule,
    zeroShare: share(zeroCount),
    belowRangeShare: share(belowRangeCount),
    aboveRangeShare: share(aboveRangeCount)
  };
}
window.buildExceedanceSeries = buildExceedanceSeries;

// Share of the samples the plotted curve does not show, as a caption sentence ('' if none).
function describeExceedanceCoverage(series) {
  if (!series || !series.ok) return '';
  const pct = v => (v >= 0.1 ? v.toFixed(1) : v.toPrecision(1));
  const parts = [];
  if (series.zeroShare > 0) {
    parts.push(`${pct(series.zeroShare)}% of samples are exactly 0 and cannot be shown on the logarithmic axis, so the curve starts below 100%.`);
  }
  const rule = series.rangeRule || { lo: 'quantile', hi: 'quantile' };
  const fallback = rule.lo !== 'quantile' || rule.hi !== 'quantile';
  if (series.belowRangeShare > 0 || series.aboveRangeShare > 0 || fallback) {
    const loText = {
      quantile: 'the 0.5% sample quantile',
      minPositive: 'the smallest positive sample, because the 0.5% quantile is 0',
      decade: 'one decade around the single positive sample value'
    }[rule.lo];
    const hiText = { quantile: 'the 99.5% sample quantile', max: 'the largest sample', decade: '' }[rule.hi];
    const fmt = v => formatExceedanceThreshold(v);
    const rangeText = rule.lo === 'decade'
      ? `The plotted thresholds run from ${fmt(series.range.lo)} to ${fmt(series.range.hi)}, ${loText}.`
      : `The plotted thresholds run from ${fmt(series.range.lo)} (${loText}) to ${fmt(series.range.hi)} (${hiText}).`;
    parts.push(
      `${rangeText} ${pct(series.belowRangeShare)}% of samples are positive but below and ` +
      `${pct(series.aboveRangeShare)}% above this range.`
    );
  }
  return parts.join(' ');
}
window.describeExceedanceCoverage = describeExceedanceCoverage;

// Maximum vertical error of the drawn exceedance curve, in percentage points.
const EXCEEDANCE_STEP_TOLERANCE_PP = 0.1;

// Vertices of the exact empirical curve P(N >= t) on [lo, hi], drawn with straight segments.
// P(N >= t) is constant on (u_prev, u] between consecutive distinct sample values and drops at
// each value u from P(N >= u) to P(N > u). Each kept value therefore gets two vertices at the
// same x, (u, drawn level) then (u, P(N > u)), and the horizontal segment that follows holds
// P(N > u). Values whose cumulative drop since the last kept vertex is below the tolerance
// are merged: the drawn level then stays above the true curve by less than the tolerance,
// while every jump of at least the tolerance, both ends and the reference thresholds are
// kept. The vertex count is bounded by about 2 * 100 / tolerance, independent of n.
function buildExceedanceStepVertices(sortedAsc, lo, hi, tolerancePp = EXCEEDANCE_STEP_TOLERANCE_PP, references = []) {
  const n = sortedAsc.length;
  const pct = count => (100 * count) / n;
  const ge = t => pct(countSamplesAtLeast(sortedAsc, t));
  const gt = t => pct(countSamplesAbove(sortedAsc, t));
  const vertices = [];
  const push = (t, y, kind) => vertices.push({ x: Math.log10(t), y, threshold: t, kind });

  let level = ge(lo);
  push(lo, level, 'end');
  const atLo = gt(lo);
  if (atLo < level) { level = atLo; push(lo, level, 'jump'); }

  let maxError = 0;
  const refs = references.filter(r => r > lo && r < hi).sort((a, b) => a - b);
  let refIndex = 0;
  // Start of the samples strictly above lo, then walk the distinct values up to hi.
  let i = n - countSamplesAbove(sortedAsc, lo);
  while (i < n && sortedAsc[i] <= hi) {
    const u = sortedAsc[i];
    let j = i;
    while (j < n && sortedAsc[j] === u) j++;
    // Reference thresholds before u lie on the current horizontal segment.
    while (refIndex < refs.length && refs[refIndex] < u) push(refs[refIndex++], level, 'reference');
    const after = pct(n - j); // P(N > u)
    if (level - after >= tolerancePp - 1e-12 || u === hi) {
      push(u, level, 'jump');
      level = after;
      push(u, level, 'jump');
    } else {
      // Merged: on [u, next value) the drawn level exceeds the true P(N > u).
      maxError = Math.max(maxError, level - after);
    }
    i = j;
  }
  while (refIndex < refs.length) push(refs[refIndex++], level, 'reference');
  if (vertices[vertices.length - 1].threshold < hi) push(hi, level, 'end');

  return { vertices, maxError, tolerancePp, ge, gt };
}
window.buildExceedanceStepVertices = buildExceedanceStepVertices;

// Custom ApexCharts tooltip for the exceedance chart. Shows the REAL candidate-count
// threshold (never log10), derived from the stored point objects.
function exceedanceTooltip(ctx) {
  const i = ctx && ctx.dataPointIndex;
  const st = exceedanceState || {};
  if (i == null || i < 0 || !st.points || i >= st.points.length) return '';
  const pt = st.points[i];
  const tLabel = formatExceedanceThreshold(pt.threshold);
  const outputPlural = st.outputPlural || getChartOutputPlural();
  let html = '<div style="padding:6px 9px;font-family:Nunito,sans-serif;font-size:10px;line-height:1.5;">';
  html += `<div><strong>Threshold:</strong> ${tLabel} ${outputPlural}</div>`;
  html += `<div><strong>P(N &ge; threshold):</strong> ${pt.exceedancePercent}%</div>`;
  if (Number.isFinite(pt.strictPercent) && pt.strictPercent !== pt.exceedancePercent) {
    html += `<div><strong>P(N &gt; threshold):</strong> ${pt.strictPercent}%</div>`;
  }
  if (st.engineLabel) html += `<div><strong>Sampling:</strong> ${st.engineLabel}</div>`;
  html += '</div>';
  return html;
}

// Refresh the static caption under the charts with the dynamic sampling-engine label.
function updateExceedanceCaption(cfg, series = null) {
  const el = byId('exceedance-caption');
  if (!el) return;
  const engineLabel = (cfg && cfg.samplingEngineLabel) || '';
  const outputPlural = getChartOutputPlural();
  const base = 'This curve shows the share of Monte Carlo samples where the result (' + outputPlural + ') equals or '
    + 'exceeds each threshold. It is the empirical step function of the samples, drawn within '
    + EXCEEDANCE_STEP_TOLERANCE_PP + ' percentage points; it is derived from the current sampled model output and does not represent '
    + 'observational confidence or detected planets.';
  const coverage = describeExceedanceCoverage(series);
  el.innerHTML = base +
    (coverage ? ` <span class="exceedance-coverage">${coverage}</span>` : '') +
    (engineLabel ? ` <span class="exceedance-engine">Sampling: ${engineLabel}.</span>` : '');
  el.style.display = 'block';
}

// Empty exceedance chart with a visible message. ApexCharts 5.12 draws the noData text only
// when the empty series and the message arrive in one redrawing update; setting options and
// series in two calls after a curve was shown left a blank plot without the message.
function showExceedanceEmptyState(message) {
  if (typeof exceedanceChart.updateOptions === 'function') {
    exceedanceChart.updateOptions(
      {
        series: [{ name: 'P(N ≥ threshold)', data: [] }],
        noData: { text: message },
        markers: { size: 0, discrete: [] }
      },
      true,
      false
    );
  } else {
    exceedanceChart.updateSeries([{ name: 'P(N ≥ threshold)', data: [] }], false);
  }
}

// Render/update the exceedance chart from raw MC samples. Uses the stored runtime
// MC display config (never live DOM controls) for the engine label.
function updateExceedanceChart(rawResults) {
  if (!exceedanceChart) return;
  const cfg = (typeof lastMonteCarloDisplayConfig !== 'undefined') ? lastMonteCarloDisplayConfig : null;
  const engineLabel = (cfg && cfg.samplingEngineLabel) || '';
  const outputPlural = getChartOutputPlural();
  const series = buildExceedanceSeries(rawResults);

  if (!series.ok) {
    exceedanceState = { thresholds: [], exceedance: [], labels: [], refFlags: [], points: [], refMarkers: [], engineLabel, outputPlural };
    const msg = series.reason === 'invalid' ? EXCEEDANCE_INVALID_MESSAGE : EXCEEDANCE_EMPTY_MESSAGE;
    showExceedanceEmptyState(msg);
    updateExceedanceCaption(cfg, series);
    return;
  }

  // Drawn curve: exact empirical step of P(N >= t) with at most the step tolerance of vertical
  // error. The tooltip values are exact at each vertex threshold (rounded to 0.01 pp).
  const step = buildExceedanceStepVertices(series.samples, series.range.lo, series.range.hi,
    EXCEEDANCE_STEP_TOLERANCE_PP, series.refMarkers.map(m => m.threshold));
  const round2 = v => parseFloat(v.toFixed(2));
  const stepPoints = step.vertices.map(v => ({
    x: v.x,
    y: v.y,
    threshold: v.threshold,
    logThreshold: v.x,
    kind: v.kind,
    exceedancePercent: round2(step.ge(v.threshold)),
    strictPercent: round2(step.gt(v.threshold))
  }));

  // The 60-threshold summary stays in the state for exports and summaries.
  exceedanceState = {
    thresholds: series.thresholds,
    exceedance: series.exceedance,
    labels: series.labels,
    refFlags: series.refFlags,
    points: stepPoints,
    refMarkers: series.refMarkers,
    stepMaxError: step.maxError,
    stepTolerance: step.tolerancePp,
    engineLabel,
    outputPlural
  };

  // Reference thresholds are vertices of the step curve; mark them there.
  const discrete = [];
  stepPoints.forEach((p, i) => {
    if (p.kind === 'reference') discrete.push({ seriesIndex: 0, dataPointIndex: i, fillColor: '#5b9cf6', strokeColor: '#fff', size: 4 });
  });

  // Series data are {x: log10(threshold), y: exceedance%} for a true numeric log axis.
  const seriesData = stepPoints.map(p => ({ x: p.x, y: p.y }));
  exceedanceChart.updateSeries([{ name: 'P(N ≥ threshold)', data: seriesData }], false);
  exceedanceChart.updateOptions(
    {
      markers: { size: 0, discrete },
      xaxis: {
        title: {
          text: `${outputPlural} threshold N, log scale`
        }
      }
    },
    false,
    false
  );
  updateExceedanceCaption(cfg, series);
}
window.updateExceedanceChart = updateExceedanceChart;

function markChartStale(stale) {
  ['monteCarloChart', 'exceedanceChart'].forEach(id => {
    const el = byId(id);
    if (!el) return;
    if (!el.dataset) el.dataset = {};
    el.dataset.stale = stale ? 'true' : 'false';
  });
}

const SENS = {
  storage: {},
  init(names) {
    this.storage = {};
    names.forEach(n => (this.storage[n] = []));
    this.storage.N = [];
  },
  record(vals, N) {
    for (const [k, v] of Object.entries(vals)) {
      if (this.storage[k]) this.storage[k].push(v);
    }
    this.storage.N.push(N);
  },
  pearson(x, y) {
    const n = x.length;
    if (n < 3 || y.length !== n) return null;
    // Two passes relative to a nearby origin retain variance when the
    // spread is many orders of magnitude smaller than the absolute level.
    let dx = 0, dy = 0;
    for (let i = 0; i < n; i++) {
      dx += x[i] - x[0];
      dy += y[i] - y[0];
    }
    dx /= n;
    dy /= n;
    let xy = 0, xx = 0, yy = 0;
    for (let i = 0; i < n; i++) {
      const a = (x[i] - x[0]) - dx;
      const b = (y[i] - y[0]) - dy;
      xy += a * b;
      xx += a * a;
      yy += b * b;
    }
    if (!(xx > 0 && yy > 0)) return null;
    const r = xy / (Math.sqrt(xx) * Math.sqrt(yy));
    if (!Number.isFinite(r) || Math.abs(r) > 1 + 8 * n * Number.EPSILON) return null;
    return Math.max(-1, Math.min(1, r));
  },
  compute() {
    if (!this.storage.N || !this.storage.N.length) return [];
    if (!this.storage.N.every(v => Number.isFinite(v) && v > 0)) return [];
    const logN = this.storage.N.map(Math.log10);
    const out = [];

    for (const [param, vals] of Object.entries(this.storage)) {
      if (param === 'N') continue;
      if (vals.length !== logN.length) continue;
      if (!vals.every(v => Number.isFinite(v) && v > 0)) continue;
      const logV = vals.map(Math.log10);
      const r = this.pearson(logV, logN);
      if (r === null) continue;
      out.push({
        param,
        label: SENS_LABELS[param] || param,
        r,
        abs: Math.abs(r),
        score: Math.abs(r) * 100,
        direction: r >= 0 ? 'positive' : 'negative'
      });
    }

    out.sort((a, b) => b.abs - a.abs);
    return out;
  },
  render(id) {
    const data = this.compute().slice(0, 14);
    const el = byId(id);
    if (!el) return;

    if (!data.length) {
      el.innerHTML =
        '<div style="font-size:10px;color:var(--text-dim);margin-top:6px;">Log correlation requires at least three draws with positive, varying inputs and output. Constant or non-positive series cannot be ranked.</div>';
      return;
    }

    const topDrivers = data.slice(0, 5);
    const maxAbs = data[0].abs || 1;
    let html = '<div class="sens-summary-title">Top 5 dominant drivers</div>';
    html += '<div class="sens-driver-grid">';

    topDrivers.forEach((d, idx) => {
      html += `
        <div class="sens-driver ${d.direction}">
          <div class="sens-rank">Rank #${idx + 1}</div>
          <div class="sens-name">${d.label}</div>
          <div class="sens-impact">${d.direction === 'positive' ? 'Positive association with log₁₀(N)' : 'Negative association with log₁₀(N)'}</div>
          <div class="sens-score">Log-sensitivity score: ${d.score.toFixed(0)} / signed correlation ${d.r >= 0 ? '+' : ''}${(d.r * 100).toFixed(0)}%</div>
        </div>
      `;
    });

    html += '</div>';
    html += '<div class="sens-bars-title">Log-space tornado ranking</div>';
    html += '<div class="sens-bars-wrap">';

    data.forEach(d => {
      const pct = (d.abs / maxAbs * 100).toFixed(0);
      const color = d.r >= 0 ? 'var(--accent)' : 'var(--red)';
      html += `
        <div class="sens-bar-row">
          <span class="sens-bar-label">
            ${d.label}
          </span>
          <div class="sens-bar-track">
            <div class="sens-bar-fill" style="width:${pct}%;background:${color};"></div>
          </div>
          <span class="sens-bar-meta">
            ${d.r >= 0 ? '+' : ''}${(d.r * 100).toFixed(0)}% / score ${d.score.toFixed(0)}
          </span>
        </div>
      `;
    });

    html += '</div>';
    el.innerHTML = html;
  }
};

function getModeEstimate(results, useLogScale) {
  const n = results.length;
  const numBins = Math.max(20, Math.ceil(1 + Math.log2(n)) * 3);

  if (useLogScale) {
    const logVals = results.map(Math.log10);
    const lMin = logVals[0];
    const lMax = logVals[logVals.length - 1];
    const binSz = (lMax - lMin) / numBins || 1;
    const bins = Array(numBins).fill(0);

    logVals.forEach(v => {
      const bi = Math.max(0, Math.min(numBins - 1, Math.floor((v - lMin) / binSz)));
      bins[bi]++;
    });

    let maxCount = 0;
    let maxIdx = 0;
    bins.forEach((count, i) => {
      if (count > maxCount) {
        maxCount = count;
        maxIdx = i;
      }
    });

    const center = lMin + (maxIdx + 0.5) * binSz;
    return Math.pow(10, center);
  }

  const histMin = results[0];
  const histMax = results[n - 1];
  const binSz = (histMax - histMin) / numBins || 1;
  const bins = Array(numBins).fill(0);

  results.forEach(r => {
    const bi = Math.max(0, Math.min(numBins - 1, Math.floor((r - histMin) / binSz)));
    bins[bi]++;
  });

  let maxCount = 0;
  let maxIdx = 0;
  bins.forEach((count, i) => {
    if (count > maxCount) {
      maxCount = count;
      maxIdx = i;
    }
  });

  return histMin + (maxIdx + 0.5) * binSz;
}

function rebuildCharts(results) {
  const n = results.length;
  if (!n || !monteCarloChart || !exceedanceChart) {
    if (!n) markChartStale(true);
    return;
  }
  markChartStale(false);

  const outputPlural = getChartOutputPlural();
  const canUseLog = currentScale === 'log' && results.every(v => v > 0);
  const numBins = Math.max(20, Math.ceil(1 + Math.log2(n)) * 3);

  const histLabels = [];
  const histData = [];

  if (canUseLog) {
    const logVals = results.map(Math.log10);
    const lMin = logVals[0];
    const lMax = logVals[logVals.length - 1];
    const binSz = (lMax - lMin) / numBins || 1;
    const bins = Array(numBins).fill(0);

    logVals.forEach(v => {
      const bi = Math.max(0, Math.min(numBins - 1, Math.floor((v - lMin) / binSz)));
      bins[bi]++;
    });

    bins.forEach((count, i) => {
      const center = lMin + (i + 0.5) * binSz;
      histLabels.push('10^' + center.toFixed(1));
      histData.push(parseFloat(((count / n) * 100).toFixed(2)));
    });
  } else {
    const histMin = results[0];
    const histMax = results[n - 1];
    const binSz = (histMax - histMin) / numBins || 1;
    const bins = Array(numBins).fill(0);

    results.forEach(r => {
      const bi = Math.max(0, Math.min(numBins - 1, Math.floor((r - histMin) / binSz)));
      bins[bi]++;
    });

    bins.forEach((count, i) => {
      const center = histMin + (i + 0.5) * binSz;
      histLabels.push(center < 1 ? center.toExponential(1) : Math.round(center).toLocaleString('en-US'));
      histData.push(parseFloat(((count / n) * 100).toFixed(2)));
    });
  }

  monteCarloChart.updateSeries([{ name: 'Frequency (%)', data: histData }]);
  monteCarloChart.updateOptions(
    {
      xaxis: {
        categories: histLabels,
        tickAmount: 6,
        title: {
          text: canUseLog ? `log-scaled ${outputPlural} bins` : `Model-selected ${outputPlural}`,
          style: {
            fontSize: '9px',
            fontFamily: 'Nunito,sans-serif',
            color: '#6b7280'
          }
        },
        labels: {
          rotate: -30,
          style: {
            colors: '#6b7280',
            fontSize: '7px',
            fontFamily: 'Nunito,sans-serif'
          }
        }
      }
    },
    true
  );

  // Second chart: empirical exceedance probability P(N >= threshold) from the
  // same MC candidate-count samples (handles its own empty/invalid states).
  updateExceedanceChart(results);
}

function clearCharts() {
  markChartStale(true);

  if (monteCarloChart && typeof monteCarloChart.updateSeries === 'function') {
    monteCarloChart.updateSeries([{ name: 'Frequency (%)', data: [] }], true);
    if (typeof monteCarloChart.updateOptions === 'function') {
      monteCarloChart.updateOptions({ xaxis: { categories: [] } }, true);
    }
  }

  if (exceedanceChart && typeof exceedanceChart.updateSeries === 'function') {
    exceedanceState = { thresholds: [], exceedance: [], labels: [], refFlags: [], points: [], refMarkers: [], engineLabel: '' };
    showExceedanceEmptyState(EXCEEDANCE_EMPTY_MESSAGE);
    const cap = byId('exceedance-caption');
    if (cap) cap.style.display = 'none';
  }
}
window.clearCharts = clearCharts;

function initCharts() {
  if (typeof ApexCharts !== 'function') {
    for (const id of ['monteCarloChart', 'exceedanceChart']) {
      const el = byId(id);
      if (el) el.textContent = 'Chart library unavailable. Numerical results and data exports still work.';
    }
    return;
  }
  monteCarloChart = new ApexCharts(byId('monteCarloChart'), {
    chart: {
      type: 'bar',
      foreColor: '#6b7280',
      background: 'transparent',
      animations: { enabled: true, easing: 'easeinout', speed: 800 },
      toolbar: { show: false }
    },
    series: [{ name: 'Frequency (%)', data: [] }],
    plotOptions: { bar: { columnWidth: '95%', borderRadius: 1 } },
    dataLabels: { enabled: false },
    legend: { show: false },
    xaxis: {
      categories: [],
      title: {
        text: 'Model-selected output count',
        style: { fontSize: '9px', fontFamily: 'Nunito,sans-serif', color: '#6b7280' }
      },
      labels: {
        rotate: -30,
        style: { colors: '#6b7280', fontSize: '7px', fontFamily: 'Nunito,sans-serif' }
      },
      tickAmount: 6
    },
    yaxis: {
      title: {
        text: 'Frequency (%)',
        style: { fontSize: '9px', fontFamily: 'Nunito,sans-serif', color: '#6b7280' }
      },
      labels: {
        style: { colors: '#6b7280', fontSize: '8px', fontFamily: 'Nunito,sans-serif' },
        formatter: v => v.toFixed(1) + '%'
      },
      tickAmount: 4
    },
    fill: {
      type: 'gradient',
      gradient: {
        shade: 'dark',
        type: 'vertical',
        colorStops: [
          { offset: 0, color: '#5b9cf6', opacity: 0.8 },
          { offset: 100, color: '#4ecca3', opacity: 0.4 }
        ]
      }
    },
    grid: {
      borderColor: 'rgba(255,255,255,0.05)',
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } }
    },
    tooltip: { theme: 'dark' }
  });

  exceedanceChart = new ApexCharts(byId('exceedanceChart'), {
    chart: {
      type: 'line',
      foreColor: '#6b7280',
      background: 'transparent',
      // Animated path morphing between successive exceedance curves writes NaN into the
      // SVG path (ApexCharts 5.12); the curve is a distribution summary, so draw it statically.
      animations: { enabled: false },
      toolbar: { show: false }
    },
    series: [{ name: 'P(N ≥ threshold)', data: [] }],
    dataLabels: { enabled: false },
    title: {
      text: 'MODEL EXCEEDANCE PROBABILITY',
      align: 'left',
      style: { fontSize: '11px', fontFamily: 'Nunito,sans-serif', color: '#9aa4b2', fontWeight: 700 }
    },
    subtitle: {
      text: 'Share of Monte Carlo samples at or above each threshold.',
      align: 'left',
      style: { fontSize: '8px', fontFamily: 'Nunito,sans-serif', color: '#6b7280' }
    },
    xaxis: {
      type: 'numeric',
      title: {
        text: 'Active-output threshold N, log scale',
        offsetY: 12,
        style: { fontSize: '9px', fontFamily: 'Nunito,sans-serif', color: '#6b7280' }
      },
      labels: {
        rotate: -30,
        style: { colors: '#6b7280', fontSize: '7px', fontFamily: 'Nunito,sans-serif' },
        formatter: value => formatExceedanceThreshold(Math.pow(10, value))
      },
      tickAmount: 6
    },
    yaxis: {
      title: {
        text: 'P(N ≥ threshold) (%)',
        style: { fontSize: '9px', fontFamily: 'Nunito,sans-serif', color: '#6b7280' }
      },
      labels: {
        style: { colors: '#6b7280', fontSize: '8px', fontFamily: 'Nunito,sans-serif' },
        formatter: v => Math.round(v) + '%'
      },
      min: 0,
      max: 100,
      tickAmount: 4
    },
    markers: { size: 0, discrete: [] },
    // Straight segments between the step vertices; the vertices themselves carry the steps.
    stroke: { curve: 'straight', width: 2, colors: ['#4ecca3'] },
    grid: { borderColor: 'rgba(255,255,255,0.05)', padding: { bottom: 14 } },
    tooltip: { theme: 'dark', custom: exceedanceTooltip },
    noData: {
      text: EXCEEDANCE_EMPTY_MESSAGE,
      style: { color: '#6b7280', fontSize: '11px', fontFamily: 'Nunito,sans-serif' }
    }
  });

  monteCarloChart.render();
  exceedanceChart.render();
}
