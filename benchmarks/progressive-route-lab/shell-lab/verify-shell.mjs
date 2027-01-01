import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { createAtlasServer } from '../../atlas-market/shared/server.mjs';
import { chromium } from '../../atlas-market/shared/node_modules/playwright/index.mjs';

const browser=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
const results=[];
for(const name of ['velodom','react','vue','svelte','angular']){
 const instance=createAtlasServer({dist:resolve(name,'dist',name==='angular'?'browser':'')});
 await new Promise(resolve=>instance.server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+instance.server.address().port;
 let noJS, blocked, live;
 try{
   noJS=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
   const p=await noJS.newPage(); await p.goto(url);
   assert.equal(await p.locator('#atlas-shell').isVisible(),true);
   assert.equal(await p.locator('[data-atlas-root]').isVisible(),false);
   assert.equal(await p.locator('#atlas-shell input,#atlas-shell select,#atlas-shell button,#atlas-shell a,#atlas-shell [data-testid]').count(),0);
   assert.match(await p.locator('#atlas-shell noscript').textContent(),/requires JavaScript/);
   blocked=await browser.newContext();
   const b=await blocked.newPage();
   await b.route('**/*',r=>r.request().resourceType()==='script'&&!r.request().url().endsWith('shell-guard.js')?r.abort():r.continue());
   await b.goto(url);
   await b.getByRole('status').filter({hasText:'could not start'}).waitFor({timeout:5000});
   assert.equal(await b.locator('#atlas-shell').isVisible(),true);
   live=await browser.newContext({viewport:{width:390,height:844}});
   const page=await live.newPage(); const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   let release; const gate=new Promise(resolve=>{release=resolve;});
   await page.route('**/api/products',async r=>{await gate; await r.continue();});
   try{
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.getByTestId('catalog').waitFor({timeout:7000});
    assert.equal(await page.locator('#atlas-shell').count(),0);
    assert.equal(await page.locator('[data-atlas-root]').isVisible(),true);
    assert.equal(await page.locator('.catalog-loading').isVisible(),true);
    assert.equal(await page.getByTestId('product-card').count(),0);
    assert.equal(await page.locator('header').count(),1);
    assert.ok((await page.locator('.catalog-loading').boundingBox()).height>=.64*844);
   }finally{release();}
   await page.getByTestId('product-card').first().waitFor({timeout:7000});
   assert.equal(await page.getByTestId('product-card').count(),24);
   assert.equal(await page.locator('.catalog-loading').count(),0);
   assert.equal(await page.getByTestId('nav-cart').count(),1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);
   results.push({name,passed:true});
 }catch(error){results.push({name,passed:false,error:error.stack});}
 finally{await noJS?.close();await blocked?.close();await live?.close();await instance.close();}
}
await browser.close();console.log(JSON.stringify(results,null,2));if(results.some(r=>!r.passed))process.exitCode=1;
