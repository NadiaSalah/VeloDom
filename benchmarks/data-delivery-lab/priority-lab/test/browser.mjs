import {createAtlasServer} from '../server.mjs';
import {chromium} from '../../../atlas-market/shared/node_modules/playwright/index.mjs';
import provider from '../../../atlas-market/shared/node_modules/@sparticuz/chromium/build/index.js';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:await provider.executablePath(),args:provider.args});
const results={};
async function run(kind){
 const instance=createAtlasServer({dist:fileURLToPath(new URL(`../${kind}/dist/`,import.meta.url))});await new Promise(ok=>instance.server.listen(0,'127.0.0.1',ok));const base=`http://127.0.0.1:${instance.server.address().port}`;
 const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[],api=[],inflight=[];page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.url().includes('/api/')){const entry={method:r.request().method(),path:r.url().slice(base.length),status:r.status(),bytes:0};api.push(entry);inflight.push(r.body().then(b=>entry.bytes=b.length).catch(()=>{}));}});
 const by=id=>page.getByTestId(id);
 const eventually=async(fn)=>{for(let i=0;i<100;i++){if(await fn())return;await page.waitForTimeout(30);}throw Error('Expected state not reached');};
 const ids=()=>by('product-card').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.id)));
 const summary={api,errors};results[kind]=summary;
 try{
  await page.goto(base);await by('product-card').first().waitFor();await eventually(async()=>await by('result-count').innerText()==='1200'&&await by('category').locator('option').count()===7);assert.equal(await by('product-card').count(),24);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await Promise.all(inflight);summary.initial=api.map(entry=>({...entry}));
  if(kind==='paged'){assert.equal(summary.initial.length,2);assert.ok(summary.initial.every(e=>e.path.startsWith('/api/catalog')));assert.ok(summary.initial.every(e=>e.bytes<4000));}else{assert.deepEqual(summary.initial.map(e=>e.path),['/api/products']);assert.ok(summary.initial[0].bytes>100000);}
  await by('next-page').click();await eventually(async()=>(await ids())[0]===25);await by('prev-page').click();await eventually(async()=>(await ids())[0]===1);
  await by('category').selectOption('Home');await eventually(async()=>await by('result-count').innerText()==='200');await by('sort').selectOption('price-desc');await eventually(async()=>(await ids())[0]!==1);await by('search').fill('Amber Lamp 0001');await eventually(async()=>await by('result-count').innerText()==='1'&&(await ids())[0]===1);
  await by('product-name').click();await by('detail').waitFor();await eventually(async()=>(await by('detail').innerText()).includes('Model 1.'));await by('detail').getByTestId('add').click();await by('nav-cart').click();await by('cart-row').waitFor();assert.equal(await by('cart-count').innerText(),'1');await by('quantity').fill('2');await by('quantity').blur();await eventually(async()=>await by('subtotal').innerText()==='$10.36');
  await page.reload();await by('cart-row').waitFor();assert.equal(await by('cart-count').innerText(),'2');assert.equal(await by('subtotal').innerText(),'$10.36');
  await by('nav-catalog').click();await by('product-card').first().waitFor();await eventually(async()=>(await ids()).length===24);await by('product-card').nth(1).getByTestId('add').click();await by('nav-cart').click();await eventually(async()=>await by('cart-row').count()===2);await by('cart-row').filter({hasText:'Amber Mug 0002'}).getByTestId('remove').click();assert.equal(await by('cart-count').innerText(),'2');
  const posted=page.waitForResponse(r=>r.url().endsWith('/api/orders')&&r.request().method()==='POST');await by('checkout').click();assert.equal((await posted).status(),201);await by('receipt').waitFor();const receipt=await by('receipt').innerText();assert.equal(await by('cart-count').innerText(),'0');
  await by('nav-orders').click();await by('order-row').waitFor();assert.ok(receipt.includes((await by('order-row').locator('strong').innerText()).trim()));await by('nav-dashboard').click();await by('dashboard').waitFor();await eventually(async()=>(await by('dashboard').innerText()).includes('1200'));assert.ok((await by('dashboard').innerText()).includes('Units in stock'));
  if(kind==='paged'){
    await by('nav-catalog').click();await by('product-card').first().waitFor();const cancelled=[];page.on('requestfailed',r=>{if(r.url().includes('/api/catalog?'))cancelled.push(r.url());});
    let observedSlow=false;await page.route('**/api/catalog?*',async route=>{const q=new URL(route.request().url()).searchParams.get('search');if(q==='Amber'){observedSlow=true;await new Promise(ok=>setTimeout(ok,300));}try{await route.continue();}catch{}});
    await by('search').fill('Amber');await eventually(async()=>observedSlow);await by('search').fill('Birch');await eventually(async()=>await by('result-count').innerText()==='120'&&(await by('product-card').first().innerText()).includes('Birch'));await page.waitForTimeout(450);assert.ok((await by('product-card').first().innerText()).includes('Birch'));assert.equal(await by('result-count').innerText(),'120');summary.race={observedSlow,staleSuppressed:true,failedRequests:cancelled};await page.unroute('**/api/catalog?*');
    assert.ok(api.every(e=>e.path!=='/api/products'),'unexpected full catalog fetched');assert.ok(api.some(e=>e.path==='/api/catalog/metrics'));assert.ok(api.some(e=>e.path==='/api/products/1'));
  }
  await page.setViewportSize({width:1440,height:900});await by('nav-catalog').click();await by('catalog').waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);await Promise.all(inflight);summary.status='pass';console.log(kind,'PASS',JSON.stringify(summary.initial),summary.race||'');
 }catch(e){summary.status='fail';summary.error=String(e.stack||e);console.error(kind,summary.error);}finally{await page.close();await instance.close();}
}
try{for(const kind of ['baseline','paged'])await run(kind);}finally{await browser.close();await writeFile(new URL('../browser-results.json',import.meta.url),JSON.stringify(results,null,2));}
assert.ok(Object.values(results).every(r=>r.status==='pass'));
