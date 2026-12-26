// Run from the repository root. Never reuse an evidence directory.
// A single-tab soak is optional. Every bounded suite runs afterwards, even if a prior check failed.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { parseArgs, repoRoot, runCommand, writeJson, writeText, timestampId } from './lib/audit-utils.mjs';

const args = parseArgs();
const run = args.name ?? timestampId('release-check');
if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(run)) throw new Error('Use a new simple run name');
const out = 'audit-output/' + run;
const hours = Number(args.hours ?? 0);
if (![0,10,24].includes(hours)) throw new Error('Expected 0, 10 or 24 hours');
process.chdir(repoRoot);
fs.mkdirSync('audit-output', {recursive:true});
fs.mkdirSync(out);
const standalone = path.resolve(repoRoot, '../calculator-v2.22.2.html');
const engines = path.resolve('audit-output/engines');
if (fs.existsSync(standalone)) process.env.CANONICAL_STANDALONE_HTML = standalone;
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && fs.existsSync(engines)) process.env.PLAYWRIGHT_BROWSERS_PATH = engines;
function fingerprint() {
  const hash = createHash('sha256');
  const files = ['index.html','package.json','package-lock.json'];
  if (fs.existsSync(standalone)) files.push(standalone);
  for (const dir of ['src','tools','assets','paper/methods-2222']) {
    for (const entry of fs.readdirSync(dir,{recursive:true,withFileTypes:true})) {
      if (entry.isFile() && !entry.name.endsWith('.pyc')) files.push(path.resolve(entry.parentPath,entry.name));
    }
  }
  for (const file of files.sort()) hash.update(path.relative(repoRoot,file)).update('\0').update(fs.readFileSync(file));
  return hash.digest('hex');
}
const started = new Date();
const initial = fingerprint();
const results = [];
const read = file => JSON.parse(fs.readFileSync(out + '/' + file, 'utf8'));
async function checkpoint(current, status = 'RUNNING') {
  const state = {status,current,pid:process.pid,started,updated:new Date(),hours,fingerprint:initial,results};
  await writeJson(out + '/status.json', state);
  await writeText(out + '/REPORT.md', [
    '# Calculator verification', '', 'Status: **' + status + '**. Current step: ' + current,
    '', 'Started (UTC): ' + started.toISOString(), 'Updated (UTC): ' + state.updated.toISOString(),
    '', 'Source and test fingerprint: ' + initial,
    '', '| Step | Outcome | Seconds | Evidence |', '| --- | --- | ---: | --- |',
    ...results.map(r => '| ' + r.name + ' | ' + r.status + ' | ' + r.seconds + ' | [' + r.file + '](' + r.file + ') |'),
    '', 'PARTIAL denotes a limitation or an unresolved ranking. Check the component reports before release.',
    'These tests check code and selected model identities. They cannot establish empirical validity.'
  ].join('\n'));
}
async function check(name,command,argv,summary,timeoutMs = 1200000) {
  await checkpoint(name);
  const r = await runCommand(command,argv,{timeoutMs});
  const file = name + '.log';
  await writeText(out + '/' + file,r.commandLine + '\n' + r.stdout + '\n' + r.stderr);
  let status = r.status;
  if (status === 'PASS' && summary) {
    try {
      const report = read(summary);
      status = report.formal_scope_status || report.status || 'FAIL';
      if (report.status === 'FAIL' || report.core_line_target?.status === 'FAIL') status = 'FAIL';
    } catch { status = 'FAIL'; }
  }
  results.push({name,status,file,summary,seconds:Math.round(r.durationMs/1000),timedOut:r.timedOut,exitCode:r.exitCode});
  process.stdout.write(name + ': ' + status + '\n');
}
async function soak() {
  await checkpoint('browser-soak');
  const t = Date.now();
  // No wall-clock timeout: a computer suspended for hours must not pass a ten-hour test.
  const exit = await new Promise((resolve,reject) => {
    const child = spawn(process.execPath,['tools/vvuq-audit/browser-soak.mjs','--seconds',String(hours*3600),
      '--period','5','--out',out + '/soak'],{stdio:'inherit',windowsHide:true});
    child.once('error',reject);
    child.once('close',resolve);
  });
  const file = 'soak/browser-soak-summary.json';
  let status = 'FAIL';
  try {
    const r = read(file);
    if (exit === 0 && r.status === 'PASS' && r.completed && r.accountedSeconds >= hours*3600 && r.largeRuns > 0) {
      status = r.reviewMemory || r.postGcHeapGrowthBytes === null ? 'PARTIAL' : 'PASS';
    }
  } catch { /* Missing evidence is a failure. */ }
  results.push({name:'browser-soak',status,file,seconds:Math.round((Date.now()-t)/1000)});
}
async function verify() {
  const audit = (name,script,options = [],summary = script + '-summary.json',timeout) =>
    check(name,'node',['tools/vvuq-audit/' + script + '.mjs','--out',out + '/' + name,...options],
      name + '/' + summary,timeout);
  const extended = out + '/stress';
  await audit('regression','run-vvuq-audit',['--mode','smoke','--timeout-ms','600000'],'run-summary.json');
  if (results.at(-1).status !== 'PASS') await check('absolute','npm',['run','test:absolute']);
  await check('deep','npm',['run','test:deep']);
  await check('browser','npm',['run','test:browser']);
  await check('paper','npm',['run','test:paper']);
  await check('python','python',['-B','tools/vvuq-audit/oracle/test_numerical.py']);
  await check('dependencies','npm',['audit','--include=dev']);
  await audit('cross','cross-implementation-formula-audit',['--cases','600','--seed','224','--oracle-batch-size','40'],'cross-implementation-formula-summary.json');
  await audit('mutation','mutation-runner',[],'mutation-summary.json');
  await audit('uq','uq-convergence-audit',['--samples','1000,3000,10000,30000,100000','--seed','224'],'uq-convergence-summary.json');
  await audit('stress','run-extended-rotating-24h',['--hours','0.1','--slice-minutes','0.45','--max-slices','5','--seed','224'],'extended-rotating-summary.json');
  await audit('boundary','boundary-extreme-audit',['--steps','220','--seed','4260'],'boundary-extreme-summary.json');
  await audit('integrity','report-integrity-audit',['--run-dir',extended],'report-integrity-summary.json');
  await audit('literature','literature-audit');
  await audit('performance','performance-runner',['--seconds','15'],'performance-summary.json');
  await audit('suite','next-audit-suite',['--run-export','--run-oracle-expansion','--run-coverage','--run-build',
    '--run-evidence-manifest','--run-security','--run-browser','--seed','224','--run-dir',extended]);
  const coverage = 'suite/13-coverage-improvement/coverage-threshold-summary.json';
  const oracle = 'suite/12-independent-oracle-expansion/independent-model-scope-summary.json';
  const verifyReport = (name,file,passed) => {
    let ok = false;
    try { ok = passed(read(file)); } catch { /* Missing evidence does not pass. */ }
    results.push({name,status:ok ? 'PASS' : 'FAIL',file,seconds:0});
  };
  verifyReport('core-lines', coverage, r => r.core_line_target?.status === 'PASS');
  verifyReport('python-scope',oracle,r => r.numerical_covered_areas === 8 && r.numerical_oracle.status === 'PASS');
  await audit('sobol','sensitivity-sobol-audit',['--samples','1000,3000,5000,10000,20000','--designs','8','--seed','224'],
    'sensitivity-sobol-summary.json',7200000);
  await check('manifest','node',['tools/vvuq-audit/evidence-pack-manifest.mjs','--run-dir',out + '/suite']);
}

try {
  if (hours) await soak();
  if (fingerprint() !== initial) throw new Error('The project changed during the soak. Run a fresh verification against the intended source.');
  await verify();
  if (fingerprint() !== initial) throw new Error('Source changed during verification');
  const status = results.some(r => r.status === 'FAIL') ? 'FAIL' : results.every(r => r.status === 'PASS') ? 'PASS' : 'PARTIAL';
  await checkpoint('finished',status);
  if (status === 'FAIL') process.exitCode = 1;
} catch (error) {
  await writeText(out + '/failure.log',error.stack || String(error));
  await checkpoint('interrupted','FAIL');
  throw error;
}
