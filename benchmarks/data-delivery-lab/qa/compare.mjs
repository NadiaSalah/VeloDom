import {chromium} from '../../atlas-market/shared/node_modules/playwright/index.mjs';
import binary from '../../atlas-market/shared/node_modules/@sparticuz/chromium/build/index.js';
import {functional,start,expectIDs,wait} from './functional.mjs';
import {productSeed,createAtlasServer as atlasBackend} from '../../atlas-market/shared/server.mjs';
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join,resolve,relative,dirname,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gzipSync,brotliCompressSync} from 'node:zlib';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url)),root=dirname(here);
const cli=process.argv.slice(2),mode=process.env.QA_MODE||'both',samples=Number(process.env.QA_SAMPLES||3);
const manifestPath=process.env.QA_MANIFEST||join(here,'manifest.json'),manifest=JSON.parse(await readFile(manifestPath,'utf8'));
const selectedCohorts=cli.filter(c=>c in manifest.cohorts);
const cohorts=selectedCohorts.length?selectedCohorts:Object.keys(manifest.cohorts);
const selectedVariants=cli.filter(c=>!selectedCohorts.includes(c));
const out=process.env.QA_OUTPUT||join(here,'results.json');
const seed=productSeed(),ids=seed.slice(0,24).map(p=>p.id);
const environment={node:process.version,platform:process.platform,arch:process.arch,samples,desktop:{width:1440,height:900},mobile:{width:390,height:844,cpu:4,latencyMs:150,downBytesPerSecond:200000,upBytesPerSecond:93750}};
const round=n=>Math.round(n*1000)/1000;
function median(a){a=a.filter(Number.isFinite).sort((a,b)=>a-b);return a.length?round(a.length%2?a[a.length>>1]:(a[a.length/2-1]+a[a.length/2])/2):null}
const result=mode!=='both'&&process.env.QA_FRESH!=='1'&&existsSync(out)?JSON.parse(await readFile(out,'utf8')):{startedAt:new Date().toISOString(),environment,manifestPath:relative(root,manifestPath),mode,cohorts:{},order:[]};
result.environment={...result.environment,...environment};
async function save(){await writeFile(out,JSON.stringify(result,null,2))}
async function list(dir){let ret=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())ret.push(...await list(p));else if(e.isFile())ret.push(p)}return ret;}
async function artifact(dist){
 const files=(await list(dist)).sort(),hash=createHash('sha256');let info={files:[],jsBytes:0,jsGzipBytes:0,jsBrotliBytes:0,cssBytes:0,allBytes:0};
 for(const p of files){const b=await readFile(p),rel=relative(dist,p),sha=createHash('sha256').update(b).digest('hex');hash.update(rel+'\0'+sha+'\0');info.files.push({path:rel,bytes:b.length,sha256:sha});if(extname(p)==='.map')continue;info.allBytes+=b.length;if(/\.m?js$/.test(p)){info.jsBytes+=b.length;info.jsGzipBytes+=gzipSync(b).length;info.jsBrotliBytes+=brotliCompressSync(b).length;}if(p.endsWith('.css'))info.cssBytes+=b.length;}
 info.sha256Manifest=hash.digest('hex');let app=dirname(dist);if(app.endsWith('/dist'))app=dirname(app);
 try{const pkg=JSON.parse(await readFile(join(app,'package.json'),'utf8'));info.dependencies=pkg.dependencies;info.resolvedVersions={};for(const d of Object.keys({...pkg.dependencies,...pkg.devDependencies})){try{info.resolvedVersions[d]=JSON.parse(await readFile(join(app,'node_modules',d,'package.json'),'utf8')).version}catch{info.resolvedVersions[d]=null}};info.lockfileSHA256=createHash('sha256').update(await readFile(join(app,'package-lock.json'))).digest('hex');}
 catch(e){info.packageMetadataError=String(e);}
 return info;
}
function telemetryInit(){
 const now=()=>performance.now();window.__qa={staticShell:null,shell:null,handoff:null,ready:null,fetches:[],bodies:[],shifts:[],lcp:null,paints:[]};
 const f=window.fetch;window.fetch=function(input,...args){const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;let row={path:new URL(url,location.href).pathname+new URL(url,location.href).search,call:now()};window.__qa.fetches.push(row);return f.call(this,input,...args).then(r=>{row.headers=now();row.status=r.status;return r},e=>{row.rejected=now();row.error=String(e);throw e});};
 for(const method of ['json','text','arrayBuffer','blob']){const fn=Response.prototype[method];Response.prototype[method]=function(...args){const row={path:new URL(this.url,location.href).pathname+new URL(this.url,location.href).search,method,start:now()};window.__qa.bodies.push(row);return fn.apply(this,args).then(v=>{row.end=now();return v},e=>{row.rejected=now();throw e});}}
 const observer=new MutationObserver(()=>{const q=window.__qa,staticShell=document.querySelector('#atlas-shell'),shell=document.querySelector('[data-testid=catalog]');if(staticShell&&q.staticShell===null)q.staticShell=now();if(q.staticShell!==null&&!staticShell&&q.handoff===null)q.handoff=now();if(!shell)return;if(q.shell===null)q.shell=now();const cards=[...document.querySelectorAll('[data-testid=product-card]')];if(q.ready===null&&cards.length===24&&cards.every((c,i)=>Number(c.dataset.id)===i+1&&c.querySelector('[data-testid=product-name]')?.textContent.trim())){q.ready=now();observer.disconnect();}});
 observer.observe(document,{childList:true,subtree:true,attributes:true,characterData:true});
 try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__qa.paints.push({name:e.name,time:e.startTime})}).observe({type:'paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())window.__qa.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__qa.shifts.push({time:e.startTime,value:e.value,sources:e.sources?.map(s=>({node:s.node?.nodeName,tid:s.node?.getAttribute?.('data-testid'),cls:String(s.node?.className??'').slice(0,100),previous:{x:s.previousRect.x,y:s.previousRect.y,w:s.previousRect.width,h:s.previousRect.height},current:{x:s.currentRect.x,y:s.currentRect.y,w:s.currentRect.width,h:s.currentRect.height}}))??[]})}).observe({type:'layout-shift',buffered:true});}catch(e){window.__qa.observerError=String(e);}
}
async function sample(browser,dist,scenario,backend,variant){
 const app=await start(dist,backend),ctx=await browser.newContext({viewport:scenario==='desktop'?environment.desktop:{width:390,height:844}}),page=await ctx.newPage(),cdp=await ctx.newCDPSession(page),network=new Map(),responses=[],errors=[];
 let originTime=null;
 page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/content security policy|uncaught|refused to execute/i.test(m.text()))errors.push(m.text())});page.on('response',r=>{const url=new URL(r.url());if(url.origin===app.base)responses.push({pathname:url.pathname+url.search,status:r.status(),length:r.headers()['content-length']===undefined?null:Number(r.headers()['content-length'])});});
 await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
 if(scenario!=='desktop'){await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular3g'});}
 cdp.on('Network.requestWillBeSent',e=>{const url=new URL(e.request.url);if(url.origin!==app.base)return;originTime??=e.timestamp;network.set(e.requestId,{path:url.pathname+url.search,type:e.type,method:e.request.method,startMs:(e.timestamp-originTime)*1000,initiator:e.initiator.type});});
 cdp.on('Network.responseReceived',e=>{const x=network.get(e.requestId);if(x){x.headersMs=(e.timestamp-originTime)*1000;x.status=e.response.status;x.contentLength=Number(e.response.headers['content-length']??e.response.headers['Content-Length']??0);}});
 cdp.on('Network.loadingFinished',e=>{const x=network.get(e.requestId);if(x){x.endMs=(e.timestamp-originTime)*1000;x.encodedDataLength=e.encodedDataLength;}});
 cdp.on('Network.loadingFailed',e=>{const x=network.get(e.requestId);if(x){x.failed=true;x.canceled=e.canceled;x.errorText=e.errorText;}});
 let row={status:'fail',errors};
 try{
 await page.addInitScript(telemetryInit);
 await page.goto(app.base,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__qa?.ready!==null&&window.__qa?.ready!==undefined,{},{timeout:25000});await expectIDs(page,ids);await page.waitForTimeout(750);
 const q=await page.evaluate(()=>window.__qa),coldNet=[...network.values()].map(x=>({...x})),coldResponses=responses.map(x=>({...x}));
 const primary=variant==='priority-paged'?x=>x.startsWith('/api/catalog?'):x=>x==='/api/products';
 const api=q.fetches.find(x=>primary(x.path)),body=q.bodies.find(x=>primary(x.path)&&x.end!==undefined),apiNet=coldNet.find(x=>primary(x.path));
 assert.equal(coldNet.filter(x=>primary(x.path)&&x.status===200).length,1,'initial catalog requires exactly one successful primary request');assert.ok(apiNet?.endMs!==undefined,'missing actual catalog network completion');assert.equal(coldResponses.find(x=>primary(x.pathname))?.status,200);
 if(variant==='priority-paged'){assert.equal(coldNet.filter(x=>x.path==='/api/catalog/meta'&&x.status===200).length,1,'paged initial requires one metadata read');assert.equal(coldNet.filter(x=>x.path==='/api/products').length,0,'full catalog read defeats critical-first');}
 assert.deepEqual(errors,[]);
 const cold={readyMs:q.ready,staticShellMs:q.staticShell,shellHandoffMs:q.handoff,shellMs:q.shell,apiCallMs:api?.call??null,apiHeadersMs:api?.headers??null,apiNetworkStartMs:apiNet.startMs,apiNetworkEndMs:apiNet.endMs,apiBodyEndMs:body?.end??null,afterApiBodyToReadyMs:body?.end==null?null:q.ready-body.end,fcpMs:q.paints.find(p=>p.name==='first-contentful-paint')?.time??null,lcpMs:q.lcp,cls:q.shifts.reduce((sum,x)=>sum+x.value,0),layoutShifts:q.shifts,fetches:q.fetches,bodies:q.bodies,network:coldNet,responses:coldResponses,scriptRequests:coldNet.filter(x=>/\.m?js$/.test(x.path)).length,apiRequests:coldNet.filter(x=>x.path.startsWith('/api/')).length,initialBodyBytes:coldResponses.filter(x=>x.status===200).reduce((s,x)=>s+(x.length??0),0),initialJSBodyBytes:coldResponses.filter(x=>x.status===200&&/\.m?js$/.test(x.pathname)).reduce((s,x)=>s+(x.length??0),0),apiBodyBytes:coldResponses.filter(x=>x.status===200&&x.pathname.startsWith('/api/')).reduce((s,x)=>s+(x.length??0),0),criticalApiBodyBytes:coldResponses.filter(x=>x.status===200&&(primary(x.pathname)||x.pathname==='/api/catalog/meta')).reduce((s,x)=>s+(x.length??0),0),backgroundApiBodyBytes:coldResponses.filter(x=>x.status===200&&x.pathname.startsWith('/api/')&&!primary(x.pathname)&&x.pathname!=='/api/catalog/meta').reduce((s,x)=>s+(x.length??0),0)};
 row.cold=cold;
 // First transition and repeat transition in the same document, not a warm HTTP cache.
 const warm=[];
 for(let loop=0;loop<2;loop++){
  for(const route of ['detail','catalog']){
   const currentKeys=new Set(network.keys()),startMs=await page.evaluate(()=>performance.now());
   if(route==='detail'){await page.getByTestId('product-card').first().getByTestId('product-name').click();await wait(page,'detail');await page.waitForFunction(name=>document.querySelector('[data-testid=detail]')?.textContent.includes(name),seed[0].name,{timeout:8000});assert.match(await page.getByTestId('detail').innerText(),new RegExp(seed[0].name));}
   else{await page.getByTestId('nav-catalog').click();await wait(page,'catalog');await expectIDs(page,ids);}
   const end=await page.evaluate(()=>performance.now());await page.waitForTimeout(150);
   warm.push({loop,route,readyMs:end-startMs,requests:[...network.entries()].filter(([id])=>!currentKeys.has(id)).map(([,x])=>({...x}))});
  }
 }
 assert.deepEqual(errors,[]);row={status:'pass',cold,warm,errors};
 }catch(e){row.error=String(e.stack||e);row.network=[...network.values()];row.responses=responses;}
 finally{await ctx.close();await app.close();}
 return row;
}
let browser;
try{
 browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args,headless:true,timeout:20000});result.environment.chromium=browser.version();
 for(const cohortName of cohorts){
 const cfg=manifest.cohorts[cohortName],backend=cfg.backend==='priority'?(await import('../priority-lab/server.mjs')).createAtlasServer:atlasBackend,cohort=result.cohorts[cohortName]??={description:cfg.description,variants:{}};
 for(const [name,config] of Object.entries(cfg.variants)){
  if(selectedVariants.length&&!selectedVariants.includes(name))continue;const path=typeof config==='string'?config:config.dist,dist=resolve(root,path),v=cohort.variants[name]??={path};
  if(typeof config==='object'&&config.approved===false){v.status='skip';v.reason=config.reason||'not approved';continue;}
  if(!existsSync(join(dist,'index.html'))){v.status='skip';v.reason='production dist missing';continue;}
  try{const a=await artifact(dist);if(mode==='performance'&&v.artifact?.sha256Manifest!==a.sha256Manifest){v.status='skip';v.reason='build checksum changed after functional test, rerun QA';continue;}v.artifact=a;}
  catch(e){v.status='fail';v.reason=String(e);continue;}
  if(mode!=='performance'){
    v.functional={};
    for(const [k,vp] of Object.entries({desktop:environment.desktop,mobile:{width:390,height:844}})){
     console.log('functional',cohortName,name,k);
     try{v.functional[k]=await functional(browser,cohortName+'-'+name,dist,vp,backend);}catch(e){v.functional[k]={cases:[{name:'workflow setup',status:'fail',evidence:String(e)}],errors:[String(e)]};}
     await save();
    }
  }
  const cases=Object.values(v.functional||{}).flatMap(x=>x.cases||[]);v.functionalTotals=Object.fromEntries(['pass','fail','skip'].map(s=>[s,cases.filter(x=>x.status===s).length]));
  v.status=cases.length===16&&v.functionalTotals.pass===16?'eligible':'blocked';if(v.status!=='eligible')v.reason='functional suite did not pass all 16 exact cases';else delete v.reason;
  if(v.status==='eligible'&&mode!=='functional')v.performance={'throttled-mobile':{raw:[]}};await save();
 }
 if(mode==='functional')continue;
 const names=Object.keys(cohort.variants).filter(name=>cohort.variants[name].status==='eligible'&&(!selectedVariants.length||selectedVariants.includes(name)));
 for(let i=0;i<samples;i++){
  const order=[...names.slice(i%names.length),...names.slice(0,i%names.length)];
  for(const scenario of ['throttled-mobile']){
   for(const name of order){
    const v=cohort.variants[name];result.order.push({cohort:cohortName,variant:name,scenario,sample:i+1});
    console.log('sample',cohortName,name,scenario,i+1);
    let s;try{s=await sample(browser,resolve(root,v.path),scenario,backend,name);}catch(e){s={status:'fail',error:String(e)};}
    s.iteration=i+1;v.performance[scenario].raw.push(s);
    const accepted=v.performance[scenario].raw.filter(x=>x.status==='pass');const med={};
    for(const key of ['readyMs','staticShellMs','shellHandoffMs','shellMs','apiCallMs','apiNetworkStartMs','apiNetworkEndMs','apiBodyEndMs','afterApiBodyToReadyMs','fcpMs','lcpMs','cls','scriptRequests','apiRequests','initialBodyBytes','initialJSBodyBytes','apiBodyBytes','criticalApiBodyBytes','backgroundApiBodyBytes'])med[key]=median(accepted.map(x=>x.cold[key]));
    for(const loop of [0,1])for(const route of ['detail','catalog'])med['warm'+loop+route+'Ms']=median(accepted.map(x=>x.warm.find(r=>r.loop===loop&&r.route===route)?.readyMs));
    v.performance[scenario].medians=med;v.performance[scenario].success=accepted.length;
    console.log(s.status,s.cold?JSON.stringify({ready:s.cold.readyMs,api:s.cold.apiNetworkStartMs,cls:s.cold.cls}):s.error);await save();
   }
  }
 }
 for(const name of names){const v=cohort.variants[name];v.status=Object.values(v.performance).every(x=>x.success===samples)?'complete':'incomplete';}await save();
 }
}finally{if(browser)await browser.close();result.completedAt=new Date().toISOString();await save();}
