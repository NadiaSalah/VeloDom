/** Real-browser smoke for the prefixed, deployable learning-site output. */
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { createStaticServer } from './static-server.mjs';
import { readLessons } from '../../../examples/velodom-blog/tools/lesson-source.mjs';
import { fileURLToPath } from 'node:url';
import {readdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
const dist=fileURLToPath(new URL('../../../examples/velodom-blog/dist',import.meta.url));
const server=await createStaticServer(dist,{mountPath:'/VeloDom/',notFoundPage:'404.html'});
let browser;
try {
 browser=await chromium.launch({headless:true,
   ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
   args:['--no-sandbox','--disable-dev-shm-usage']});
} catch(error) { await server.close(); throw error; }
const lessons=await readLessons();
const evidence={browser:browser.version(),cases:[],errors:[],expectedDiagnostics:[],badRequests:[],routes:[]};
try{
 const page=await browser.newPage({viewport:{width:1440,height:960}});
 page.setDefaultTimeout(12000);
 page.on('pageerror',e=>evidence.errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error'){const text=m.text();if(text.includes('VD_REQUEST_FAILED')&&text.includes('Article list is temporarily unavailable.'))evidence.expectedDiagnostics.push(text);else if(text.includes('404 (Not Found)')&&page.url().includes('/not-a-lesson'))evidence.expectedDiagnostics.push(text);else evidence.errors.push(text)}});
 page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(server.origin)&&!r.url().includes('/not-a-lesson'))evidence.badRequests.push({url:r.url(),status:r.status()})});
 const base=server.origin+'/VeloDom/';
 const test=async(name,fn)=>{try{await fn();evidence.cases.push({name,pass:true})}catch(e){evidence.cases.push({name,pass:false,error:e.message});console.log('FAIL',name,e.message,'URL',page.url())}};
 await test('home user entry, all primary links base-prefixed',async()=>{
  await page.goto(base);
  await page.locator('nav a').filter({hasText:'Guides'}).first().waitFor({state:'visible'});
  for(const label of ['Learn','Guides','Playground','API','Single-file']){
   const href=await page.locator('nav a').filter({hasText:label}).first().getAttribute('href');
   assert.ok(href.startsWith('/VeloDom/'),label+': '+href);
  }
  assert.equal(await page.locator('a.feature-card').count(),15);
 });
 await test('Guide navigation, canonical feature lesson anchors and key content',async()=>{
  await page.locator('nav a').filter({hasText:'Guides'}).first().click();
  await page.getByRole('heading',{name:/Pages stay visible/}).waitFor();
  assert.match(page.url(),/\/VeloDom\/features/);
  for(const item of lessons.features){assert.equal(await page.locator('#'+item.id).count(),1,item.id)}
  assert.match(await page.locator('#production').innerText(),/routePreload/);
  assert.match(await page.locator('#requests').innerText(),/duplicate native submit/);
  assert.match(await page.locator('#cache').innerText(),/scoped live delivery/i);
  assert.match(await page.locator('#routing').innerText(),/including clearing/);
 });
 await test('sidebar fragment nav and history retain real lesson nodes',async()=>{
  const prior=await page.locator('#routing').elementHandle();
  await page.locator('aside a[href$="#routing"]').click();
  await page.waitForURL('**/VeloDom/features#routing');
  await page.locator('aside a[href$="#cache"]').click();
  await page.waitForURL('**/VeloDom/features#cache');
  assert.equal(await prior.evaluate(e=>e.isConnected),true);
  await page.goBack();
  await page.waitForURL('**/VeloDom/features#routing');
  assert.equal(await prior.evaluate(e=>e.isConnected),true);
 });
 await test('API navigation, reference anchors and reload under base path',async()=>{
  await page.locator('nav a').filter({hasText:'API'}).first().click();
  await page.waitForURL('**/VeloDom/reference');
  await page.getByRole('heading',{name:/One public contract/}).waitFor();
  for(const item of lessons.reference){assert.equal(await page.locator('#'+item.id).count(),1,item.id)}
  await page.reload();await page.getByRole('heading',{name:/One public contract/}).waitFor();
  assert.match(page.url(),/\/VeloDom\/reference/);
 });
 await test('Playground named requests and state',async()=>{
  await page.locator('nav a').filter({hasText:'Playground'}).first().click();
  await page.waitForURL('**/VeloDom/playground');
  await page.getByRole('heading',{name:/Read the HTML/}).waitFor();
  await page.locator('nav a').filter({hasText:'Playground'}).first().waitFor({state:'visible'});
  const inc=page.locator('[data-demo-action=state-increment]');
  await inc.waitFor();
  await inc.click();assert.match(await inc.innerText(),/1/);
  await page.locator('[data-demo-action=list-success]').click();
  await page.locator('[data-demo-list-success]').waitFor({state:'visible'});
  await page.locator('[data-demo-action=list-empty]').click();
  await page.locator('[data-demo-list-empty]').waitFor({state:'visible'});
  await page.locator('[data-demo-action=list-error]').click();
  await page.locator('#request [role=alert]').waitFor({state:'visible'});assert.match(await page.locator('#request [role=alert]').innerText(),/temporarily unavailable/);
 });
 await test('Forms direct page and real step progression',async()=>{
  await page.goto(base+'forms/');
  await page.getByRole('heading',{name:/A bigger form/}).waitFor();
  await page.locator('#lesson-name').fill('Nadia');
  await page.getByRole('button',{name:'Continue to contacts'}).click();
  await page.getByRole('heading',{name:'Add contact emails'}).waitFor();
  await page.getByRole('textbox',{name:'Contact email 1'}).fill('one@example.test');
  await page.getByRole('button',{name:'Add another email'}).click();
  await page.getByRole('textbox',{name:'Contact email 2'}).fill('two@example.test');
  await page.getByRole('button',{name:'Review draft'}).click();
  await page.getByRole('heading',{name:/Review only/}).waitFor();
  assert.match(await page.getByRole('region',{name:'Draft review'}).innerText(),/two@example.test/);
 });
 await test('single-file route from native navigation',async()=>{
  await page.locator('nav a').filter({hasText:'Single-file'}).first().click();
  await page.waitForURL('**/VeloDom/single-file');
  assert.ok(await page.locator('main').isVisible());
 });
 await test('dynamic article direct load and recovery link',async()=>{
  await page.goto(base+'blog/posts/html-first/');
  await page.getByRole('heading',{name:'HTML-first is the center of VeloDom'}).waitFor();
  await page.getByRole('button',{name:'Reload lesson'}).click();
  await page.getByRole('heading',{name:'HTML-first is the center of VeloDom'}).waitFor();
  await page.getByRole('link',{name:/Learning path/}).click();
  await page.waitForURL('**/VeloDom/');
 });
 await test('GitHub Pages 404 fallback retains base and return navigation',async()=>{
  const response=await page.goto(base+'not-a-lesson/');
  assert.equal(response.status(),404);
  await page.getByRole('heading',{name:/This lesson has moved/}).waitFor();
  await page.getByRole('link',{name:'Browse the reference'}).click();
  await page.getByRole('heading',{name:/Pages stay visible/}).waitFor();
 });
 await test('mobile menu and base navigation',async()=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(base);
  await page.getByLabel('Open navigation menu').click();
  const guide=page.locator('details a').filter({hasText:'Guides'});
  await guide.waitFor({state:'visible'});await guide.click();
  await page.getByRole('heading',{name:/Pages stay visible/}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 });
 async function walk(dir){let out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);out.push(...(e.isDirectory()?await walk(p):[p]))}return out}
 const files=await walk(dist),html=files.filter(x=>x.endsWith('/index.html'));
 for(const file of html){const route=file.slice(dist.length+1,-'index.html'.length);const response=await fetch(base+route);const body=await response.text();evidence.routes.push({route,status:response.status,prefixedAssets:/\/VeloDom\/assets\//.test(body),rootAssets:/(?:href|src)="\/assets\//.test(body),canonical:body.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/)?.[1]??null})}
 evidence.totalJsBytes=(await Promise.all(files.filter(f=>/\.m?js$/.test(f)).map(async f=>(await readFile(f)).length))).reduce((a,b)=>a+b,0);
 evidence.budgetBytes=267*1024;
 await test('all generated documents resolve and JS ceiling',async()=>{assert.ok(evidence.routes.every(r=>r.status===200&&r.prefixedAssets&&!r.rootAssets));assert.ok(evidence.totalJsBytes<=evidence.budgetBytes)});
}finally{await browser.close();await server.close();console.log(JSON.stringify(evidence,null,2))}
if(evidence.cases.length!==11||evidence.cases.some(x=>!x.pass)||evidence.errors.length||evidence.badRequests.length)process.exitCode=1;
