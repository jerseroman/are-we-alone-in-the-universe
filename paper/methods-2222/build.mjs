// Run with marked 17 installed, or pass its ESM entry point as the first argument.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import registry from '../../src/scientific-parameters.js';

const { marked } = await import(process.argv[2] ? pathToFileURL(process.argv[2]).href : 'marked');
const file = name => new URL(name, import.meta.url);
const read = name => readFile(file(name), 'utf8');
const data = await read('examples.json');
const { runs, fingerprints, experiment, bioelementChecks } = JSON.parse(data);
for (const [name, expected] of Object.entries(fingerprints)) {
  const digest = createHash('sha256').update(await readFile(file('../../' + name))).digest('hex');
  assert.equal(digest, expected, 'Changed source: ' + name + '. Recheck examples before building.');
}
const ids = registry.SCIENTIFIC_PARAMETER_ORDER;
const param = registry.SCIENTIFIC_PARAMETERS;
const index = await read('../../index.html');
const badge = id => {
  const end = index.indexOf('id="' + id + '"');
  const start = index.lastIndexOf('class="calibration-badge ', end);
  return index.slice(start, end).match(/calibration-(li|ms|lc|mp)"/)[1].toUpperCase();
};
const number = (n, digits = 9) => {
  if (n == null) return 'off';
  if (n !== 0 && Math.abs(n) < 0.0001) {
    const [mantissa, power] = n.toExponential(digits - 1).split('e');
    return Number(mantissa) + ' × 10^(' + power + ')';
  }
  return n.toLocaleString('en-US', { maximumSignificantDigits: digits });
};
const table = (labels, rows, left = 1) => [labels,labels.map((_,i) => i < left ? '---' : '---:'),...rows]
  .map(row => '| ' + row.join(' | ') + ' |').join('\n');
const code = id => String.fromCharCode(96) + id + String.fromCharCode(96);
const base = table(['Parameter','Identifier','Badge','Loaded','Bounds'],ids.map(id => {
  const p = param[id].provenance;
  return [param[id].label, code(id), badge(id), number(p.startupValue),
    '[' + p.scenarioBounds.map(n=>number(n)).join('; ') + ']'];
}), 2);
const scenarios = ['kepler','consensus','optimist','pessimist'];
const presets = table(['Effective term','Kepler/Gaia','Consensus','High-End','Pessimist'],
  ids.map(id=>[code(id),...scenarios.map(s=>number(runs[s].terms[id]))]));
const labels = ['Three cards','Six cards','Kepler/Gaia','Consensus','High-End','Pessimist'];
const bioelements = table(['Preset','Without card','Stored q','With card','Change'],
  scenarios.map((name,i) => {
    const c = bioelementChecks[name];
    assert.equal(c.without, runs[name].deterministic);
    assert.equal(c.restored, c.without);
    assert.ok(c.rockyWarning && !Object.hasOwn(runs[name].terms,'f_CHNOPS'));
    assert.ok(Math.abs(c.withCard / c.without - c.factor) < 1e-12);
    return [labels[i+2],number(c.without,3),number(c.factor),number(c.withCard,3),number(100*(c.factor-1),3)+'%'];
  }));
const results = table(['Run','Deterministic','Median','Mean','2.5%','97.5%'],
  ['startup','rockyHz',...scenarios].map((s,i)=>[labels[i],...['deterministic','median','mean','q025','q975']
    .map(k=>number(runs[s][k],3))]));
const seen = new Set();
const {groups, uniformControl} = experiment;
assert.equal(experiment.scenario,'rockyHz');
assert.equal(groups.length,4);
const law = g => g.distribution === 'uniform' ? 'Local uniform' : 'Adaptive';
const intervalTable = table(['Law','Draws per run','Lower','Median','Upper','Mean'],
  groups.map(g => {
    assert.equal(g.trials.length,8);
    return [law(g),number(g.samples),...['q025','median','q975','mean']
      .map(k=>number(g.statistics[k].centre / 1e6,3))];
  }));
const scatterTable = table(['Law','Draws per run','Lower','Median','Upper','Mean'],
  groups.map(g=>[law(g),number(g.samples),...['q025','median','q975','mean']
    .map(k=>number(g.statistics[k].relativeSD * 100,2)+'%')]));
const controlTable = table(['Effective input','Lower','Upper','First order','Total effect'],
  uniformControl.factors.map(f => [code(f.id), ...[f.low, f.high, f.first, f.total].map(n=>number(n,3))]));
// Only the two large designs share this axis. Use the same statistics as the table.
const rows = groups.filter(g=>g.samples === 20000);
assert.equal(rows.length,2);
const rangePlot = rows.map(g=>{
  const {q025,median,q975,mean} = g.statistics;
  const position = s => s.centre / 3e6;
  assert(q025.centre >= 0 && position(q975) <= 100);
  return '<div class="law">'+law(g)+'</div><div class="track">'+
    '<i class="interval" style="left:'+position(q025)+'%;right:'+(100-position(q975))+'%"></i>'+
    '<i class="median" style="left:'+position(median)+'%"></i>'+
    '<i class="average" style="left:'+position(mean)+'%"></i></div>';
}).join('');
const figure = '<figure aria-labelledby="fig-intervals"><div aria-hidden="true">'+rangePlot+
  '<div class="scale"><span>0</span><span>100</span><span>200</span><span>300</span></div></div>'+
  '<figcaption id="fig-intervals"><strong>Figure 1. Weighting the same input ranges.</strong> '+
  'Expected rocky HZ candidates in millions, on a linear scale. Each line connects the averaged lower and upper quantiles. '+
  'The filled circle marks the median and the open square marks the mean, each averaged across eight runs of 20,000 draws. '+
  'The table above gives the values. The upper tail changes much more than the median.</figcaption></figure>';
const references = Object.entries(registry.SOURCE_LINKS)
  .sort(([a],[b]) => a.localeCompare(b,'en'))
  .filter(([,source]) => {
    if (seen.has(source.url)) return false;
    seen.add(source.url);
    return true;
  })
  .map(([key, {url,title}]) => '- **' + key + '.** [' + title.replaceAll('[','\\[').replaceAll(']','\\]') + '](<' + url + '>)')
  .join('\n');
const chapters = ['01-populations','01b-parameters','02-factors','03-galaxy','04-sampling','05-distances',
  '06-signals','06b-interpretation','07-reproduction','07b-export','07c-experiment','08-limits'];
const source = await Promise.all(chapters.map(key=>read(key+'.md')));
const markdown = source.map(s=>s.trim()).join('\n\n')
  .replace('{{BASE_TABLE}}',base).replace('{{PRESET_TABLE}}',presets)
  .replace('{{BIOELEMENT_TABLE}}',bioelements)
  .replace('{{REPLICATIONS}}',intervalTable).replace('{{CONTROL}}',controlTable)
  .replace('{{SCATTER}}',scatterTable)
  .replace('{{RUN_TABLE}}',results).replace('{{REFERENCES}}',references.replace(/[\u2010-\u2015]/g,'-')) + '\n';
assert(!markdown.includes('{{'));
const titles = ['Abstract','Population and inputs','Advanced filters','The Galactic annulus','Monte Carlo sampling',
  'Nearest neighbours','Signals and scale','Results and replication','Discussion and limits','References'];
const sections = [];
const article = marked.parse(markdown.slice(markdown.indexOf('## Abstract')), {gfm:true})
  .replace('<!-- interval-figure -->',figure)
  .replace(/10\^\((-\d+)\)/g, '10<sup>$1</sup>')
  .replace('<h3>7.3 ', '<p class="data-note"><a href="#run-data">Get the reference runs, numerical tests and source fingerprints ↓</a></p>\n<h3>7.3 ')
  .replace(/<h([23])>(.*?)<\/h\1>/g, (_,level,heading) => {
    const sub = level==='3';
    const id = sub ? 's' + heading.match(/^(\d+\.\d+)/)[1].replace('.','-')
      : sections.length===0 ? 'abstract' : sections.length===9 ? 'references' : 's'+sections.length;
    if (!sub) sections.push({id,title:titles[sections.length],items:[]});
    else sections.at(-1).items.push({id,heading});
    return '<h'+level+' id="'+id+'">'+heading+'</h'+level+'>';
  })
  .replace(/<table>/g,'<div class="table" tabindex="0" role="region" aria-label="Scrollable data table"><table>')
  .replace(/<\/table>/g,'</table></div>')
  .replace(/<pre><code class="language-text">([\s\S]*?)<\/code><\/pre>/g, (_,text) => {
    const lines = text.trimEnd().split('\n').map(line=>'<span>'+line.replace(/([≈=×÷]) (?=[^ ])/g,'$1&nbsp;')+'</span>');
    return '<pre><code>'+lines.join('\n')+'</code></pre>';
  })
  .replaceAll('<a href="https://','<a rel="noopener noreferrer" target="_blank" href="https://');
assert.equal(sections.length, titles.length);
assert(article.includes(figure));
const nav = sections.map(({id,title})=>'<a href="#'+id+'">'+title+'</a>').join('\n');
const outline = sections.map(({id,title,items})=>'<div><a href="#'+id+'">'+title+'</a>'+
  items.map(item=>'<a href="#'+item.id+'">'+item.heading.replace(/^\d+\.\d+ /,'')+'</a>').join('')+'</div>').join('\n');
const words = markdown.split(/\s+/).filter(w=>/\p{L}/u.test(w)).length;
const template = await read('layout.html');
const html = template.replace('{{STYLE}}', await read('paper.css')).replaceAll('{{NAV}}',nav)
  .replace('{{OUTLINE}}',outline).replace('{{BODY}}',()=>article)
  .replace('{{DATA}}',Buffer.from(data).toString('base64'));
assert(!html.includes('{{'));
assert(!/min read|class="sequence"/i.test(html));
assert(!/[\u00b7\u2022\u22c5\u2010-\u2015\u2212]/.test(html + markdown), 'Unexpected punctuation');
assert(!/\d/.test(html.match(/<section class="hero">([\s\S]*?)<\/section>/)[1].replace(/<[^>]+>/g,'')), 'Numerical headline');
assert.equal(new Set([...article.matchAll(/<h[23] id="([^"]+)"/g)].map(m=>m[1])).size,
  sections.length + sections.flatMap(s=>s.items).length, 'Duplicate section id');
await writeFile(file('Paper-v2.22.2.md'),markdown);
await writeFile(file('Paper-v2.22.2.html'),html);
if (process.argv.includes('--standalone-companion')) {
  const companion = html.replace('href="../../index.html"', 'href="../../calculator-v2.22.2.html"');
  assert.notEqual(companion, html, 'Calculator link missing');
  await writeFile(file('../../../paper/methods-2222/Paper-v2.22.2.html'), companion);
}
process.stdout.write(JSON.stringify({words, subsections: sections.flatMap(s=>s.items).length,
  baseInputs:ids.length, sourcesInRegistry:seen.size, bytes:Buffer.byteLength(html)})+'\n');
