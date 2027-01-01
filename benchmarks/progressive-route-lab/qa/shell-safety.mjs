import {chromium} from '../../atlas-market/shared/node_modules/playwright/index.mjs';
import binary from '../../atlas-market/shared/node_modules/@sparticuz/chromium/build/index.js';
import {start,expectIDs} from './functional.mjs';
import {writeFile,readFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
const here=dirname(fileURLToPath(import.meta.url)),root=dirname(here);
const names=process.argv.slice(2).length?process.argv.slice(2):['velodom','react','vue','svelte','angular'];
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args,headless:true});
let results;try{results=JSON.parse(await readFile(join(here,'shell-safety-results.json'),'utf8'));}catch{results={startedAt:new Date().toISOString(),apps:{}};}
try{for(const name of names){
 let dist=join(root,'shell-lab',name,'dist');if(existsSync(join(dist,'browser','index.html')))dist=join(dist,'browser');
 const app=await start(dist),cases=results.apps[name]=[];
 for(const mode of ['javascript-disabled','entry-blocked','normal']){
  const ctx=await browser.newContext({javaScriptEnabled:mode!=='javascript-disabled',viewport:{width:390,height:844}}),page=await ctx.newPage(),api=[];
  page.on('request',r=>{if(r.url().includes('/api/'))api.push(r.url())});
  try{
   if(mode==='entry-blocked')await page.route(/\.m?js(?:\?|$)/,r=>r.abort());
   await page.goto(app.base,{waitUntil:'domcontentloaded'});
   if(mode==='normal'){
    await expectIDs(page,Array.from({length:24},(_,i)=>i+1));
    await page.locator('#atlas-shell').waitFor({state:'hidden',timeout:8000});
    assert.equal(await page.getByTestId('search').count(),1);
    assert.equal((await page.getByTestId('product-card').count()),24);
    assert.ok(api.some(x=>x.endsWith('/api/products')));
   }else{
    await page.locator('#atlas-shell').waitFor({state:'visible'});
    assert.ok((await page.locator('#atlas-shell').innerText()).includes('Atlas Market'));
    assert.equal(await page.getByTestId('search').count(),0);
    assert.equal(await page.getByTestId('product-card').count(),0);
    assert.equal(api.length,0);
    if(mode==='javascript-disabled')assert.match(await page.locator('body').innerText(),/requires JavaScript/i);
   }
   cases.push({mode,status:'pass',apiRequests:api.length});
  }catch(e){cases.push({mode,status:'fail',error:String(e.stack||e),apiRequests:api.length});}
  finally{await ctx.close();}
 }
 await app.close();console.log(name,cases.map(x=>x.mode+': '+x.status));await writeFile(join(here,'shell-safety-results.json'),JSON.stringify(results,null,2));
}}finally{await browser.close();}
