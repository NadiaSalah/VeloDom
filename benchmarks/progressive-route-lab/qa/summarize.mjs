import {readFile,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
const r=JSON.parse(await readFile(join(here,'results.json'),'utf8'));
let allFunctional={pass:0,fail:0,skip:0},sampleTotals={pass:0,fail:0};
const fmt=n=>Number.isFinite(n)?(Math.abs(n)<1?n.toFixed(3):n.toFixed(1)):'—';
const lines=['# Independent comparative measurements','', 'Experimental build cohorts are separate. Figures are medians of successful samples only; inspect raw trials for all failures and variability. A median is not evidence for a variant with incomplete planned repetitions.','','## Per-cohort medians',''];
for(const [cohortName,cohort] of Object.entries(r.cohorts)){
 lines.push('### '+cohortName,'',cohort.description,'','| Variant | Functional pass/fail/skip | Desktop samples | Desktop catalog ready ms | Desktop FCP/LCP ms | Desktop CLS | Mobile samples | Mobile catalog ready ms | Mobile API network start ms | Mobile FCP/LCP ms | Mobile CLS | Mobile scripts | Initial JS body bytes | Mobile warm detail/catalog loop 2 ms |','|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
 for(const [name,v] of Object.entries(cohort.variants)){
  if(v.functionalTotals)for(const s of Object.keys(allFunctional))allFunctional[s]+=v.functionalTotals[s]||0;
  if(!v.performance){lines.push('| '+name+' | '+(v.status||'skipped')+': '+(v.reason||'not measured')+' | — | — | — | — | — | — | — | — | — | — | — | — |');continue;}
  for(const p of Object.values(v.performance))for(const row of p.raw)sampleTotals[row.status]=(sampleTotals[row.status]||0)+1;
  const d=v.performance.desktop,m=v.performance['throttled-mobile'],a=d.medians||{},b=m.medians||{},f=v.functionalTotals||{};
  lines.push('| '+[name,[f.pass||0,f.fail||0,f.skip||0].join('/'),(d.success||0)+'/'+d.raw.length,fmt(a.readyMs),fmt(a.fcpMs)+' / '+fmt(a.lcpMs),fmt(a.cls),(m.success||0)+'/'+m.raw.length,fmt(b.readyMs),fmt(b.apiNetworkStartMs),fmt(b.fcpMs)+' / '+fmt(b.lcpMs),fmt(b.cls),fmt(b.scriptRequests),fmt(b.initialJSBodyBytes),fmt(b.warm1detailMs)+' / '+fmt(b.warm1catalogMs)].join(' | ')+' |');
 }
 lines.push('','#### Raw mobile ready observations and network behavior','');
 for(const [name,v] of Object.entries(cohort.variants)){
  if(!v.performance)continue;const raw=v.performance['throttled-mobile'].raw;
  const vals=raw.map(x=>x.status==='pass'?fmt(x.cold.readyMs):'FAIL');
  const req=raw.filter(x=>x.status==='pass').map(x=>({coldApi:x.cold.apiRequests,warmApi:x.warm.reduce((a,y)=>a+y.requests.filter(z=>z.path?.startsWith('/api/')).length,0),warmApiBodyBytes:x.warm.reduce((a,y)=>a+y.requests.filter(z=>z.path?.startsWith('/api/')).reduce((b,z)=>b+(z.contentLength||0),0),0),warmScripts:x.warm.reduce((a,y)=>a+y.requests.filter(z=>/\.m?js$/.test(z.path)).length,0)}));
  lines.push('- '+name+': '+vals.join(', ')+' ms; requests per trial '+JSON.stringify(req));
 }
 lines.push('');
}
lines.splice(4,0,'Functional totals: '+JSON.stringify(allFunctional)+'. Timing completed samples: '+JSON.stringify(sampleTotals)+'.','');
lines.push('## Boundaries','','- Browser MutationObserver ready is actual keyed catalogue DOM completion, not necessarily painted; FCP/LCP are finite-window browser paint entries. CLS covers the observed initial window only. No field-CWV or universal framework ranking.','- API network start/end are CDP monotonic timestamps relative to first main-document network request; fetch/body/ready use browser performance.now() relative to document start. Only subtract values sharing the same clock. Body length is actual HTTP Content-Length for uncompressed local server responses.','- Warm route actions are same-document clicks and include automation/action polling, not warm HTTP caches. Exact requests are recorded per transition. An app that refetches full catalog on hash transitions can dominate route latency.','- Candidate A is explicit mapped static preload; guarded mapped own static bytes may be fetched pre-guard. Candidate B narrow style aggregate evidence is separate multipage fixture. C paired public loader compares migrated app only; combined framework package budget failure (coordinator verification) prevents merge/default recommendation regardless of runtime speed. Shell+preload variant is only these two changes, not all candidate options.','- Same browser, localhost server and fresh DB/context each trial; unchanged stable shell cohort separately compared. App implementation differences, shared environment and small sample size remain limitations. No CPU-heavy builds/tests intentionally ran during measurement.','- See SAFETY-RESULTS.md and PROTOCOL.md for exact independent assertions and failed counterexamples. Raw results.json retains all requests, shifts, telemetry, trial outcomes and artifact manifests.');
await writeFile(join(here,'MEASUREMENTS.md'),lines.join('\n')+'\n');
console.log(JSON.stringify({allFunctional,sampleTotals}));
