const {chromium}=await import('playwright').catch(()=>import('../../repo/node_modules/playwright/index.mjs'));
const {default:binary}=await import('@sparticuz/chromium').catch(()=>import('../../qa/node_modules/@sparticuz/chromium/build/index.js'));
import {createLiveServer} from '../server.mjs';
import {writeFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url)),lab=dirname(here),out={startedAt:new Date().toISOString(),cases:[]},sleep=ms=>new Promise(r=>setTimeout(r,ms));
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args,headless:true});
async function fixture(mode){const app=createLiveServer({dist:join(lab,'apps','velodom','dist')});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+app.server.address().port,ctx=await browser.newContext();await ctx.addCookies([{name:'live_session',value:'alice',url:origin}]);const p=await ctx.newPage(),requests=[],errors=[];p.on('request',r=>{if(r.url().includes('/api/live/'))requests.push(r.url().replace(origin,''))});p.on('pageerror',e=>errors.push(String(e)));await p.goto(origin+'/?mode='+mode);await p.getByTestId('sync-status').filter({hasText:'fresh'}).waitFor({timeout:8000});return {app,origin,ctx,p,requests,errors};}
const ready=(p,scope)=>p.waitForFunction(scope=>document.querySelector('[data-testid=scope]')?.textContent===scope&&document.querySelector('[data-testid=sync-status]')?.textContent==='fresh',scope,{timeout:10000});
async function test(name,mode,fn){let f;try{f=await fixture(mode);const evidence=await fn(f);assert.deepEqual(f.errors,[]);out.cases.push({name,status:'pass',evidence});console.log('PASS',name);}catch(e){out.cases.push({name,status:'fail',error:String(e.stack||e)});console.log('FAIL',name,String(e))}finally{await f?.ctx.close();await f?.app.close();await writeFile(join(here,'adaptive-browser-races-results.json'),JSON.stringify(out,null,2));}}
try{
 for(const mode of ['snapshot','delta','adaptive'])await test('delayed '+mode+' old scope read cannot commit after Office switch',mode,async({app,origin,p,requests})=>{
  let captured=false,fulfilled=false,canceled=false;
  const endpoint=mode==='snapshot'?'snapshot':'delta';
  await p.route(u=>u.pathname==='/api/live/'+endpoint&&u.searchParams.get('scope')==='catalog-home',async route=>{captured=true;try{const res=await route.fetch();await sleep(700);await route.fulfill({response:res});fulfilled=true;}catch{canceled=true;}});
  app.commitMutation({tenant:'A',kind:'update',id:1,changes:{name:'Late home fixture'}});const end=Date.now()+5000;while(!captured&&Date.now()<end)await sleep(20);assert.equal(captured,true);
  await p.getByTestId('nav-office').click();await ready(p,'catalog-office');await sleep(850);
  assert.equal(await p.getByTestId('scope').innerText(),'catalog-office');assert.ok(!(await p.locator('body').innerText()).includes('Late home fixture'));assert.equal(app.diagnostics().activeConnections,1);assert.equal(app.diagnostics().connections[0].scope,'catalog-office');
  return {captured,fulfilled,canceled,connections:app.diagnostics().connections,requests};
 });
 for(const m of ['delta','adaptive'])await test('malformed '+m+' delta rejected and authoritative snapshot refetched',m,async({app,p,requests})=>{
 let intercepted=false;await p.route(u=>u.pathname==='/api/live/delta',async route=>{if(intercepted)return route.continue();intercepted=true;await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({kind:'delta',scope:'catalog-home',baseRevision:1,revision:2,upserts:[{id:1,name:'INJECTED FOREIGN'}],removed:[],total:1})});});
 app.commitMutation({tenant:'A',kind:'update',id:1,changes:{stock:87}});
 await p.waitForFunction(()=>document.querySelector('[data-testid=product-card][data-id="1"] [data-testid=row-stock]')?.textContent==='87'&&document.querySelector('[data-testid=sync-status]')?.textContent==='fresh',{}, {timeout:10000});assert.equal(intercepted,true);assert.ok(!(await p.locator('body').innerText()).includes('INJECTED FOREIGN'));assert.ok(requests.filter(x=>x.startsWith('/api/live/snapshot?')).length>=2);
 return {intercepted,snapshotResync:true,requests};
 });
 for(const m of ['delta','adaptive'])await test('wrong-scope '+m+' delta is terminal, clears private projection and stops requests',m,async({app,p,requests})=>{
 let intercepted=false;await p.route(u=>u.pathname==='/api/live/delta',async route=>{intercepted=true;await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({kind:'delta',scope:'catalog-office',baseRevision:1,revision:2,upserts:[],removed:[],total:200})});});
 app.commitMutation({tenant:'A',kind:'update',id:1,changes:{stock:88}});
 await p.waitForFunction(()=>document.querySelector('[data-testid=sync-status]')?.textContent==='error'&&document.querySelectorAll('[data-testid=product-card]').length===0,{}, {timeout:10000});
 assert.equal(intercepted,true);const n=requests.length;await sleep(500);assert.equal(requests.length,n);assert.equal(app.diagnostics().activeConnections,0);return{intercepted,cleared:true,requests};
 });
}finally{await browser.close();}
