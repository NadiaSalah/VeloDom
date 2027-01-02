import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAdaptivePolicy} from '../shared/adaptive-policy.mjs';
const decision=p=>p.decision();
const sample=(p,n,readMs,commitMs=1,changes=1)=>{for(let i=0;i<n;i++)p.observe({readMs,commitMs,changes});};
test('unknown defaults balanced and hysteresis prevents premature switch',()=>{
 const p=createAdaptivePolicy({getHints:()=>({})});
 assert.equal(decision(p).delayMs,16);
 sample(p,2,20);assert.equal(decision(p).tier,'balanced');
 sample(p,1,20);assert.equal(decision(p).tier,'fast');assert.equal(decision(p).delayMs,0);
 assert.equal(p.decision({changes:4}).delayMs,8);
 sample(p,1,500);assert.equal(decision(p).tier,'fast');
 sample(p,12,500,20,6);assert.equal(decision(p).tier,'constrained');
});
test('adaptive reacts to measured improvement and changed hints without persistence',()=>{
 let hints={saveData:true};const p=createAdaptivePolicy({getHints:()=>hints});
 sample(p,4,200,12,5);assert.equal(decision(p).tier,'constrained');
 hints={};sample(p,30,20,1,1);assert.equal(decision(p).tier,'fast');
 assert.equal(createAdaptivePolicy({getHints:()=>hints}).decision().tier,'balanced');
});
test('misleading or missing hints cannot override measured pressure or introduce urgency delay',()=>{
 const p=createAdaptivePolicy({getHints:()=>({effectiveType:'4g',deviceMemory:99})});
 sample(p,8,2000,100,99);assert.equal(decision(p).tier,'constrained');
 assert.equal(decision(p).delayMs,25);
 assert.equal(p.decision({urgent:false}).delayMs,75);
 const p2=createAdaptivePolicy({getHints:()=>({saveData:true}),baseBatchMs:5});
 sample(p2,8,2000);assert.equal(decision(p2).delayMs,5);
});
test('invalid samples and hint access fail neutral; diagnostics only coarse fields',()=>{
 const p=createAdaptivePolicy({getHints:()=>{throw Error('not available');}});
 p.observe(null);p.observe({readMs:NaN});p.observe({readMs:-1});
 p.observe({get readMs(){throw Error('bad getter');}});
 assert.equal(decision(p).tier,'balanced');
 sample(p,4,30);
 assert.deepEqual(Object.keys(decision(p)).sort(),['delayMs','reason','tier','urgent']);
 assert.equal(decision(p).tier,'fast');
});
test('coarse current network hints can inhibit fast tier, but cannot dictate measured pressure',()=>{
 let hints={effectiveType:'4g',rtt:150,downlink:1.55};
 const p=createAdaptivePolicy({getHints:()=>hints});
 sample(p,6,30);assert.equal(decision(p).tier,'balanced');
 hints={effectiveType:'4g',rtt:0,downlink:10};
 sample(p,4,30);assert.equal(decision(p).tier,'fast');
 hints={get downlink(){throw Error('hostile getter');}};
 sample(p,12,300);assert.equal(decision(p).tier,'constrained');
});
