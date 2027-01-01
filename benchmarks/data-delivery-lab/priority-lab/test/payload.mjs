import {createAtlasServer} from '../server.mjs';
import {gzipSync} from 'node:zlib';
const instance=createAtlasServer();await new Promise(ok=>instance.server.listen(0,'127.0.0.1',ok));const base=`http://127.0.0.1:${instance.server.address().port}`;const result={};
try{for(const path of ['/api/products','/api/catalog/meta','/api/catalog?page=1&limit=24&category=all&sort=id&search=','/api/products/1','/api/products/by-ids?ids=1,2','/api/catalog/metrics','/api/orders']){const response=await fetch(base+path),bytes=Buffer.from(await response.arrayBuffer());result[path]={status:response.status,bytes:bytes.length,gzipBytes:gzipSync(bytes).length};}console.log(JSON.stringify(result,null,2));}finally{await instance.close();}
