import {createScopedSync} from "../../../../../shared/scoped-sync.mjs";
import {applyChange,emptyLive,scopeForHash,modeForQuery} from "../../live-rows.js";

export function init({state}) {
  state.draft ??= "";
  state.live = emptyLive();
  state.scope = "inactive";
  state.syncStatus = "stopped";
  state.leavePath = "/inactive"+location.search;
}

// No transport here until this page's real guard has accepted and mounted.
export function mounted({state,ctx}) {
  let generation=0, active=null, disposed=false;
  let drafts=new Map();
  const clearDrafts=()=>drafts.clear();
  const setStatus=value=>{if(state.syncStatus!==value)state.syncStatus=value;};
  const clearRows=()=>{state.live=emptyLive();};
  const stop=()=>{
    generation++;
    const old=active;
    active=null;
    old?.stop();
  };
  state.editRow=(row,value)=>{
    if(!state.live.rows.includes(row)) return;
    row.draft=value;
    if(value) drafts.set(row.id,value); else drafts.delete(row.id);
  };
  const currentScope=()=>scopeForHash("#"+ctx.route.hash);
  const selectView=()=>{
    if(ctx.signal.aborted) return;
    const scope=currentScope();
    if(scope===state.scope && active) return;
    stop();
    clearDrafts();
    drafts=new Map();
    clearRows();
    state.scope=scope;
    setStatus("stopped");
    if(scope==="inactive") return;
    const generationAtStart=generation;
    const scopeDrafts=drafts;
    const isCurrent=()=>!ctx.signal.aborted && generation===generationAtStart && currentScope()===scope;
    const mode=modeForQuery(ctx.query.mode);
    active=createScopedSync({
      scope,
      mode,
      signal:ctx.signal,
      clearOnPause:true,
      clearOnFailure:true,
      isCurrent,
      onDecision({tier,delayMs,urgent,reason}){
        if(mode==="adaptive" && isCurrent() && !document.hidden){
          window.dispatchEvent(new CustomEvent("atlas-live-decision",{detail:{tier,delayMs,urgent,reason}}));
        }
      },
      onCommit(change){
        if(!isCurrent() || document.hidden) return false;
        const next=applyChange(state.live,change,scopeDrafts);
        const ids=new Set(next.rows.map(row=>row.id));
        for(const id of scopeDrafts.keys()) if(!ids.has(id)) scopeDrafts.delete(id);
        state.live=next;
      },
      onStatus(status){
        if(!isCurrent()) return;
        if(status.clear) clearRows();
        if(status.clearDrafts){ clearDrafts(); state.draft=""; }
        setStatus(status.state);
      }
    });
    if(!document.hidden) active.start();
  };
  const visibility=()=>{
    if(ctx.signal.aborted) return;
    if(document.hidden) active?.pause();
    else active?.resume();
  };
  const pagehide=()=>active?.pause();
  const cleanup=()=>{
    if(disposed)return;
    disposed=true;
    stop();
    window.removeEventListener("hashchange",selectView);
    document.removeEventListener("visibilitychange",visibility);
    window.removeEventListener("pagehide",pagehide);
    window.removeEventListener("pageshow",visibility);
    ctx.signal.removeEventListener("abort",cleanup);
    clearDrafts();
    clearRows();
    state.editRow=null;
    state.draft="";
  };
  ctx.signal.addEventListener("abort",cleanup,{once:true});
  ctx.onCleanup(cleanup);
  window.addEventListener("hashchange",selectView);
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("pagehide",pagehide);
  window.addEventListener("pageshow",visibility);
  selectView();
}
