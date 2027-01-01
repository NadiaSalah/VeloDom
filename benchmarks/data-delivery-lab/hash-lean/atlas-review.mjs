import {chromium} from '../../atlas-market/shared/node_modules/playwright/index.mjs';
import binary from '../../atlas-market/shared/node_modules/@sparticuz/chromium/build/index.js';
import {start,wait} from '../qa/functional.mjs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url));
const app=await start(join(here,'atlas','dist'));
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args,headless:true});
const ctx=await browser.newContext({viewport:{width:390,height:844}});
const p=await ctx.newPage(),requests=[],responses=[],errors=[],actions=[];
const cdp=await ctx.newCDPSession(p);
await cdp.send('Network.enable');
await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
p.on('request',r=>{if(new URL(r.url()).pathname==='/api/products')requests.push({method:r.method(),url:r.url()});});
p.on('response',r=>{if(new URL(r.url()).pathname==='/api/products')responses.push({status:r.status(),bytes:r.headers()['content-length']});});
p.on('pageerror',e=>errors.push(String(e)));
async function action(name,fn){const before=requests.length;await fn();await p.waitForTimeout(120);actions.push({name,hash:new URL(p.url()).hash,requests:requests.length-before});}
try{
 await p.goto(app.base,{waitUntil:'domcontentloaded'});await wait(p,'catalog');await p.waitForFunction(()=>document.querySelectorAll('[data-testid=product-card]').length===24);
 assert.equal(requests.length,1);
 await action('detail 1',async()=>{await p.getByTestId('product-card').first().getByTestId('product-name').click();await wait(p,'detail');});
 await action('catalog 1',async()=>{await p.getByTestId('nav-catalog').click();await wait(p,'catalog');});
 await action('detail 2',async()=>{await p.getByTestId('product-card').first().getByTestId('product-name').click();await wait(p,'detail');});
 await action('catalog 2',async()=>{await p.getByTestId('nav-catalog').click();await wait(p,'catalog');});
 await action('back to detail',async()=>{await p.goBack();await wait(p,'detail');});
 await action('forward to catalog',async()=>{await p.goForward();await wait(p,'catalog');});
 assert.deepEqual(actions.map(x=>x.requests),[0,0,0,0,0,0]);assert.equal(requests.length,1);assert.deepEqual(errors,[]);
 console.log('PASS one cold GET, zero warm GETs in six native fragment actions');
}catch(e){errors.push(String(e.stack||e));process.exitCode=1;}
finally{await writeFile(join(here,'atlas-review.json'),JSON.stringify({requests,responses,actions,errors},null,2));await ctx.close();await browser.close();await app.close();}
