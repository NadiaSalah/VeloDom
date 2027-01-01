import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=name=>readFile(name,'utf8').then(JSON.parse);
const r={...await read('comparison-results.json'),...await read('naive-results.json'),...await read('results.json')};
const standard=r.standard;
function behavioral(result){
 assert.ok(!result.failure,result.failure);assert.deepEqual(result.errors,[]);
 assert.deepEqual(result.cold.events,standard.cold.events);
 assert.deepEqual(result.blocked.events,result.cold.events);
 assert.equal(result.blocked.requests.length,result.cold.requests.length);
 assert.ok(result.slow.events.includes('js-data-abort'));
 assert.ok(!result.slow.events.includes('js-script'));
 assert.ok(result.slow.events.indexOf('ts-data-end')<result.slow.events.indexOf('ts-script'));
 assert.ok(result.js.events.indexOf('js-data-end')<result.js.events.indexOf('js-script'));
 assert.ok(result.single.events.includes('single-script'));
 for(const snap of [result.cold,result.slow,result.js,result.single]){assert.equal(snap.color,'rgb(12, 34, 56)');assert.ok(snap.url.includes('/shop/'));}
}
for(const mode of ['standard','safe','scripts','aggressive','single','style-group'])if(r[mode])behavioral(r[mode]);
assert.ok(r.naive.slow.events.indexOf('js-script')<r.naive.slow.events.indexOf('js-data-start'));
assert.ok(r.naive.slow.events.indexOf('ts-script')<r.naive.slow.events.indexOf('ts-data-start'));
assert.ok(r.aggressive.cold.requests.some(x=>x.startsWith('page-js')));
assert.ok(r.aggressive.cold.requests.some(x=>x.startsWith('page-ts')));
assert.ok(!r.scripts.cold.requests.some(x=>x.startsWith('page-js')||x.startsWith('page-ts')));
if(r['style-group']){
 assert.ok(r['style-group'].files<standard.files);
 assert.ok(r['style-group'].cold.requests.length<standard.cold.requests.length);
 assert.ok(r['style-group'].single.requests.length<standard.single.requests.length);
}
console.log('PASS: behavioral contracts for standard, strict grouping, single and available opt-in style grouping; naive counterexample and eager aggressive bytes verified.');
for(const [k,v] of Object.entries(r))console.log(k,v.files,v.bytes,v.gzip,v.cold?.requests.length,v.single?.requests.length);
