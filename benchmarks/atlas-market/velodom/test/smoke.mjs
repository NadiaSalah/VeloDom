import {createAtlasServer} from '../../shared/server.mjs';
import {chromium} from '../../shared/node_modules/playwright/index.mjs';
import chromiumProvider from '../../shared/node_modules/@sparticuz/chromium/build/index.js';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const {server,close}=createAtlasServer({dist:fileURLToPath(new URL('../dist',import.meta.url))});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base=`http://127.0.0.1:${server.address().port}`;
let browser;
try{
  browser=await chromium.launch({headless:true,executablePath:await chromiumProvider.executablePath(),args:chromiumProvider.args});
  const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  const by=id=>page.getByTestId(id);
  const eventually=async(fn)=>{for(let i=0;i<40;i++){if(await fn())return;await page.waitForTimeout(50);}throw Error('Expected state did not become visible');};
  await page.goto(base);await by('product-card').first().waitFor();assert.equal(await by('product-card').count(),24);assert.equal(await by('result-count').innerText(),'1200');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
  await by('next-page').click();await eventually(async()=>await by('page-number').innerText()==='2');assert.equal(await by('product-card').first().getAttribute('data-id'),'25');await by('prev-page').click();
  await by('category').selectOption('Home');await eventually(async()=>await by('result-count').innerText()==='200');await by('sort').selectOption('price-desc');await eventually(async()=>await by('product-card').count()===24);let ids=await by('product-card').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.id)));assert.ok(ids[0]!==1);
  await by('search').fill('Amber Lamp 0001');await eventually(async()=>await by('result-count').innerText()==='1');await by('product-name').click();await by('detail').waitFor();assert.ok((await by('detail').innerText()).includes('Amber Lamp 0001'));await by('detail').getByTestId('add').click();await by('nav-cart').click();await by('cart').waitFor();assert.equal(await by('cart-count').innerText(),'1');
  await by('quantity').fill('2');await by('quantity').blur();await eventually(async()=>await by('cart-count').innerText()==='2');assert.equal(await by('subtotal').innerText(),'$10.36');await page.reload();await by('cart-row').waitFor();assert.equal(await by('cart-count').innerText(),'2');
  let r=page.waitForResponse(r=>r.url().endsWith('/api/orders')&&r.request().method()==='POST');await by('checkout').click();assert.equal((await r).status(),201);await by('receipt').waitFor();let receipt=await by('receipt').innerText();assert.equal(await by('cart-count').innerText(),'0');
  await by('nav-orders').click();await by('order-row').waitFor();assert.ok(receipt.includes((await by('order-row').locator('strong').innerText()).trim()));
  await by('nav-dashboard').click();await by('dashboard').waitFor();assert.ok((await by('dashboard').innerText()).includes('1200'));assert.deepEqual(errors,[]);
  await page.setViewportSize({width:1440,height:900});await by('nav-catalog').click();await by('catalog').waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
  console.log('PASS: 1200 products, 24/page, pagination, category, sort, search, detail, cart quantity, reload, checkout HTTP 201, receipt, orders, dashboard, desktop/mobile no overflow, zero uncaught errors');
}finally{if(browser)await browser.close();await close();}
