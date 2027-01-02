import {createScopedSync} from '../../../shared/scoped-sync.mjs';
const terminal=()=>({rows:[],total:0,revision:0,status:'stopped',scope:'inactive',draft:'',rowDrafts:{},away:location.pathname==='/inactive'});
export function createController(){
 let view=terminal(),listeners=new Set(),active=null,generation=0,scope='inactive',owner=null,started=false;
 const requestedModes=new URLSearchParams(location.search).getAll('mode');
 const requestedMode=requestedModes.length===1?requestedModes[0]:null;
 const mode=requestedMode==='snapshot'||requestedMode==='adaptive'?requestedMode:'delta';
 const publish=patch=>{view={...view,...patch};for(const notify of listeners)notify(view)};
 function stop(){generation++;const old=active;active=null;old?.stop();owner?.abort();owner=null;started=false;scope='inactive';publish({rows:[],total:0,revision:0,status:'stopped',scope,rowDrafts:{}})}
 function routeScope(){if(new URLSearchParams(location.search).get('blocked')==='yes')return 'inactive';if(location.pathname==='/inactive')return 'inactive';return ({'':'catalog-home','#':'catalog-home','#catalog':'catalog-home','#office':'catalog-office','#all':'catalog','#detail':'detail-1'})[location.hash]??'inactive'}
 function reconcile(change){
  if(change.type==='delta'&&change.baseRevision!==view.revision)throw Error('Wrong live base');
  const old=new Map(view.rows.map(r=>[r.id,r]));const same=(a,b)=>a&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>a[k]===b[k]);
  const incoming=change.type==='snapshot'?change.items:change.upserts;const next=change.type==='snapshot'?new Map():new Map(old);
  if(new Set(incoming.map(r=>r.id)).size!==incoming.length)throw Error('Duplicate live row');
  for(const id of change.removals??[])next.delete(id);for(const row of incoming)next.set(row.id,same(old.get(row.id),row)?old.get(row.id):row);
  const ids=[...next.keys()].sort((a,b)=>a-b);if(change.order&&(change.order.length!==ids.length||change.order.some((id,i)=>id!==ids[i])))throw Error('Wrong live order');
  return ids.map(id=>next.get(id));
 }
 function route(){
  const next=routeScope(),away=location.pathname==='/inactive';if(next===scope&&active&&!away)return;
  stop();publish({away,...(away?{draft:''}:{})});if(next==='inactive')return;scope=next;const token=++generation;owner=new AbortController();const signal=owner.signal;
  const isCurrent=()=>token===generation&&scope===next&&!signal.aborted&&routeScope()===next;publish({scope:next,status:'connecting'});
  active=createScopedSync({scope:next,mode,signal,isCurrent,clearOnPause:true,clearOnFailure:true,onDecision(decision){if(mode==='adaptive'&&isCurrent())window.dispatchEvent(new CustomEvent('atlas-live-decision',{detail:{tier:decision.tier,delayMs:decision.delayMs,urgent:decision.urgent,reason:decision.reason}}))},onCommit(change){if(!isCurrent()||document.hidden)return false;const rows=reconcile(change);const keys=new Set(rows.map(row=>scope+':'+row.id));const rowDrafts=Object.fromEntries(Object.entries(view.rowDrafts).filter(([k])=>keys.has(k)));publish({rows,rowDrafts,total:change.total,revision:change.revision})},onStatus(message){if(!isCurrent())return;if(message.clear)publish({rows:[],total:0,revision:0,...(message.clearDrafts?{rowDrafts:{},draft:''}:{}),status:message.state});else if(message.clearDrafts)publish({rowDrafts:{},draft:'',status:message.state});else if(view.status!==message.state)publish({status:message.state})}});
  if(!document.hidden){started=true;active.start()}
 }
 function visibility(){if(!active)return;if(document.hidden){if(started)active.pause()}else if(!started){started=true;active.start()}else active.resume()}
 function pageHide(){active?.pause()} function pageShow(event){if(event.persisted)visibility()}
 return {getSnapshot:()=>view,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},attach(){window.addEventListener('hashchange',route);window.addEventListener('popstate',route);window.addEventListener('pagehide',pageHide);window.addEventListener('pageshow',pageShow);document.addEventListener('visibilitychange',visibility);route();return()=>{window.removeEventListener('hashchange',route);window.removeEventListener('popstate',route);window.removeEventListener('pagehide',pageHide);window.removeEventListener('pageshow',pageShow);document.removeEventListener('visibilitychange',visibility);stop()}},setDraft(draft){publish({draft})},setRowDraft(id,value){if(!view.rows.some(row=>row.id===id))return;publish({rowDrafts:{...view.rowDrafts,[scope+':'+id]:value}})},navigate(event,href){event.preventDefault();history.pushState({},'',href);route()},block(event){event.preventDefault()}};
}
