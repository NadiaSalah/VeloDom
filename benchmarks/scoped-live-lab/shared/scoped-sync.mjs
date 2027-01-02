import {createAdaptivePolicy} from './adaptive-policy.mjs';
/** Application-owned live projection experiment. No storage, global cache,
 * framework imports, speculative requests, or retained row payloads. */
const SCOPES = new Set(['catalog','catalog-home','catalog-office','detail-1']);
const MAX_ROWS = 24, MAX_JSON_BYTES = 128 * 1024, MAX_EVENT_BYTES = 8192, MAX_RETRIES = 6;
const encoder = new TextEncoder();
const positive = n => Number.isSafeInteger(n) && n >= 1;
const count = n => Number.isSafeInteger(n) && n >= 0 && n <= 1e9;
const categories = new Set(['Home','Kitchen','Office','Outdoor','Travel','Tech']);
const exact = (value, fields) => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === fields.length &&
  fields.every(k => Object.hasOwn(value, k));
const text = (value, limit) => typeof value === 'string' && value.length > 0 && value.length <= limit;
const fail = message => { throw new ProtocolError(message); };
class ProtocolError extends Error {}
class AuthError extends Error {}
const abortError = () => new DOMException('Aborted', 'AbortError');
const sorted = ids => [...ids].sort((a,b)=>a-b);
function decode(decoder,value,stream=false) {
  try{return decoder.decode(value,{stream});}catch{fail('Invalid UTF-8');}
}
function abortable(promise,signal) {
  if(signal.aborted){void Promise.resolve(promise).catch(()=>{});return Promise.reject(abortError());}
  return new Promise((resolve,reject)=>{
    const abort=()=>{signal.removeEventListener('abort',abort);reject(abortError());};
    signal.addEventListener('abort',abort,{once:true});
    Promise.resolve(promise).then(value=>{signal.removeEventListener('abort',abort);resolve(value);},
      error=>{signal.removeEventListener('abort',abort);reject(error);});
  });
}
async function readChunk(reader,signal,idleMs) {
  let timer;
  try {
    const read=reader.read();
    const task=idleMs?Promise.race([read,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Stream idle timeout')),idleMs);})]):read;
    return await abortable(task,signal);
  }finally{clearTimeout(timer);}
}

function row(value,scope) {
  const fields=['id','name','category','price','stock','rating'];
  if(scope==='detail-1')fields.push('description');
  if(!exact(value,fields) || !positive(value.id) || !text(value.name,120) ||
    !categories.has(value.category) || !Number.isSafeInteger(value.price) || value.price<0 || value.price>1e9 ||
    !Number.isSafeInteger(value.stock) || value.stock<0 || value.stock>1e6 ||
    !Number.isFinite(value.rating) || value.rating<0 || value.rating>5 ||
    (scope==='detail-1' && (value.id!==1 || typeof value.description!=='string' || value.description.length>400)) ||
    (scope==='catalog-home' && value.category.toLowerCase()!=='home') ||
    (scope==='catalog-office' && value.category.toLowerCase()!=='office')) fail('Invalid projection row');
  return value;
}
function rows(value,scope) {
  if(!Array.isArray(value) || value.length>MAX_ROWS)fail('Invalid projection size');
  const ids=new Set();
  for(const item of value){row(item,scope);if(ids.has(item.id))fail('Duplicate row');ids.add(item.id);}
  return ids;
}
function projection(value,scope) {
  if(!exact(value,['items','total']) || !count(value.total))fail('Invalid projection');
  const ids=rows(value.items,scope);
  if(ids.size!==Math.min(value.total,MAX_ROWS) || (scope==='detail-1' && value.total>1))fail('Invalid projection total');
  const ordered=sorted(ids);
  if(ordered.some((id,i)=>value.items[i].id!==id))fail('Invalid projection ordering');
  return {ids,items:value.items,total:value.total};
}
function verifyScope(value,scope) {
  if(value?.scope!==scope)throw new AuthError('Projection scope mismatch');
  if(!positive(value.revision))fail('Invalid revision');
}
function parseSnapshot(value,scope,reset=false) {
  if(!exact(value,reset?['kind','scope','revision','data']:['scope','revision','data']))fail('Invalid snapshot envelope');
  verifyScope(value,scope);
  if(reset && value.kind!=='reset')fail('Invalid reset');
  const {ids,items,total}=projection(value.data,scope);
  return {ids,change:{type:'snapshot',revision:value.revision,items,total}};
}
function parseDelta(value,scope,revision,previous) {
  if(value?.kind==='reset')return parseSnapshot(value,scope,true);
  if(!exact(value,['kind','scope','baseRevision','revision','upserts','removed','total']) || value.kind!=='delta')fail('Invalid delta envelope');
  verifyScope(value,scope);
  if(value.baseRevision!==revision || value.revision<revision || !count(value.total))fail('Invalid delta base or revision');
  const additions=rows(value.upserts,scope),removed=new Set();
  if(!Array.isArray(value.removed) || value.removed.length>MAX_ROWS)fail('Invalid removals');
  for(const id of value.removed){
    if(!positive(id)||removed.has(id)||!previous.has(id)||additions.has(id))fail('Invalid removed ID');
    removed.add(id);
  }
  if(value.revision===revision && (additions.size || removed.size))fail('Changed data at identical revision');
  const ids=new Set(previous);
  for(const id of removed)ids.delete(id);
  for(const id of additions)ids.add(id);
  if(ids.size!==Math.min(value.total,MAX_ROWS) || ids.size>MAX_ROWS || (scope==='detail-1'&&value.total>1))fail('Invalid resulting membership');
  return {ids,change:{type:'delta',baseRevision:revision,revision:value.revision,upserts:value.upserts,removals:value.removed,total:value.total,order:sorted(ids)}};
}
async function checkedFetch(fetchImpl,path,signal,contentType) {
  if(signal.aborted)throw abortError();
  const target=typeof location==='undefined'?path:new URL(path,location.origin).href;
  const requested=Promise.resolve(fetchImpl(target,{method:'GET',mode:'same-origin',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:contentType},signal}));
  // An ignored abort in a nonstandard transport must not retain a late body.
  void requested.then(response=>{if(signal.aborted)void response.body?.cancel().catch(()=>{});},()=>{});
  const response=await abortable(requested,signal);
  if(signal.aborted){void response.body?.cancel().catch(()=>{});throw abortError();}
  const discard=()=>{void response.body?.cancel().catch(()=>{});};
  if([401,403,404].includes(response.status)){discard();throw new AuthError('Projection not authorized');}
  if(response.redirected || (response.url && typeof location!=='undefined' && response.url!==target)){discard();throw new AuthError('Unexpected response destination');}
  if(response.status===204){discard();throw new AuthError('Projection subscription ended');}
  if(!response.ok){discard();throw new Error('Projection request failed: '+response.status);}
  if(response.status!==200){discard();fail('Unexpected response status');}
  if(response.headers.get('content-type')?.split(';',1)[0].trim().toLowerCase()!==contentType){discard();fail('Unexpected response type');}
  if(!response.body)fail('Missing response body');
  return response.body;
}
async function jsonRead(fetchImpl,path,signal) {
  const body=await checkedFetch(fetchImpl,path,signal,'application/json');
  const reader=body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
  let size=0,output='';
  try {
    while(true){
      const {done,value}=await readChunk(reader,signal);
      if(signal.aborted)throw abortError();
      if(done)break;
      size+=value.byteLength;if(size>MAX_JSON_BYTES)fail('Projection payload exceeds limit');
      output+=decode(decoder,value,true);
    }
    output+=decode(decoder);
    try{return JSON.parse(output);}catch{fail('Invalid projection JSON');}
  } finally {void reader.cancel().catch(()=>{});reader.releaseLock();}
}
/** Strict finite SSE parser: the fixture emits event/id/data, comment pings,
 * LF or CRLF. One JSON message per event, no URLs, retries or row data. */
export async function readInvalidationStream(body,scope,signal,onEvent,idleMs=35000) {
  const reader=body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
  let buffer='',frame={},frameBytes=0;
  function line(raw) {
    if(raw.endsWith('\r'))raw=raw.slice(0,-1);
    frameBytes+=encoder.encode(raw).byteLength+1;
    if(frameBytes>MAX_EVENT_BYTES)fail('Oversized invalidation event');
    if(raw===''){
      if(Object.keys(frame).length){
        if(!exact(frame,['event','id','data']) || !['invalidate','reset'].includes(frame.event) ||
          !/^[1-9][0-9]*$/.test(frame.id))fail('Invalid event frame');
        let value;try{value=JSON.parse(frame.data);}catch{fail('Invalid event data');}
        if(!exact(value,['scope','revision']))fail('Unexpected event payload');
        verifyScope(value,scope);
        if(String(value.revision)!==frame.id)fail('Event ID mismatch');
        if(signal.aborted)throw abortError();
        onEvent({kind:frame.event,revision:value.revision});
      }
      frame={};frameBytes=0;return;
    }
    if(raw.startsWith(':')){if(!Object.keys(frame).length)frameBytes=0;return;}
    const split=raw.indexOf(':');if(split<0)fail('Invalid SSE field');
    const key=raw.slice(0,split);
    if(!['event','id','data'].includes(key)||Object.hasOwn(frame,key))fail('Unexpected SSE field');
    frame[key]=raw.slice(split+1).replace(/^ /,'');
  }
  try {
    while(true){
      const {done,value}=await readChunk(reader,signal,idleMs);
      if(signal.aborted)throw abortError();
      if(done){buffer+=decode(decoder);break;}
      // A transport may hand us a very large chunk containing many valid
      // events. Decode bounded segments so the retained parser buffer and
      // intermediate strings cannot grow with the whole chunk.
      for(let offset=0;offset<value.byteLength;offset+=MAX_EVENT_BYTES){
        if(signal.aborted)throw abortError();
        buffer+=decode(decoder,value.subarray(offset,offset+MAX_EVENT_BYTES),true);
        let newline;
        while((newline=buffer.indexOf('\n'))>=0){const raw=buffer.slice(0,newline);buffer=buffer.slice(newline+1);line(raw);}
        if(encoder.encode(buffer).byteLength+frameBytes>MAX_EVENT_BYTES)fail('Oversized invalidation buffer');
      }
    }
    if(buffer.length || Object.keys(frame).length)fail('Truncated invalidation event');
  } finally {void reader.cancel().catch(()=>{});reader.releaseLock();}
}

/** One active owner. onCommit runs synchronously after complete envelope
 * validation. We advance the applied cursor only if that callback succeeds.
 * Only row IDs and scalar revision/status are retained here. */
export function createScopedSync({
  scope,mode='delta',signal,isCurrent=()=>true,onCommit,onStatus=()=>{},
  fetchImpl=globalThis.fetch.bind(globalThis),adaptiveGetHints,onDecision,clearOnPause=true,clearOnFailure=clearOnPause,batchMs=25,retryMs=250,requestTimeoutMs=10000,idleMs=35000
}) {
  if(!SCOPES.has(scope)||!['snapshot','delta','adaptive'].includes(mode)||typeof onCommit!=='function'||
    typeof onStatus!=='function'||typeof isCurrent!=='function'||
    !Number.isFinite(batchMs)||batchMs<0||batchMs>1000||
    !Number.isFinite(retryMs)||retryMs<1||retryMs>30000||!Number.isFinite(requestTimeoutMs)||requestTimeoutMs<1||requestTimeoutMs>60000||!Number.isFinite(idleMs)||idleMs<1||idleMs>120000)throw new TypeError('Invalid live synchronization options');
  let revision=0,ids=new Set(),session=null,stopped=false,lastStatus='';
  const current=()=>!stopped&&!signal?.aborted&&isCurrent();
  function owns(s) {
    if(session!==s||s.controller.signal.aborted)return false;
    if(current())return true;
    disposeSession();drop();stopped=true;signal?.removeEventListener('abort',stop);
    return false;
  }
  const emit=(state,clear=false,clearDrafts=false)=>{
    if(!current())return;
    const key=state+':'+revision+':'+clear+':'+clearDrafts;
    if(key===lastStatus)return;
    lastStatus=key;onStatus({state,revision,...(clear?{clear:true}:{}),...(clearDrafts?{clearDrafts:true}:{})});
  };
  const path=(kind,after)=>'/api/live/'+kind+'?'+new URLSearchParams({scope,...(after===undefined?{}:{after:String(after)}),...(mode==='adaptive'&&kind==='delta'?{delivery:'adaptive'}:{})});
  function disposeSession(){
    const s=session;session=null;
    if(s){s.controller.abort();s.readController?.abort();s.streamController?.abort();clearTimeout(s.timer);clearTimeout(s.reconnect);}
  }
  function drop(){revision=0;ids=new Set();}
  function terminate(s){
    if(session!==s)return;
    disposeSession();drop();
    try{emit('error',true,true);}finally{stopped=true;signal?.removeEventListener('abort',stop);}
  }
  function schedule(s,ms){
    if(!owns(s)||s.reading||s.timer!==null||s.failures>=MAX_RETRIES||(clearOnFailure&&s.streamFailures>=MAX_RETRIES))return;
    if(ms===undefined){
      if(s.policy && !s.forceSnapshot && revision){
        const decision=s.policy.decision({urgent:true,changes:s.pendingSignals});
        ms=decision.delayMs;
        try{onDecision?.(decision);}catch{/* diagnostics cannot control delivery */}
      }else ms=batchMs;
    }
    s.timer=setTimeout(()=>{s.timer=null;void reconcile(s);},ms);
  }
  function refreshState(s){
    if(!owns(s))return;
    if(s.connected&&revision&&revision>=s.high&&!s.forceSnapshot&&!s.reading)emit('fresh');
    else emit(revision?'stale':'connecting');
  }
  async function reconcile(s){
    if(!owns(s)||s.reading)return;
    if(!s.forceSnapshot && revision>=s.high && revision){refreshState(s);return;}
    s.reading=true;const controller=new AbortController();s.readController=controller;
    const parentAbort=()=>controller.abort();s.controller.signal.addEventListener('abort',parentAbort,{once:true});
    const deadline=setTimeout(()=>controller.abort(),requestTimeoutMs);
    const resetGeneration=s.resetGeneration,base=revision;
    const observedSignals=s.pendingSignals;s.pendingSignals=0;
    const readStarted=s.policy?performance.now():0;
    const snapshot=s.forceSnapshot||mode==='snapshot'||!revision;
    s.forceSnapshot=false;
    try{
      const value=await jsonRead(fetchImpl,path(snapshot?'snapshot':'delta',snapshot?undefined:base),controller.signal);
      if(!owns(s)||controller.signal.aborted||resetGeneration!==s.resetGeneration)return;
      const parsed=snapshot?parseSnapshot(value,scope):parseDelta(value,scope,base,ids);
      const next=parsed.change.revision;
      const readMs=s.policy?performance.now()-readStarted:0;
      let commitMs=0;
      // A reset from expired or future cursor requires a coherent snapshot. If
      // returned reset version regresses, clear view first and reset high water.
      if(!snapshot&&value.kind==='reset'&&next<revision){
        // A regressing delta response alone is not enough to replace the
        // current epoch: reopen from the applied cursor and require the
        // authoritative reset event. Never roll back based on a late read.
        s.streamController?.abort();emit('stale');return;
      }
      if(!owns(s))return;
      if(next<revision||next<s.high){
        // Never claim freshness or commit an older version than already seen.
        s.forceSnapshot=snapshot;s.failures=Math.min(s.failures+1,MAX_RETRIES);
        emit(revision?'stale':'connecting');return;
      }
      if(parsed.change.type==='snapshot'||next!==revision){
        const commitStarted=s.policy?performance.now():0;
        try{if(onCommit(parsed.change)===false){pause();return;}}catch{terminate(s);return;}
        if(s.policy)commitMs=performance.now()-commitStarted;
        if(!owns(s))return;
        ids=parsed.ids;revision=next;
      }
      s.policy?.observe({readMs,commitMs,changes:observedSignals});
      s.failures=0;
      if(!s.streaming)void stream(s);
    }catch(error){
      if(!owns(s)||resetGeneration!==s.resetGeneration)return;
      if(error instanceof AuthError){terminate(s);return;}
      // An invalid delta can recover from a fresh authoritative snapshot;
      // invalid snapshot is fail-closed (no malformed row is ever committed).
      if(error instanceof ProtocolError && snapshot){terminate(s);return;}
      s.forceSnapshot=true;s.failures=Math.min(s.failures+1,MAX_RETRIES);
      if(clearOnFailure){drop();emit('error',true);}
      else emit(revision?'stale':'error');
    }finally{
      clearTimeout(deadline);s.controller.signal.removeEventListener('abort',parentAbort);
      if(s.readController===controller)s.readController=null;
      s.reading=false;
      if(owns(s)){
        if(s.failures>=MAX_RETRIES || (clearOnFailure && s.streamFailures>=MAX_RETRIES)){
          if(clearOnFailure){drop();emit('error',true);}else emit('error');
        }else if(s.forceSnapshot||!revision||revision<s.high)schedule(s,s.failures?Math.min(30000,retryMs*2**(s.failures-1)):undefined);
        else refreshState(s);
      }
    }
  }
  async function stream(s){
    if(!owns(s)||s.streaming||!revision||s.streamFailures>=MAX_RETRIES)return;
    s.streaming=true;clearTimeout(s.reconnect);s.reconnect=null;
    let connectedAt=0;
    const controller=new AbortController();s.streamController=controller;
    const parentAbort=()=>controller.abort();s.controller.signal.addEventListener('abort',parentAbort,{once:true});
    const deadline=setTimeout(()=>controller.abort(),requestTimeoutMs);
    try{
      const body=await checkedFetch(fetchImpl,path('events',revision),controller.signal,'text/event-stream');
      clearTimeout(deadline);
      if(!owns(s)){void body.cancel().catch(()=>{});return;}
      await readInvalidationStream(body,scope,controller.signal,event=>{
        if(!owns(s))return;
        s.connected=true;if(!connectedAt)connectedAt=Date.now();
        if(event.kind==='reset'){
          s.resetGeneration++;s.forceSnapshot=true;s.high=event.revision;
          s.readController?.abort();
          if(event.revision<revision){drop();emit('stale',true);}
        }else {if(event.revision>s.high)s.pendingSignals=Math.min(32,s.pendingSignals+1);s.high=Math.max(s.high,event.revision);}
        if(s.forceSnapshot||revision<s.high){
          emit(revision?'stale':'connecting');
          if(s.policy&&event.kind==='reset'){clearTimeout(s.timer);s.timer=null;schedule(s,0);}
          else schedule(s);
        }
        else refreshState(s);
      },idleMs);
    }catch(error){
      if(!owns(s))return;
      if(error instanceof AuthError||error instanceof ProtocolError){terminate(s);return;}
    }finally{
      clearTimeout(deadline);s.controller.signal.removeEventListener('abort',parentAbort);
      if(s.streamController===controller)s.streamController=null;
      s.streaming=false;s.connected=false;
      if(owns(s)){
        if(connectedAt&&Date.now()-connectedAt>=10000)s.streamFailures=0;
        s.streamFailures=Math.min(s.streamFailures+1,MAX_RETRIES);
        if(clearOnFailure){s.resetGeneration++;s.readController?.abort();drop();s.high=0;s.forceSnapshot=true;emit('error',true);if(s.streamFailures<MAX_RETRIES)schedule(s,Math.min(30000,retryMs*2**(s.streamFailures-1)));}
        else if(s.streamFailures>=MAX_RETRIES)emit('error');
        else emit(revision?'stale':'connecting');
        if(s.streamFailures<MAX_RETRIES&&!clearOnFailure)
          s.reconnect=setTimeout(()=>{s.reconnect=null;void stream(s);},Math.min(30000,retryMs*2**(s.streamFailures-1)));
      }
    }
  }
  function resume(){
    if(session||!current())return;
    const s={controller:new AbortController(),readController:null,reading:false,streaming:false,connected:false,
      high:revision,forceSnapshot:!revision,resetGeneration:0,failures:0,streamFailures:0,timer:null,reconnect:null,pendingSignals:0,policy:mode==='adaptive'?createAdaptivePolicy({getHints:adaptiveGetHints,baseBatchMs:batchMs}):null};
    session=s;emit(revision?'stale':'connecting');
    if(revision)void stream(s);else schedule(s,0);
  }
  function pause(){
    disposeSession();
    if(clearOnPause){drop();emit('stale',true);}
    else emit(revision?'stale':'connecting');
  }
  function stop(){
    disposeSession();drop();
    try{emit('stopped',true,true);}finally{stopped=true;signal?.removeEventListener('abort',stop);}
  }
  function refresh(){
    const s=session;if(!s||!owns(s))return;
    s.forceSnapshot=true;s.failures=0;s.streamFailures=0;clearTimeout(s.reconnect);s.reconnect=null;
    if(s.policy){clearTimeout(s.timer);s.timer=null;}
    emit(revision?'stale':'connecting');schedule(s,0);
  }
  signal?.addEventListener('abort',stop,{once:true});
  if(signal?.aborted)stop();
  return Object.freeze({start:resume,resume,pause,stop,refresh});
}
