import assert from 'node:assert/strict';
import {createAtlasServer} from '../../shared/server.mjs';
import {chromium} from '../../shared/node_modules/playwright/index.mjs';
import chromiumBin from '../../shared/node_modules/@sparticuz/chromium/build/index.js';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
const instance=createAtlasServer({dist:fileURLToPath(new URL('../dist',import.meta.url))});
instance.server.listen(0,'127.0.0.1');await once(instance.server,'listening');const base='http://127.0.0.1:'+instance.server.address().port;let browser;
try {
 browser=await chromium.launch({executablePath:await chromiumBin.executablePath(),args:chromiumBin.args,headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));const t=id=>page.getByTestId(id);
 await page.goto(base,{waitUntil:'networkidle'});await t('product-card').first().waitFor();
 assert.equal(await t('product-card').count(),24);assert.match(await t('result-count').innerText(),/1200/);
 await t('next-page').click();assert.match(await t('page-number').innerText(),/Page 2/);assert.equal(await t('product-card').first().getAttribute('data-id'),'25');await t('prev-page').click();
 await t('search').fill('mug');assert.match(await t('result-count').innerText(),/^200 /);await t('category').selectOption('Kitchen');assert.match(await t('result-count').innerText(),/^200 /);
 await t('sort').selectOption('price-desc');let price=await t('product-card').first().locator('.price').innerText();let next=await t('product-card').nth(1).locator('.price').innerText();assert(Number(price.slice(1))>=Number(next.slice(1)));
 await t('search').fill('xyz-no-match');assert.equal(await t('product-card').count(),0);await t('search').fill('');await t('category').selectOption('all');await t('sort').selectOption('id');
 await t('product-name').first().click();await t('detail').waitFor();assert.match(await t('detail').innerText(),/Amber Lamp 0001/);await t('add').click();await t('nav-cart').click();await t('cart-row').waitFor();assert.equal(await t('cart-count').innerText(),'1');
 await t('quantity').fill('2');assert.equal(await t('cart-count').innerText(),'2');assert.match(await t('subtotal').innerText(),/10.36/);
 await page.reload({waitUntil:'networkidle'});await t('cart-row').waitFor();assert.equal(await t('quantity').inputValue(),'2');
 await t('remove').click();assert.equal(await t('cart-row').count(),0);await t('nav-catalog').click();await t('product-card').first().waitFor();await t('add').first().click();await t('nav-cart').click();
 const response=page.waitForResponse(r=>r.url().endsWith('/api/orders')&&r.request().method()==='POST');await t('checkout').click();assert.equal((await response).status(),201);await t('receipt').waitFor();const receipt=await t('receipt').innerText();assert.equal(await t('cart-count').innerText(),'0');
 await t('nav-orders').click();await t('order-row').waitFor();assert(receipt.includes((await t('order-row').locator('strong').innerText())));
 await t('nav-dashboard').click();await t('dashboard').waitFor();assert.match(await t('dashboard').innerText(),/1200/);
 await t('nav-catalog').click();const desktop=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert(desktop.scroll<=desktop.width);
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(100);const mobile=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert(mobile.scroll<=mobile.width);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({result:'PASS',desktop,mobile,receipt,checks:['24 cards','1200 initial','next/prev','search 200','category 200','sort descending','empty','detail','add','quantity','subtotal','reload','remove','checkout HTTP 201','receipt','orders','dashboard','no page errors']},null,2));
} finally {if(browser)await browser.close();await instance.close();}
