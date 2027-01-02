/** Local real SQLite CRUD contract fixture; synthetic sessions, not production auth. */
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {dirname,resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';

const MAX_BODY=16*1024;
const FIELDS='id,name,quantity,revision';
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const SEED_SESSIONS={alice:{tenant:'A',role:'editor',csrf:'alice-csrf-fixture'},bob:{tenant:'B',role:'editor',csrf:'bob-csrf-fixture'},viewer:{tenant:'A',role:'viewer',csrf:'viewer-csrf-fixture'}};
const privateHeaders={'Cache-Control':'private, no-store','Vary':'Cookie','Cross-Origin-Resource-Policy':'same-origin','X-Content-Type-Options':'nosniff'};
function fault(status,message,extra={}){return Object.assign(new Error(message),{status,extra});}
function denied(){return fault(404,'Item not found');}
function send(res,status,body,headers={}){if(res.destroyed||res.writableEnded)return;const text=JSON.stringify(body);res.writeHead(status,{...privateHeaders,'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(text),...headers});res.end(text);}
function dbSetup(path){
 if(path!==':memory:')mkdirSync(dirname(resolve(path)),{recursive:true});
 const db=new DatabaseSync(path);db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS crud_items(id INTEGER PRIMARY KEY AUTOINCREMENT,tenant TEXT NOT NULL,name TEXT NOT NULL,quantity INTEGER NOT NULL CHECK(quantity>=0 AND quantity<=999),revision INTEGER NOT NULL CHECK(revision>0));
 CREATE TABLE IF NOT EXISTS crud_idempotency(tenant TEXT NOT NULL,actor TEXT NOT NULL,key TEXT NOT NULL,fingerprint TEXT NOT NULL,response TEXT NOT NULL,PRIMARY KEY(tenant,actor,key));
 CREATE TABLE IF NOT EXISTS crud_marker(name TEXT PRIMARY KEY);`);
 db.exec('BEGIN IMMEDIATE');try{if(!db.prepare("SELECT 1 FROM crud_marker WHERE name='seed-v1'").get()){
  const insert=db.prepare('INSERT INTO crud_items(tenant,name,quantity,revision) VALUES (?,?,?,1)');insert.run('A','Notebook',5);insert.run('A','Pencil',12);insert.run('B','B-private folder',7);db.prepare('INSERT INTO crud_marker VALUES (?)').run('seed-v1');
 }db.exec('COMMIT');}catch(error){db.exec('ROLLBACK');db.close();throw error;}return db;
}
function authorize(req,sessions){
 const site=req.headers['sec-fetch-site'],origin=req.headers.origin;
 if(site==='cross-site'||site==='same-site'||origin&&origin!==`http://${req.headers.host}`)throw fault(403,'Origin denied');
 const cookies=(req.headers.cookie||'').split(';').map(value=>value.trim()).filter(value=>value.startsWith('crud_session='));
 const user=cookies.length===1?cookies[0].slice('crud_session='.length):'';const session=sessions.get(user);
 if(!session?.active)throw fault(401,'Authentication required');return {user,...session};
}
function requireEditor(session){if(session.role!=='editor')throw fault(403,'Write access denied');}
function requireCsrf(session,value){if(typeof value!=='string'||value!==session.csrf)throw fault(403,'Invalid CSRF token');}
function numericId(text){if(!/^[1-9]\d{0,15}$/.test(text)||!Number.isSafeInteger(Number(text)))throw denied();return Number(text);}
function strictFields(data,allowed){if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).some(key=>!allowed.includes(key)))throw fault(422,'Invalid fields',{errors:{form:'Only documented fields are allowed.'}});}
function validateItem(data,{revision=false,form=false}={}){
 strictFields(data,revision?['name','quantity','expectedRevision']:['name','quantity']);const errors={};const name=typeof data.name==='string'?data.name.trim():'';const quantity=form&&typeof data.quantity==='string'&&/^(0|[1-9]\d{0,2})$/.test(data.quantity)?Number(data.quantity):data.quantity;
 if(name.length<2||name.length>80||/[\u0000-\u001f\u007f]/.test(name))errors.name='Name must contain 2–80 printable characters.';
 if(!Number.isInteger(quantity)||quantity<0||quantity>999)errors.quantity='Quantity must be an integer from 0 to 999.';
 if(revision&&(!Number.isSafeInteger(data.expectedRevision)||data.expectedRevision<1))errors.expectedRevision='Reload the item before editing.';
 if(Object.keys(errors).length)throw fault(422,'Please fix the highlighted fields.',{errors});
 return {name,quantity,...(revision?{expectedRevision:data.expectedRevision}:{})};
}
function validateRevision(data){strictFields(data,['expectedRevision']);if(!Number.isSafeInteger(data.expectedRevision)||data.expectedRevision<1)throw fault(422,'Reload the item before deleting.',{errors:{expectedRevision:'A positive revision is required.'}});return data.expectedRevision;}
function keyValue(value){if(value===undefined||value===null||value==='')return null;if(typeof value!=='string'||!/^[A-Za-z0-9_-]{8,128}$/.test(value))throw fault(422,'Invalid idempotency key');return value;}
async function readBody(req,type){
 const actual=(req.headers['content-type']||'').split(';')[0].trim().toLowerCase();if(actual!==type)throw fault(415,'Unsupported content type');
 if(Number(req.headers['content-length'])>MAX_BODY)throw fault(413,'Request too large');
 let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>MAX_BODY)throw fault(413,'Request too large');chunks.push(chunk);}const text=Buffer.concat(chunks).toString('utf8');
 if(type==='application/json'){try{return JSON.parse(text);}catch{throw fault(400,'Invalid JSON');}}
 const params=new URLSearchParams(text);const entries=[...params.entries()];if(entries.some(([key])=>params.getAll(key).length!==1))throw fault(422,'Duplicate form field',{errors:{form:'Each field may appear once.'}});return Object.fromEntries(entries);
}
function queryList(params){for(const key of params.keys())if(key!=='q'||params.getAll(key).length!==1)throw fault(422,'Invalid query');const q=(params.get('q')||'').trim();if(q.length>80)throw fault(422,'Search too long');return q;}
function noQuery(url){if([...url.searchParams.keys()].length)throw fault(422,'Invalid query');}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
function nativeForm(req){return req.headers['sec-fetch-mode']==='navigate'||(/text\/html/i.test(req.headers.accept||'')&&!/application\/json/i.test(req.headers.accept||''));}
export function createCrudServer({dist,dbPath=':memory:'}={}){
 const db=dbSetup(dbPath),root=dist?resolve(dist):null,sessions=new Map(Object.entries(SEED_SESSIONS).map(([user,session])=>[user,{...session,active:true}]));
 const waiting=[],active=new Set();let closed=false,acceptedWrites=0;
 const find=(tenant,id)=>db.prepare(`SELECT ${FIELDS} FROM crud_items WHERE tenant=? AND id=?`).get(tenant,id);
 function item(tenant,id){const value=find(tenant,id);if(!value)throw denied();return value;}
 function transaction(fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(error){db.exec('ROLLBACK');throw error;}}
 function createItem(session,data,key){const fingerprint=JSON.stringify(data);const result=transaction(()=>{
  if(key){const prior=db.prepare('SELECT fingerprint,response FROM crud_idempotency WHERE tenant=? AND actor=? AND key=?').get(session.tenant,session.user,key);if(prior){if(prior.fingerprint!==fingerprint)throw fault(409,'Idempotency key already used with different values');return {item:JSON.parse(prior.response),replayed:true};}}
  const result=db.prepare('INSERT INTO crud_items(tenant,name,quantity,revision) VALUES (?,?,?,1)').run(session.tenant,data.name,data.quantity);const created=item(session.tenant,Number(result.lastInsertRowid));if(key)db.prepare('INSERT INTO crud_idempotency VALUES (?,?,?,?,?)').run(session.tenant,session.user,key,fingerprint,JSON.stringify(created));return {item:created,replayed:false};
 });if(!result.replayed)acceptedWrites++;return result;}
 function conflict(current){throw fault(409,'Item changed on the server. Reload before retrying.',{errors:{expectedRevision:'This revision is stale.'},item:current});}
 function updateItem(session,id,data){const result=transaction(()=>{const current=item(session.tenant,id);if(current.revision!==data.expectedRevision)conflict(current);if(current.revision===Number.MAX_SAFE_INTEGER)throw fault(409,'Revision exhausted');const applied=db.prepare('UPDATE crud_items SET name=?,quantity=?,revision=revision+1 WHERE tenant=? AND id=? AND revision=?').run(data.name,data.quantity,session.tenant,id,data.expectedRevision);if(applied.changes!==1)conflict(item(session.tenant,id));return item(session.tenant,id);});acceptedWrites++;return result;}
 function deleteItem(session,id,revision){transaction(()=>{const current=item(session.tenant,id);if(current.revision!==revision)conflict(current);const applied=db.prepare('DELETE FROM crud_items WHERE tenant=? AND id=? AND revision=?').run(session.tenant,id,revision);if(applied.changes!==1)conflict(item(session.tenant,id));});acceptedWrites++;return {id,deleted:true};}
 // Harness-only deterministic response gate. It executes after captured reads or
 // committed writes, so tests can prove client abort is not a transaction undo.
 function holdNextResponse({method='GET',path}){
  if(typeof path!=='string'||!path.startsWith('/')||waiting.length+active.size>=8)throw Error('Invalid fixture response gate');
  let reach,release;const reached=new Promise(ok=>{reach=ok;}),released=new Promise(ok=>{release=ok;});const gate={method:method.toUpperCase(),path,reach,release,released};waiting.push(gate);return {reached,release};
 }
 async function gated(req,res,url,status,body){const at=waiting.findIndex(g=>g.method===req.method&&(g.path===url.pathname||g.path===url.pathname+url.search));if(at<0)return;const gate=waiting.splice(at,1)[0];active.add(gate);gate.reach({status,body:JSON.parse(JSON.stringify(body))});const cancel=()=>gate.release();res.once('close',cancel);try{await gate.released;}finally{res.removeListener('close',cancel);active.delete(gate);}}
 function diagnostics(){return {acceptedWrites,pendingGates:waiting.length,activeGates:active.size};}
 function revokeSession(user){const session=sessions.get(user);if(session)session.active=false;}
 function restoreSession(user){const session=sessions.get(user);if(session)session.active=true;}
 const server=createServer(async(req,res)=>{let isNative=false;try{
  const url=new URL(req.url,'http://localhost'),path=url.pathname;
  if(path.startsWith('/api/')||path==='/forms/items'){
   const session=authorize(req,sessions);let status=200,body,headers={};
   if(path==='/api/session'&&req.method==='GET'){noQuery(url);body={user:session.user,role:session.role,csrf:session.csrf};}
   else if(path==='/api/items'&&req.method==='GET'){const q=queryList(url.searchParams);body={items:db.prepare(`SELECT ${FIELDS} FROM crud_items WHERE tenant=? AND instr(lower(name),lower(?))>0 ORDER BY id`).all(session.tenant,q)};}
   else if(path==='/api/items'&&req.method==='POST'){noQuery(url);requireEditor(session);requireCsrf(session,req.headers['x-csrf-token']);const data=validateItem(await readBody(req,'application/json'));const fresh=authorize(req,sessions);requireEditor(fresh);requireCsrf(fresh,req.headers['x-csrf-token']);const result=createItem(fresh,data,keyValue(req.headers['x-idempotency-key']));status=result.replayed?200:201;body={item:result.item};if(result.replayed)headers['Idempotency-Replayed']='true';}
   else if(path.startsWith('/api/items/')){noQuery(url);const id=numericId(path.slice('/api/items/'.length));if(req.method==='GET'){body={item:item(session.tenant,id)};}
    else if(req.method==='PATCH'){requireEditor(session);requireCsrf(session,req.headers['x-csrf-token']);item(session.tenant,id);const data=validateItem(await readBody(req,'application/json'),{revision:true});const fresh=authorize(req,sessions);requireEditor(fresh);requireCsrf(fresh,req.headers['x-csrf-token']);body={item:updateItem(fresh,id,data)};}
    else if(req.method==='DELETE'){requireEditor(session);requireCsrf(session,req.headers['x-csrf-token']);item(session.tenant,id);const revision=validateRevision(await readBody(req,'application/json'));const fresh=authorize(req,sessions);requireEditor(fresh);requireCsrf(fresh,req.headers['x-csrf-token']);body=deleteItem(fresh,id,revision);}
    else throw fault(405,'Method not allowed');}
   else if(path==='/forms/items'&&req.method==='POST'){noQuery(url);isNative=nativeForm(req);requireEditor(session);const form=await readBody(req,'application/x-www-form-urlencoded');strictFields(form,['name','quantity','csrf','idempotencyKey']);const fresh=authorize(req,sessions);requireEditor(fresh);requireCsrf(fresh,form.csrf);const data=validateItem({name:form.name,quantity:form.quantity},{form:true});const result=createItem(fresh,data,keyValue(form.idempotencyKey));status=result.replayed?200:201;body={message:result.replayed?'Item already created.':'Item created.',item:result.item};if(result.replayed)headers['Idempotency-Replayed']='true';
    await gated(req,res,url,status,body);if(isNative){if(!res.destroyed){res.writeHead(303,{...privateHeaders,Location:'/',...headers});res.end();}return;}return send(res,status,body,headers);}
   else if(path==='/api/items'||path==='/api/session'||path==='/forms/items')throw fault(405,'Method not allowed');else throw denied();
   await gated(req,res,url,status,body);return send(res,status,body,headers);
  }
  if(!root)throw denied();if(!['GET','HEAD'].includes(req.method))throw fault(405,'Method not allowed');let file=resolve(root,'.'+decodeURIComponent(path));if(file!==root&&!file.startsWith(root+sep))throw denied();if(existsSync(file)&&statSync(file).isDirectory())file=resolve(file,'index.html');if(!existsSync(file)||!statSync(file).isFile()){if(extname(path))throw denied();file=resolve(root,'index.html');}if(!existsSync(file))throw denied();const bytes=readFileSync(file);res.writeHead(200,{'Content-Type':MIME[extname(file)]||'application/octet-stream','Content-Length':bytes.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:bytes);
 }catch(error){if(!res.headersSent&&!res.destroyed){const status=error.status||500,message=error.status?error.message:'Internal server error';if(isNative){const body=`<!doctype html><html lang="en"><meta charset="utf-8"><title>Form error</title><h1>${escapeHtml(message)}</h1><a href="/">Return</a></html>`;res.writeHead(status,{...privateHeaders,'Content-Type':'text/html; charset=utf-8'});res.end(body);}else send(res,status,{message,...(error.status?error.extra:{})});}else if(!res.destroyed)res.end();}});
 async function close(){if(closed)return;closed=true;for(const gate of [...waiting,...active])gate.release();waiting.length=0;await new Promise((ok,fail)=>{if(!server.listening){ok();return;}server.close(error=>error?fail(error):ok());server.closeIdleConnections?.();});db.close();}
 return {server,db,close,diagnostics,holdNextResponse,revokeSession,restoreSession};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const instance=createCrudServer({dist:process.env.DIST_DIR||process.argv[2],dbPath:process.env.DB_PATH||':memory:'});const port=Number(process.env.PORT||4500);instance.server.listen(port,'127.0.0.1',()=>console.log(`CRUD fixture http://127.0.0.1:${port} (synthetic cookie crud_session=alice)`));for(const name of ['SIGINT','SIGTERM'])process.on(name,()=>instance.close().then(()=>process.exit(0),()=>process.exit(1)));
}
