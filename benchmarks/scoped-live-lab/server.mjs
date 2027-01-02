/** Local deterministic database/auth fixture, NOT production authentication. */
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
const SCOPES=['catalog','catalog-home','catalog-office','detail-1'];
const CATEGORIES=['Home','Kitchen','Office','Outdoor','Travel','Tech'];
const TYPES=['Lamp','Mug','Notebook','Bottle','Pouch','Stand'];
const TONES=['Amber','Birch','Cedar','Drift','Elm','Fern','Graphite','Harbor','Indigo','Jade'];
const FIELDS='id,name,category,price,stock,rating';
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.ico':'image/x-icon'};
const TENANTS=['A','B'];
const MAX_EVENT_BYTES=1024;
const MAX_ADAPTIVE_BODY_BYTES=64*1024;
const MAX_DELTA_OPERATIONS=48;
const MAX_FIXTURE_MUTATIONS=100;
export function productSeed(tenant='A'){
 if(!TENANTS.includes(tenant))throw new Error('Unknown fixture tenant');
 return Array.from({length:1200},(_,i)=>{const id=i+1,category=CATEGORIES[i%6],type=TYPES[i%6],name=`${TONES[Math.floor(i/6)%10]} ${type} ${String(id).padStart(4,'0')}`;return {id,name:tenant==='B'?`B-private ${name}`:name,category,price:499+((i*137+19)%19500)+(tenant==='B'?100:0),stock:10+(i*7)%91,rating:Math.round((3.5+(i%16)/10)*10)/10,description:tenant==='B'?`B-private description ${id}`:`A reliable ${type.toLowerCase()} for everyday use in the ${category.toLowerCase()} collection. Model ${id}.`};});
}
function projection(db,tenant,scope){
 if(scope==='detail-1'){const row=db.prepare('SELECT '+FIELDS+',description FROM products WHERE tenant=? AND id=1').get(tenant);return {items:row?[row]:[],total:row?1:0};}
 const category=scope==='catalog-home'?'Home':scope==='catalog-office'?'Office':null;
 const where=' WHERE tenant=?'+(category?' AND category=?':''),args=category?[tenant,category]:[tenant];
 const total=db.prepare('SELECT COUNT(*) AS n FROM products'+where).get(...args).n;
 const items=db.prepare('SELECT '+FIELDS+' FROM products'+where+' ORDER BY id LIMIT 24').all(...args);
 return {items,total};
}
function dbSetup(path){
 if(path!==':memory:')mkdirSync(dirname(resolve(path)),{recursive:true});
 const db=new DatabaseSync(path);db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS products(tenant TEXT NOT NULL,id INTEGER NOT NULL,name TEXT NOT NULL,category TEXT NOT NULL,price INTEGER NOT NULL CHECK(price>=0),stock INTEGER NOT NULL CHECK(stock>=0),rating REAL NOT NULL,description TEXT NOT NULL,PRIMARY KEY(tenant,id));
 CREATE TABLE IF NOT EXISTS live_scopes(tenant TEXT NOT NULL,scope TEXT NOT NULL,revision INTEGER NOT NULL,data TEXT NOT NULL,PRIMARY KEY(tenant,scope));
 CREATE TABLE IF NOT EXISTS live_history(tenant TEXT NOT NULL,scope TEXT NOT NULL,revision INTEGER NOT NULL,data TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(tenant,scope,revision));`);
 db.exec('BEGIN IMMEDIATE');try{
  const insert=db.prepare('INSERT INTO products VALUES (?,?,?,?,?,?,?,?)');
  for(const tenant of TENANTS){if(!db.prepare('SELECT 1 FROM live_scopes WHERE tenant=? LIMIT 1').get(tenant)){
   for(const p of productSeed(tenant))insert.run(tenant,p.id,p.name,p.category,p.price,p.stock,p.rating,p.description);
   for(const scope of SCOPES){const data=JSON.stringify(projection(db,tenant,scope));db.prepare('INSERT INTO live_scopes VALUES (?,?,1,?)').run(tenant,scope,data);db.prepare('INSERT INTO live_history VALUES (?,?,1,?,?)').run(tenant,scope,data,Date.now());}
  }}db.exec('COMMIT');
 }catch(error){db.exec('ROLLBACK');db.close();throw error;}return db;
}
function fault(status,message){return Object.assign(new Error(message),{status});}
function send(res,status,data){const text=JSON.stringify(data);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(text),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Vary':'Cookie'});res.end(text);}
function deny(){return fault(404,'Resource not found');}
function validId(value){return Number.isSafeInteger(value)&&value>0&&value<=1e9;}
function validateProduct(p){if(!p||!validId(p.id)||typeof p.name!=='string'||p.name.length<1||p.name.length>120||!CATEGORIES.includes(p.category)||!Number.isSafeInteger(p.price)||p.price<0||p.price>1e9||!Number.isSafeInteger(p.stock)||p.stock<0||p.stock>1e6||typeof p.rating!=='number'||!Number.isFinite(p.rating)||p.rating<0||p.rating>5||typeof p.description!=='string'||p.description.length>400)throw fault(422,'Invalid product');}
function cursor(params){const v=params.get('after');if(!v||!(/^[1-9][0-9]{0,15}$/.test(v))||!Number.isSafeInteger(Number(v)))throw fault(422,'Invalid cursor');return Number(v);}
function readSession(req,sessions){const cookie=req.headers.cookie||'';const matches=cookie.split(';').map(s=>s.trim()).filter(s=>s.startsWith('live_session='));if(matches.length!==1)return null;const token=matches[0].slice('live_session='.length);const session=sessions.get(token);return session?.active?{token,tenant:session.tenant,scopes:session.scopes}:null;}
function sameOrigin(req){const site=req.headers['sec-fetch-site'];if(site==='cross-site'||site==='same-site')return false;const origin=req.headers.origin;return !origin||origin===`http://${req.headers.host}`;}
function authorized(req,url,sessions,withCursor,adaptiveAllowed=false){
 if(!sameOrigin(req))throw fault(403,'Origin denied');
 const session=readSession(req,sessions);if(!session)throw fault(401,'Authentication required');
 const allowed=withCursor?['scope','after',...(adaptiveAllowed?['delivery']:[])]:['scope'];for(const key of url.searchParams.keys())if(!allowed.includes(key)||url.searchParams.getAll(key).length!==1)throw deny();
 const scope=url.searchParams.get('scope');if(!scope||!SCOPES.includes(scope)||!session.scopes.includes(scope))throw deny();
 const delivery=url.searchParams.get('delivery');if(delivery!==null&&delivery!=='adaptive')throw deny();
 return {...session,scope,after:withCursor?cursor(url.searchParams):undefined,adaptive:delivery==='adaptive'};
}
function sameRow(a,b){return JSON.stringify(a)===JSON.stringify(b);}
export function createLiveServer({dist,dbPath=':memory:',historyLimit=128,historyTtlMs=600000,heartbeatMs=15000,leaseMs=300000,maxConnections=64,maxPerSession=4}={}){
 if(!Number.isInteger(historyLimit)||historyLimit<1||historyLimit>128||!Number.isFinite(historyTtlMs)||historyTtlMs<1||!Number.isFinite(heartbeatMs)||heartbeatMs<10||!Number.isFinite(leaseMs)||leaseMs<heartbeatMs||!Number.isInteger(maxConnections)||maxConnections<1||maxConnections>128||!Number.isInteger(maxPerSession)||maxPerSession<1||maxPerSession>16)throw new Error('Invalid fixture bounds');
 const db=dbSetup(dbPath),root=dist?resolve(dist):null;
 // Static fake sessions only; a real application supplies its existing session/auth policy.
 const sessions=new Map([['alice',{tenant:'A',scopes:SCOPES,active:true}],['bob',{tenant:'B',scopes:SCOPES,active:true}],['limited',{tenant:'A',scopes:['catalog-home'],active:true}]]);
 const clients=new Set();let closed=false,totalConnections=0,totalEvents=0,totalEventBytes=0;
 // Direct fixture diagnostics only; never exposed on an HTTP route or to a tenant.
 const adaptiveDecisions={delta:0,reset:0,gapReset:0,deltaBytes:0,resetBytes:0,chosenBytes:0};
 const current=(tenant,scope)=>db.prepare('SELECT revision,data FROM live_scopes WHERE tenant=? AND scope=?').get(tenant,scope);
 const history=(tenant,scope,revision)=>db.prepare('SELECT data,created_at FROM live_history WHERE tenant=? AND scope=? AND revision=?').get(tenant,scope,revision);
 function snapshot(tenant,scope){const value=current(tenant,scope);return {scope,revision:value.revision,data:JSON.parse(value.data)};}
 function delta(tenant,scope,after,adaptive=false){
  db.exec('BEGIN');try{const value=current(tenant,scope),latest=JSON.parse(value.data);const prior=after===value.revision?{data:value.data,created_at:Date.now()}:history(tenant,scope,after);
   const reset={kind:'reset',scope,revision:value.revision,data:latest};
   const gap=after>value.revision||!prior||prior.created_at<Date.now()-historyTtlMs;
   let result=reset,decision=null;
   if(!gap){
    const before=JSON.parse(prior.data),old=new Map(before.items.map(row=>[row.id,row])),next=new Map(latest.items.map(row=>[row.id,row]));
    const candidate={kind:'delta',scope,baseRevision:after,revision:value.revision,upserts:latest.items.filter(row=>!old.has(row.id)||!sameRow(row,old.get(row.id))),removed:before.items.filter(row=>!next.has(row.id)).map(row=>row.id),total:latest.total};
    result=candidate;
    if(adaptive){
     // Compare the exact UTF-8 JSON envelopes this uncompressed server sends.
     // No client device/network metadata is read or used; scope/revision identical.
     const deltaBytes=Buffer.byteLength(JSON.stringify(candidate)),resetBytes=Buffer.byteLength(JSON.stringify(reset));
     if(resetBytes>MAX_ADAPTIVE_BODY_BYTES)throw Error('Adaptive projection exceeds fixture byte bound');
     const useDelta=candidate.upserts.length+candidate.removed.length<=MAX_DELTA_OPERATIONS&&deltaBytes<=MAX_ADAPTIVE_BODY_BYTES&&deltaBytes<resetBytes;
     result=useDelta?candidate:reset;
     decision={kind:result.kind,gap:false,deltaBytes,resetBytes,chosenBytes:useDelta?deltaBytes:resetBytes};
    }
   }else if(adaptive){
    const resetBytes=Buffer.byteLength(JSON.stringify(reset));if(resetBytes>MAX_ADAPTIVE_BODY_BYTES)throw Error('Adaptive projection exceeds fixture byte bound');
    decision={kind:'reset',gap:true,deltaBytes:0,resetBytes,chosenBytes:resetBytes};
   }
   db.exec('COMMIT');
   if(decision){adaptiveDecisions[decision.kind]++;if(decision.gap)adaptiveDecisions.gapReset++;adaptiveDecisions.deltaBytes+=decision.deltaBytes;adaptiveDecisions.resetBytes+=decision.resetBytes;adaptiveDecisions.chosenBytes+=decision.chosenBytes;}
   return result;
  }catch(error){db.exec('ROLLBACK');throw error;}
 }
 function canRead(client){const s=sessions.get(client.token);return Boolean(s?.active&&s.tenant===client.tenant&&s.scopes.includes(client.scope));}
 function release(client){if(!clients.delete(client))return;clearInterval(client.timer);if(!client.res.destroyed&&!client.res.writableEnded)client.res.end();}
 function emit(client,type,revision){if(!canRead(client)){release(client);return;}const frame=`id: ${revision}\nevent: ${type}\ndata: ${JSON.stringify({scope:client.scope,revision})}\n\n`;const bytes=Buffer.byteLength(frame);if(bytes>MAX_EVENT_BYTES||!client.res.write(frame)){release(client);return;}totalEvents++;totalEventBytes+=bytes;}
 function publish(tenant,changes){for(const client of [...clients]){if(client.tenant!==tenant)continue;const change=changes.find(value=>value.scope===client.scope);if(change)emit(client,'invalidate',change.revision);}}
 function eventStream(req,res,claims){
  if(clients.size>=maxConnections||[...clients].filter(c=>c.token===claims.token).length>=maxPerSession)throw fault(429,'Stream limit reached');
  res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Vary':'Cookie'});res.flushHeaders();
  const client={...claims,res,started:Date.now(),timer:null};clients.add(client);totalConnections++;
  req.on('close',()=>release(client));res.on('close',()=>release(client));
  client.timer=setInterval(()=>{if(!canRead(client)||Date.now()-client.started>=leaseMs){release(client);return;}if(!res.write(': keepalive\n\n'))release(client);},heartbeatMs);client.timer.unref?.();
  // Registration and revision read occur in one synchronous server turn. Any later
  // committed mutation publishes an invalidation; newest projection covers gaps.
  const value=current(claims.tenant,claims.scope),prior=claims.after===value.revision?{created_at:Date.now()}:history(claims.tenant,claims.scope,claims.after);
  emit(client,claims.after>value.revision||!prior||prior.created_at<Date.now()-historyTtlMs?'reset':'invalidate',value.revision);
 }
 /** Direct test harness controls, NOT exposed HTTP endpoints. */
 function mutateOne(tenant,{kind,id,changes,product}){
  if(!['update','insert','delete'].includes(kind))throw fault(422,'Invalid fixture mutation');
  if(kind==='insert')id=product?.id;if(!validId(id))throw fault(422,'Invalid product ID');
   if(kind==='insert'){validateProduct(product);db.prepare('INSERT INTO products VALUES (?,?,?,?,?,?,?,?)').run(tenant,id,product.name,product.category,product.price,product.stock,product.rating,product.description);}
   else if(kind==='delete'){if(db.prepare('DELETE FROM products WHERE tenant=? AND id=?').run(tenant,id).changes!==1)throw fault(404,'Resource not found');}
   else{const before=db.prepare('SELECT '+FIELDS+',description FROM products WHERE tenant=? AND id=?').get(tenant,id);if(!before)throw fault(404,'Resource not found');if(!changes||typeof changes!=='object'||Array.isArray(changes)||Object.keys(changes).some(k=>!['name','category','price','stock','rating','description'].includes(k)))throw fault(422,'Invalid changes');const after={...before,...changes};validateProduct(after);db.prepare('UPDATE products SET name=?,category=?,price=?,stock=?,rating=?,description=? WHERE tenant=? AND id=?').run(after.name,after.category,after.price,after.stock,after.rating,after.description,tenant,id);}
 }
 function commitBatch({tenant='A',mutations,rollback=false}){
  if(!TENANTS.includes(tenant)||!Array.isArray(mutations)||!mutations.length||mutations.length>MAX_FIXTURE_MUTATIONS)throw fault(422,'Invalid fixture mutation batch');
  const changed=[];db.exec('BEGIN IMMEDIATE');try{
   for(const mutation of mutations)mutateOne(tenant,mutation);
   for(const scope of SCOPES){const prior=current(tenant,scope),data=JSON.stringify(projection(db,tenant,scope));if(data===prior.data)continue;const revision=prior.revision+1;if(!Number.isSafeInteger(revision))throw Error('Revision exhausted');db.prepare('UPDATE live_scopes SET revision=?,data=? WHERE tenant=? AND scope=?').run(revision,data,tenant,scope);db.prepare('INSERT INTO live_history VALUES (?,?,?,?,?)').run(tenant,scope,revision,data,Date.now());db.prepare('DELETE FROM live_history WHERE tenant=? AND scope=? AND revision<>? AND (revision<=? OR created_at<?)').run(tenant,scope,revision,revision-historyLimit,Date.now()-historyTtlMs);changed.push({scope,revision});}
   if(rollback)throw new Error('Fixture forced rollback');db.exec('COMMIT');
  }catch(error){db.exec('ROLLBACK');throw error;}
  publish(tenant,changed);return {tenant,changed};
 }
 function commitMutation({tenant='A',kind,id,changes,product,rollback=false}){
  return commitBatch({tenant,mutations:[{kind,id,changes,product}],rollback});
 }
 function disconnect({tenant,scope,token}={}){for(const client of [...clients])if((!tenant||client.tenant===tenant)&&(!scope||client.scope===scope)&&(!token||client.token===token))release(client);}
 function revokeSession(token){const s=sessions.get(token);if(s)s.active=false;disconnect({token});}
 function restoreSession(token){const s=sessions.get(token);if(s)s.active=true;}
 function diagnostics(){return {activeConnections:clients.size,totalConnections,totalEvents,totalEventBytes,adaptiveDecisions:{...adaptiveDecisions},connections:[...clients].map(c=>({tenant:c.tenant,scope:c.scope,token:c.token}))};}
 const server=createServer(async(req,res)=>{try{
  const url=new URL(req.url,'http://localhost'),path=url.pathname;
  if(path.startsWith('/api/')){
   if(req.method!=='GET')throw fault(405,'Method not allowed');
   if(path==='/api/live/snapshot'){const claims=authorized(req,url,sessions,false);return send(res,200,snapshot(claims.tenant,claims.scope));}
   if(path==='/api/live/delta'){const claims=authorized(req,url,sessions,true,true);return send(res,200,delta(claims.tenant,claims.scope,claims.after,claims.adaptive));}
   if(path==='/api/live/events'){const claims=authorized(req,url,sessions,true);return eventStream(req,res,claims);}
   throw deny();
  }
  if(!root)throw deny();if(!['GET','HEAD'].includes(req.method))throw fault(405,'Method not allowed');let file=resolve(root,'.'+decodeURIComponent(path));if(file!==root&&!file.startsWith(root+sep))throw deny();if(existsSync(file)&&statSync(file).isDirectory())file=resolve(file,'index.html');if(!existsSync(file)||!statSync(file).isFile()){if(extname(path))throw deny();file=resolve(root,'index.html');}if(!existsSync(file))throw deny();const body=readFileSync(file);res.writeHead(200,{'Content-Type':MIME[extname(file)]||'application/octet-stream','Content-Length':body.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:body);
 }catch(error){if(!res.headersSent)send(res,error.status||500,{error:error.status?error.message:'Internal server error'});else res.end();}});
 async function close(){if(closed)return;closed=true;disconnect();await new Promise((ok,fail)=>{if(!server.listening){ok();return;}server.close(error=>error?fail(error):ok());server.closeIdleConnections?.();});db.close();}
 return {server,db,close,commitMutation,commitBatch,disconnect,revokeSession,restoreSession,diagnostics};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const instance=createLiveServer({dist:process.env.DIST_DIR||process.argv[2],dbPath:process.env.DB_PATH||':memory:'});const port=Number(process.env.PORT||4500);instance.server.listen(port,'127.0.0.1',()=>console.log(`Live lab at http://127.0.0.1:${port} (fixture cookie live_session=alice)`));for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>instance.close().then(()=>process.exit(0),()=>process.exit(1)));
}
