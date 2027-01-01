import {createAtlasServer,productSeed} from './server.mjs';
import {chromium} from 'playwright';
import chromiumPkg from '@sparticuz/chromium';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join,relative,dirname,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url)),root=dirname(here),names=['velodom','react','vue','svelte','angular'];
const output={generatedAt:new Date().toISOString(),definition:'HTTP response Content-Length (uncompressed body bytes, not header/network wire bytes), cold browser context, all initial loaded resources after actual 24-card catalog. Same local HTTP static server and API. LOC excludes shared CSS and tests; source bytes include authored source and entry HTML shell.',apps:{}};
const browser=await chromium.launch({executablePath:await chromiumPkg.executablePath(),args:chromiumPkg.args,headless:true});
async function files(dir){let a=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())a.push(...await files(p));else if(e.isFile())a.push(p);}return a;}
const common=(await readFile(join(here,'style.css'),'utf8')).replace(/\s/g,'');
try{
for(const name of names){
 const appDir=join(root,name),dist=existsSync(join(appDir,'dist/browser/index.html'))?join(appDir,'dist/browser'):join(appDir,'dist');
 const app=createAtlasServer({dist});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
 const ctx=await browser.newContext({viewport:{width:1440,height:900}}),page=await ctx.newPage(),resources=[];
 page.on('response',r=>{const h=r.headers(),url=new URL(r.url());if(url.hostname==='127.0.0.1')resources.push({path:url.pathname,status:r.status(),type:r.request().resourceType(),contentLength:h['content-length']===undefined?null:Number(h['content-length'])});});
 try{
 await page.goto('http://127.0.0.1:'+app.server.address().port,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelectorAll('[data-testid=product-card]').length===24);
 await page.waitForTimeout(750);
 assert.ok(resources.some(r=>r.path==='/api/products'&&r.contentLength>0),'API byte count missing');assert.ok(resources.some(r=>r.path.endsWith('.js')&&r.contentLength>0),'JS bytes missing');
 const sum=fn=>resources.filter(r=>r.status===200&&fn(r)).reduce((a,r)=>a+(r.contentLength??0),0);
 let physical=0,nonblank=0,sourceBytes=0,sourceFiles=[];
 let source=await files(join(appDir,'src'));if(existsSync(join(appDir,'index.html')))source.push(join(appDir,'index.html'));
 for(const file of source){if(!/\.(js|jsx|ts|tsx|vue|svelte|vd|html|css)$/.test(file)||/(?:\.test\.|\.spec\.|\/tests?\/)/.test(file))continue;const bytes=await readFile(file);const value=bytes.toString();if(extname(file)==='.css'&&value.replace(/\s/g,'')===common)continue;const lines=value.replace(/\r/g,'').split('\n');if(lines.at(-1)==='')lines.pop();physical+=lines.length;nonblank+=lines.filter(x=>x.trim()).length;sourceBytes+=bytes.length;sourceFiles.push(relative(appDir,file));}
 const pkg=JSON.parse(await readFile(join(appDir,'package.json'),'utf8')),actualVersions={};
 for(const dep of Object.keys({...pkg.dependencies,...pkg.devDependencies})){try{actualVersions[dep]=JSON.parse(await readFile(join(appDir,'node_modules',dep,'package.json'),'utf8')).version;}catch{actualVersions[dep]=null;}}
 output.apps[name]={status:'pass',bodyBytes:sum(()=>true),jsBodyBytes:sum(r=>/\.m?js$/.test(r.path)),cssBodyBytes:sum(r=>r.path.endsWith('.css')),apiBodyBytes:sum(r=>r.path.startsWith('/api/')),resources,source:{physical,nonblank,sourceBytes,sourceFiles},actualVersions};
 }catch(e){output.apps[name]={status:'fail',error:String(e),resources};}
 finally{await ctx.close();await app.close();}
 await writeFile(join(here,'resource-audit.json'),JSON.stringify(output,null,2));console.log(name,output.apps[name].status,output.apps[name].jsBodyBytes);
}
}finally{await browser.close();}
