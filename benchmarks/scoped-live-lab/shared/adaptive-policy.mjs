/** Experiment-only decision policy. Local ephemeral hints; no network probes,
 * platform labels, persistent cache, or identifying/raw device telemetry. */
const clamp=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,n)):0;
const alpha=.25;
function browserHints(){
  const nav=globalThis.navigator;
  if(!nav)return {};
  // Read supported coarse hints only; never retain or transmit raw values.
  return {saveData:nav.connection?.saveData,effectiveType:nav.connection?.effectiveType,
    deviceMemory:nav.deviceMemory,rtt:nav.connection?.rtt,downlink:nav.connection?.downlink};
}
function hintClass(getHints){
  try{
    const h=getHints()??{};
    return h.saveData===true || ['slow-2g','2g','3g'].includes(h.effectiveType) ||
      (Number.isFinite(h.rtt)&&h.rtt>=150) ||
      (Number.isFinite(h.downlink)&&h.downlink>0&&h.downlink<=1.6) ||
      (Number.isFinite(h.deviceMemory)&&h.deviceMemory>0&&h.deviceMemory<=2)
      ?'constrained':'unknown';
  }catch{return 'unknown';}
}
export function createAdaptivePolicy({getHints=browserHints,baseBatchMs=25}={}){
  let tier='balanced',candidate='balanced',streak=0,hasSample=false,read=0,commit=0,burst=0;
  function observe(sample){
    let readMs,commitMs,changes;
    try{({readMs,commitMs=0,changes=0}=sample??{});}catch{return;}
    if(!Number.isFinite(readMs)||readMs<0)return;
    const r=Math.round(clamp(readMs,2000)/10)*10,c=Math.round(clamp(commitMs,100)),b=Math.round(clamp(changes,32));
    if(!hasSample){read=r;commit=c;burst=b;hasSample=true;}
    else{read+=(r-read)*alpha;commit+=(c-commit)*alpha;burst+=(b-burst)*alpha;}
    // Asymmetric thresholds prevent oscillation near boundaries. Callback
    // time is synchronous app commit cost, never claimed to be browser paint.
    const hint=hintClass(getHints);
    const slow=read>=180||commit>=12||burst>=5;
    const fast=read<=60&&commit<=3&&burst<=2;
    let proposed='balanced';
    if(slow || (hint==='constrained' && (read>=100||commit>=6||burst>=3)))proposed='constrained';
    else if(tier==='constrained'&&(read>=110||commit>=7||burst>=3))proposed='constrained';
    else if(hint!=='constrained'&&(fast||(tier==='fast'&&read<=95&&commit<=5&&burst<=3)))proposed='fast';
    if(proposed===candidate)streak++;else{candidate=proposed;streak=1;}
    if(streak>=3){tier=candidate;streak=0;}
  }
  function decision({urgent=true,changes=0}={}){
    const pending=clamp(changes,32);
    const criticalMax=clamp(baseBatchMs,25);
    const target=tier==='fast'?(pending>1?8:0):tier==='balanced'?16:25;
    const delayMs=urgent?Math.min(target,criticalMax):Math.min(100,tier==='fast'?target:tier==='balanced'?40:75);
    return Object.freeze({tier,delayMs,urgent:Boolean(urgent),reason:tier==='balanced'?'neutral-or-hysteresis':tier==='fast'?'measured-low-cost':'measured-pressure'});
  }
  return Object.freeze({observe,decision});
}
