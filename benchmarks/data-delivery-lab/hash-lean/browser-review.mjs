import {chromium} from '../../atlas-market/shared/node_modules/playwright/index.mjs';
import binary from '../../atlas-market/shared/node_modules/@sparticuz/chromium/build/index.js';
import {start,wait} from '../qa/functional.mjs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url)),out={startedAt:new Date().toISOString(),variants:{}};
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args,headless:true});
const near=(actual,expected,tolerance=12)=>Math.abs(actual-expected)<=tolerance;
try{for(const kind of ['lean']){
 const app=await start(join(here,'fixture','dist')),ctx=await browser.newContext({viewport:{width:390,height:844}}),p=await ctx.newPage(),cases=[],errors=[];
 p.on('pageerror',e=>errors.push(String(e)));const entry=out.variants[kind]={cases};
 async function check(name,fn){try{cases.push({name,status:'pass',evidence:await fn()??'ok'});console.log(kind,'PASS',name)}catch(e){cases.push({name,status:'fail',error:String(e.stack||e)});console.log(kind,'FAIL',name,String(e));}}
 const snap=()=>p.evaluate(()=>({hash:location.hash,search:location.search,scroll:scrollY,focus:document.activeElement?.id||document.activeElement?.getAttribute('data-testid')||document.activeElement?.nodeName,events:[...(globalThis.__events||[])],sameHeader:window.__oldHeader===document.querySelector('[data-testid=persistent]'),draft:document.querySelector('[data-testid=draft]')?.value}));
 const count=(s,event)=>s.events.filter(e=>e===event).length;
 try{
 await p.goto(app.base,{waitUntil:'domcontentloaded'});await p.getByRole('heading',{name:'Home fixture'}).waitFor();await p.getByTestId('draft').fill('Preserve draft');await p.evaluate(()=>{window.__oldHeader=document.querySelector('[data-testid=persistent]');window.scrollTo(0,400)});await p.waitForTimeout(150);const startState=await snap();entry.initial=startState;
 await p.getByTestId('alpha').click();await p.waitForURL('**/#alpha');await p.waitForTimeout(180);const alpha=await snap();await p.evaluate(()=>scrollTo(0,scrollY+120));await p.waitForTimeout(100);const alphaSaved=await snap();
 await p.getByTestId('beta').click();await p.waitForURL('**/#beta');await p.waitForTimeout(180);const beta=await snap();
 await p.goBack();await p.waitForURL('**/#alpha');await p.waitForTimeout(250);const backAlpha=await snap();
 await p.goForward();await p.waitForURL('**/#beta');await p.waitForTimeout(250);const forwardBeta=await snap();
 await p.goBack();await p.waitForURL('**/#alpha');await p.waitForTimeout(150);await p.goBack();await p.waitForFunction(()=>!location.hash);await p.waitForTimeout(250);const backInitial=await snap();
 await p.getByTestId('alpha').click();await p.waitForURL('**/#alpha');await p.waitForTimeout(120);await p.getByTestId('clear').click();await p.waitForFunction(()=>!location.hash);await p.waitForTimeout(200);const clear=await snap();
 entry.hashObservations={startState,alpha,alphaSaved,beta,backAlpha,forwardBeta,backInitial,clear};
 await check('nonzero scroll and direct anchors focus actual targets',()=>{assert.ok(startState.scroll>0);assert.equal(alpha.focus,'alpha');assert.equal(beta.focus,'beta');assert.ok(alpha.scroll>startState.scroll&&beta.scroll>alpha.scroll);return {start:startState.scroll,alpha:alpha.scroll,beta:beta.scroll,focus:[alpha.focus,beta.focus]};});
 await check('native history restores saved nonzero positions',()=>{assert.ok(near(backAlpha.scroll,alphaSaved.scroll),JSON.stringify({expected:alphaSaved.scroll,actual:backAlpha.scroll}));assert.ok(near(forwardBeta.scroll,beta.scroll));assert.ok(near(backInitial.scroll,startState.scroll));return{alpha:backAlpha.scroll,beta:forwardBeta.scroll,original:backInitial.scroll};});
 await check('same-document scope and data/guard counts survive hash and clearing',()=>{assert.equal(clear.sameHeader,true);assert.equal(clear.draft,'Preserve draft');for(const e of ['home-init','home-data','home-guard','home-mounted'])assert.equal(count(clear,e),1,e);assert.equal(count(clear,'home-cleanup'),0);assert.equal(clear.hash,'');return clear;});
 await check('one hashchange per native fragment transition',()=>assert.deepEqual(clear.events.filter(e=>e.startsWith('hash:')),['hash:#alpha','hash:#beta','hash:#alpha','hash:#beta','hash:#alpha','hash:','hash:#alpha','hash:']));
 await p.getByTestId('slow').click();await p.waitForFunction(()=>globalThis.__events.includes('slow-start'));
 await p.getByTestId('alpha').click();await p.waitForURL('**/#alpha');await p.waitForTimeout(1000);const canceled=await snap();
 await check('native fragment cancels pending route read and keeps mounted scope',()=>{assert.ok(canceled.events.includes('slow-abort'));assert.ok(!canceled.events.includes('slow-end'));assert.equal(canceled.sameHeader,true);assert.equal(canceled.draft,'Preserve draft');assert.equal(count(canceled,'home-data'),1);assert.equal(count(canceled,'home-init'),1);return canceled;});
 await p.getByTestId('clear').click();await p.waitForFunction(()=>!location.hash);
 await p.getByTestId('blocked-query').click();await p.waitForTimeout(250);const blocked=await snap();entry.blocked=blocked;
 await check('rejected true query change preserves current route and suppresses data',()=>{assert.equal(blocked.search,'');assert.equal(count(blocked,'home-data'),count(clear,'home-data'));assert.equal(count(blocked,'home-guard'),count(clear,'home-guard')+1);return blocked;});
 await p.getByTestId('query').click();await p.waitForURL('**/?mode=2#alpha');await p.getByRole('heading',{name:'Home fixture'}).waitFor();await p.waitForTimeout(200);const query=await snap();entry.query=query;
 await check('accepted real query change runs guard/data and remounts',()=>{assert.equal(query.search,'?mode=2');assert.equal(count(query,'home-data'),count(blocked,'home-data')+1);assert.equal(count(query,'home-init'),count(blocked,'home-init')+1);assert.equal(count(query,'home-guard'),count(blocked,'home-guard')+1);return query;});
 await p.getByTestId('slow').click();await p.waitForFunction(()=>globalThis.__events.filter(e=>e==='slow-start').length===2);await p.getByTestId('other').click();await p.getByRole('heading',{name:'Other fixture'}).waitFor();await p.waitForTimeout(1000);const other=await snap();entry.other=other;
 await check('superseded real route aborts pending load and commits newer route',()=>{assert.equal(count(other,'slow-abort'),2);assert.ok(!other.events.includes('slow-end'));assert.ok(other.events.includes('other-guard'));assert.ok(other.events.includes('other-data'));assert.match(p.url(),/\/other$/);return other.events;});
 await check('no runtime errors',()=>assert.deepEqual(errors,[]));
 }catch(e){entry.failure=String(e.stack||e);console.log(kind,'workflow failure',entry.failure)}
 finally{await ctx.close();await app.close();}
 entry.status=entry.failure||cases.some(c=>c.status==='fail')?'fail':'pass';entry.errors=errors;
 await writeFile(join(here,'hash-anchor-fixture.json'),JSON.stringify(out,null,2));
}}finally{await browser.close();}
