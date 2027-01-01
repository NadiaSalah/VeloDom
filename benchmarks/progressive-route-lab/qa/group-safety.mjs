import {chromium} from '../../atlas-market/shared/node_modules/playwright/index.mjs';
import binary from '../../atlas-market/shared/node_modules/@sparticuz/chromium/build/index.js';
import {createServer} from 'node:http';
import {readFile,stat,readdir,writeFile} from 'node:fs/promises';
import {resolve,extname,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url)),root=dirname(here),fixture=process.env.QA_FIXTURE||join(root,'group-fixture');
const kinds=process.argv.slice(2).length?process.argv.slice(2):['standard','safe','scripts','aggressive','single','naive','style-group'];
const out=process.env.QA_GROUP_OUTPUT||join(here,'group-safety-results.json');let result;try{result=JSON.parse(await readFile(out,'utf8'));}catch{result={startedAt:new Date().toISOString(),variants:{}};}
const b=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args,headless:true});
const markers=['js-script','ts-script','js-data-module','ts-data-module','single-script'];
async function oneCase(cases,name,fn){try{cases.push({name,status:'pass',evidence:await fn()??'ok'});}catch(e){cases.push({name,status:'fail',error:String(e.stack||e)})}}
try{for(const kind of kinds){
 const dist=join(fixture,'dist-'+kind);try{await stat(join(dist,'index.html'))}catch{result.variants[kind]={status:'skip',reason:'missing production dist'};continue;}
 const files=await readdir(join(dist,'assets')),source=new Map();
 for(const f of files.filter(x=>x.endsWith('.js')))source.set(f,await readFile(join(dist,'assets',f),'utf8'));
 const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname.replace(/^\/shop\//,'/');let file=resolve(dist,'.'+path);try{if(!(await stat(file)).isFile())throw Error();}catch{if(extname(file)){res.writeHead(404);res.end();return}file=resolve(dist,'index.html')}const content=await readFile(file);res.writeHead(200,{'content-type':extname(file)==='.js'?'text/javascript':extname(file)==='.css'?'text/css':'text/html','content-length':content.length,'cache-control':'no-store'});res.end(content)}catch(e){res.writeHead(500);res.end(String(e))}});
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+server.address().port+'/shop/';
 const ctx=await b.newContext(),page=await ctx.newPage(),requests=[],errors=[],cases=[];
 page.on('request',r=>{if(r.url().endsWith('.js'))requests.push(new URL(r.url()).pathname.split('/').at(-1))});
 page.on('pageerror',e=>errors.push(String(e)));
 const events=()=>page.evaluate(()=>globalThis.events||[]);
 const snapshot=async()=>({events:await events(),requests:[...requests],body:await page.locator('body').innerText(),color:await page.locator('main').evaluate(el=>getComputedStyle(el).color),url:page.url()});
 let record={cases};
 try{
 await page.goto(base);await page.getByRole('heading',{name:'Home ready'}).waitFor({timeout:8000});
 record.cold=await snapshot();
 await oneCase(cases,'home loads with no unrelated script/data evaluation',async()=>{assert.ok(record.cold.events.includes('home-script'));assert.ok(!record.cold.events.some(x=>markers.includes(x)),JSON.stringify(record.cold.events));return record.cold.events;});
 await oneCase(cases,'no unrelated route script/data bytes requested on home',async()=>{let leak=[];for(const file of new Set(record.cold.requests)){const body=source.get(file)||'';for(const marker of markers)if(body.includes(marker))leak.push({file,marker});}assert.deepEqual(leak,[]);return {initialScripts:new Set(record.cold.requests).size};});
 await page.getByRole('link',{name:'Blocked'}).click();await page.waitForTimeout(150);record.blocked=await snapshot();
 await oneCase(cases,'blocked guard leaves current view and does not run data/script',async()=>{assert.match(record.blocked.body,/Home ready/);assert.deepEqual(record.blocked.events,record.cold.events);return 'no load or route commit';});
 await page.getByRole('link',{name:'Slow'}).click();await page.waitForFunction(()=>globalThis.events.includes('js-data-start'),{},{timeout:8000});
 await page.getByRole('link',{name:'TypeScript'}).click();await page.getByRole('heading',{name:'TS module / TS fetched'}).waitFor({timeout:8000});await page.waitForTimeout(650);record.cancel=await snapshot();
 await oneCase(cases,'superseded accepted navigation aborts old read and commits only newer page',async()=>{const e=record.cancel.events;assert.ok(e.includes('js-data-abort'),JSON.stringify(e));assert.ok(!e.includes('js-data-end'));assert.ok(!e.includes('js-mounted'));assert.ok(e.includes('ts-mounted'));assert.match(record.cancel.body,/TS module \/ TS fetched/);return e;});
 await page.getByRole('link',{name:'JavaScript'}).click();await page.getByRole('heading',{name:'JS module / JS fetched'}).waitFor({timeout:8000});record.js=await snapshot();
 await oneCase(cases,'accepted JS route loads data before script and correct CSS',async()=>{const e=record.js.events;assert.ok(e.lastIndexOf('js-data-end')<e.lastIndexOf('js-script'));assert.ok(e.lastIndexOf('js-data-end')>=0);assert.ok(e.includes('js-mounted'));assert.match(record.js.body,/JS module \/ JS fetched/);return {events:e,color:record.js.color};});
 await page.getByRole('link',{name:'Single file'}).click();await page.getByRole('heading',{name:'Single file ready'}).waitFor({timeout:8000});record.single=await snapshot();
 await oneCase(cases,'single-file route and styles still work',async()=>{assert.ok(record.single.events.includes('single-script'));assert.equal(record.single.color,'rgb(12, 34, 56)');return record.single;});
 await oneCase(cases,'no page runtime errors',()=>assert.deepEqual(errors,[]));
 }catch(e){record.failure=String(e.stack||e);}
 finally{await ctx.close();await new Promise(ok=>server.close(ok));}
 record.errors=errors;record.status=record.failure||cases.some(c=>c.status==='fail')?'fail':'pass';result.variants[kind]=record;
 console.log(kind,record.status,cases.map(c=>c.status+' '+c.name).join('; '));await writeFile(out,JSON.stringify(result,null,2));
}}finally{await b.close();}
