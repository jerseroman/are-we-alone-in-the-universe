import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ensureDir, parseArgs, repoRoot, writeJson, writeText } from './lib/audit-utils.mjs';
import { loadCalculatorHarness } from './lib/calculator-vm-harness.mjs';

const PRESETS = ['pessimist', 'consensus', 'kepler', 'optimist'];
const DEFAULT_SAMPLE_SIZES = [1000, 3000, 5000];

function integer(value, name, min, max) {
  const n = Number(value);
  if (!/^\d+$/.test(String(value).trim()) || !Number.isSafeInteger(n) || n < min || n > max) {
    throw new Error(`${name} must be an integer from ${min} to ${max}.`);
  }
  return n;
}

function parseSampleSizes(value) {
  if (value === undefined) return DEFAULT_SAMPLE_SIZES;
  const sizes = String(value).split(',').map(item => integer(item, 'Sample size', 2, 100000));
  if (new Set(sizes).size !== sizes.length) throw new Error('Use --designs to repeat sample sizes.');
  return sizes;
}

export function evaluateSobolDesigns(options = {}) {
  const sampleSizes = parseSampleSizes(options.samples);
  const seed = integer(options.seed ?? 20260701, 'Seed', 0, 0xffffffff);
  const designs = integer(options.designs ?? 4, 'Designs', 1, 8);
  const { api } = loadCalculatorHarness('summarizeSobolRanking, sobolDesignSeed');
  const rows = [];
  const fixedN = [];
  const failures = [];
  const warnings = [];

  for (const preset of PRESETS) {
    api.setPreset(preset);
    for (const n of sampleSizes) {
      const runs = [];
      for (let i = 0; i < designs; i++) {
        // The first design preserves the historical seed + n convention.
        const designSeed = api.sobolDesignSeed(seed + n, i);
        let reason;
        const result = api.computeSobolIndices(n, api.createSeededRng(designSeed), {
          onUnavailable: message => { reason = message; }
        });
        const entries = Object.entries(result?.indices ?? {});
        if (!entries.length || !(result.varY > 0) || !Number.isFinite(result.varY) ||
            entries.some(([, v]) => ![v.S, v.rawS, v.T, v.seT, v.seS].every(Number.isFinite) || v.T < 0)) {
          failures.push(`${preset} n=${n} seed=${designSeed}: ${reason || 'invalid indices or output variance'}`);
          continue;
        }
        runs.push(result);
        const tops = result.ranking.topIdsByDesign[0];
        rows.push({
          preset, n, design: i + 1, seed: designSeed,
          active_ids: result.activeIds,
          active_count: result.activeIds.length,
          top_total_order: tops.length === 1 ? tops[0] : null,
          total_order_sum: entries.reduce((sum, [, v]) => sum + v.T, 0),
          first_order_sum: entries.reduce((sum, [, v]) => sum + v.S, 0),
          signed_first_order_sum: entries.reduce((sum, [, v]) => sum + v.rawS, 0),
          varY: result.varY,
          occurrence_mode: result.occurrenceMode,
          bypassed_ids: result.bypassedIds || [],
          indices: result.indices
        });
      }
      if (runs.length !== designs) continue; // Never summarize only the successful designs.
      const ranking = api.summarizeSobolRanking(runs);
      fixedN.push({ preset, n, ...ranking });
      if (ranking.status === 'unresolved') {
        warnings.push(`${preset} n=${n}: order unresolved. ${ranking.reasons.join(' ')}`);
      }
    }
  }

  const stability = PRESETS.map(preset => {
    const groups = fixedN.filter(row => row.preset === preset);
    const topSet = [...new Set(groups.flatMap(g => g.topIdsByDesign.flat()))];
    const changed = new Set(groups.map(g => g.leader)).size > 1;
    if (changed) warnings.push(`${preset}: largest mean total effect changed across sample sizes.`);
    const stable = groups.length === sampleSizes.length && topSet.length === 1 &&
      groups.every(g => g.status === 'consistent');
    return { preset, top_total_order_values: topSet, stable, mean_leader_changed: changed };
  });

  return {
    status: failures.length ? 'FAIL' : warnings.length ? 'PARTIAL' : 'PASS',
    generated_at: new Date().toISOString(),
    seed, designs,
    sample_sizes: sampleSizes,
    rows,
    fixed_n: fixedN,
    stability,
    failures,
    warnings
  };
}

export async function runSensitivitySobolAudit(outDir, options = {}) {
  const summary = evaluateSobolDesigns(options);
  const { seed, designs, rows, fixed_n: fixedN, stability, failures, warnings } = summary;
  await ensureDir(outDir);
  await writeJson(path.join(outDir, 'sensitivity-sobol-summary.json'), summary);
  const fmt = x => Number.isFinite(x) ? x.toPrecision(4) : 'n/a';
  await writeText(path.join(outDir, 'sensitivity-sobol-report.md'), [
    '# Sensitivity / Sobol Validation Audit',
    '',
    `Status: **${summary.status}**`,
    '',
    `Seed: ${seed}. Designs per preset at each fixed n: ${designs}. Seeds are reused across presets, not pooled across presets or sample sizes.`,
    '',
    'The pair is selected by mean T, then held fixed across designs. A negative paired difference reverses the order. The approximate 95% Student interval for the mean difference is descriptive: no adjustment for selection or multiple comparisons. It measures numerical variation, not physical uncertainty.',
    '',
    'Consistency requires at least four designs and 1,000 pairs each, the same unique maximum in all designs and positive lower gap bounds against all alternatives. These are diagnostic guardrails, not proof of a ranking. Missing or zero between-design spread provides no interval.',
    '',
    '| Preset | n | Fixed pair | Mean gap | SE | Approx. 95% interval | Top changed | Order |',
    '| --- | ---: | --- | ---: | ---: | --- | --- | --- |',
    ...fixedN.map(r => `| ${r.preset} | ${r.n} | ${r.leader} − ${r.runnerUp} | ${fmt(r.gap.estimate)} | ${fmt(r.gap.se)} | ${r.gap.interval95?.map(fmt).join(' to ') ?? 'n/a'} | ${designs === 1 ? 'n/a' : r.topChanged ? 'yes' : 'no'} | ${r.status} |`),
    '',
    '## Individual designs',
    '',
    '| Preset | n | Seed | Active params | Largest estimated T | Sum signed S | Sum T | Var(Y) |',
    '| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |',
    ...rows.map(row => `| ${row.preset} | ${row.n} | ${row.seed} | ${row.active_count} | ${row.top_total_order ?? 'tie'} | ${fmt(row.signed_first_order_sum)} | ${fmt(row.total_order_sum)} | ${fmt(row.varY)} |`),
    '',
    '## Top-Parameter Stability',
    '',
    '| Preset | Consistent in tested designs | Observed maxima |',
    '| --- | --- | --- |',
    ...stability.map(row => `| ${row.preset} | ${row.stable ? 'yes' : 'no'} | ${row.top_total_order_values.join(', ')} |`),
    '',
    summary.failures.length ? `Failures: ${summary.failures.join('; ')}` : 'Failures: none',
    summary.warnings.length ? `Warnings: ${summary.warnings.join('; ')}` : 'Warnings: none'
  ].join('\n'));

  process.stdout.write(`SENSITIVITY_SOBOL ${summary.status}: rows=${rows.length}, failures=${failures.length}, warnings=${warnings.length}\n`);
  return summary;
}

async function main() {
  const args = parseArgs();
  const outDir = args.out ? path.resolve(repoRoot, args.out) : path.join(repoRoot, 'audit-output', `sensitivity-sobol-${Date.now()}`);
  const summary = await runSensitivitySobolAudit(outDir, args);
  process.exit(summary.status === 'FAIL' ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(err => {
    process.stderr.write(`${err.stack || err.message}\n`);
    process.exit(1);
  });
}
