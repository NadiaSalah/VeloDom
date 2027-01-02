import assert from 'node:assert/strict';
const mode=process.argv[2]??'delta';
assert.ok(['snapshot','delta','adaptive'].includes(mode));
const {chromium}=await import('../../qa/node_modules/playwright/index.mjs').catch(()=>import('../../../repo/node_modules/playwright/index.mjs'));
import {createLiveServer} from '../../server.mjs';
import {fileURLToPath} from 'node:url';
const backend=createLiveServer({dist:fileURLToPath(new URL('./dist',import.meta.url))});
await new Promise(resolve=>backend.server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+backend.server.address().port;
const binary=await import('../../qa/node_modules/@sparticuz/chromium/build/index.js').catch(()=>null);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(binary?await binary.default.executablePath():'/tmp/chromium'),args:binary?binary.default.args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const context=await browser.newContext({viewport:{width:390,height:844}});
await context.addCookies([{name:'live_session',value:'alice',url:base}]);
const page=await context.newPage(), errors=[],consoleErrors=[],requests=[];
page.on('pageerror',error=>errors.push(String(error)));
page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/live/'))requests.push(new URL(r.url()).pathname+new URL(r.url()).search);});
await page.addInitScript(()=>{window.__decisionAudit=[];window.addEventListener('atlas-live-decision',event=>{if(window.__decisionAudit.length<128)window.__decisionAudit.push(event.detail);});});
const testid=id=>page.getByTestId(id);
async function ready(scope){await page.waitForFunction(scope=>document.querySelector('[data-testid=scope]')?.textContent===scope&&document.querySelector('[data-testid=sync-status]')?.textContent==='fresh'&&document.querySelector('[data-testid=product-card]'),scope);}
try{
 await page.goto(base+'/?mode='+mode+'#catalog');
 await ready('catalog-home');
 assert.equal(await testid('product-card').count(),24);
 assert.equal(backend.diagnostics().activeConnections,1);
 const first=testid('product-card').first();const id=Number(await first.getAttribute('data-id'));
 await testid('draft').fill('Global draft');
 await first.getByTestId('row-draft').fill('Row draft');
 await first.getByTestId('row-draft').evaluate(el=>{el.focus();el.setSelectionRange(1,4);window.__first=el;window.__header=document.querySelector('[data-testid=persistent]');});
 const stock=Number(await first.getByTestId('row-stock').textContent());
 backend.commitMutation({tenant:'A',kind:'update',id,changes:{stock:stock+1}});
 await page.waitForFunction(stock=>document.querySelector('[data-testid=row-stock]').textContent===String(stock),stock+1);
 const identity=await page.evaluate(()=>({same:document.querySelector('[data-testid=row-draft]')===window.__first,shell:document.querySelector('[data-testid=persistent]')===window.__header,focus:document.activeElement===window.__first,selection:[window.__first.selectionStart,window.__first.selectionEnd],draft:window.__first.value,global:document.querySelector('[data-testid=draft]').value}));
 assert.deepEqual(identity,{same:true,shell:true,focus:true,selection:[1,4],draft:'Row draft',global:'Global draft'});
 console.log('PASS live upsert same row and shell, focus, selection, drafts',JSON.stringify(identity));
 await testid('nav-office').click(); await ready('catalog-office');
 assert.equal(backend.diagnostics().activeConnections,1);assert.equal(await testid('draft').inputValue(),'Global draft');
 assert.equal(await testid('row-draft').first().inputValue(),'');
 await testid('nav-inactive').click();
 await page.waitForFunction(()=>document.querySelectorAll('[data-testid=product-card]').length===0);
 await page.waitForTimeout(200);assert.equal(backend.diagnostics().activeConnections,0);
 await testid('nav-catalog').click();await ready('catalog-home');assert.equal(await testid('row-draft').first().inputValue(),'');
 console.log('PASS scope switch, inactive zero streams, bounded row drafts');
 await testid('nav-blocked').click();await page.waitForTimeout(150);assert.equal(new URL(page.url()).search,'?mode='+mode);
 await testid('nav-leave').click();await testid('nav-return').waitFor();await page.waitForTimeout(100);assert.equal(backend.diagnostics().activeConnections,0);
 await testid('nav-return').click();await ready('catalog-home');assert.equal(new URL(page.url()).search,'?mode='+mode);assert.equal(await testid('draft').inputValue(),'');
 console.log('PASS actual route guard, unmount, reentry mode preserved');
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
 await page.waitForTimeout(150);assert.equal(backend.diagnostics().activeConnections,0);assert.equal(await testid('product-card').count(),0);
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
 await ready('catalog-home');
 console.log('PASS simulated pagehide pause, pageshow authorized resume');
 await testid('draft').fill('private draft');await testid('row-draft').first().fill('private row');
 backend.revokeSession('alice');
 await page.waitForFunction(()=>document.querySelectorAll('[data-testid=product-card]').length===0);
 await page.waitForTimeout(500);
 assert.equal(backend.diagnostics().activeConnections,0);
 await page.waitForFunction(()=>document.querySelector('[data-testid=draft]').value==='');
 console.log('PASS revoked session clears remote rows, local draft and closes stream');
 assert.deepEqual(errors,[]);
 assert.ok(consoleErrors.every(value=>value.includes('401 (Unauthorized)')),JSON.stringify(consoleErrors));
 const decisions=await page.evaluate(()=>window.__decisionAudit);
 if(mode==="adaptive") {
  assert.ok(requests.some(path=>path.startsWith("/api/live/delta?")&&new URL(path,base).searchParams.get("delivery")==="adaptive"));
  assert.ok(decisions.length>0);
  for(const decision of decisions){
   assert.deepEqual(Object.keys(decision).sort(),["delayMs","reason","tier","urgent"]);
   assert.ok(["fast","balanced","constrained"].includes(decision.tier));
   assert.ok(Number.isFinite(decision.delayMs)&&decision.delayMs>=0&&decision.delayMs<=25);
   assert.equal(typeof decision.urgent,"boolean");
  }
 } else {
  assert.ok(requests.every(path=>!new URL(path,base).searchParams.has("delivery")));
  assert.deepEqual(decisions,[]);
 }
 console.log("decision audit",JSON.stringify(decisions));
 console.log("mode",mode,"requests",JSON.stringify(requests));
}finally{await context.close();await browser.close();await backend.close();}
