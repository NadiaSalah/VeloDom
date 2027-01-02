import assert from "node:assert/strict";
import test from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { installDom } from "../../tools/test-support/dom.js";
const source=resolve(process.env.PROBE_SOURCE||"./packages/velodom/src");
const {createPluginManager}=await import(pathToFileURL(resolve(source,"plugins.ts")));
const {createApp}=await import(pathToFileURL(resolve(source,"velodom.ts")));
const deferred=()=>{let resolve;const promise=new Promise(done=>{resolve=done;});return {promise,resolve};};
test("destroy racing pending setup must dispose a late cleanup exactly once",async()=>{
 const gate=deferred();let cleanup=0;
 const manager=createPluginManager([async()=>{await gate.promise;return ()=>cleanup++;}]);
 const installing=manager.setup();
 await manager.destroy();
 gate.resolve();await installing;
 assert.equal(cleanup,1,"late setup cleanup orphaned after destroy");
});
test("one rejected cleanup must not skip another registered plugin cleanup",async()=>{
 const order=[];
 const manager=createPluginManager([
  ()=>()=>order.push("first"),
  ()=>()=>{order.push("second");throw Error("fixture cleanup failure");}
 ]);
 await manager.setup();
 await assert.rejects(manager.destroy(),/fixture cleanup failure/);
 assert.deepEqual(order,["second","first"],"remaining cleanup skipped");
});
test("app destroy while plugin setup is pending must not mount old page later",async()=>{
 const removeDom=installDom();
 const gate=deferred();let cleanups=0,mounts=0;
 document.body.innerHTML='<div id="app"></div>';
 const app=createApp({plugins:[async()=>{await gate.promise;return ()=>cleanups++;}],
  adapter:{pages:{html:{home:async()=>{mounts++;return "<h1>Late mounted</h1>";}}}}
 });
 try{
  const mounting=app.mount();
  await app.destroy();gate.resolve();await mounting;
  assert.equal(mounts,0,"destroyed app resumed router.init");
  assert.equal(cleanups,1,"late setup cleanup orphaned");
 }finally{await app.destroy();removeDom();}
});
