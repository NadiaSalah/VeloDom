import test from "node:test";
import assert from "node:assert/strict";
import {createApp} from "../../../packages/velodom/src/index.ts";
import {installDom,waitFor} from "../../test-support/dom.js";
const restore=installDom();test.after(restore);
test.beforeEach(()=>{document.body.innerHTML='<div id="app"></div>';history.replaceState({},"","/");});
const gate=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const tick=()=>new Promise(r=>setTimeout(r,0));

test("synchronously reentrant app.mount shares the pending mount before plugins finish",async()=>{
  const setup=gate();let nested,loads=0;
  const app=createApp({plugins:[({app})=>{
    nested=app.mount();
    return setup.promise;
  }],adapter:{pages:{html:{home:async()=>{loads++;return "<h1>Home</h1>";}}}}});
  const mounting=app.mount();
  try{
    await tick();
    assert.equal(loads,0,"route started before plugin setup gate released");
    assert.equal(nested,mounting);
  }finally{setup.resolve();await mounting;await nested;await app.destroy();}
  assert.equal(loads,1);
});
test("aborted page context cannot initiate another navigation after a newer page wins",async()=>{
  const slow=gate(),started=gate();let called=false,late;
  const app=createApp({adapter:{pages:{
    html:{home:async()=>"<h1>Home</h1>",slow:async()=>"<h1>Slow</h1>",fast:async()=>"<h1>Fast</h1>",stale:async()=>"<h1>Stale</h1>"},
    modules:{slow:async()=>({async init({ctx}){started.resolve();await slow.promise;assert.equal(ctx.signal.aborted,true);late=ctx.navigate("/stale");called=true;}})}
  }}});
  await app.mount();
  const pending=app.navigate("/slow");
  await started.promise;
  await app.navigate("/fast");
  assert.equal(await pending,false);
  try{
    slow.resolve();await waitFor(()=>assert.equal(called,true));await Promise.resolve(late).catch(()=>{});
    assert.equal(location.pathname,"/fast","late cancelled owner hijacked current URL");
    assert.equal(document.querySelector("h1")?.textContent,"Fast");
    assert.equal(await late,false);
  }finally{await app.destroy();}
});
test("context navigation shares local target validation, including base stripping",async t=>{
  t.mock.method(console,"error",()=>{});
  history.replaceState({},"","/shop/");
  let ctx,reads=0,modules=0;
  const app=createApp({router:{basePath:"/shop"},adapter:{pages:{
    html:{home:async()=>"<h1>Home</h1>",target:async()=>"<h1>Target</h1>"},
    modules:{home:async()=>({init({ctx:context}){ctx=context;}}),target:async()=>{modules++;return {};}},
    data:{target:async()=>({load(){reads++;return {};}})}
  }}});
  await app.mount();
  try{
    await app.navigate("//outside.invalid/target");
    assert.deepEqual({reads,modules},{reads:0,modules:0});
    await Promise.resolve(ctx.navigate("//outside.invalid/target")).catch(()=>{});
    assert.deepEqual({reads,modules},{reads:0,modules:0},"context bypassed local target validation");
    await app.navigate("/shop//outside.invalid/target");
    await ctx.navigate("/shop//outside.invalid/target");
    assert.deepEqual({reads,modules},{reads:0,modules:0},"stripping base bypassed local target validation");
    assert.equal(await ctx.navigate("/target"),true);
    assert.deepEqual({reads,modules},{reads:1,modules:1});
    assert.equal(location.pathname,"/shop/target");
  }finally{await app.destroy();}
});
test("retained context can navigate fragments and actual routes with ordinary guard semantics",async()=>{
  let ctx,guards=0,init=0;
  const app=createApp({router:{beforeEach(){guards++;return true;}},adapter:{pages:{
    html:{home:async()=>'<h1>Home</h1><section id="section">Section</section>',next:async()=>"<h1>Next</h1>"},
    modules:{home:async()=>({init({ctx:context}){ctx=context;init++;}})}
  }}});
  await app.mount();
  try{
    const home=document.querySelector("h1");
    assert.equal(await ctx.navigate("/#section"),true);
    assert.equal(document.querySelector("h1"),home);
    assert.equal(init,1);assert.equal(guards,1);
    assert.equal(await ctx.navigate("/next"),true);
    assert.equal(guards,2);assert.equal(document.querySelector("h1").textContent,"Next");
  }finally{await app.destroy();}
});

test("navigation from the error fallback also rejects unsupported targets without loading data",async t=>{
  t.mock.method(console,"error",()=>{});
  let recover,reads=0;
  const app=createApp({errorBoundary({navigate}){recover=navigate;return "Safe failure";},adapter:{pages:{
    html:{home:async()=>"<h1>Home</h1>",broken:async()=>{throw new Error("fixture failure");},target:async()=>"<h1>Target</h1>"},
    data:{target:async()=>({load(){reads++;return {};}})}
  }}});
  await app.mount();
  try{
    await app.navigate("/broken");
    assert.equal(document.querySelector("#app").textContent,"Safe failure");
    await recover("//outside.invalid/target");
    assert.equal(reads,0);
    assert.equal(document.querySelector("#app").textContent,"Safe failure");
    assert.equal(await recover("/target"),true);
    assert.equal(reads,1);
    assert.equal(document.querySelector("h1").textContent,"Target");
  }finally{await app.destroy();}
});
