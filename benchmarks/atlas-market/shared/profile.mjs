import { chromium } from 'playwright';
import binary from '@sparticuz/chromium';
import { createAtlasServer } from './server.mjs';
import {writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),root=dirname(here);
const variants={
  velodom:join(root,'velodom/dist'),
  'velodom-single':join(root,'velodom/dist-profile-single'),
  'velodom-preload':join(root,'velodom-preload/dist'),
  'velodom-early':join(root,'velodom-early/dist'),
  'velodom-stable':join(root,'velodom-stable/dist'),
  'velodom-stable-single':join(root,'velodom-stable/dist-profile-single'),
  vue:join(root,'vue/dist'),
  svelte:join(root,'svelte/dist')
};
const selected=process.argv.slice(2); if(!selected.length)selected.push('velodom','velodom-single','vue','svelte'); for(const key of Object.keys(variants)) if(!selected.includes(key))delete variants[key];
const output=process.env.PROFILE_OUTPUT||join(here,'profile-results.json');
const n=Number(process.env.PROFILE_SAMPLES||3);
const results={startedAt:new Date().toISOString(),method:'Cold mobile: same local uncompressed API/static server, CPU 4x, 150ms latency, 200000 B/s download, 93750 B/s upload, viewport 390x844. Rotated order; baseline/single use identical source, preload uses identical app with candidate runtime, early/stable deliberately change app loading behavior. Browser MutationObserver and CDP network tracing; wrapper timestamps fetch and JSON completion. Lookup requires all exact 24 product cards.',samples:n,variants:{},order:[]};
const b=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args,headless:true});
try{
for(let i=0;i<n;i++) {
 const names=Object.keys(variants);const order=names.slice(i%names.length).concat(names.slice(0,i%names.length));
 for(const name of order){
  const app=createAtlasServer({dist:variants[name]});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+app.server.address().port;
  const ctx=await b.newContext({viewport:{width:390,height:844}}),p=await ctx.newPage(),cdp=await ctx.newCDPSession(p);
  let first=null,network=new Map(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular3g'});
  cdp.on('Network.requestWillBeSent',e=>{if(!e.request.url.startsWith(origin))return;first??=e.timestamp;network.set(e.requestId,{path:new URL(e.request.url).pathname,type:e.type,startedMs:(e.timestamp-first)*1000,initiator:e.initiator.type,scriptInitiator:e.initiator.stack?.callFrames?.slice(0,3).map(f=>({functionName:f.functionName,url:f.url.replace(origin,'')}))??[]})});
  cdp.on('Network.responseReceived',e=>{const r=network.get(e.requestId);if(r){r.headersMs=(e.timestamp-first)*1000;r.status=e.response.status;r.contentLength=Number(e.response.headers['Content-Length']??e.response.headers['content-length']??0)}});
  cdp.on('Network.loadingFinished',e=>{const r=network.get(e.requestId);if(r){r.endedMs=(e.timestamp-first)*1000;r.encodedDataLength=e.encodedDataLength}});
  await p.addInitScript(()=>{
   window.__profile={fetches:[],json:[],text:[],shifts:[],ready:null,firstShell:null};
   const t=()=>performance.now(),f=window.fetch;
   window.fetch=function(input,...args){const url=typeof input==='string'?input:input.url;const x={url:new URL(url,location.href).pathname,call:t()};window.__profile.fetches.push(x);return f.call(this,input,...args).then(r=>{x.headers=t();return r;})};
   const j=Response.prototype.json;Response.prototype.json=function(...args){const x={url:new URL(this.url,location.href).pathname,start:t()};window.__profile.json.push(x);return j.apply(this,args).then(data=>{x.end=t();return data;});};
   const txt=Response.prototype.text;Response.prototype.text=function(...args){const x={url:new URL(this.url,location.href).pathname,start:t()};window.__profile.text.push(x);return txt.apply(this,args).then(data=>{x.end=t();return data;});};
   const observer=new MutationObserver(()=>{const a=window.__profile;const shell=document.querySelector('[data-testid=catalog]');if(shell&&a.firstShell===null)a.firstShell=t();if(a.ready===null){const cards=[...document.querySelectorAll('[data-testid=product-card]')];if(cards.length===24&&cards.every((c,i)=>Number(c.dataset.id)===i+1&&c.querySelector('[data-testid=product-name]')?.textContent.trim())){a.ready=t();observer.disconnect()}}});observer.observe(document,{childList:true,subtree:true,attributes:true,characterData:true});
   try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__profile.shifts.push({time:e.startTime,value:e.value,sources:e.sources?.map(s=>({node:s.node?.nodeName,tid:s.node?.getAttribute?.('data-testid'),cls:String(s.node?.className??'').slice(0,100),previous:{x:s.previousRect.x,y:s.previousRect.y,w:s.previousRect.width,h:s.previousRect.height},current:{x:s.currentRect.x,y:s.currentRect.y,w:s.currentRect.width,h:s.currentRect.height}}))??[]})}).observe({type:'layout-shift',buffered:true})}catch{}
  });
  let row;
  try{await p.goto(origin,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__profile.ready!==null,{},{timeout:20000});await p.waitForTimeout(650);
   const data=await p.evaluate(()=>window.__profile);const api=data.fetches.find(f=>f.url==='/api/products'),json=data.json.find(f=>f.url==='/api/products');const body=data.text.find(f=>f.url==='/api/products')??json;const apiNet=[...network.values()].find(x=>x.path==='/api/products');
   row={status:errors.length?'fail':'pass',iteration:i,readyMs:data.ready,firstShellMs:data.firstShell,apiCallMs:api?.call??null,apiHeadersMs:api?.headers??null,apiJsonEndMs:json?.end??null,apiBodyReadEndMs:body?.end??null,afterBodyReadReadyMs:body?.end==null?null:data.ready-body.end,apiNetworkEndMs:apiNet?.endedMs??null,afterJsonReadyMs:json?.end==null?null:data.ready-json.end,scriptCount:[...network.values()].filter(x=>x.path.endsWith('.js')).length,layoutShift:data.shifts.reduce((s,v)=>s+v.value,0),layoutSources:data.shifts,network:[...network.values()],errors};
  }catch(e){row={status:'fail',iteration:i,error:String(e),errors,network:[...network.values()]}}
  finally{await ctx.close();await app.close()}
  (results.variants[name]??={raw:[]}).raw.push(row);results.order.push([i,name]);
  console.log(name,i,row.status,JSON.stringify({ready:row.readyMs,apiCall:row.apiCallMs,apiJsonEnd:row.apiJsonEndMs,afterJsonReady:row.afterJsonReadyMs,scripts:row.scriptCount,shift:row.layoutShift}));
  await writeFile(output,JSON.stringify(results,null,2));
 }
}
const med=a=>{const v=a.filter(Number.isFinite).sort((a,b)=>a-b);return v.length?v[Math.floor(v.length/2)]:null};
for(const [name,v] of Object.entries(results.variants)){v.medians={};for(const key of ['readyMs','firstShellMs','apiCallMs','apiHeadersMs','apiJsonEndMs','apiNetworkEndMs','apiBodyReadEndMs','afterBodyReadReadyMs','afterJsonReadyMs','scriptCount','layoutShift'])v.medians[key]=med(v.raw.filter(r=>r.status==='pass').map(r=>r[key]));}
results.completedAt=new Date().toISOString();console.table(Object.fromEntries(Object.entries(results.variants).map(([k,v])=>[k,v.medians])));
}finally{await b.close();await writeFile(output,JSON.stringify(results,null,2))}
