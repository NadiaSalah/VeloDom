import {chromium} from '../../atlas-market/shared/node_modules/playwright/index.mjs';
import binary from '../../atlas-market/shared/node_modules/@sparticuz/chromium/build/index.js';
import {start} from './functional.mjs';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url)),root=dirname(here),fixture=join(root,'preload-route-fixture');
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args,headless:true});
const results={startedAt:new Date().toISOString(),variants:{}};
try{for(const variant of ['dist-off','dist']){
 const dist=join(fixture,variant),app=await start(dist),sources={};
 for(const file of await readdir(join(dist,'assets')))if(file.endsWith('.js'))sources[file]=await readFile(join(dist,'assets',file),'utf8');
 const cases=results.variants[variant]=[];
 for(const route of ['/','/catalog','/notes','/admin']){
  const c=await browser.newContext(),p=await c.newPage(),requests=[],errors=[];p.on('request',r=>{if(r.url().endsWith('.js')||r.url().includes('/api/'))requests.push(new URL(r.url()).pathname)});p.on('pageerror',e=>errors.push(String(e)));
  let row={route,status:'fail'};
  try{
   await p.goto(app.base+route,{waitUntil:'domcontentloaded'});
   const heading={'/':'Fallback home','/catalog':'Catalog live','/notes':'Notes: live','/admin':'Catalog live'}[route];
   await p.getByRole('heading',{name:heading,exact:true}).waitFor({timeout:8000});
   await p.waitForTimeout(200);
   const evals=await p.evaluate(()=>({admin:globalThis.__adminEvaluations||0,catalog:globalThis.__catalogEvaluations||0}));
   const markers={adminBytes:requests.filter(x=>sources[x.split('/').at(-1)]?.includes('__adminEvaluations')),catalogBytes:requests.filter(x=>sources[x.split('/').at(-1)]?.includes('__catalogEvaluations'))};
   assert.equal(evals.admin,0,'admin script must never eval under rejected guard');
   if(route!=='/admin')assert.equal(markers.adminBytes.length,0,'unrelated admin executable bytes requested');
   if(route==='/'||route==='/notes'){assert.equal(evals.catalog,0);assert.equal(markers.catalogBytes.length,0,'unrelated catalog bytes requested')}
   if(route==='/catalog'||route==='/admin'){assert.equal(evals.catalog,1);if(route==='/admin')assert.match(p.url(),/\/catalog$/);await p.getByRole('button',{name:'Count: 0'}).click();await p.getByRole('button',{name:'Count: 1'}).waitFor();}
   assert.ok(!requests.some(x=>x.startsWith('/api/')),'unexpected API calls');assert.deepEqual(errors,[]);
   row={route,status:'pass',evals,requests,markers,errors,guardedOwnStaticBytesBeforeGuard:route==='/admin'&&markers.adminBytes.length>0};
  }catch(e){row.error=String(e.stack||e);row.requests=requests;row.errors=errors;}
  finally{await c.close();}
  cases.push(row);console.log(variant,route,row.status,row.guardedOwnStaticBytesBeforeGuard??'');
 }
 await app.close();await writeFile(join(here,'preload-safety-results.json'),JSON.stringify(results,null,2));
}}finally{await browser.close();}
