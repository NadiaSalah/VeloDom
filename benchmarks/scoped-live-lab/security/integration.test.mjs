import assert from 'node:assert/strict';
import test from 'node:test';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {createLiveServer} from '../server.mjs';
import {createScopedSync} from '../shared/scoped-sync.mjs';
async function until(fn,reason='condition',timeout=2000){const end=Date.now()+timeout;while(!fn()){if(Date.now()>=end)throw Error('Timeout '+reason);await delay(3);}}

test('real scoped helper + authenticated backend isolate tenant state and clear on revocation',async t=>{
 const server=createLiveServer({heartbeatMs:50,leaseMs:2000});
 server.server.listen(0,'127.0.0.1');await once(server.server,'listening');
 const origin='http://127.0.0.1:'+server.server.address().port;
 t.after(()=>server.close());
 const scope='catalog-home';
 function owner(token,mode){
  let rows=[],revision=0,status='connecting',cleared=false;
  const history=[],requests=[];
  const sync=createScopedSync({scope,mode,clearOnPause:true,clearOnFailure:true,batchMs:0,retryMs:10,
   fetchImpl(path,opts){const url=new URL(path,origin);requests.push(url.pathname);return fetch(url,{...opts,headers:{...opts.headers,Cookie:'live_session='+token}});},
   onCommit(change){
    if(change.type==='snapshot')rows=change.items.map(x=>({...x}));
    else{
     assert.equal(change.baseRevision,revision);
     const map=new Map(rows.map(x=>[x.id,x]));for(const id of change.removals)map.delete(id);
     for(const x of change.upserts)map.set(x.id,{...x});
     rows=change.order.map(id=>map.get(id));
    }
    revision=change.revision;history.push([change.type,revision]);
   },
   onStatus(value){status=value.state;if(value.clear){rows=[];revision=0;cleared=true;}}
  });
  sync.start();t.after(()=>sync.stop());
  return {sync,history,requests,get rows(){return rows;},get status(){return status;},get revision(){return revision;},get cleared(){return cleared;}};
 }
 const a=owner('alice','delta'),b=owner('bob','snapshot');
 await until(()=>a.status==='fresh'&&b.status==='fresh','initial snapshots');
 assert.equal(a.rows.length,24);assert.equal(b.rows.length,24);
 assert(b.rows.every(r=>r.name.startsWith('B-private')));
 assert(a.rows.every(r=>!r.name.startsWith('B-private')));
 const bobBefore=JSON.stringify(b.rows),bobRequests=b.requests.length;
 server.commitMutation({tenant:'A',kind:'update',id:1,changes:{stock:99}});
 await until(()=>a.revision===2,'tenant A change');
 assert.equal(a.rows.find(r=>r.id===1).stock,99);
 assert.equal(JSON.stringify(b.rows),bobBefore);assert.equal(b.revision,1);assert.equal(b.requests.length,bobRequests);
 assert(a.history.some(([type])=>type==='delta'));
 server.revokeSession('alice');
 await until(()=>a.cleared&&a.rows.length===0,'revocation clear');
 await until(()=>a.status==='error','terminal auth denial');
 assert.equal(a.revision,0);
 assert.equal(JSON.stringify(b.rows),bobBefore);
 b.sync.pause();await until(()=>b.cleared&&b.rows.length===0,'hidden private clear');
 await until(()=>server.diagnostics().activeConnections===0,'zero hidden/disposed connections');
 const hiddenRequests=b.requests.length;
 server.commitMutation({tenant:'B',kind:'update',id:1,changes:{stock:77}});
 await delay(50);assert.equal(b.requests.length,hiddenRequests);
 b.sync.resume();
 await until(()=>b.status==='fresh'&&b.revision===2,'authorized resume snapshot');
 assert.equal(b.rows.find(r=>r.id===1).stock,77);assert(b.rows.every(r=>r.name.startsWith('B-private')));
 a.sync.stop();b.sync.stop();
 await until(()=>server.diagnostics().activeConnections===0,'zero final connections');
});
