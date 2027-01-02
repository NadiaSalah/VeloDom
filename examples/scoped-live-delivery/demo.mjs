/** Loopback-only runnable comparison. No real credentials or remote access. */
import assert from 'node:assert/strict';
import {createLiveServer} from './server.mjs';
import {createScopedSync} from './shared/scoped-sync.mjs';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function waitFor(predicate){const end=Date.now()+2500;while(!predicate()){if(Date.now()>end)throw Error('Demo did not converge');await sleep(5);}}
async function run(mode){
 const fixture=createLiveServer({heartbeatMs:40,leaseMs:5000});
 await new Promise(resolve=>fixture.server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+fixture.server.address().port;
 let view=new Map(),revision=0,status='connecting';
 const requests=[],phases={};
 const owner=createScopedSync({scope:'catalog-home',mode,
  fetchImpl:async(path,options)=>{
   const response=await fetch(base+path,{...options,headers:{...options.headers,cookie:'live_session=alice'}});
   if(path.includes('/events?'))return response;
   const bytes=(await response.clone().arrayBuffer()).byteLength;
   requests.push({path,status:response.status,bytes});
   return response;
  },
  onCommit(change){
   if(change.type==='snapshot')view=new Map(change.items.map(row=>[row.id,row]));
   else{for(const id of change.removals)view.delete(id);for(const row of change.upserts)view.set(row.id,row);}
   revision=change.revision;
  },
  onStatus(event){status=event.state;if(event.clear){view.clear();revision=0;}}
 });
 async function phase(name,expected,mutation){
  const before=requests.length;mutation?.();
  await waitFor(()=>revision===expected&&status==='fresh');
  const calls=requests.slice(before);
  phases[name]={requests:calls.length,bodyBytes:calls.reduce((sum,r)=>sum+r.bytes,0)};
 }
 try{
  await phase('initial',1,()=>owner.start());
  await phase('sparse',2,()=>fixture.commitMutation({kind:'update',id:1,changes:{stock:111}}));
  await phase('dense',3,()=>fixture.commitBatch({mutations:[...view.keys()].map((id,i)=>({kind:'update',id,changes:{stock:200+i}}))}));
  await phase('burst',15,()=>{for(let i=0;i<12;i++)fixture.commitMutation({kind:'update',id:1,changes:{stock:300+i}});});
  assert.equal(view.get(1).stock,311);
  assert.equal(phases.burst.requests,1);
  owner.pause();assert.equal(view.size,0);await waitFor(()=>fixture.diagnostics().activeConnections===0);
  await phase('resume',15,()=>owner.resume());
  assert.equal(view.get(1).stock,311);
  return {mode,phases,finalRevision:revision,finalRows:[...view.values()].sort((a,b)=>a.id-b.id)};
 }finally{owner.stop();await fixture.close();}
}
const control=await run('delta'),candidate=await run('envelope');
assert.deepEqual(candidate.finalRows,control.finalRows);
assert.equal(candidate.finalRevision,control.finalRevision);
assert.ok(candidate.phases.dense.bodyBytes<control.phases.dense.bodyBytes);
assert.equal(candidate.phases.sparse.bodyBytes,control.phases.sparse.bodyBytes);
console.log(JSON.stringify({measurement:'actual uncompressed JSON response body bytes; excludes SSE, headers and transport; no latency comparison',control:control.phases,candidate:candidate.phases,correct:true},null,2));
