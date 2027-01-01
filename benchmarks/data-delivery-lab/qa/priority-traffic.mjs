import {chromium} from '../../atlas-market/shared/node_modules/playwright/index.mjs';
import binary from '../../atlas-market/shared/node_modules/@sparticuz/chromium/build/index.js';
import {createAtlasServer,productSeed} from '../priority-lab/server.mjs';
import {start,expectIDs,expectText,wait} from './functional.mjs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url)),root=dirname(here),seed=productSeed(),out={startedAt:new Date().toISOString(),variants:{}};
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args,headless:true});
try{for(const kind of ['baseline','paged']){
 const app=await start(join(root,'priority-lab',kind,'dist'),createAtlasServer),ctx=await browser.newContext({viewport:{width:390,height:844}}),page=await ctx.newPage(),requests=[],errors=[],cases=[],steps=[];
 page.on('response',r=>{const u=new URL(r.url());if(u.pathname.startsWith('/api/'))requests.push({path:u.pathname+u.search,status:r.status(),bytes:Number(r.headers()['content-length']||0),method:r.request().method()})});page.on('pageerror',e=>errors.push(String(e)));
 const recordStep=async(name,fn)=>{const n=requests.length;try{await fn();await page.waitForTimeout(150);const r=requests.slice(n);steps.push({name,status:'pass',requests:r,bodyBytes:r.reduce((a,x)=>a+x.bytes,0)});console.log(kind,'PASS',name,r.map(x=>x.path));}catch(e){steps.push({name,status:'fail',error:String(e.stack||e),requests:requests.slice(n)});console.log(kind,'FAIL',name,String(e));}};
 const expectCatalog=async(p)=>{await wait(page,'catalog');await expectIDs(page,p.slice(0,24).map(x=>x.id));};
 try{
 await recordStep('initial 24 cards',async()=>{await page.goto(app.base,{waitUntil:'domcontentloaded'});await expectCatalog(seed);});
 const initial=steps[0].requests;if(kind==='paged'){assert.equal(initial.filter(x=>x.path.startsWith('/api/catalog?')).length,1);assert.equal(initial.filter(x=>x.path==='/api/catalog/meta').length,1);assert.equal(initial.filter(x=>x.path==='/api/products').length,0);}else assert.equal(initial.filter(x=>x.path==='/api/products').length,1);
 const amber=seed.filter(p=>p.name.includes('Amber'));
 await recordStep('search Amber',async()=>{await page.getByTestId('search').fill('Amber');await expectCatalog(amber);await expectText(page,'result-count',/120/);});
 await recordStep('search page 2',async()=>{await page.getByTestId('next-page').click();await expectIDs(page,amber.slice(24,48).map(x=>x.id));});
 const home=amber.filter(p=>p.category==='Home').sort((a,b)=>b.price-a.price||a.id-b.id);
 await recordStep('category Home and price desc',async()=>{await page.getByTestId('category').selectOption('Home');await page.getByTestId('sort').selectOption('price-desc');await expectCatalog(home);});
 await recordStep('reset search, category, sort',async()=>{await page.getByTestId('search').fill('');await page.getByTestId('category').selectOption('all');await page.getByTestId('sort').selectOption('id');await expectCatalog(seed);});
 await recordStep('product detail and add',async()=>{await page.getByTestId('product-card').first().getByTestId('product-name').click();await wait(page,'detail');await page.waitForFunction(name=>document.querySelector('[data-testid=detail]')?.textContent.includes(name),seed[0].name,{timeout:8000});await page.getByTestId('detail').getByTestId('add').click();await expectText(page,'cart-count',/\b1\b/);});
 await recordStep('cart selected product',async()=>{await page.getByTestId('nav-cart').click();await wait(page,'cart');await page.locator('[data-testid=cart-row][data-id="1"]').waitFor();await expectText(page,'subtotal',/5\.18/);});
 await recordStep('checkout and stock receipt',async()=>{const r=page.waitForResponse(r=>r.url().endsWith('/api/orders')&&r.request().method()==='POST');await page.getByTestId('checkout').click();const resp=await r;assert.equal(resp.status(),201);const {order}=await resp.json();assert.equal(order.total,seed[0].price);await expectText(page,'receipt',new RegExp(order.id));await expectText(page,'cart-count',/\b0\b/);});
 await recordStep('dashboard metrics',async()=>{await page.getByTestId('nav-dashboard').click();await wait(page,'dashboard');assert.match(await page.getByTestId('dashboard').innerText(),/1[,.]?200/);});
 await recordStep('return to catalog with current stock',async()=>{await page.getByTestId('nav-catalog').click();await expectCatalog(seed);});
 if(kind==='paged')await recordStep('rapid search late response cannot overwrite newer results',async()=>{
  await page.route(u=>u.pathname==='/api/catalog'&&u.searchParams.get('search')==='Amber',async r=>{await new Promise(ok=>setTimeout(ok,600));try{await r.continue();}catch{}});
  await page.getByTestId('search').fill('Amber');await page.waitForTimeout(100);await page.getByTestId('search').fill('Birch');await expectCatalog(seed.filter(p=>p.name.includes('Birch')));await page.waitForTimeout(800);await expectCatalog(seed.filter(p=>p.name.includes('Birch')));
 });
 const forbiddenFull=requests.filter(x=>x.path==='/api/products');
 if(kind==='paged')assert.equal(forbiddenFull.length,0,'paged app silently fetched complete catalog');
 assert.deepEqual(errors,[]);
 }catch(e){cases.push({name:'traffic contract',status:'fail',error:String(e.stack||e)});}
 finally{await ctx.close();await app.close();}
 out.variants[kind]={steps,cases,errors,status:steps.every(s=>s.status==='pass')&&cases.every(s=>s.status==='pass')?'pass':'fail',totalAPIResponseBodyBytes:requests.reduce((a,x)=>a+x.bytes,0),requests};await writeFile(join(here,'priority-traffic.json'),JSON.stringify(out,null,2));
}}finally{await browser.close();}
