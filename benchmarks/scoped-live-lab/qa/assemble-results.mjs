// Reconstruct the raw QA JSON from tracked text blobs without requiring a binary archive.
import {readFile,writeFile,readdir} from 'node:fs/promises';
const root=new URL('../evidence/final/',import.meta.url);
const meta=JSON.parse(await readFile(new URL('metadata.json',root),'utf8'));
const variants={};
for(const name of (await readdir(root)).filter(x=>x.endsWith('.json')&&x!=='metadata.json')){
 const v=JSON.parse(await readFile(new URL(name,root),'utf8'));variants[v.framework+':'+v.arm]=v;
}
await writeFile(new URL('results.json',import.meta.url),JSON.stringify({...meta,variants},null,2));
