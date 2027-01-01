import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {resolve, dirname, extname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync, mkdirSync, readFileSync, statSync} from 'node:fs';

const categories=['Home','Kitchen','Office','Outdoor','Travel','Tech'];
const types=['Lamp','Mug','Notebook','Bottle','Pouch','Stand'];
const tones=['Amber','Birch','Cedar','Drift','Elm','Fern','Graphite','Harbor','Indigo','Jade'];
export function productSeed(){
 return Array.from({length:1200},(_,i)=>{let id=i+1,category=categories[i%categories.length],type=types[i%types.length];return {id,name:`${tones[Math.floor(i/6)%tones.length]} ${type} ${String(id).padStart(4,'0')}`,category,price:499+((i*137+19)%19500),stock:10+(i*7)%91,rating:Math.round((3.5+(i%16)/10)*10)/10,description:`A reliable ${type.toLowerCase()} for everyday use in the ${category.toLowerCase()} collection. Model ${id}.`};});
}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.webp':'image/webp','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.map':'application/json; charset=utf-8'};
function dbSetup(path){
 if(path!==':memory:')mkdirSync(dirname(resolve(path)),{recursive:true});
 const db=new DatabaseSync(path);
 db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY,name TEXT NOT NULL,category TEXT NOT NULL,price INTEGER NOT NULL CHECK(price>=0),stock INTEGER NOT NULL CHECK(stock>=0),rating REAL NOT NULL,description TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY,total INTEGER NOT NULL,createdAt TEXT NOT NULL,items TEXT NOT NULL);`);
 if(!db.prepare('SELECT COUNT(*) AS n FROM products').get().n){
  db.exec('BEGIN');
  try{const insert=db.prepare('INSERT INTO products VALUES (?,?,?,?,?,?,?)');for(const p of productSeed())insert.run(p.id,p.name,p.category,p.price,p.stock,p.rating,p.description);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
 }
 return db;
}
function send(res,status,data){const body=JSON.stringify(data);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(body),'Cache-Control':'no-store'});res.end(body);}
function fail(res,status,error){return send(res,status,{error});}
async function readBody(req){let len=0;let parts=[];for await(const chunk of req){len+=chunk.length;if(len>64*1024)throw Object.assign(new Error('Request too large'),{status:413});parts.push(chunk);}try{return JSON.parse(Buffer.concat(parts).toString('utf8'));}catch{throw Object.assign(new Error('Invalid JSON'),{status:400});}}
function orderItems(body){
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==1||!Array.isArray(body.items)||!body.items.length||body.items.length>1200)throw Object.assign(new Error('Nonempty items array required'),{status:422});
 const seen=new Set();
 for(const item of body.items){if(!item||typeof item!=='object'||Object.keys(item).length!==2||!Number.isInteger(item.id)||item.id<1||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>1000||seen.has(item.id))throw Object.assign(new Error('Unique numeric ID and positive integer quantity required; prices cannot be supplied'),{status:422});seen.add(item.id);}
 return body.items;
}
// Critical-first public catalog endpoints. All values are validated and SQL inputs bound.
const summaryFields='id,name,category,price,stock,rating';
function invalid(message){throw Object.assign(new Error(message),{status:422});}
function queryFields(params,allowed){for(const key of params.keys())if(!allowed.includes(key)||params.getAll(key).length!==1)invalid('Unknown or duplicate query field: '+key);}
function positive(value,name,max){if(!/^[1-9][0-9]*$/.test(value)||!Number.isSafeInteger(Number(value))||Number(value)>max)invalid('Invalid '+name);return Number(value);}
function catalogPage(db,params){
 queryFields(params,['page','limit','category','sort','search']);
 const page=positive(params.get('page')??'1','page',100000),limit=positive(params.get('limit')??'24','limit',24);
 const category=params.get('category')??'all',sort=params.get('sort')??'id',search=(params.get('search')??'').trim();
 if(category!=='all'&&!categories.includes(category))invalid('Unknown category');
 const orders={id:'id ASC','price-asc':'price ASC,id ASC','price-desc':'price DESC,id ASC'};
 if(!Object.hasOwn(orders,sort))invalid('Unknown sort');if(search.length>200)invalid('Search too long');
 const clauses=[],values=[];if(category!=='all'){clauses.push('category=?');values.push(category);}if(search){clauses.push('instr(lower(name),lower(?))>0');values.push(search);}
 const where=clauses.length?' WHERE '+clauses.join(' AND '):'';
 const count=db.prepare('SELECT COUNT(*) AS n FROM products'+where).get(...values).n;
 const products=db.prepare('SELECT '+summaryFields+' FROM products'+where+' ORDER BY '+orders[sort]+' LIMIT ? OFFSET ?').all(...values,limit,(page-1)*limit);
 return {products,count,page,limit};
}
function cartProducts(db,params){queryFields(params,['ids']);const values=(params.get('ids')??'').split(',');if(values.length>100)invalid('At most 100 IDs per request');const ids=values.map(value=>positive(value,'product ID',Number.MAX_SAFE_INTEGER));if(new Set(ids).size!==ids.length)invalid('Duplicate product ID');return {products:db.prepare('SELECT '+summaryFields+' FROM products WHERE id IN ('+ids.map(()=>'?').join(',')+') ORDER BY id').all(...ids)};}
export function createAtlasServer({dist,dbPath=':memory:'}={}){
 const db=dbSetup(dbPath), root=dist?resolve(dist):null;
 const server=createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://localhost'),pathname=url.pathname;
   if(pathname==='/api/catalog/meta'&&req.method==='GET'){queryFields(url.searchParams,[]);return send(res,200,{categories:db.prepare('SELECT DISTINCT category FROM products ORDER BY category').all().map(row=>row.category),total:db.prepare('SELECT COUNT(*) AS n FROM products').get().n});}
   if(pathname==='/api/catalog'&&req.method==='GET')return send(res,200,catalogPage(db,url.searchParams));
   if(pathname==='/api/catalog/metrics'&&req.method==='GET'){queryFields(url.searchParams,[]);return send(res,200,db.prepare('SELECT COUNT(*) AS count,SUM(stock) AS units,AVG(price) AS average FROM products').get());}
   if(pathname==='/api/products/by-ids'&&req.method==='GET')return send(res,200,cartProducts(db,url.searchParams));
   if(pathname.startsWith('/api/products/')&&req.method==='GET'){queryFields(url.searchParams,[]);const id=positive(pathname.slice('/api/products/'.length),'product ID',Number.MAX_SAFE_INTEGER);const product=db.prepare('SELECT * FROM products WHERE id=?').get(id);return product?send(res,200,{product}):fail(res,404,'Product not found');}
   if(pathname==='/api/products'&&req.method==='GET')return send(res,200,{products:db.prepare('SELECT * FROM products ORDER BY id').all()});
   if(pathname==='/api/orders'&&req.method==='GET')return send(res,200,{orders:db.prepare('SELECT * FROM orders ORDER BY createdAt DESC,id').all().map(o=>({...o,items:JSON.parse(o.items)}))});
   if(pathname==='/api/orders'&&req.method==='POST'){
    const items=orderItems(await readBody(req));
    db.exec('BEGIN IMMEDIATE');
    let order;
    try{
     let total=0;
     const get=db.prepare('SELECT id,price,stock FROM products WHERE id=?');
     const decrement=db.prepare('UPDATE products SET stock=stock-? WHERE id=? AND stock>=?');
     for(const item of items){const p=get.get(item.id);if(!p)throw Object.assign(new Error('Unknown product: '+item.id),{status:422});if(p.stock<item.quantity)throw Object.assign(new Error('Insufficient stock: '+item.id),{status:409});total+=p.price*item.quantity;}
     for(const item of items){const result=decrement.run(item.quantity,item.id,item.quantity);if(result.changes!==1)throw Object.assign(new Error('Insufficient stock'),{status:409});}
     order={id:randomUUID(),total,items:items.map(({id,quantity})=>({id,quantity})),createdAt:new Date().toISOString()};
     db.prepare('INSERT INTO orders VALUES(?,?,?,?)').run(order.id,order.total,order.createdAt,JSON.stringify(order.items));
     db.exec('COMMIT');
    }catch(e){db.exec('ROLLBACK');throw e;}
    return send(res,201,{order});
   }
   if(pathname.startsWith('/api/'))return fail(res,404,'API route not found');
   if(!root)return fail(res,404,'No build directory configured');
   if(!['GET','HEAD'].includes(req.method))return fail(res,405,'Method not allowed');
   let file=resolve(root,'.'+decodeURIComponent(pathname));
   if(file!==root&&!file.startsWith(root+sep))return fail(res,403,'Forbidden');
   if(existsSync(file)&&statSync(file).isDirectory())file=resolve(file,'index.html');
   if(!existsSync(file)||!statSync(file).isFile()){
    if(extname(pathname))return fail(res,404,'Asset not found');
    file=resolve(root,'index.html');
   }
   if(!existsSync(file))return fail(res,404,'Build not found');
   const body=readFileSync(file);
   res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Content-Length':body.length,'Cache-Control':'no-store'});
   res.end(req.method==='HEAD'?undefined:body);
  }catch(e){if(!res.headersSent)fail(res,e.status||500,e.status?e.message:'Internal server error');else res.end();if(!e.status)console.error(e);}
 });
 return {server,db,close:()=>new Promise((resolve,reject)=>server.close(e=>{db.close();e?reject(e):resolve();}))};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||4500),host=process.env.HOST||'127.0.0.1',dist=process.env.DIST_DIR||process.argv[2],dbPath=process.env.DB_PATH||':memory:';
 const instance=createAtlasServer({dist,dbPath});instance.server.listen(port,host,()=>console.log(`Atlas Market API http://${host}:${port} — dist=${dist||'none'}`));
 for(const event of ['SIGTERM','SIGINT'])process.on(event,()=>{instance.close().then(()=>process.exit(0),()=>process.exit(1));});
}
