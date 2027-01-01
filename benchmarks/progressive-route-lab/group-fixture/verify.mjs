import {chromium} from '../group-repo/node_modules/playwright/index.mjs';
import provider from '../../atlas-market/shared/node_modules/@sparticuz/chromium/build/index.js';
import {createServer} from 'node:http';
import {readFile,stat,readdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {gzipSync} from 'node:zlib';
const kinds=process.argv.slice(2).length?process.argv.slice(2):['standard','safe','scripts','aggressive','single'];
const results={};
const browser=await chromium.launch({executablePath:await provider.executablePath(),args:provider.args,headless:true});
try{for(const kind of kinds){
 const dist=resolve('dist-'+kind);const files=await readdir(dist+'/assets');const js=files.filter(x=>x.endsWith('.js'));let bytes=0,gzip=0;for(const file of js){const b=await readFile(dist+'/assets/'+file);bytes+=b.length;gzip+=gzipSync(b).length;}
 const server=createServer(async(req,res)=>{try{let file=resolve(dist,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/shop\//,'/'));try{if(!(await stat(file)).isFile())throw Error();}catch{if(extname(file)){res.writeHead(404);res.end();return;}file=resolve(dist,'index.html');}res.writeHead(200,{'content-type':extname(file)==='.js'?'text/javascript':extname(file)==='.css'?'text/css':'text/html'});res.end(await readFile(file));}catch(e){res.writeHead(500);res.end(String(e));}});
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base=`http://127.0.0.1:${server.address().port}/shop/`;
 const page=await browser.newPage();let errors=[];let requests=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(r.url().endsWith('.js'))requests.push(r.url().split('/').at(-1));});
 let r={files:js.length,bytes,gzip,cold:null,blocked:null,slow:null,js:null,single:null,errors};results[kind]=r;
 async function snapshot(){return {events:await page.evaluate(()=>globalThis.events||[]),requests:[...requests],body:await page.locator('body').innerText(),color:await page.locator('main').evaluate(el=>getComputedStyle(el).color),url:page.url()};}
 try{
  await page.goto(base);await page.getByRole('heading',{name:'Home ready'}).waitFor({timeout:6000});r.cold=await snapshot();
  await page.getByRole('link',{name:'Blocked'}).click();await page.waitForTimeout(120);r.blocked=await snapshot();
  await page.getByRole('link',{name:'Slow'}).click();await page.waitForFunction(()=>globalThis.events.includes('js-data-start'),{timeout:6000});await page.getByRole('link',{name:'TypeScript'}).click();await page.getByRole('heading',{name:'TS module / TS fetched'}).waitFor({timeout:6000});r.slow=await snapshot();
  await page.getByRole('link',{name:'JavaScript'}).click();await page.getByRole('heading',{name:'JS module / JS fetched'}).waitFor({timeout:6000});r.js=await snapshot();
  await page.getByRole('link',{name:'Single file'}).click();await page.getByRole('heading',{name:'Single file ready'}).waitFor({timeout:6000});r.single=await snapshot();
 }catch(e){r.failure=String(e);}finally{await page.close();await new Promise(ok=>server.close(ok));}
 console.log(kind,JSON.stringify(r));await writeFile('results.json',JSON.stringify(results,null,2));
}}finally{await browser.close();}
