import assert from "node:assert/strict";
import test from "node:test";
import { createPageRouter } from "../../../packages/velodom/src/page-router.ts";
import { installDom, waitFor } from "../../test-support/dom.js";

const removeDom = installDom();
test.after(removeDom);
test.beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  history.replaceState({}, "", "/");
});
const optLink = (id,href) => `<a id="${id}" href="${href}" data-vd-nav data-vd-prefetch><span>Link</span></a>`;
function intent(id,type="mouseover") {
  document.querySelector(`#${id} span`).dispatchEvent(new Event(type,{bubbles:true}));
}
const tick = () => new Promise(resolve=>setTimeout(resolve,0));
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((ok,fail)=>{resolve=ok;reject=fail;});
  return {promise,resolve,reject};
};

test("idle and non-opted links do not prefetch; hover/focus/touch deduplicate unfinished and completed public intent", async () => {
  const waitHtml=deferred();
  const calls={html:0,manifest:0,module:0,data:0,init:0,mounted:0};
  const router=createPageRouter({pages:{
    html:{
      home:async()=>`<h1>Home</h1>${optLink("target","/target")}${optLink("same","/#section")}${optLink("missing","/missing")}<a id="plain" href="/target" data-vd-nav><span>Plain</span></a>`,
      target:()=>{calls.html++;return waitHtml.promise;}
    },
    manifests:{target:async()=>{calls.manifest++;return {features:[],directives:[]};}},
    modules:{target:async()=>{calls.module++;return {
      init(){calls.init++;},mounted(){calls.mounted++;}
    };}},
    data:{target:async()=>{calls.data++;return {load(){return {};}};}}
  }});
  try{
    await router.init();
    await tick();intent("plain");intent("same");intent("missing");await tick();
    assert.deepEqual(calls,{html:0,manifest:0,module:0,data:0,init:0,mounted:0});
    intent("target");intent("target","focusin");intent("target","touchstart");
    assert.deepEqual(calls,{html:1,manifest:1,module:1,data:0,init:0,mounted:0});
    waitHtml.resolve("<h1>Target</h1>");await tick();
    intent("target");intent("target","focusin");await tick();
    assert.deepEqual(calls,{html:1,manifest:1,module:1,data:0,init:0,mounted:0});
    assert.equal(location.pathname,"/");
    assert.equal(document.querySelector("h1").textContent,"Home");
  }finally{waitHtml.resolve("<h1>Target</h1>");await router.destroy();}
});

test("explicit public code prefetch warms a real ESM module once; accepted activation calls loader again but data/init only on navigation", async()=>{
  const audit={eval:0,init:0,data:0,loader:0,guard:0};
  // One module identity per test; repeated import() resolves the native ESM cache.
  globalThis.__vdPrefetchAuditPublic=audit;
  const url="data:text/javascript,"+encodeURIComponent("globalThis.__vdPrefetchAuditPublic.eval++;export function init(){globalThis.__vdPrefetchAuditPublic.init++;}");
  const router=createPageRouter({pages:{
    html:{home:async()=>`<h1>Home</h1>${optLink("target","/target")}`,target:async()=>"<h1>Target</h1>"},
    modules:{target:()=>{audit.loader++;return import(url);}},
    data:{target:async()=>({load(){audit.data++;return {};}})}
  }},{beforeEach:({to})=>{if(to.path==="/target")audit.guard++;return true;}});
  try{
    await router.init();intent("target");await waitFor(()=>assert.equal(audit.eval,1));
    assert.deepEqual(audit,{eval:1,init:0,data:0,loader:1,guard:0});
    await router.navigate("/target");
    assert.deepEqual(audit,{eval:1,init:1,data:1,loader:2,guard:1});
    assert.equal(document.querySelector("h1").textContent,"Target");
  }finally{await router.destroy();delete globalThis.__vdPrefetchAuditPublic;}
});

test("documented intent behavior: guarded route code may evaluate, but rejected route never loads data or mounts",async()=>{
  const audit={eval:0,init:0,data:0,guard:0};
  globalThis.__vdPrefetchAuditGuard=audit;
  const url="data:text/javascript,"+encodeURIComponent("globalThis.__vdPrefetchAuditGuard.eval++;export function init(){globalThis.__vdPrefetchAuditGuard.init++;}");
  const router=createPageRouter({pages:{
    html:{home:async()=>`<h1>Home</h1>${optLink("secret","/secret")}`,secret:async()=>"<h1>Secret</h1>"},
    configs:{secret:{beforeEnter(){audit.guard++;return false;}}},
    modules:{secret:()=>import(url)},
    data:{secret:async()=>({load(){audit.data++;return {};}})}
  }});
  try{
    await router.init();intent("secret");await waitFor(()=>assert.equal(audit.eval,1));
    assert.deepEqual(audit,{eval:1,init:0,data:0,guard:0});
    assert.equal(await router.navigate("/secret"),false);
    assert.deepEqual(audit,{eval:1,init:0,data:0,guard:1});
    assert.equal(location.pathname,"/");
    assert.equal(document.querySelector("h1").textContent,"Home");
  }finally{await router.destroy();delete globalThis.__vdPrefetchAuditGuard;}
});

test("direct guarded rejection without intent starts no template, module or data",async()=>{
  let html=0,module=0,data=0,guard=0;
  const router=createPageRouter({pages:{
    html:{home:async()=>"<h1>Home</h1>",secret:async()=>{html++;return "<h1>Secret</h1>";}},
    configs:{secret:{beforeEnter(){guard++;return false;}}},
    modules:{secret:async()=>{module++;return {};}},
    data:{secret:async()=>{data++;return {load(){return {};}};}}
  }});
  try{
    await router.init();
    assert.equal(await router.navigate("/secret"),false);
    assert.deepEqual({html,module,data,guard},{html:0,module:0,data:0,guard:1});
    assert.equal(document.querySelector("h1").textContent,"Home");
  }finally{await router.destroy();}
});

test("prefetch load failure retries on later intent, destroy removes listeners, late completion never mounts",async()=>{
  let load=0,init=0;
  const pending=deferred();
  const router=createPageRouter({pages:{
    html:{home:async()=>`<h1>Home</h1>${optLink("target","/target")}`,target:()=>{
      load++;
      return load===1?Promise.reject(new Error("test chunk unavailable")):pending.promise;
    }},
    modules:{target:async()=>({init(){init++;}})}
  }});
  try{
    await router.init();intent("target");await tick();
    intent("target");await waitFor(()=>assert.equal(load,2));
    await router.destroy();
    intent("target");pending.resolve("<h1>Target</h1>");await tick();
    assert.equal(load,2);assert.equal(init,0);
    assert.equal(document.querySelector("h1").textContent,"Home");
  }finally{pending.resolve("<h1>Target</h1>");await router.destroy();}
});

test("known compatibility edge: protocol-relative opt-in href may resolve and warm a local route, not fetch external data",async()=>{
  let html=0,module=0,data=0;
  const router=createPageRouter({pages:{
    html:{home:async()=>`<h1>Home</h1>${optLink("external","//outside.invalid/target")}`,target:async()=>{html++;return "<h1>Target</h1>";}},
    modules:{target:async()=>{module++;return {};}},
    data:{target:async()=>{data++;return {load(){return {};}};}}
  }});
  try{
    await router.init();intent("external");await tick();
    assert.deepEqual({html,module,data},{html:1,module:1,data:0});
    assert.equal(location.pathname,"/");
    assert.equal(document.querySelector("h1").textContent,"Home");
  }finally{await router.destroy();}
});
