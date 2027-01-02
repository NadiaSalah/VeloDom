import assert from "node:assert/strict";
import test from "node:test";
import { createPageRouter } from "../../../packages/velodom/src/page-router.ts";
import { installDom } from "../../test-support/dom.js";

const removeDom=installDom();
test.after(removeDom);
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
test("prefetch observes sync loader errors, retries, and deduplicates reentrant intent",async()=>{
  document.body.innerHTML='<div id="app"></div>';
  history.replaceState({},"","/");
  let html=0, manifest=0, code=0, data=0, mounts=0, eventErrors=0;
  const fire=()=>document.querySelector("a").dispatchEvent(new Event("mouseover",{bubbles:true}));
  const onError=event=>{eventErrors++;event.preventDefault();};
  window.addEventListener("error",onError);
  const router=createPageRouter({pages:{
    html:{home:async()=>'<h1>Home</h1><a href="/target" data-vd-nav data-vd-prefetch>Target</a>',
      target:()=>{
        html++;
        if(html===1) throw new Error("sync chunk failure");
        if(html===2) fire();
        return "<h1>Target</h1>";
      }},
    manifests:{target:()=>{manifest++;return {features:[],directives:[]};}},
    modules:{target:()=>{code++;return {init(){mounts++;}};}},
    data:{target:()=>{data++;return {load(){return {};}};}}
  }});
  try {
    await router.init();
    assert.doesNotThrow(fire);
    await tick();
    assert.equal(eventErrors,0);
    fire();
    await tick();
    fire();
    assert.deepEqual({html,manifest,code,data,mounts},{html:2,manifest:2,code:2,data:0,mounts:0});
    assert.equal(location.pathname,"/");
    assert.equal(document.querySelector("h1").textContent,"Home");
  }finally{
    window.removeEventListener("error",onError);
    await router.destroy();
  }
});

test("prefetch observes every started sibling even when another loader throws synchronously",async()=>{
  document.body.innerHTML='<div id="app"></div>';
  history.replaceState({},"","/");
  let html=0,manifest=0,code=0;
  const router=createPageRouter({pages:{
    html:{home:async()=>'<h1>Home</h1><a href="/target" data-vd-nav data-vd-prefetch>Target</a>',
      target:()=>++html===1?Promise.reject(new Error("async template failure")):"<h1>Target</h1>"},
    manifests:{target:()=>{if(++manifest===1)throw new Error("sync manifest failure");return {features:[],directives:[]};}},
    modules:{target:()=>{code++;return {};}}
  }});
  try{
    await router.init();
    document.querySelector("a").dispatchEvent(new Event("mouseover",{bubbles:true}));
    await tick();
    document.querySelector("a").dispatchEvent(new Event("focusin",{bubbles:true}));
    await tick();
    assert.deepEqual({html,manifest,code},{html:2,manifest:2,code:2});
    assert.equal(document.querySelector("h1").textContent,"Home");
  }finally{await router.destroy();}
});
