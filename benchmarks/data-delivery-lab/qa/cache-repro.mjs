import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequestCache, requestJson, createApp } from 'velodom';
import { Window } from '../../../node_modules/happy-dom/lib/index.js';
import {chromium} from '../../atlas-market/shared/node_modules/playwright/index.mjs';
import chromiumBin from '../../atlas-market/shared/node_modules/@sparticuz/chromium/build/index.js';
const events=[], results={};
let version=1, failure=false, delay=0;
const payload=()=>({title:'Public catalog '+version, items:Array.from({length:24},(_,i)=>({id:i+1,name:'Public item '+(i+1),description:'Editorial catalog description '.repeat(4)}))});
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://test').pathname;
 const event={path,method:req.method,ifNoneMatch:req.headers['if-none-match']??null,requestCacheControl:req.headers['cache-control']??null,status:null,bodyBytes:0,aborted:false};
 events.push(event);
 res.on('close',()=>{if(!res.writableFinished)event.aborted=true;});
 const send=(status,body='',headers={})=>{
 if(res.destroyed)return;
 event.status=status;event.bodyBytes=Buffer.byteLength(body);
 res.writeHead(status,headers);res.end(body);
 };
 if(path==='/')return send(200,'<!doctype html><div>Cache test</div>',{'content-type':'text/html'});
 if(path==='/request-json.js')return send(200,'export {requestJson} from "/lib/requests/http-client.js";',{'content-type':'text/javascript'});
 if(path.startsWith('/lib/')){void readFile(resolve('node_modules/velodom', '.'+path),'utf8').then(body=>send(200,body,{'content-type':'text/javascript'}),()=>send(404));return;}
 if(path==='/admin/mutate' && req.method==='POST'){
  if(failure)return send(500,'{"message":"write rejected"}',{'content-type':'application/json','cache-control':'no-store'});
  version++;return send(200,JSON.stringify({version}),{'content-type':'application/json','cache-control':'no-store'});
 }
 const cacheControl=path==='/validated'?'public, max-age=0, must-revalidate':path==='/no-store'?'no-store':path==='/private'?'private, max-age=60':path==='/no-cache'?'no-cache':'public, max-age=60';
 const body=JSON.stringify(payload()),etag='"'+createHash('sha256').update(body).digest('hex')+'"';
 const headers={'content-type':'application/json','cache-control':cacheControl,etag};
 const complete=()=>{
  if(failure)return send(503,'{"message":"temporarily unavailable"}',{'content-type':'application/json','cache-control':'no-store'});
  if(path==='/validated' && req.headers['if-none-match']===etag)return send(304,'',headers);
  return send(200,body,headers);
 };
 if(delay)setTimeout(complete,delay);else complete();
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const url=path=>origin+path;
const anonymous={credentials:'omit'};
const collect=(name,start,filter=e=>true)=>{
 const calls=events.slice(start).filter(filter);
 results[name]={requests:calls.length,bodyBytes:calls.reduce((a,b)=>a+b.bodyBytes,0),events:calls};
 return calls;
};
const count=(start,path)=>events.slice(start).filter(e=>e.path===path).length;
const cache=createRequestCache({ttlMs:1000,maxEntries:16});
const read=(path='/catalog',opts={})=>cache.requestJson(url(path),{...anonymous,...opts});
const mutate=()=>requestJson(url('/admin/mutate'),{...anonymous,method:'POST',body:{}});
const originalNow=Date.now;
let offset=0;Date.now=()=>originalNow()+offset;
const publicEvents=e=>['/catalog','/validated','/no-store','/private','/no-cache','/admin/mutate'].includes(e.path);
let browser,window,app;
try {
 let start=events.length;
 const baseline=await Promise.all(Array.from({length:5},()=>requestJson(url('/catalog'),anonymous)));
 assert(baseline.every(v=>v.title==='Public catalog 1')); assert.equal(count(start,'/catalog'),5);
 collect('uncachedFiveReads',start,publicEvents);
 start=events.length;
 for(let i=0;i<4;i++)assert.equal((await requestJson(url('/catalog'),anonymous)).title,'Public catalog 1');
 assert.equal(count(start,'/catalog'),4);collect('uncachedFourAdditionalReads',start,publicEvents);
 start=events.length;delay=45;
 const parallel=await Promise.all(Array.from({length:5},()=>read()));delay=0;
 assert(parallel.every(v=>v.title==='Public catalog 1'));assert.equal(count(start,'/catalog'),1);
 for(let i=0;i<4;i++)assert.deepEqual(await read(),parallel[0]);
 assert.equal(count(start,'/catalog'),1);assert.equal(cache.size,1);
 collect('cachedFiveConcurrentFourWarm',start,publicEvents);
 start=events.length;
 await mutate();cache.clear('GET '+url('/catalog'));
 assert.equal((await read()).title,'Public catalog 2');assert.equal(count(start,'/catalog'),1);
 collect('confirmedMutationClearRefetch',start,publicEvents);
 start=events.length;failure=true;
 await assert.rejects(mutate(),{status:500});failure=false;
 assert.equal((await read()).title,'Public catalog 2');assert.equal(count(start,'/catalog'),0);
 collect('failedMutationNoClear',start,publicEvents);
 start=events.length;offset+=2000;
 assert.equal((await read()).title,'Public catalog 2');assert.equal(count(start,'/catalog'),1);
 collect('memoryExpiryFullResponse',start,publicEvents);
 start=events.length;cache.clear();failure=true;
 await assert.rejects(read(),{status:503});assert.equal(cache.size,0);failure=false;
 assert.equal((await read()).title,'Public catalog 2');assert.equal(count(start,'/catalog'),2);
 collect('errorAndRetry',start,publicEvents);
 start=events.length;cache.clear();delay=60;
 const first=new AbortController();const abandoned=read('/catalog',{signal:first.signal});const shared=read();
 const rejected=assert.rejects(abandoned,{name:'AbortError'});setTimeout(()=>first.abort(),10);
 await rejected;assert.equal((await shared).title,'Public catalog 2');delay=0;
 assert.equal(count(start,'/catalog'),1);collect('oneSubscriberAbort',start,publicEvents);
 start=events.length;cache.clear();delay=80;
 const all=new AbortController(), outstanding=read('/catalog',{signal:all.signal});const canceled=assert.rejects(outstanding,{name:'AbortError'});
 while(count(start,'/catalog')===0)await new Promise(r=>setTimeout(r,2));
 all.abort();await canceled;await new Promise(r=>setTimeout(r,100));assert.equal(cache.size,0);delay=0;
 assert.equal((await read()).title,'Public catalog 2');assert.equal(count(start,'/catalog'),2);
 const abortCalls=collect('lastSubscriberAbortAndRetry',start,publicEvents);assert(abortCalls[0].aborted);
 start=events.length;cache.clear();
 for(const p of ['/no-store','/no-cache','/private']){await read(p);await read(p);assert.equal(count(start,p),2);}
 assert.equal(cache.size,0);await read();await read('/catalog',{cache:'no-store'});await read();assert.equal(count(start,'/catalog'),3);
 await cache.requestJson(url('/catalog'),{credentials:'include'});await cache.requestJson(url('/catalog'),{credentials:'include'});assert.equal(count(start,'/catalog'),5);
 await cache.requestJson(url('/catalog'),{headers:{authorization:'Bearer test-fixture'}});await cache.requestJson(url('/catalog'),{headers:{authorization:'Bearer test-fixture'}});assert.equal(count(start,'/catalog'),7);
 collect('retentionAndCredentialSafety',start,publicEvents);
 // Explicit If-None-Match in Node yields a raw 304. Public helper rejects it.
 start=events.length;
 const tag='"'+createHash('sha256').update(JSON.stringify(payload())).digest('hex')+'"';
 await assert.rejects(requestJson(url('/validated'),{...anonymous,headers:{'If-None-Match':tag}}),{status:304});
 collect('raw304UnsupportedByJsonHelper',start,publicEvents);
 // Real page cache: public API only, separate from request-memory cache.
 window=new Window({url:origin+'/'});
 for(const name of ['window','document','navigator','location','history','Node','Element','HTMLElement','HTMLInputElement','HTMLFormElement','Event','MouseEvent','KeyboardEvent','CustomEvent','MutationObserver','FormData','getComputedStyle'])
  Object.defineProperty(globalThis,name,{configurable:true,writable:true,value:name==='window'?window:name==='getComputedStyle'?window.getComputedStyle.bind(window):window[name]});
 document.body.innerHTML='<div id="app"></div>';
 const adapter={pages:{html:{home:async()=>'<h1 data-vd-text="data.title"></h1><input data-vd-model="draft">',other:async()=>'<h1>Other</h1>'},modules:{home:async()=>({state:{draft:''}})},data:{home:async()=>({cache:{maxAgeMs:1000},load:({signal})=>requestJson(url('/catalog'),{...anonymous,signal})})}}};
 start=events.length;app=createApp({adapter});await app.mount();
 assert.equal(document.querySelector('h1').textContent,'Public catalog 2');
 await app.navigate('/other');await app.navigate('/');assert.equal(count(start,'/catalog'),1);
 collect('pageCacheWarmNavigation',start,publicEvents);
 start=events.length;offset+=2000;
 await app.navigate('/other');await app.navigate('/');assert.equal(count(start,'/catalog'),1);
 collect('pageCacheExpiry',start,publicEvents);
 start=events.length;
 const heading=document.querySelector('h1'),draft=document.querySelector('input');draft.value='Keep draft';draft.dispatchEvent(new Event('input',{bubbles:true}));
 await mutate();app.invalidatePageData('home');
 assert.equal(count(start,'/catalog'),0);assert.equal(heading.textContent,'Public catalog 2');
 delay=45;await Promise.all([app.refetchPageData(),app.refetchPageData()]);delay=0;
 assert.equal(count(start,'/catalog'),1);assert.equal(heading.textContent,'Public catalog 3');assert.equal(document.querySelector('h1'),heading);assert.equal(document.querySelector('input'),draft);assert.equal(draft.value,'Keep draft');
 collect('pageInvalidateRefetchCoalescesDraftPreserved',start,publicEvents);
 start=events.length;failure=true;
 await assert.rejects(app.refetchPageData(),{status:503});failure=false;assert.equal(heading.textContent,'Public catalog 3');assert.equal(draft.value,'Keep draft');
 await app.refetchPageData();assert.equal(count(start,'/catalog'),2);
 collect('pageRefreshErrorAndRetry',start,publicEvents);
 start=events.length;delay=80;
 const pending=app.refetchPageData(),pendingRejected=assert.rejects(pending,{name:'AbortError'});
 while(count(start,'/catalog')===0)await new Promise(r=>setTimeout(r,2));
 await app.navigate('/other');await pendingRejected;await new Promise(r=>setTimeout(r,100));delay=0;
 assert.equal(document.querySelector('h1').textContent,'Other');
 collect('pageDepartureAbort',start,publicEvents);
 await app.destroy();app=null;window.close();window=null;Date.now=originalNow;
 // Browser owns HTTP revalidation; no custom validator store or raw 304 parse.
 browser=await chromium.launch({executablePath:await chromiumBin.executablePath(),args:chromiumBin.args,headless:true});
 const page=await browser.newPage();
 await page.goto(origin);
 const browserRead=()=>page.evaluate(async()=>{
  const {requestJson}=await import('/request-json.js');
  return requestJson('/validated',{credentials:'omit',cache:'no-cache'});
 });
 start=events.length;
 assert.equal((await browserRead()).title,'Public catalog 3');
 assert.equal((await browserRead()).title,'Public catalog 3');
 let calls=collect('browserHTTPUnchangedRevalidation',start,publicEvents);
 assert.deepEqual(calls.map(e=>e.status),[200,304]);assert.equal(calls[1].bodyBytes,0);assert(calls[1].ifNoneMatch);
 start=events.length;await mutate();assert.equal((await browserRead()).title,'Public catalog 4');
 calls=collect('browserHTTPChangedRevalidation',start,publicEvents);
 assert.equal(calls.at(-1).status,200);assert(calls.at(-1).ifNoneMatch);assert(calls.at(-1).bodyBytes>0);
 start=events.length;failure=true;
 await assert.rejects(browserRead(),/temporarily unavailable/);failure=false;assert.equal((await browserRead()).title,'Public catalog 4');
 collect('browserHTTPErrorAndRetry',start,publicEvents);
 console.log('PASS: '+Object.keys(results).length+' measured scenarios');
} finally {
 Date.now=originalNow;await app?.destroy();window?.close();await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));
 await writeFile('cache-repro-results.json',JSON.stringify({runtime:process.version,bodyBytesDefinition:'HTTP response body bytes only, uncompressed; excludes headers and connection overhead; aborted request may send zero bytes',scenarios:results},null,2)+'\n');
}
