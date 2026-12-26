import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ensureDir, parseArgs, readJson, repoRoot, runCommand, writeJson, writeText } from './lib/audit-utils.mjs';
import { numericalCases } from './oracle/numerical_cases.mjs';

async function runNumericalOracle(dir, seed) {
  const snapshot = path.join(dir, 'numerical-inputs-and-js.json');
  const report = path.join(dir, 'numerical-comparison.json');
  const script = 'tools/vvuq-audit/oracle/compare_numerical.py';
  for (const [command, ...prefix] of [['python'], ['py', '-3'], ['python3']]) {
    const version = await runCommand(command, [...prefix, '--version'], { timeoutMs: 15000 });
    if (version.status !== 'PASS' || !/Python 3\./.test(version.stdout + version.stderr)) continue;
    await writeJson(snapshot, numericalCases(seed));
    const result = await runCommand(command, [...prefix, '-B', script, '--snapshot', snapshot, '--report', report]);
    await writeJson(path.join(dir, 'numerical-command.json'), result);
    const comparison = await readJson(report);
    if (!comparison?.check_count || (result.status !== 'PASS' && comparison.status !== 'FAIL')) {
      return { status: 'FAIL', reason: result.stderr || 'Missing Python comparison evidence.' };
    }
    const { checks, ...summary } = comparison;
    return { ...summary, seed, report: 'numerical-oracle/numerical-comparison.json' };
  }
  return { status: 'FAIL', reason: 'Numerical verification requires Python 3.8+.' };
}

const NON_NUMERICAL_AREAS = ['export JSON/Markdown/LaTeX parity', 'UI state transitions'];

function modelAreas(snapshotPassed, crossPassed, numerical) {
  const areas = [
    { area: 'deterministic base product', covered: snapshotPassed, evidence: 'Python snapshot product' },
    { area: 'factorized planet occurrence', covered: crossPassed, evidence: 'Random-state product of planets per star, composition and orbit' },
    { area: 'SETI/Fermi lambda and P>=1', covered: snapshotPassed, evidence: 'Python snapshot formulas only' },
    { area: 'random GUI resolved-state deterministic checks', covered: crossPassed, evidence: 'Cross-implementation product on JS-resolved state, not independent UI resolution' }
  ];
  for (const [key, area] of Object.entries({
    advanced: 'advanced modules deterministic effects', monte_carlo: 'Monte Carlo quantile engine',
    spatial: 'nearest-distance models', universe: 'universe scaling'
  })) {
    const result = numerical.areas?.[key];
    areas.push({ area, covered: result?.status === 'PASS' && result.checks > 0,
      evidence: result?.scope || 'No numerical comparison evidence' });
  }
  return areas;
}

export async function runIndependentModelScopeAudit(outDir, options = {}) {
  await ensureDir(outDir);
  const snapshotOut = path.join(outDir, 'snapshot-oracle');
  const crossOut = path.join(outDir, 'cross-oracle');
  const seed = Number(options.seed ?? 20260701);
  const cases = Number(options.cases ?? 600);
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError('Expected a uint32 seed.');
  if (!Number.isSafeInteger(cases) || cases < 1) throw new RangeError('Expected a positive case count.');
  const [snapshot, cross, numerical] = await Promise.all([
    runCommand('node', ['tools/vvuq-audit/run-oracle.mjs', '--out', snapshotOut], { timeoutMs: 120000 }),
    runCommand('node', [
      'tools/vvuq-audit/cross-implementation-formula-audit.mjs',
      '--cases', String(cases), '--oracle-batch-size', '100',
      '--out', crossOut, '--seed', String(seed)
    ], { timeoutMs: 300000 }),
    runNumericalOracle(path.join(outDir, 'numerical-oracle'), seed)
      .catch(error => ({ status: 'FAIL', reason: error.message }))
  ]);

  const snapshotSummary = await readJson(path.join(snapshotOut, 'oracle-comparison-summary.json'), null);
  const crossSummary = await readJson(path.join(crossOut, 'cross-implementation-formula-summary.json'), null);
  const snapshotPassed = snapshot.status === 'PASS' && snapshotSummary?.status === 'PASS'
    && snapshotSummary.check_count > 0 && snapshotSummary.failure_count === 0;
  const crossPassed = cross.status === 'PASS' && crossSummary?.status === 'PASS'
    && crossSummary.oracle_cases >= cases && crossSummary.oracle_failed_batches === 0;
  const numericalAreas = modelAreas(snapshotPassed, crossPassed, numerical);
  const covered = numericalAreas.filter(item => item.covered).length;
  const passed = covered === numericalAreas.length && numerical.status === 'PASS';
  // Keep the historical 10-area dashboard metric, alongside the numerical subset.
  const areas = [...numericalAreas, ...NON_NUMERICAL_AREAS.map(area => ({
    area, covered: false, applicable: false, evidence: 'Separate non-numerical audit; not assessed by this oracle.'
  }))];
  const summary = {
    status: passed ? 'PARTIAL' : 'FAIL',
    reason: (passed ? 'All selected comparisons passed.' : 'At least one comparison failed or lacked evidence.') +
      ' Coverage counts numerical areas with passing fixtures, not a full implementation, code coverage or empirical validation.',
    independent_area_coverage: covered / areas.length,
    covered_areas: covered,
    total_areas: areas.length,
    numerical_covered_areas: covered,
    numerical_total_areas: numericalAreas.length,
    numerical_area_coverage: covered / numericalAreas.length,
    not_applicable_areas: NON_NUMERICAL_AREAS,
    numerical_oracle: numerical,
    snapshot_oracle: {
      command_status: snapshot.status,
      summary_status: snapshotSummary?.status || null,
      checks: snapshotSummary?.check_count ?? null,
      failures: snapshotSummary?.failure_count ?? null
    },
    cross_oracle: {
      command_status: cross.status,
      summary_status: crossSummary?.status || null,
      cases: crossSummary?.oracle_cases ?? null,
      failed_batches: crossSummary?.oracle_failed_batches ?? null
    },
    model_areas: areas
  };

  await writeJson(path.join(outDir, 'independent-model-scope-summary.json'), summary);
  await writeText(path.join(outDir, 'independent-model-scope-report.md'), [
    '# Independent Model Scope Audit',
    '',
    `Status: **${summary.status}**`,
    '',
    summary.reason,
    '',
    `Areas with passing fixtures (historical scope): ${summary.covered_areas}/${summary.total_areas}`,
    `Numerical areas with passing fixtures: ${summary.numerical_covered_areas}/${summary.numerical_total_areas}`,
    `Not applicable to this numerical oracle: ${NON_NUMERICAL_AREAS.join('; ')}.`,
    `Snapshot oracle: ${summary.snapshot_oracle.summary_status}; checks: ${summary.snapshot_oracle.checks}; failures: ${summary.snapshot_oracle.failures}`,
    `Cross oracle: ${summary.cross_oracle.summary_status}; cases: ${summary.cross_oracle.cases}; failed batches: ${summary.cross_oracle.failed_batches}`,
    '',
    `Independent numerical oracle: ${numerical.status}; checks: ${numerical.check_count ?? 'unknown'}; failures: ${numerical.failure_count ?? 'unknown'}; draws: ${numerical.simulation_draws ?? 'unknown'}; seed: ${seed}`,
    numerical.reason || '[Per-field errors and tolerance budgets](numerical-oracle/numerical-comparison.json)',
    '',
    '| Area | Passing evidence | Scope and limitations |',
    '| --- | --- | --- |',
    ...areas.map(item => `| ${item.area} | ${item.applicable === false ? 'n/a' : item.covered ? 'yes' : 'no'} | ${item.evidence} |`),
    '',
    '| Comparison | Error budget | Largest relative difference | Tolerance |',
    '| --- | --- | ---: | ---: |',
    ...Object.entries(numerical.areas || {}).flatMap(([area, values]) =>
      Object.entries(values.max_relative_error).map(([budget, error]) =>
        `| ${area} | ${budget} | ${error.toExponential(3)} | ${numerical.tolerances[budget]} |`))
  ].join('\n'));

  process.stdout.write(`INDEPENDENT_MODEL_SCOPE ${summary.status}: covered=${summary.covered_areas}/${summary.total_areas} numerical=${summary.numerical_covered_areas}/${summary.numerical_total_areas}\n`);
  return summary;
}

async function main() {
  const args = parseArgs();
  const outDir = args.out ? path.resolve(repoRoot, args.out) : path.join(repoRoot, 'audit-output', `independent-model-${Date.now()}`);
  const summary = await runIndependentModelScopeAudit(outDir, { cases: args.cases, seed: args.seed });
  process.exit(summary.status === 'FAIL' ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(err => {
    process.stderr.write(`${err.stack || err.message}\n`);
    process.exit(1);
  });
}
