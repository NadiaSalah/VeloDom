import assert from 'node:assert/strict';
import test from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import {createScopedSync,readInvalidationStream} from '../shared/scoped-sync.mjs';
const enc=new TextEncoder(),scope='catalog-home';
const event=(revision=2,s=scope,kind='invalidate')=>`id: ${revision}\nevent: ${kind}\ndata: ${JSON.stringify({scope:s,revision})}\n\n`;
const streamOf=(parts)=>new ReadableStream({start(c){for(const value of parts)c.enqueue(typeof value==='string'?enc.encode(value):value);c.close();}});
const row=(id,extra={})=>({id,name:'Test '+id,category:'Home',price:100,stock:8,rating:4,...extra});
const snapshot=(revision=1,extra={})=>({scope,revision,data:{items:Array.from({length:24},(_,i)=>row(i+1)),total:200},...extra});
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
const sse=(body,status=200)=>new Response(body,{status,headers:{'Content-Type':'text/event-stream'}});
const delta=(extra={})=>({kind:'delta',scope,baseRevision:1,revision:2,upserts:[row(1,{stock:7})],removed:[],total:200,...extra});
async function until(fn,reason='condition',timeout=1000){const deadline=Date.now()+timeout;while(!fn()){if(Date.now()>=deadline)throw Error('Timed out: '+reason);await delay(2);}}
function openStream(signal,frames=[]){
 let control;const body=new ReadableStream({start(controller){control=controller;for(const data of frames)controller.enqueue(enc.encode(data));}});
 signal?.addEventListener('abort',()=>{try{control.close();}catch{}},{once:true});
 return {body,write(value){control.enqueue(enc.encode(value));},close(){try{control.close();}catch{}}};
}
function setup(t,fetchImpl,extra={}){
 const commits=[],statuses=[],calls=[];
 const sync=createScopedSync({scope,mode:'delta',batchMs:0,retryMs:5,clearOnPause:true,
  fetchImpl:async(path,opts)=>{calls.push({path:String(path),opts});return fetchImpl(String(path),opts);},
  onCommit:c=>commits.push(c),onStatus:s=>statuses.push(s),...extra});
 t.after(()=>sync.stop());sync.start();return {sync,commits,statuses,calls};
}
const kind=(path)=>new URL(path,'https://same-origin.invalid').pathname.split('/').at(-1);
test('strict SSE parser accepts split UTF-8/CRLF and only data envelopes',async()=>{
 const bytes=enc.encode(': 心\r\n\r\n'+event(2).replaceAll('\n','\r\n')+event(3));
 const seen=[];await readInvalidationStream(streamOf(Array.from(bytes,b=>new Uint8Array([b]))),scope,new AbortController().signal,e=>seen.push(e));
 assert.deepEqual(seen,[{kind:'invalidate',revision:2},{kind:'invalidate',revision:3}]);
});
test('SSE parser rejects malicious frames and bounded buffer violations',async t=>{
 const malformed=[
  ['wrong scope',event(2,'catalog-office')],['unknown event',event(2,scope,'script')],
  ['bad JSON','id: 2\nevent: invalidate\ndata: {no\n\n'],
  ['id mismatch',event(2).replace('id: 2','id: 3')],
  ['unsafe revision',event(2).replaceAll('2','9007199254740992')],
  ['prototype key',`id: 2\nevent: invalidate\ndata: {"scope":"${scope}","revision":2,"__proto__":{"polluted":true}}\n\n`],
  ['arbitrary URL',`id: 2\nevent: invalidate\ndata: {"scope":"${scope}","revision":2,"url":"https://evil.invalid"}\n\n`],
  ['duplicate field',event(2).replace('id: 2','id: 2\nid: 2')],
  ['retry override',event(2).replace('id: 2','retry: 0\nid: 2')],
  ['oversized event','id: 2\nevent: invalidate\ndata: '+ 'x'.repeat(9000)+'\n\n'],
  ['oversized fragmented',Array.from({length:20},()=> 'x'.repeat(512))],
  ['invalid UTF8',new Uint8Array([0xC3,0x28])],['truncated',event(2).slice(0,-2)]
 ];
 for(const [name,body] of malformed)await t.test(name,async()=>{
  const seen=[];await assert.rejects(readInvalidationStream(streamOf(Array.isArray(body)?body:[body]),scope,new AbortController().signal,e=>seen.push(e)));
  assert.deepEqual(seen,[]);assert.equal({}.polluted,undefined);
 });
});
test('abort callback prevents later events from same chunk',async()=>{
 const ctrl=new AbortController(),seen=[];
 await assert.rejects(readInvalidationStream(streamOf([event(2)+event(3)]),scope,ctrl.signal,e=>{seen.push(e);ctrl.abort();}),{name:'AbortError'});
 assert.deepEqual(seen,[{kind:'invalidate',revision:2}]);
});
test('24 of 200 valid records; same-origin/no-store/no redirects; private pause clears',async t=>{
 let live;
 const f=setup(t,(path,opts)=>{
  if(kind(path)==='snapshot')return json(snapshot());
  if(kind(path)==='events'){live=openStream(opts.signal,[event(1)]);return sse(live.body);}
  throw Error('unexpected request '+path);
 });
 await until(()=>f.statuses.some(s=>s.state==='fresh'),'fresh snapshot');
 assert.equal(f.commits.length,1);assert.equal(f.commits[0].items.length,24);assert.equal(f.commits[0].total,200);
 for(const {path,opts} of f.calls){
  assert.match(path,/\/api\/live\/(snapshot|events)\?/);
  assert.equal(opts.method,'GET');assert.equal(opts.credentials,'same-origin');assert.equal(opts.mode,'same-origin');
  assert.equal(opts.cache,'no-store');assert.equal(opts.redirect,'error');
 }
 assert.equal(f.calls.length,2);f.sync.pause();assert(f.statuses.some(s=>s.clear===true));live?.close();
});
test('invalid snapshots rejected atomically and terminally',async t=>{
 const malformed=[
  ['extra URL',snapshot(1,{url:'https://evil.invalid'})],['scope mismatch',snapshot(1,{scope:'catalog-office'})],
  ['unsafe revision',snapshot(Number.MAX_SAFE_INTEGER+1)],
  ['too many records',snapshot(1,{data:{items:Array.from({length:25},(_,i)=>row(i+1)),total:200}})],
  ['inconsistent count',snapshot(1,{data:{items:[row(1)],total:200}})],
  ['wrong category',snapshot(1,{data:{items:[row(1,{category:'Office'})],total:1}})],
  ['unsafe stock',snapshot(1,{data:{items:[row(1,{stock:-1})],total:1}})],
  ['unsorted',snapshot(1,{data:{items:[row(2),row(1)],total:2}})],
  ['duplicate ID',snapshot(1,{data:{items:[row(1),row(1)],total:2}})],
  ['unknown row key',snapshot(1,{data:{items:[row(1,{secret:'foreign owner'})],total:1}})],
  ['prototype field',snapshot(1,{data:{items:[JSON.parse('{"id":1,"name":"x","category":"Home","price":1,"stock":1,"rating":4,"__proto__":{"polluted":true}}')],total:1}})]
 ];
 for(const [name,value] of malformed)await t.test(name,async st=>{
  const f=setup(st,()=>json(value));await until(()=>f.statuses.some(s=>s.clear===true&&s.state==='error'),'terminal validation');
  assert.deepEqual(f.commits,[]);assert.equal(f.calls.length,1);assert.equal({}.polluted,undefined);
 });
});
test('malformed delta cannot half-apply; authorized snapshot recovery',async t=>{
 let live;
 const f=setup(t,(path,opts)=>{
  if(kind(path)==='events'){live=openStream(opts.signal,[event(1)]);return sse(live.body);}
  if(kind(path)==='delta')return json(delta({upserts:[row(1,{stock:2}),row(2,{stock:1,constructor:'malicious'})]}));
  return json(f.calls.filter(c=>kind(c.path)==='snapshot').length===1?snapshot():snapshot(2));
 });
 await until(()=>f.statuses.some(s=>s.state==='fresh'),'initial snapshot');live.write(event(2));
 await until(()=>f.commits.length===2,'recovery snapshot');
 assert.deepEqual(f.commits.map(c=>[c.type,c.revision]),[['snapshot',1],['snapshot',2]]);assert.equal(f.commits[1].items[0].stock,8);
 assert.equal(f.calls.filter(c=>kind(c.path)==='delta').length,1);
});
test('foreign-scope delta clears private view and does not recover from wrong projection',async t=>{
 let live;
 const f=setup(t,(path,opts)=>{
  if(kind(path)==='events'){live=openStream(opts.signal,[event(1)]);return sse(live.body);}
  if(kind(path)==='delta')return json(delta({scope:'catalog-office'}));
  return json(snapshot());
 });
 await until(()=>f.statuses.some(s=>s.state==='fresh'),'initial snapshot');live.write(event(2));
 await until(()=>f.statuses.some(s=>s.state==='error'&&s.clear),'private clear');
 assert.equal(f.commits.length,1);assert.equal(f.calls.filter(c=>kind(c.path)==='snapshot').length,1);
});
test('authorization failure on stream clears private rows and does not retry',async t=>{
 const f=setup(t,path=>kind(path)==='events'?json({error:'denied'},401):json(snapshot()));
 await until(()=>f.statuses.some(s=>s.state==='error'&&s.clear),'terminal denial');await delay(30);
 assert.equal(f.calls.length,2);assert.equal(f.commits.length,1);
});
test('unexpected stream EOF clears private data before authorized snapshot',async t=>{
 let live;
 const f=setup(t,(path,opts)=>{
  if(kind(path)==='events'){live=openStream(opts.signal,[event(1)]);return sse(live.body);}
  if(f.calls.filter(c=>kind(c.path)==='snapshot').length===1)return json(snapshot());
  return json({error:'revoked'},401);
 });
 await until(()=>f.statuses.some(s=>s.state==='fresh'),'initial snapshot');live.close();
 await until(()=>f.statuses.some(s=>s.clear===true),'private data clear');
 await until(()=>f.calls.filter(c=>kind(c.path)==='snapshot').length===2,'authorized resnapshot');
 assert.equal(f.commits.length,1);
 assert.equal(f.calls.filter(c=>kind(c.path)==='events').length,1);
});
test('old owner/ignored abort cannot publish delayed snapshot',async t=>{
 let release;const f=setup(t,()=>new Promise(resolve=>{release=resolve;}));
 await until(()=>Boolean(release),'snapshot pending');f.sync.stop();release(json(snapshot()));await delay(30);
 assert.deepEqual(f.commits,[]);assert.equal(f.calls.length,1);
});
test('non-200 success, wrong MIME, redirected and invalid UTF8 snapshots terminal',async t=>{
 for(const [label,make] of [
  ['206 partial content',()=>json(snapshot(),206)],['201 created',()=>json(snapshot(),201)],
  ['wrong MIME',()=>new Response(JSON.stringify(snapshot()),{headers:{'content-type':'text/html'}})],
  ['redirected',()=>{const res=json(snapshot());Object.defineProperty(res,'redirected',{value:true});return res;}],
  ['invalid UTF8',()=>new Response(new Uint8Array([0xC3,0x28]),{headers:{'content-type':'application/json'}})]
 ])await t.test(label,async st=>{
  const f=setup(st,()=>make());await until(()=>f.statuses.some(s=>s.state==='error'&&s.clear),'terminal protocol failure');
  assert.deepEqual(f.commits,[]);assert.equal(f.calls.length,1);
 });
});
test('browser URL resolution ignores external document base, validates response destination',async t=>{
 const oldLocation=globalThis.location,oldDocument=globalThis.document;
 globalThis.location={origin:'https://app.example.test'};
 globalThis.document={baseURI:'https://evil.example.test/outside/'};
 try{
  const f=setup(t,()=>{
   const response=json(snapshot());Object.defineProperty(response,'url',{value:'https://evil.example.test/api/live/snapshot?scope=catalog-home'});return response;
  });
  await until(()=>f.statuses.some(s=>s.state==='error'&&s.clear),'wrong destination rejected');
  assert.equal(f.calls.length,1);assert.equal(f.calls[0].path,'https://app.example.test/api/live/snapshot?scope=catalog-home');
  assert.deepEqual(f.commits,[]);
 }finally{if(oldLocation===undefined)delete globalThis.location;else globalThis.location=oldLocation;
  if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;}
});
