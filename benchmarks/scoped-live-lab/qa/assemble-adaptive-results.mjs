// Reconstitute a resumable adaptive QA result from remotely checkpointed records.
import {readFile,readdir,writeFile} from 'node:fs/promises';
const dir=new URL('../evidence/adaptive/recovery/',import.meta.url);
const perf=new URL('performance/',dir);
const json=async url=>JSON.parse(await readFile(url,'utf8'));
const root=await json(new URL('metadata.json',perf)).catch(()=>json(new URL('metadata.json',dir)));
const variants={};
for(const name of await readdir(dir)) if(/^(velodom|react|vue|svelte|angular)-(snapshot|delta|adaptive)\.json$/.test(name)){
 const v=await json(new URL(name,dir));v.performance={fast:{raw:[]},constrained:{raw:[]}};v.dynamic={raw:[]};variants[v.framework+':'+v.arm]=v;
}
for(const name of await readdir(perf)) if(name.endsWith('.json')&&name!=='metadata.json'){
 const r=await json(new URL(name,perf));const v=variants[r.framework+':'+r.arm];if(!v)throw Error('Missing functional artifact for '+name);
 if(r.profile==='dynamic')v.dynamic.raw.push(r.sample);
 else v.performance[r.profile].raw.push(r.sample);
}
for(const v of Object.values(variants))for(const p of [...Object.values(v.performance),v.dynamic]){
 p.raw.sort((a,b)=>(a.iteration??0)-(b.iteration??0));p.success=p.raw.filter(x=>x.status==='pass').length;
}
const summary=await json(new URL('summary.json',dir)).catch(()=>({}));
for(const [key,meta] of Object.entries(summary)){const v=variants[key];if(!v)continue;for(const [profile,p] of Object.entries(meta.performance??{})) Object.assign(v.performance[profile],p);if(meta.stress)v.stress=meta.stress;if(meta.status)v.status=meta.status;}
await writeFile(new URL('adaptive-results.json',import.meta.url),JSON.stringify({...root,variants},null,2));
console.log('Recovered',Object.keys(variants).length,'functional variants',Object.values(variants).flatMap(v=>Object.values(v.performance).flatMap(p=>p.raw)).length,'primary samples',Object.values(variants).flatMap(v=>v.dynamic.raw).length,'dynamic samples');
