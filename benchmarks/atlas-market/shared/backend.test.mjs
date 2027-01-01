import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createAtlasServer,productSeed} from './server.mjs';
const call=async(base,path,body)=>{const r=await fetch(base+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return {status:r.status,body:await r.json()}};
const boot=async(dbPath)=>{const app=createAtlasServer({dbPath});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));return {...app,base:'http://127.0.0.1:'+app.server.address().port};};
test('1200 deterministic rows, exact contract and validation',async()=>{const a=await boot();try{
 const p=await call(a.base,'/api/products');assert.equal(p.status,200);assert.deepEqual(p.body.products,productSeed());assert.equal(new Set(p.body.products.map(x=>x.id)).size,1200);assert.equal((await call(a.base,'/api/orders')).body.orders.length,0);
 for(const body of [{items:[]},{items:[{id:1,quantity:0}]},{items:[{id:1,quantity:1.5}]},{items:[{id:1,quantity:1,price:1}]},{items:[{id:99999,quantity:1}]},{items:[{id:1,quantity:1},{id:1,quantity:1}]}])assert.equal((await call(a.base,'/api/orders',body)).status,422);
 assert.equal((await call(a.base,'/api/not-found')).status,404);
}finally{await a.close();}});
test('orders atomic, server price, inventory, durable restart',async()=>{const folder=await mkdtemp(join(tmpdir(),'atlas-test-')),path=join(folder,'data.sqlite');let a=await boot(path);try{
 let stock=productSeed()[0].stock;const p=productSeed()[0];
 assert.equal((await call(a.base,'/api/orders',{items:[{id:1,quantity:1},{id:2,quantity:1000}]})).status,409);
 assert.equal((await call(a.base,'/api/products')).body.products[0].stock,stock);
 const result=await call(a.base,'/api/orders',{items:[{id:1,quantity:2}]});assert.equal(result.status,201);assert.equal(result.body.order.total,2*p.price);assert.equal((await call(a.base,'/api/products')).body.products[0].stock,stock-2);
 await a.close();a=await boot(path);
 assert.deepEqual((await call(a.base,'/api/orders')).body.orders,[result.body.order]);assert.equal((await call(a.base,'/api/products')).body.products[0].stock,stock-2);
}finally{await a.close();await rm(folder,{recursive:true,force:true});}});
test('40 concurrent checkout calls cannot oversell',async()=>{const a=await boot();try{
 const stock=productSeed()[0].stock;
 const attempts=await Promise.all(Array.from({length:40},()=>call(a.base,'/api/orders',{items:[{id:1,quantity:1}]})));
 assert.equal(attempts.filter(x=>x.status===201).length,stock);assert.equal(attempts.filter(x=>x.status===409).length,40-stock);
 assert.equal((await call(a.base,'/api/products')).body.products[0].stock,0);
 assert.equal((await call(a.base,'/api/orders')).body.orders.length,stock);
}finally{await a.close();}});
