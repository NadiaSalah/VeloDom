import {chromium} from '../../atlas-market/shared/node_modules/playwright/index.mjs';
import binary from '../../atlas-market/shared/node_modules/@sparticuz/chromium/build/index.js';
import {start,expectIDs,expectText,wait} from './functional.mjs';
import {productSeed} from '../../atlas-market/shared/server.mjs';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url)),root=dirname(here),manifest=JSON.parse(await readFile(join(here,'manifest.json'),'utf8')),seed=productSeed(),ids=seed.slice(0,24).map(p=>p.id);
const casesOut={startedAt:new Date().toISOString(),variants:{}};
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args,headless:true});
async function check(cases,name,fn){try{cases.push({name,status:'pass',evidence:await fn()??'ok'});console.log('PASS',name)}catch(e){cases.push({name,status:'fail',error:String(e.stack||e)});console.log('FAIL',name,String(e));}}
try{for(const [name,path] of Object.entries(manifest.cohorts['native-hash-scope'].variants)){
 const dist=resolve(root,path),cases=[],entry=casesOut.variants[name]={cases};
 if(!existsSync(join(dist,'index.html'))){entry.status='skip';entry.reason='missing dist';continue;}
 const app=await start(dist),ctx=await browser.newContext({viewport:{width:390,height:844}}),page=await ctx.newPage();let requests=[],errors=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{const u=new URL(r.url());if(u.pathname==='/api/products')requests.push({path:u.pathname+u.search,status:r.status(),bytes:Number(r.headers()['content-length']||0)})});
 const catalog=async()=>{await wait(page,'catalog');await expectIDs(page,ids);};
 const detail=async()=>{await wait(page,'detail');await page.waitForFunction(name=>document.querySelector('[data-testid=detail]')?.textContent.includes(name),seed[0].name,{timeout:8000});};
 try{
 await page.goto(app.base,{waitUntil:'domcontentloaded'});await catalog();await page.waitForTimeout(150);
 await check(cases,'fresh catalog request and true native anchors',async()=>{assert.equal(requests.length,1);assert.match(await page.getByTestId('product-card').first().getByTestId('product-name').getAttribute('href'),/^#product\/1$/);assert.equal(await page.getByTestId('nav-catalog').getAttribute('href'),'#catalog');await page.evaluate(()=>window.__qaHeader=document.querySelector('header'));return requests[0];});
 await page.getByTestId('product-card').first().getByTestId('product-name').click();await detail();await page.getByTestId('detail').getByTestId('add').click();await expectText(page,'cart-count',/\b1\b/);
 await page.getByTestId('nav-catalog').click();await catalog();await expectText(page,'cart-count',/\b1\b/);
 await page.goBack();await detail();await expectText(page,'cart-count',/\b1\b/);
 await page.goForward();await catalog();await expectText(page,'cart-count',/\b1\b/);
 await page.goBack();await detail();await page.goBack();await catalog();await expectText(page,'cart-count',/\b1\b/);await page.waitForTimeout(200);
 const history={url:page.url(),requests:[...requests],sameHeader:await page.evaluate(()=>window.__qaHeader===document.querySelector('header'))};entry.nativeHistory=history;
 await check(cases,'native anchor + back/forward navigation retains cart and correct view',()=>{assert.equal(new URL(page.url()).hash,'');return {cartCount:1,url:page.url()}});
 await check(cases,'same-page scope preserved, no redundant catalog GETs',()=>{assert.equal(history.sameHeader,true,'persistent DOM header was remounted');assert.equal(history.requests.length,1,'expected one initial request only');return {sameHeader:history.sameHeader,requests:history.requests}});
 // A full query navigation must start a fresh document/data read; not a same-page hash change.
 const before=requests.length;await page.goto(app.base+'/?probe=changed#catalog',{waitUntil:'domcontentloaded'});await catalog();await expectText(page,'cart-count',/\b1\b/);
 await check(cases,'fresh query document reload still fetches catalog once',()=>{assert.equal(requests.length,before+1);assert.equal(new URL(page.url()).search,'?probe=changed');return {newRequests:requests.slice(before)}});
 await check(cases,'no browser runtime errors',()=>assert.deepEqual(errors,[]));
 }catch(e){entry.failure=String(e.stack||e);console.log('workflow fail',name,entry.failure);}
 finally{entry.requests=requests;entry.errors=errors;await ctx.close();await app.close();}
 entry.status=entry.failure||cases.some(x=>x.status==='fail')?'fail':'pass';
 await writeFile(join(here,'hash-safety.json'),JSON.stringify(casesOut,null,2));console.log(name,entry.status);
}}finally{await browser.close();}
