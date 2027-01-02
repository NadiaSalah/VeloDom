import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createScopedSync,readInvalidationStream} from '../shared/scoped-sync.mjs';
import {createLiveServer} from '../server.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(predicate,timeout=1500){
 const stop=Date.now()+timeout;
 while(!predicate()){if(Date.now()>stop)throw new Error('Timed out waiting for state');await sleep(5);}
}
const row=(id=1,stock=10)=>({id,name:'Item '+id,category:'Home',price:518,stock,rating:4.5});
const scope='catalog-home';
const snapshot=(revision,items=[row()])=>({scope,revision,data:{items,total:items.length}});
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
const enc=new TextEncoder();
const frame=(revision,kind='invalidate',key=scope)=>'id: '+revision+'\nevent: '+kind+'\ndata: '+JSON.stringify({scope:key,revision})+'\n\n';
function channel(){
 let ctl;
 const body=new ReadableStream({start(c){ctl=c;}});
 return {body,send(value){ctl.enqueue(typeof value==='string'?enc.encode(value):value);},end(){ctl.close();}};
}
function harness(t,fetchImpl,extra={}){
 const commits=[],statuses=[];
 const sync=createScopedSync({scope,fetchImpl,batchMs:1,retryMs:10,requestTimeoutMs:150,idleMs:200,
   onCommit:change=>{commits.push(change);},onStatus:status=>statuses.push(status),...extra});
 t.after(()=>sync.stop());
 return {sync,commits,statuses};
}
test('actual server: bounded projection, delta coalescing, private disconnect re-authorizes and clears',async t=>{
 const server=createLiveServer({heartbeatMs:30,leaseMs:3000});
 await new Promise(r=>server.server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.server.address().port;
 const calls=[];const h=harness(t,(path,options)=>{
  calls.push(path);assert.equal(options.cache,'no-store');assert.equal(options.mode,'same-origin');assert.equal(options.redirect,'error');
  return fetch(base+path,{...options,headers:{...options.headers,cookie:'live_session=alice'}});
 },{batchMs:15,idleMs:500});
 t.after(async()=>{h.sync.stop();await server.close();});
 h.sync.start();await wait(()=>h.statuses.at(-1)?.state==='fresh');
 assert.equal(h.commits[0].items.length,24);assert.equal(h.commits[0].total,200);
 server.commitMutation({kind:'update',id:1,changes:{stock:4}});
 server.commitMutation({kind:'update',id:1,changes:{stock:5}});
 await wait(()=>h.statuses.at(-1)?.revision===3&&h.statuses.at(-1)?.state==='fresh');
 assert.equal(h.commits.at(-1).type,'delta');assert.equal(h.commits.at(-1).upserts[0].stock,5);
 assert.equal(calls.filter(p=>p.includes('/delta?')).length,1);
 h.sync.pause();assert.equal(h.statuses.at(-1).clear,true);assert.equal(h.statuses.at(-1).revision,0);
 await wait(()=>server.diagnostics().activeConnections===0);
 h.sync.resume();await wait(()=>h.statuses.at(-1)?.state==='fresh');
 assert.equal(h.commits.at(-1).type,'snapshot');assert.equal(h.commits.at(-1).revision,3);
 server.revokeSession('alice');await wait(()=>h.statuses.at(-1)?.clearDrafts===true);
 assert.equal(h.statuses.at(-1).state,'error');assert.equal(h.statuses.at(-1).revision,0);
});
test('fragmented UTF-8/CRLF frame parser, malformed bytes and scope rejected',async()=>{
 const controller=new AbortController();const c=channel(),seen=[];
 const reading=readInvalidationStream(c.body,scope,controller.signal,e=>seen.push(e),500);
 const str=frame(1).replaceAll('\n','\r\n');c.send(str.slice(0,11));c.send(str.slice(11)+': keepalive\r\n\r\n');c.end();
 await reading;assert.deepEqual(seen,[{kind:'invalidate',revision:1}]);
 const invalid=channel();const bad=readInvalidationStream(invalid.body,scope,controller.signal,()=>{});invalid.send(Uint8Array.of(0xff));invalid.end();await assert.rejects(bad,/UTF-8/);
 const other=channel();const denied=readInvalidationStream(other.body,scope,controller.signal,()=>{});other.send(frame(1,'invalidate','catalog-office'));other.end();await assert.rejects(denied,/scope/);
});
test('abort during first event does not deliver following same-chunk events',async()=>{
 const controller=new AbortController(),c=channel(),seen=[];
 const done=readInvalidationStream(c.body,scope,controller.signal,e=>{seen.push(e);controller.abort();});
 c.send(frame(1)+frame(2));c.end();await assert.rejects(done,{name:'AbortError'});assert.equal(seen.length,1);
});
test('old snapshot cannot commit after newer invalidation; delta retries same applied cursor',async t=>{
 const c=channel();let reads=0,finish;
 const h=harness(t,path=>{
  if(path.includes('/snapshot?'))return json(snapshot(1));
  if(path.includes('/events?'))return new Response(c.body,{headers:{'content-type':'text/event-stream'}});
  reads++;assert(path.includes('after=1'));
  if(reads===1)return new Promise(r=>{finish=()=>r(json({kind:'delta',scope,baseRevision:1,revision:2,upserts:[row(1,2)],removed:[],total:1}));});
  return json({kind:'delta',scope,baseRevision:1,revision:3,upserts:[row(1,3)],removed:[],total:1});
 });
 h.sync.start();await wait(()=>h.commits.length===1);c.send(frame(1));await wait(()=>h.statuses.at(-1)?.state==='fresh');
 c.send(frame(2));await wait(()=>finish);c.send(frame(3));await sleep(5);finish();
 await wait(()=>h.statuses.at(-1)?.revision===3&&h.statuses.at(-1)?.state==='fresh');
 assert.deepEqual(h.commits.map(x=>x.revision),[1,3]);assert.equal(reads,2);
});
test('bad delta never commits, falls back to validated snapshot',async t=>{
 const c=channel();let snapshots=0;
 const h=harness(t,path=>{
  if(path.includes('/snapshot?'))return json(snapshot(++snapshots===1?1:2,[row(1,snapshots)]));
  if(path.includes('/events?'))return new Response(c.body,{headers:{'content-type':'text/event-stream'}});
  return json({kind:'delta',scope,baseRevision:1,revision:2,upserts:[row(1,2),row(1,3)],removed:[],total:1});
 });
 h.sync.start();await wait(()=>h.commits.length===1);c.send(frame(1));await wait(()=>h.statuses.at(-1)?.state==='fresh');c.send(frame(2));
 await wait(()=>h.statuses.at(-1)?.revision===2&&h.statuses.at(-1)?.state==='fresh');
 assert.deepEqual(h.commits.map(x=>x.type),['snapshot','snapshot']);
});
test('hidden race false commit and ignored-abort late response cannot advance cursor',async t=>{
 let request,reads=0,accepted=0;
 const c=channel();
 const h=harness(t,path=>{
  if(path.includes('/events?'))return new Response(c.body,{headers:{'content-type':'text/event-stream'}});
  reads++;if(reads===1)return new Promise(r=>{request=()=>r(json(snapshot(99)));});
  return json(snapshot(2));
 },{onCommit:()=>{if(++accepted===1)return false;}});
 h.sync.start();await wait(()=>request);h.sync.pause();request();await sleep(10);assert.equal(accepted,0);
 h.sync.resume();await wait(()=>accepted===1);assert.equal(h.statuses.at(-1).revision,0);assert.equal(h.statuses.at(-1).clear,true);
 h.sync.resume();await wait(()=>accepted===2);c.send(frame(2));await wait(()=>h.statuses.at(-1)?.state==='fresh');
 assert.equal(h.statuses.at(-1).revision,2);
});
test('malformed snapshot and invalid scope terminate without displaying rows',async t=>{
 const h=harness(t,()=>json({scope,revision:1,data:{items:[row(),row()],total:2}}));
 h.sync.start();await wait(()=>h.statuses.at(-1)?.clearDrafts===true);assert.equal(h.commits.length,0);
 assert.equal(h.statuses.at(-1).revision,0);
});
test('network retry bounded and no hidden requests, manual refresh resumes',async t=>{
 let calls=0;
 const h=harness(t,()=>{calls++;throw new TypeError('network or redirect');},{retryMs:1});
 h.sync.start();await wait(()=>calls===6);await sleep(80);assert.equal(calls,6);
 h.sync.pause();await sleep(20);assert.equal(calls,6);
 h.sync.resume();await wait(()=>calls>6);
});
test('handshake then immediate EOF retries are bounded, new private epoch allowed',async t=>{
 let streams=0,snapshots=0;
 const h=harness(t,path=>{
  if(path.includes('/snapshot?'))return json(snapshot(++snapshots===1?10:1));
  streams++;
  return new Response(enc.encode(frame(streams===1?10:1)),{headers:{'content-type':'text/event-stream'}});
 },{retryMs:1});
 h.sync.start();await wait(()=>streams===6);await sleep(80);
 assert.equal(streams,6);assert.equal(snapshots,6);
 assert.equal(h.statuses.at(-1).revision,0);assert.equal(h.statuses.at(-1).clear,true);
 assert(h.commits.some(c=>c.revision===1));
});
test('oversize individual frame rejected and no unbounded retained buffer',async()=>{
 const c=channel(),controller=new AbortController();
 const reading=readInvalidationStream(c.body,scope,controller.signal,()=>{throw new Error('unexpected');});
 c.send('x'.repeat(20000));c.end();await assert.rejects(reading,/Oversized/);
});
test('adaptive only opts into server delivery and bounded local decisions; fixed controls unchanged',async t=>{
 const server=createLiveServer({heartbeatMs:30,leaseMs:3000});
 await new Promise(r=>server.server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.server.address().port;
 const calls=[],decisions=[];
 const fetchImpl=(path,options)=>{
  calls.push(path);
  return fetch(base+path,{...options,headers:{...options.headers,cookie:'live_session=alice'}});
 };
 const a=harness(t,fetchImpl,{mode:'adaptive',onDecision:d=>decisions.push(d),adaptiveGetHints:()=>({saveData:true}),batchMs:25,idleMs:500});
 t.after(async()=>{a.sync.stop();await server.close();});
 a.sync.start();await wait(()=>a.statuses.at(-1)?.state==='fresh');
 assert.equal(decisions.length,0);
 assert(calls.every(p=>!p.includes('delivery=')));
 server.commitMutation({kind:'update',id:1,changes:{stock:4}});
 await wait(()=>a.statuses.at(-1)?.revision===2&&a.statuses.at(-1)?.state==='fresh');
 assert.equal(a.commits.at(-1).upserts[0].stock,4);
 assert(calls.some(p=>p.includes('/delta?')&&p.includes('delivery=adaptive')));
 assert(decisions.length>0&&decisions.every(d=>d.urgent&&d.delayMs<=25));
 const before=decisions.length;
 a.sync.pause();await wait(()=>server.diagnostics().activeConnections===0);
 a.sync.resume();await wait(()=>a.statuses.at(-1)?.state==='fresh');
 assert.equal(decisions.length,before);
 a.sync.stop();await wait(()=>server.diagnostics().activeConnections===0);
 const b=harness(t,fetchImpl,{mode:'delta',onDecision:()=>{throw Error('fixed control diagnostics must never run');},idleMs:500});
 t.after(()=>b.sync.stop());
 const start=calls.length;
 b.sync.start();await wait(()=>b.statuses.at(-1)?.state==='fresh');
 server.commitMutation({kind:'update',id:1,changes:{stock:6}});
 await wait(()=>b.statuses.at(-1)?.revision===3&&b.statuses.at(-1)?.state==='fresh');
 assert.equal(b.commits.at(-1).upserts[0].stock,6);
 assert(calls.slice(start).every(p=>!p.includes('delivery=')));
 b.sync.stop();
});
