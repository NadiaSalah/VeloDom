import assert from 'node:assert/strict';
import test from 'node:test';
import {once} from 'node:events';
import {setTimeout as wait} from 'node:timers/promises';
import {createLiveServer} from '../server.mjs';
import {createAdaptivePolicy} from '../shared/adaptive-policy.mjs';
import {createScopedSync} from '../shared/scoped-sync.mjs';
const scope='catalog-home',snapshotPath='/api/live/snapshot?scope='+scope;
const deltaPath=(after,adaptive=false)=>'/api/live/delta?scope='+scope+'&after='+after+(adaptive?'&delivery=adaptive':'');
async function fixture(t,options={}){
 const server=createLiveServer(options);server.server.listen(0,'127.0.0.1');await once(server.server,'listening');
 t.after(()=>server.close());const origin='http://127.0.0.1:'+server.server.address().port;
 const get=(path,token='alice',headers={})=>fetch(origin+path,{headers:{...(token?{Cookie:'live_session='+token}:{}),...headers}});
 return {server,origin,get};
}
async function read(response,expected=200){
 const res=await response;assert.equal(res.status,expected);assert.match(res.headers.get('cache-control'),/no-store/);assert.equal(res.headers.has('access-control-allow-origin'),false);return res.json();
}
const expectedReset=snap=>({kind:'reset',scope:snap.scope,revision:snap.revision,data:snap.data});
const bytes=value=>Buffer.byteLength(JSON.stringify(value),'utf8');
function assertSameProjection(before,change,after){
 assert.equal(change.scope,after.scope);assert.equal(change.revision,after.revision);
 if(change.kind==='reset')assert.deepEqual(change.data,after.data);
 else{
  assert.equal(change.baseRevision,before.revision);
  const map=new Map(before.data.items.map(v=>[v.id,v]));
  for(const id of change.removed)map.delete(id);
  for(const row of change.upserts)map.set(row.id,row);
  assert.deepEqual([...map.values()].sort((a,b)=>a.id-b.id),after.data.items);
  assert.equal(change.total,after.data.total);
 }
}
test('adaptive choice uses actual bounded UTF-8 envelope, both sparse delta and dense reset exactly match authorized snapshot',async t=>{
 const {server,get}=await fixture(t);
 const before=await read(get(snapshotPath));
 server.commitMutation({tenant:'A',kind:'update',id:1,changes:{stock:42,name:'حرير'}}); // multibyte
 const middle=await read(get(snapshotPath));const fixed=await read(get(deltaPath(before.revision)));
 const adaptive=await read(get(deltaPath(before.revision,true)));
 assert.equal(fixed.kind,'delta');assert.equal(adaptive.kind,'delta');assert(bytes(fixed)<bytes(expectedReset(middle)));
 assert.deepEqual(adaptive,fixed);assertSameProjection(before,adaptive,middle);
 for(const row of middle.data.items)server.commitMutation({tenant:'A',kind:'update',id:row.id,changes:{name:'لون '+row.id+' 🌿',stock:row.stock+1}});
 const after=await read(get(snapshotPath));const dense=await read(get(deltaPath(middle.revision)));
 const selected=await read(get(deltaPath(middle.revision,true)));
 assert.equal(dense.kind,'delta');assert(bytes(dense)>=bytes(expectedReset(after)));
 assert.deepEqual(selected,expectedReset(after));assertSameProjection(middle,selected,after);
 assert.doesNotMatch(JSON.stringify(selected),/B-private|deviceMemory|effectiveType|readMs|commitMs|hardwareConcurrency/);
});
test('adaptive selector cannot bypass auth or accept device/timing metadata',async t=>{
 const {server,get}=await fixture(t,{historyLimit:1});
 for(const url of [
  deltaPath(1,true)+'&delivery=adaptive',deltaPath(1)+'&delivery=foo',deltaPath(1)+'&delivery=',
  deltaPath(1,true)+'&deviceMemory=0.125',deltaPath(1,true)+'&effectiveType=slow-2g',
  deltaPath(1,true)+'&readMs=2000',deltaPath(1,true)+'&tenant=B',
  deltaPath(1,true)+'&scope=catalog-office',snapshotPath+'&delivery=adaptive',
  '/api/live/events?scope='+scope+'&after=1&delivery=adaptive'
 ])await read(get(url),404);
 await read(get(deltaPath(1,true),null),401);
 await read(get(deltaPath(1,true)+'&delivery=bad',null),401);
 await read(get('/api/live/delta?scope=catalog-office&after=1&delivery=adaptive','limited'),404);
 await read(get(deltaPath(1,true),'alice',{Origin:'https://evil.example'}),403);
 await read(get(deltaPath(1,true),'alice',{'Sec-Fetch-Site':'same-site'}),403);
 const bob=await read(get(snapshotPath,'bob'));
 for(let i=0;i<3;i++)server.commitMutation({tenant:'A',kind:'update',id:1,changes:{stock:50+i}});
 assert.deepEqual(await read(get(snapshotPath,'bob')),bob);
 const foreignCursor=await read(get(deltaPath(4,true),'bob'));assert.deepEqual(foreignCursor,expectedReset(bob));
 const outdated=await read(get(deltaPath(1,true),'alice'));
 assert.equal(outdated.kind,'reset');assert(!JSON.stringify(outdated).includes('B-private'));
 assert.deepEqual(outdated,expectedReset(await read(get(snapshotPath))));
 server.revokeSession('alice');await read(get(deltaPath(1,true),'alice'),401);
});
test('coarse policy remains bounded with unavailable, malformed, lying and extreme hints/samples',()=>{
 for(const getHints of [()=>undefined,()=>null,()=>{throw Error('unsupported')},()=>({saveData:{},effectiveType:'bogus',deviceMemory:NaN}),()=>({saveData:true,effectiveType:'slow-2g',deviceMemory:0.25}),()=>({deviceMemory:Infinity,effectiveType:{},saveData:'true'}),()=>({get deviceMemory(){throw Error('unavailable')}})]){
  const policy=createAdaptivePolicy({getHints,baseBatchMs:25});
  const initial=policy.decision();assert.equal(initial.tier,'balanced');
  for(const sample of [null,undefined,{get readMs(){throw Error('malformed')}},{readMs:Infinity},{readMs:NaN},{readMs:-1,commitMs:-4,changes:-1},{readMs:1e99,commitMs:1e99,changes:1e99},{readMs:0,changes:1}]) {
   for(let n=0;n<12;n++)policy.observe(sample);
   const decision=policy.decision({urgent:true,changes:1e99});
   assert(decision.delayMs>=0&&decision.delayMs<=25);
   assert(['fast','balanced','constrained'].includes(decision.tier));
   assert.deepEqual(Object.keys(decision).sort(),['delayMs','reason','tier','urgent']);
   assert(Object.isFrozen(decision));
  }
  const newOwner=createAdaptivePolicy({getHints});assert.equal(newOwner.decision().tier,'balanced');
 }
});
async function until(fn,reason,timeout=2000){const deadline=Date.now()+timeout;while(!fn()){if(Date.now()>deadline)throw Error('Timeout '+reason);await wait(3);}}
test('adaptive real helper has no hint/timing wire, isolates owner and clears private state on pause/revoke',async t=>{
 const {server,origin,get}=await fixture(t,{heartbeatMs:50,leaseMs:5000});
 const requests=[],decisions=[],commits=[],statuses=[];
 const sync=createScopedSync({scope,mode:'adaptive',batchMs:25,retryMs:10,clearOnPause:true,clearOnFailure:true,
  adaptiveGetHints:()=>({saveData:true,effectiveType:'slow-2g',deviceMemory:0.25,rtt:9999,downlink:0.1,hardwareConcurrency:137,uniqueIdentifier:'private-test-marker'}),
  onDecision:decision=>decisions.push(decision),onCommit:change=>commits.push(change),onStatus:s=>statuses.push(s),
  fetchImpl(path,opts){
   const url=new URL(path,origin);
   requests.push({url,opts});
   return fetch(url,{...opts,headers:{...opts.headers,Cookie:'live_session=alice'}});
  }});
 t.after(()=>sync.stop());sync.start();
 await until(()=>statuses.some(s=>s.state==='fresh'),'initial snapshot');
 server.commitMutation({tenant:'B',kind:'update',id:1,changes:{stock:78}});
 const before=requests.length;await wait(50);assert.equal(requests.length,before);
 server.commitMutation({tenant:'A',kind:'update',id:1,changes:{stock:77}});
 await until(()=>commits.some(c=>c.revision===2),'adaptive change');
 assert(requests.some(r=>r.url.pathname.endsWith('/delta')&&r.url.searchParams.get('delivery')==='adaptive'));
 for(const {url,opts} of requests){
  assert.equal(url.origin,origin);assert.deepEqual([...url.searchParams.keys()].sort(),url.pathname.endsWith('/delta')?['after','delivery','scope']:url.pathname.endsWith('/events')?['after','scope']:['scope']);
  assert.deepEqual(Object.keys(opts.headers),['Accept']);assert.equal(opts.body,undefined);
  assert.equal(opts.mode,'same-origin');assert.equal(opts.cache,'no-store');assert.equal(opts.redirect,'error');
 }
 assert(decisions.every(d=>d.delayMs>=0&&d.delayMs<=25&&d.urgent===true));
 const count=requests.length;sync.pause();await wait(50);assert.equal(requests.length,count);assert(statuses.some(s=>s.clear===true));
 sync.resume();await until(()=>server.diagnostics().activeConnections===1,'resume authorized');
 server.revokeSession('alice');await until(()=>statuses.at(-1).clear===true&&statuses.at(-1).state==='error','revocation clear');
 await until(()=>server.diagnostics().activeConnections===0,'all private connections disposed');
 assert.equal((await get(snapshotPath,'alice')).status,401);
});
