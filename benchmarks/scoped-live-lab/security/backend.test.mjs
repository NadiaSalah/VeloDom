import assert from 'node:assert/strict';
import test from 'node:test';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {createLiveServer} from '../server.mjs';

async function fixture(t,options={}){
 const instance=createLiveServer(options);
 instance.server.listen(0,'127.0.0.1');
 await once(instance.server,'listening');
 const origin='http://127.0.0.1:'+instance.server.address().port;
 t.after(()=>instance.close());
 const get=(path,token='alice',extra={})=>fetch(origin+path,{
  ...extra,headers:{...(token?{Cookie:'live_session='+token}:{}),...extra.headers}
 });
 return {instance,origin,get};
}
const snapshot=scope=>'/api/live/snapshot?scope='+scope;
const delta=(scope,after)=>'/api/live/delta?scope='+scope+'&after='+after;
const events=(scope,after=1)=>'/api/live/events?scope='+scope+'&after='+after;
async function status(response,expected){
 const res=await response;assert.equal(res.status,expected);
 assert.match(res.headers.get('cache-control')||'',/\bno-store\b/);
 assert.equal(res.headers.has('access-control-allow-origin'),false);
 if(expected!==200){const text=await res.text();assert.doesNotMatch(text,/B-private|Alice|Bob|tenant|revision/i);}
 return res;
}
async function stream(t,{get},scope,token,after=1){
 const abort=new AbortController();
 const res=await status(get(events(scope,after),token,{signal:abort.signal}),200);
 assert.match(res.headers.get('content-type'),/^text\/event-stream\b/i);
 assert.equal(res.headers.get('x-content-type-options'),'nosniff');
 assert.equal(res.headers.get('cross-origin-resource-policy'),'same-origin');
 const reader=res.body.getReader();const decoder=new TextDecoder();let buffer='';
 const close=()=>abort.abort();
 t.after(close);
 async function next(){
  while(true){
   const i=buffer.indexOf('\n\n');
   if(i>=0){
    const frame=buffer.slice(0,i);buffer=buffer.slice(i+2);
    if(frame.startsWith(':'))continue;
    assert(!frame.includes('B-private'));
    const lines=Object.fromEntries(frame.split('\n').map(line=>[line.slice(0,line.indexOf(':')),line.slice(line.indexOf(':')+1).trim()]));
    assert.deepEqual(Object.keys(lines).sort(),['data','event','id']);
    const data=JSON.parse(lines.data);assert.deepEqual(Object.keys(data).sort(),['revision','scope']);
    assert.equal(data.scope,scope);assert.equal(String(data.revision),lines.id);
    return {kind:lines.event,...data};
   }
   const result=await reader.read();if(result.done)return null;
   buffer+=decoder.decode(result.value,{stream:true});
  }
 }
 return {next,close};
}
async function until(predicate,ms=1000){
 const deadline=Date.now()+ms;while(!predicate()){if(Date.now()>=deadline)throw Error('timed out waiting for cleanup');await delay(10);}
}

test('cookie/session, requested projection and origin are independently authorized',async t=>{
 const f=await fixture(t);
 for(const path of [snapshot('catalog-home'),delta('catalog-home',1),events('catalog-home')]){
  await status(f.get(path,null),401);
  await status(f.get(path,'unknown'),401);
  await status(f.get(path,'limited',{headers:{Cookie:'live_session=alice; live_session=limited'}}),401);
  await status(f.get(path,'alice',{headers:{Origin:'null'}}),403);
  await status(f.get(path,'alice',{headers:{Origin:f.origin+'.evil'}}),403);
  await status(f.get(path,'alice',{headers:{'Sec-Fetch-Site':'same-site'}}),403);
  await status(f.get(path,'alice',{headers:{'Sec-Fetch-Site':'cross-site'}}),403);
 }
 for(const path of [snapshot('catalog-office'),delta('detail-1',1),events('catalog')]){
  await status(f.get(path,'limited'),404);
 }
 const good=await status(f.get(snapshot('catalog-home'),'limited',{headers:{Origin:f.origin,'Sec-Fetch-Site':'same-origin'}}),200);
 const body=await good.json();assert.equal(body.scope,'catalog-home');assert(body.data.items.every(x=>x.category==='Home'));
 assert.equal(good.headers.get('vary'),'Cookie');
 assert.equal(good.headers.get('x-content-type-options'),'nosniff');
 assert.equal(f.instance.diagnostics().activeConnections,0);
});

test('reject unauthorized selectors, forged tenant, malformed cursors and public mutations',async t=>{
 const f=await fixture(t);
 for(const path of [
  snapshot('unknown'), snapshot('__proto__'), snapshot('constructor'),
  snapshot('catalog-home')+'&scope=catalog-office',
  snapshot('catalog-home')+'&tenant=B',
  snapshot('catalog-home')+'&session=bob',
  delta('catalog-home',1)+'&after=2',
  events('catalog-home')+'&url=https://evil.example'
 ])await status(f.get(path),404);
 for(const invalid of ['0','-1','1.1','1e2','NaN','%2B1','9007199254740992','']) {
  await status(f.get(delta('catalog-home',invalid)),422);
  await status(f.get(events('catalog-home',invalid)),422);
 }
 for(const method of ['POST','PUT','PATCH','DELETE','OPTIONS']){
  const res=await status(f.get(snapshot('catalog-home'),'alice',{method}),405);
  assert.equal(res.headers.has('access-control-allow-origin'),false);
 }
 await status(f.get('/api/live/mutate?scope=catalog-home','alice',{method:'POST'}),405);
 assert.equal(f.instance.diagnostics().activeConnections,0);
});

test('tenant-local revisions and invalidations never expose or trigger foreign projection activity',async t=>{
 const f=await fixture(t,{heartbeatMs:50,leaseMs:2000});
 const aliceData=await (await status(f.get(snapshot('catalog-home'),'alice'),200)).json();
 const bobData=await (await status(f.get(snapshot('catalog-home'),'bob'),200)).json();
 assert.equal(aliceData.revision,1);assert.equal(bobData.revision,1);
 assert(!JSON.stringify(aliceData).includes('B-private'));
 assert(JSON.stringify(bobData).includes('B-private'));
 for(const row of aliceData.data.items)assert(!Object.hasOwn(row,'description'));
 const a=await stream(t,f,'catalog-home','alice'),b=await stream(t,f,'catalog-home','bob'),
       office=await stream(t,f,'catalog-office','alice');
 assert.equal((await a.next()).revision,1);assert.equal((await b.next()).revision,1);assert.equal((await office.next()).revision,1);
 const before=f.instance.diagnostics().totalEvents;
 f.instance.commitMutation({tenant:'A',id:1,kind:'update',changes:{stock:7}});
 const update=await a.next();assert.deepEqual(update,{kind:'invalidate',scope:'catalog-home',revision:2});
 // Exactly one subscriber notified: neither Bob nor Alice's unrelated Office scope.
 assert.equal(f.instance.diagnostics().totalEvents,before+1);
 const bobNow=await (await f.get(snapshot('catalog-home'),'bob')).json();assert.deepEqual(bobNow,bobData);
 const bobReplay=await (await f.get(delta('catalog-home',2),'bob')).json();
 assert.equal(bobReplay.kind,'reset');assert.equal(bobReplay.revision,1);
 assert.deepEqual(bobReplay.data,bobData.data);
 const aDelta=await (await f.get(delta('catalog-home',1),'alice')).json();
 assert.equal(aDelta.kind,'delta');assert.equal(aDelta.baseRevision,1);assert.equal(aDelta.revision,2);
 assert.equal(aDelta.upserts[0].stock,7);assert(!JSON.stringify(aDelta).includes('B-private'));
 const beforeRollback=f.instance.diagnostics().totalEvents;
 assert.throws(()=>f.instance.commitMutation({tenant:'A',id:1,kind:'update',changes:{stock:8},rollback:true}));
 assert.equal(f.instance.diagnostics().totalEvents,beforeRollback);
 const aSnapshot=await (await f.get(snapshot('catalog-home'),'alice')).json();
 assert.equal(aSnapshot.revision,2);assert.equal(aSnapshot.data.items.find(r=>r.id===1).stock,7);
 a.close();b.close();office.close();
 await until(()=>f.instance.diagnostics().activeConnections===0);
});

test('revocation, connection limits, lease expiration and retained-history reset are bounded',async t=>{
 const f=await fixture(t,{heartbeatMs:20,leaseMs:200,historyLimit:1,maxConnections:2,maxPerSession:1});
 const a=await stream(t,f,'catalog-home','alice');
 assert.equal((await a.next()).revision,1);
 await status(f.get(events('catalog-office'),'alice'),429);
 const b=await stream(t,f,'catalog-home','bob');assert.equal((await b.next()).revision,1);
 await status(f.get(events('catalog-home'),'limited'),429);
 f.instance.revokeSession('alice');
 assert.equal(await a.next(),null);
 await status(f.get(snapshot('catalog-home'),'alice'),401);
 await status(f.get(events('catalog-home'),'alice'),401);
 assert.equal(f.instance.diagnostics().connections.some(x=>x.token==='alice'),false);
 f.instance.restoreSession('alice');
 const a2=await stream(t,f,'catalog-home','alice');await a2.next();
 for(let i=0;i<3;i++)f.instance.commitMutation({tenant:'A',id:1,kind:'update',changes:{stock:20+i}});
 const old=await (await status(f.get(delta('catalog-home',1),'alice'),200)).json();
 assert.equal(old.kind,'reset');assert.equal(old.data.items.find(x=>x.id===1).stock,22);
 // Lease closes all streams even if there is no further business mutation.
 await until(()=>f.instance.diagnostics().activeConnections===0,1000);
 a2.close();b.close();
});
