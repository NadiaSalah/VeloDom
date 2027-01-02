import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { createPageRouter } from "../../../packages/velodom/src/page-router.ts";
import { installDom } from "../../test-support/dom.js";

const removeDom=installDom();
test.after(removeDom);
test.beforeEach(()=>{
  document.body.innerHTML='<div id="app"></div>';
  history.replaceState({}, "", "/");
});
function deferred(){
  let resolve;
  const promise=new Promise(done=>{resolve=done;});
  return {resolve,promise};
}

test("manifest-selected feature imports occur only on activation, guard rejection loads nothing", async ()=>{
  const imports=[];
  const hook=registerHooks({resolve(specifier,context,next){
    if(specifier.startsWith("./directives/features/"))imports.push(specifier);
    return next(specifier,context);
  }});
  const calls=[];
  let allowed=false;
  const router=createPageRouter({pages:{
    html:{home:async()=>"<h1>Home</h1>",detail:async()=>{calls.push("html");return '<button data-vd-on-click="increment()" data-vd-text="count"></button>';}},
    manifests:{home:async()=>({directives:[],features:[]}),detail:async()=>{calls.push("manifest");return {directives:[],features:["text","events"]};}},
    modules:{detail:async()=>{calls.push("module");return {state:{count:0},init({state}){return {increment(){state.count++;}};}};}}
  }},{beforeEach({to}){if(to.path==="/detail"){calls.push("guard");return allowed;}return true;}});
  try{
    assert.equal(await router.init(),true);
    assert.deepEqual(imports,[]);
    assert.equal(await router.navigate("/detail"),false);
    assert.deepEqual(calls,["guard"]);
    assert.deepEqual(imports,[]);
    allowed=true;
    assert.equal(await router.navigate("/detail"),true);
    assert.deepEqual(calls,["guard","guard","html","manifest","module"]);
    assert.deepEqual(new Set(imports),new Set(["./directives/features/text.ts","./directives/features/events.ts"]));
    const button=document.querySelector("button");
    assert.equal(button.textContent,"0");
    button.click();
    assert.equal(button.textContent,"1");
    await router.navigate("/");
    button.click();
    assert.equal(button.textContent,"1","detached event must not mutate state");
  }finally{await router.destroy();hook.deregister();}
});

test("navigation away from delayed component template never starts its module or writes old DOM",async()=>{
  const gate=deferred(),started=deferred();
  let moduleLoads=0;
  const router=createPageRouter({pages:{
    html:{home:async()=>"<h1>Home</h1>",detail:async()=>'<vd-component name="slow"></vd-component>'},
    manifests:{home:async()=>({directives:[],features:[]}),detail:async()=>({directives:[],features:["components"]})}
  },components:{
    html:{slow:()=>{started.resolve();return gate.promise;}},
    modules:{slow:async()=>{moduleLoads++;return {};}}
  }});
  try{
    await router.init();
    const pending=router.navigate("/detail");
    await started.promise;
    await router.navigate("/");
    gate.resolve("<p>Old component</p>");
    assert.equal(await pending,false);
    assert.equal(moduleLoads,0);
    assert.equal(document.querySelector("#app").textContent,"Home");
  }finally{gate.resolve("");await router.destroy();}
});
