import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {readFile,readdir,stat,writeFile,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve,dirname,join,relative,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {gzipSync,brotliCompressSync} from 'node:zlib';
import {createAtlasServer,productSeed} from './server.mjs';
import {chromium} from 'playwright';
import chromiumPkg from '@sparticuz/chromium';
const here=dirname(fileURLToPath(import.meta.url)), root=dirname(here);
const all=['velodom','react','vue','svelte','angular'];
if(process.env.BENCH_PROFILE_VARIANTS==='1')all.push('velodom-preload','velodom-early','velodom-stable');
const names=process.argv.slice(2).filter(x=>all.includes(x));if(!names.length)names.push(...all);
const samples=Number(process.env.BENCH_SAMPLES||3), skipBuild=process.env.BENCH_SKIP_BUILD==='1';
const results={generatedAt:new Date().toISOString(),environment:{node:process.version,platform:process.platform,arch:process.arch,cpuThrottle:4,network:{latencyMs:150,downloadBytesPerSecond:200000,uploadBytesPerSecond:93750},viewports:{desktop:{width:1440,height:900},mobile:{width:390,height:844}},samples},backend:{},apps:{}};
const seed=productSeed(), byId=new Map(seed.map(p=>[p.id,p]));
const out=process.env.BENCH_OUTPUT||join(here,'benchmark-results.json');
async function save(){await writeFile(out,JSON.stringify(results,null,2));}
const round=n=>Math.round(n*100)/100;
function median(values){const a=values.filter(Number.isFinite).sort((a,b)=>a-b);return a.length?round(a.length%2?a[a.length>>1]:(a[a.length/2-1]+a[a.length/2])/2):null;}
async function files(dir){let a=[];for(const entry of await readdir(dir,{withFileTypes:true})){const path=join(dir,entry.name);if(entry.isDirectory())a.push(...await files(path));else if(entry.isFile())a.push(path);}return a;}
function findDist(name){const dir=join(root,name,process.env.BENCH_SINGLE_BUNDLE==='1'&&name==='velodom-stable'?'dist-profile-single':'dist');return existsSync(join(dir,'browser','index.html'))?join(dir,'browser'):existsSync(join(dir,'index.html'))?dir:null;}
async function sourceSize(dir){
 const src=join(dir,'src'), list=existsSync(src)?await files(src):[];
 const eligible=list.filter(p=>/\.(js|jsx|ts|tsx|vue|svelte|vd|html|css)$/.test(p)&&!/(^|\/)(?:test|tests|__tests__)\//.test(p)&&!/(?:\.test\.|\.spec\.)/.test(p));
 const common=(await readFile(join(here,'style.css'),'utf8')).replace(/\s/g,'');
 let nonblank=0,physical=0,sourceFiles=[];for(const file of eligible){const value=await readFile(file,'utf8');if(extname(file)==='.css'&&value.replace(/\s/g,'')===common)continue;const lines=value.replace(/\r/g,'').split('\n');if(lines.at(-1)==='')lines.pop();physical+=lines.length;nonblank+=lines.filter(l=>l.trim()).length;sourceFiles.push(relative(dir,file));}
 return {physical,nonblank,files:sourceFiles,definition:'src source files JS/TS/JSX/TSX/Vue/Svelte/VD/HTML/CSS; exact whitespace-normalized common CSS & tests excluded; comments included'};
}
async function bundleSize(dist){
 let result={allBytes:0,jsBytes:0,jsGzipBytes:0,jsBrotliBytes:0,cssBytes:0,cssGzipBytes:0,sourceMapBytes:0,fileCount:0};
 for(const path of await files(dist)){const bytes=await readFile(path),ext=extname(path);if(ext==='.map'){result.sourceMapBytes+=bytes.length;continue;}result.fileCount++;result.allBytes+=bytes.length;if(ext==='.js'||ext==='.mjs'){result.jsBytes+=bytes.length;result.jsGzipBytes+=gzipSync(bytes).length;result.jsBrotliBytes+=brotliCompressSync(bytes).length;}if(ext==='.css'){result.cssBytes+=bytes.length;result.cssGzipBytes+=gzipSync(bytes).length;}}
 return result;
}
async function start(dist){const a=createAtlasServer({dist});await new Promise(r=>a.server.listen(0,'127.0.0.1',r));return {...a,base:'http://127.0.0.1:'+a.server.address().port};}
async function loadTest(){const app=await start();let times=[],errors=[],startAll=performance.now();try{for(let i=0;i<5;i++)await Promise.all(Array.from({length:20},async()=>{let s=performance.now();try{const r=await fetch(app.base+'/api/products');const d=await r.json();assert.equal(r.status,200);assert.equal(d.products.length,1200);times.push(round(performance.now()-s));}catch(e){errors.push(String(e));}}));const elapsed=performance.now()-startAll,sorted=[...times].sort((a,b)=>a-b);return {requests:100,concurrency:20,success:times.length,errors,elapsedMs:round(elapsed),requestsPerSecond:round(times.length/(elapsed/1000)),p50Ms:median(times),p95Ms:sorted[Math.ceil(sorted.length*.95)-1],rawMs:times};}finally{await app.close();}}
const wait=async(page,id)=>page.getByTestId(id).waitFor({state:'visible',timeout:8000});
const cards=page=>page.getByTestId('product-card');
const ids=page=>cards(page).evaluateAll(els=>els.map(el=>Number(el.getAttribute('data-id'))));
async function expectIDs(page,expected){await page.waitForFunction(xs=>JSON.stringify([...document.querySelectorAll('[data-testid=product-card]')].map(el=>Number(el.getAttribute('data-id'))))===JSON.stringify(xs),expected,{timeout:8000});}
async function expectText(page,id,re){await page.waitForFunction(({id,pattern})=>new RegExp(pattern).test(document.querySelector('[data-testid="'+id+'"]')?.textContent||''),{id,pattern:re.source},{timeout:8000});}
async function goto(page,base){await page.goto(base,{waitUntil:'domcontentloaded'});await wait(page,'catalog');await expectIDs(page,seed.slice(0,24).map(p=>p.id));}
async function checkCase(cases,name,fn){try{const value=await fn();cases.push({name,status:'pass',evidence:value??'ok'});console.log('PASS',name);return true;}catch(e){cases.push({name,status:'fail',evidence:String(e.stack||e)});console.log('FAIL',name,String(e).split('\n')[0]);return false;}}
async function functional(browser,name,dist,viewport){
 const app=await start(dist),ctx=await browser.newContext({viewport}),page=await ctx.newPage();page.setDefaultTimeout(8000);let cases=[],errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/content security policy|uncaught|refused to execute/i.test(m.text()))errors.push(m.text());});
 try{
 const boot=await checkCase(cases,'catalog loaded 24 rows, all count, layout',async()=>{await goto(page,app.base);await expectText(page,'result-count',/1[,.]?200/);assert.equal(await cards(page).count(),24);const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert.ok(layout.scroll<=layout.width+2,JSON.stringify(layout));return layout;});
 if(!boot)return {cases,errors};
 await mkdir(join(here,'screenshots'),{recursive:true});await page.screenshot({path:join(here,'screenshots',name+'-'+viewport.width+'.png'),fullPage:false});
 await checkCase(cases,'search, category and sort',async()=>{const search='Amber';await page.getByTestId('search').fill(search);let expected=seed.filter(p=>p.name.toLowerCase().includes(search.toLowerCase()));await expectIDs(page,expected.slice(0,24).map(p=>p.id));await expectText(page,'result-count',new RegExp('\\b'+expected.length+'\\b'));const category=expected[0].category;await page.getByTestId('category').selectOption(category);expected=expected.filter(p=>p.category===category);await expectIDs(page,expected.slice(0,24).map(p=>p.id));await page.getByTestId('sort').selectOption('price-desc');expected.sort((a,b)=>b.price-a.price||a.id-b.id);await expectIDs(page,expected.slice(0,24).map(p=>p.id));await page.getByTestId('sort').selectOption('price-asc');expected.sort((a,b)=>a.price-b.price||a.id-b.id);await expectIDs(page,expected.slice(0,24).map(p=>p.id));return {search,category,matches:expected.length};});
 await checkCase(cases,'reset filters and paginate next/previous',async()=>{await page.getByTestId('search').fill('');await page.getByTestId('category').selectOption('all');await page.getByTestId('sort').selectOption('id');await expectIDs(page,seed.slice(0,24).map(p=>p.id));await page.getByTestId('next-page').click();await expectIDs(page,seed.slice(24,48).map(p=>p.id));await expectText(page,'page-number',/\b2\b/);await page.getByTestId('prev-page').click();await expectIDs(page,seed.slice(0,24).map(p=>p.id));await expectText(page,'page-number',/\b1\b/);return 'page 2 then 1';});
 let detailOK=await checkCase(cases,'detail via keyed card, add and return',async()=>{await page.getByTestId('nav-catalog').click();await expectIDs(page,seed.slice(0,24).map(p=>p.id));await cards(page).first().getByTestId('product-name').click();await wait(page,'detail');assert.match(page.url(),/#product\/1$/);await expectText(page,'detail',new RegExp(seed[0].name));await page.getByTestId('detail').getByTestId('add').click();await expectText(page,'cart-count',/\b1\b/);await page.getByTestId('nav-catalog').click();await expectIDs(page,seed.slice(0,24).map(p=>p.id));await cards(page).nth(1).getByTestId('add').click();await expectText(page,'cart-count',/\b2\b/);return 'items 1 and 2';});
 if(detailOK){
 let cartOK=await checkCase(cases,'cart quantity, subtotal, reload and remove',async()=>{await page.getByTestId('nav-cart').click();await wait(page,'cart');const row=page.getByTestId('cart-row').filter({has:page.locator('[data-testid=quantity]')}).first();const item1=page.locator('[data-testid=cart-row][data-id="1"]');await item1.getByTestId('quantity').fill('3');await item1.getByTestId('quantity').blur();await expectText(page,'cart-count',/\b4\b/);await page.reload({waitUntil:'domcontentloaded'});await wait(page,'cart');await expectText(page,'cart-count',/\b4\b/);assert.equal(await page.locator('[data-testid=cart-row][data-id="1"]').getByTestId('quantity').inputValue(),'3');const subtotal=(seed[0].price*3+seed[1].price)/100;await expectText(page,'subtotal',new RegExp(subtotal.toFixed(2).replace('.','\\.')));await page.locator('[data-testid=cart-row][data-id="2"]').getByTestId('remove').click();await expectText(page,'cart-count',/\b3\b/);assert.equal(await page.getByTestId('cart-row').count(),1);return {subtotal,remaining:3};});
 if(cartOK)await checkCase(cases,'checkout server total, receipt, orders view',async()=>{const response=page.waitForResponse(r=>r.url().endsWith('/api/orders')&&r.request().method()==='POST');await page.getByTestId('checkout').click();const r=await response;assert.equal(r.status(),201);const {order}=await r.json();assert.deepEqual(order.items,[{id:1,quantity:3}]);assert.equal(order.total,seed[0].price*3);await expectText(page,'receipt',new RegExp(order.id));await expectText(page,'cart-count',/\b0\b/);await page.getByTestId('nav-orders').click();await wait(page,'orders');await expectText(page,'order-row',new RegExp(order.id));const p=await (await fetch(app.base+'/api/products')).json();assert.equal(p.products[0].stock,seed[0].stock-3);return order;});else cases.push({name:'checkout server total, receipt, orders view',status:'skip',evidence:'cart prerequisite failed'});
 }else for(const name of ['cart quantity, subtotal, reload and remove','checkout server total, receipt, orders view'])cases.push({name,status:'skip',evidence:'detail/add prerequisite failed'});
 await checkCase(cases,'dashboard and navigation',async()=>{await page.getByTestId('nav-dashboard').click();await wait(page,'dashboard');assert.match(await page.getByTestId('dashboard').innerText(),/1[,.]?200/);await page.getByTestId('nav-catalog').click();await wait(page,'catalog');return 'dashboard count 1200';});
 await checkCase(cases,'no browser runtime errors',()=>assert.deepEqual(errors,[]));
 }finally{await ctx.close();await app.close();}
 return {cases,errors};
}
async function measure(browser,dist,mode){
 const app=await start(dist),ctx=await browser.newContext({viewport:mode==='throttled-mobile'?{width:390,height:844}:{width:1440,height:900}}),page=await ctx.newPage();page.setDefaultTimeout(15000);
 try{
 await page.addInitScript(()=>{window.__bench={lcp:null,cls:0};try{new PerformanceObserver(list=>{for(const entry of list.getEntries())window.__bench.lcp=entry.startTime;}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(list=>{for(const entry of list.getEntries())if(!entry.hadRecentInput)window.__bench.cls+=entry.value;}).observe({type:'layout-shift',buffered:true});}catch{}});
 const cdp=await ctx.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
 if(mode==='throttled-mobile'){await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular3g'});}
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(app.base,{waitUntil:'domcontentloaded'});await expectIDs(page,seed.slice(0,24).map(p=>p.id));let readyMs=await page.evaluate(()=>performance.now());await page.waitForTimeout(750);
 const timing=await page.evaluate(()=>{const nav=performance.getEntriesByType('navigation')[0],paint=performance.getEntriesByType('paint'),resources=performance.getEntriesByType('resource');return {fcpMs:paint.find(e=>e.name==='first-contentful-paint')?.startTime??null,lcpMs:window.__bench.lcp,cls:window.__bench.cls,domContentLoadedMs:nav.domContentLoadedEventEnd,transferBytes:nav.transferSize+resources.reduce((a,e)=>a+e.transferSize,0),jsTransferBytes:resources.filter(e=>/\.m?js(?:\?|$)/.test(e.name)).reduce((a,e)=>a+e.transferSize,0),apiTransferBytes:resources.filter(e=>e.name.includes('/api/')).reduce((a,e)=>a+e.transferSize,0),jsHeapBytes:performance.memory?.usedJSHeapSize??null};});
 assert.deepEqual(errors,[]);const interactions=[];
 for(let j=0;j<3;j++){await page.getByTestId('search').fill('');await expectIDs(page,seed.slice(0,24).map(p=>p.id));const start=performance.now();await page.getByTestId('search').fill('Amber');await expectIDs(page,seed.filter(p=>p.name.includes('Amber')).slice(0,24).map(p=>p.id));interactions.push(round(performance.now()-start));}
 return {...timing,readyMs:round(readyMs),searchMs:interactions,searchMedianMs:median(interactions)};
 }finally{await ctx.close();await app.close();}
}
results.backend.load=await loadTest();await save();
let browser;
try{browser=await chromium.launch({executablePath:await chromiumPkg.executablePath(),headless:true,args:chromiumPkg.args,timeout:20000});results.environment.chromium=browser.version();}
catch(e){results.environment.browserError=String(e);await save();}
for(const name of names){
 const dir=join(root,name),entry=results.apps[name]={status:'running'};await save();
 try{
 const pkg=JSON.parse(await readFile(join(dir,'package.json'),'utf8'));entry.packageVersions={...pkg.dependencies,...pkg.devDependencies};
 entry.source=await sourceSize(dir);
 if(!skipBuild){const started=performance.now();const build=spawnSync('npm',['run','build'],{cwd:dir,env:{...process.env,npm_config_cache:process.env.npm_config_cache||'/tmp/vd-benchmark-npm-cache'},encoding:'utf8',maxBuffer:20*1024*1024});entry.build={ms:round(performance.now()-started),status:build.status,log:(build.stdout||'')+(build.stderr||'')};if(build.status!==0)throw Error('Build failed: '+entry.build.log.slice(-1000));}
 else entry.build={status:'skipped by BENCH_SKIP_BUILD'};
 const dist=findDist(name);assert.ok(dist,'Production dist not found');entry.dist=relative(root,dist);entry.bundle=await bundleSize(dist);await save();
 if(!browser){entry.status='browser skipped';continue;}
 entry.functional={};for(const [mode,viewport] of Object.entries(results.environment.viewports)){console.log(name,mode);entry.functional[mode]=await functional(browser,name,dist,viewport);await save();}
 entry.performance={desktop:{raw:[]},'throttled-mobile':{raw:[]}};
 entry.status='functional complete';
 }catch(e){entry.status='fail';entry.error=String(e.stack||e);console.log(name,entry.error);}
 await save();
}
results.performanceRunOrder=[];
if(browser){
 for(let i=0;i<samples;i++){
  const rotated=[...names.slice(i%names.length),...names.slice(0,i%names.length)];
  for(const mode of (i%2?['throttled-mobile','desktop']:['desktop','throttled-mobile'])){
   for(const name of rotated){const entry=results.apps[name];if(!entry.performance)continue;
    const raw=entry.performance[mode].raw;results.performanceRunOrder.push({name,mode,sample:i+1});
    console.log(name,mode,'sample',i+1);
    try{raw.push({status:'pass',...await measure(browser,join(root,entry.dist),mode)});}catch(e){raw.push({status:'fail',error:String(e)});console.log(name,mode,'measurement failed',String(e));}
    const medians={};for(const key of ['fcpMs','lcpMs','cls','readyMs','domContentLoadedMs','transferBytes','jsTransferBytes','apiTransferBytes','jsHeapBytes','searchMedianMs'])medians[key]=median(raw.map(r=>r[key]));
    entry.performance[mode]={raw,medians,successfulSamples:raw.filter(r=>r.status==='pass').length};await save();
   }
  }
 }
 for(const a of Object.values(results.apps))if(a.status==='functional complete')a.status='complete';
}
if(browser)await browser.close();
results.functionalTotals=Object.fromEntries(['pass','fail','skip'].map(s=>[s,Object.values(results.apps).flatMap(a=>Object.values(a.functional||{})).flatMap(f=>f.cases).filter(c=>c.status===s).length]));
await save();console.log('TOTAL',results.functionalTotals, 'raw',out);
