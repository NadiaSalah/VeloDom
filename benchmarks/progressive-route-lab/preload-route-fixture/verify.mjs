import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, readdir, stat} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import {once} from 'node:events';
import {chromium} from '../../atlas-market/shared/node_modules/playwright/index.mjs';
import chromiumBin from '../../atlas-market/shared/node_modules/@sparticuz/chromium/build/index.js';
const cwd=process.cwd();
const metadata=JSON.parse(await readFile('dist/velodom-build-meta.json','utf8'));
const moduleChunk=id=>metadata.chunks.find(c=>!c.isEntry && c.modules.some(m=>m.id===id))?.fileName;
const catalog=moduleChunk('src/pages/catalog/index.html');
const admin=moduleChunk('src/pages/admin/index.html');
const adminScript=moduleChunk('src/pages/admin/script.js');
const notes=moduleChunk('src/pages/notes.vd');
const home=moduleChunk('src/pages/home/index.html');
const files=await readdir('dist/assets');
assert.deepEqual(files.sort(),(await readdir('dist-off/assets')).sort());
for(const name of files)assert.deepEqual(await readFile('dist/assets/'+name),await readFile('dist-off/assets/'+name),name);
for(const path of ['index.html','catalog/index.html','admin/index.html','notes/index.html']){
 const doc=await readFile('dist/'+path,'utf8'),off=await readFile('dist-off/'+path,'utf8');
 const root=path==='index.html';
 if(root)assert.equal(doc,off);
 const own=path.startsWith('catalog/')?catalog:path.startsWith('admin/')?admin:path.startsWith('notes/')?notes:null;
 if(own)assert(doc.includes('/'+own));
 for(const unrelated of [catalog,admin,notes,home].filter(c=>c!==own))assert(!doc.includes('/'+unrelated),path+' '+unrelated);
 const links=[...doc.matchAll(/rel="modulepreload"[^>]*href="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(links).size,links.length);
 const nested=await readFile('dist-subpath/'+path,'utf8');
 for(const m of nested.matchAll(/rel="modulepreload"[^>]*href="([^"]+)"/g))assert(m[1].startsWith('/shop/'));
}
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://test').pathname;
  const nested=pathname.startsWith('/shop/'),root=resolve(cwd,nested?'dist-subpath':'dist');
  let file=resolve(root,'.'+(nested?pathname.slice(5):pathname));assert(file===root||file.startsWith(root+sep));
  try{if((await stat(file)).isDirectory())file=resolve(file,'index.html');await stat(file);}catch{file=resolve(root,'index.html');}
  res.setHeader('content-type',extname(file)==='.js'?'text/javascript':'text/html');res.end(await readFile(file));
 }catch(e){res.statusCode=500;res.end(String(e));}
});
server.listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({executablePath:await chromiumBin.executablePath(),args:chromiumBin.args,headless:true});
 async function scenario(path,fn){
  const page=await browser.newPage();const seen=[],errors=[];
  page.on('request',r=>seen.push(new URL(r.url()).pathname));page.on('pageerror',e=>errors.push(e.message));
  try{await page.goto(base+path,{waitUntil:'networkidle'});await fn(page,seen);assert.deepEqual(errors,[]);}
  finally{await page.close();}
 }
 await scenario('/catalog',async(page,seen)=>{
  await page.getByText('Catalog live').waitFor();assert.equal(await page.evaluate(()=>globalThis.__catalogEvaluations),1);
  assert(!seen.includes('/'+admin));assert(!seen.includes('/'+notes));await page.getByRole('button',{name:'Count: 0'}).click();await page.getByRole('button',{name:'Count: 1'}).waitFor();
 });
 await scenario('/admin',async(page,seen)=>{
  await page.getByText('Catalog live').waitFor();assert.equal(await page.evaluate(()=>globalThis.__adminEvaluations),undefined);assert.equal(await page.evaluate(()=>globalThis.__catalogEvaluations),1);
  assert(seen.includes('/'+adminScript));assert(!seen.includes('/'+notes));
 });
 await scenario('/notes',async(page,seen)=>{
  await page.getByText('Notes: live').waitFor();assert(!seen.includes('/'+admin));assert(!seen.includes('/'+catalog));
 });
 await scenario('/nonexistent',async(page,seen)=>{
  assert(!seen.includes('/'+catalog));assert(!seen.includes('/'+admin));assert(!seen.includes('/'+notes));
 });
 await scenario('/shop/catalog',async(page,seen)=>{
  await page.getByText('Catalog live').waitFor();assert(seen.includes('/shop/'+catalog));assert(!seen.includes('/shop/'+admin));
 });
 console.log('PASS: identical on/off JS bytes; isolated route docs; unannotated fallback; prefixed links; browser guard module fetched but not evaluated; valid navigation and no unintended page requests.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
