/**
 * Independent post-comparison byte-choice proof, not part of frozen five-app trial.
 * Given two already-authorized coherent representations from the common server,
 * compare actual JSON UTF-8 bodies, including the reset envelope. Never compare a
 * stale/foreign delta with a current snapshot. In production make this choice
 * inside the same server transaction; this fixture serially measures stable data.
 */
import assert from 'node:assert/strict';
import {createLiveServer} from '../server.mjs';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const server=createLiveServer({historyLimit:128});
await new Promise(r=>server.server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.server.address().port;
const scope='catalog-home';
const http=async (kind,after)=> {
 const path='/api/live/'+kind+'?'+new URLSearchParams({scope,...(after===undefined?{}:{after:String(after)})});
 const response=await fetch(origin+path,{headers:{Cookie:'live_session=alice'}});
 assert.equal(response.status,200);
 return response.json();
};
const size=x=>Buffer.byteLength(JSON.stringify(x));
function choose(delta,snapshot,after){
 const reset={kind:'reset',...snapshot};
 if(delta.scope!==snapshot.scope||delta.revision!==snapshot.revision)throw Error('Incoherent scope/revision');
 if(delta.kind==='reset')return reset;
 if(delta.kind!=='delta'||delta.baseRevision!==after)throw Error('Incoherent base');
 return size(delta)<size(reset)?delta:reset;
}
function reconstruct(base,choice){
 if(choice.kind==='reset')return choice.data;
 const next=new Map(base.data.items.map(r=>[r.id,r]));
 for(const id of choice.removed)next.delete(id);
 for(const row of choice.upserts)next.set(row.id,row);
 return {items:[...next.values()].sort((a,b)=>a.id-b.id),total:choice.total};
}
const results=[];
async function run(name,mutations,desired){
 const base=await http('snapshot');
 for(const m of mutations)server.commitMutation(m);
 const snapshot=await http('snapshot'),delta=await http('delta',base.revision),reset={kind:'reset',...snapshot};
 const chosen=choose(delta,snapshot,base.revision);
 assert.equal(chosen.kind,desired);
 assert.deepEqual(reconstruct(base,chosen),snapshot.data);
 results.push({name,baseRevision:base.revision,revision:snapshot.revision,deltaKind:delta.kind,deltaBytes:size(delta),resetBytes:size(reset),chosenKind:chosen.kind,chosenBytes:size(chosen),correct:true});
}
try{
 await run('sparse one row',[{kind:'update',id:1,changes:{stock:123}}],'delta');
 await run('dense all 24 rows',Array.from({length:24},(_,i)=>({kind:'update',id:1+i*6,changes:{stock:200+i}})),'reset');
 await run('noop unchanged projection',[{kind:'update',id:1200,changes:{stock:777}}],'delta');
 // A forged cross-scope or stale-revision candidate is never selected.
 const snapshot=await http('snapshot'),delta=await http('delta',snapshot.revision);
 assert.throws(()=>choose({...delta,scope:'catalog-office'},snapshot,snapshot.revision));
 assert.throws(()=>choose({...delta,revision:delta.revision+1},snapshot,snapshot.revision));
 results.push({name:'cross-scope and mismatched revision rejected',correct:true});
 const response={note:'Separate post-comparison proof: measured authorized candidates from server and compared serialized bodies, not a deployed adaptive server policy. With compression choose using actual encoding or conservative threshold and measure CPU.',results};
 console.log(JSON.stringify(response,null,2));
 await writeFile(fileURLToPath(new URL('./adaptive-selection-results.json',import.meta.url)),JSON.stringify(response,null,2));
}finally{await server.close();}
