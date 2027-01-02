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
  const audit={eval:0,init:0,data:0,loader:0};
  // One module identity per test; repeated import() resolves the native ESM cache.
  globalThis.__vdPrefetchAuditPublic=audit;
  const url="data:text/javascript,"+encodeURIComponent("globalThis.__vdPrefetchAuditPublic.eval++;export function init(){globalThis.__vdPrefetchAuditPublic.init++;}");
  const router=createPageRouter({pages:{
    html:{home:async()=>`<h1>Home</h1>${optLink("target","/target")}`,target:async()=>"<h1>Target</h1>"},
    modules:{target:()=>{audit.loader++;return import(url);}},
    data:{target:async()=>({load(){audit.data++;return {};}})}
  }});
  try{
    await router.init();intent("target");await waitFor(()=>assert.equal(audit.eval,1));
    assert.deepEqual(audit,{eval:1,init:0,data:0,loader:1});
    await router.navigate("/target");
    assert.deepEqual(audit,{eval:1,init:1,data:1,loader:2});
    assert.equal(document.querySelector("h1").textContent,"Target");
  }finally{await router.destroy();delete globalThis.__vdPrefetchAuditPublic;}
});

test("guarded route intent never evaluates code or runs guards; rejected navigation never loads or mounts",async()=>{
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
    await router.init();intent("secret");await tick();
    assert.deepEqual(audit,{eval:0,init:0,data:0,guard:0});
    assert.equal(await router.navigate("/secret"),false);
    assert.deepEqual(audit,{eval:0,init:0,data:0,guard:1});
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

test("external or ambiguous opt-in hrefs never resolve and warm a local route",async()=>{
  let html=0,module=0,data=0;
  const router=createPageRouter({pages:{
    html:{home:async()=>`<h1>Home</h1>${optLink("external","//outside.invalid/target")}${optLink("absolute","https://outside.invalid/target")}${optLink("obfuscated","/&#9;/outside.invalid/target")}`,target:async()=>{html++;return "<h1>Target</h1>";}},
    modules:{target:async()=>{module++;return {};}},
    data:{target:async()=>{data++;return {load(){return {};}};}}
  }});
  try{
    await router.init();intent("external");intent("absolute");intent("obfuscated");await tick();
    assert.deepEqual({html,module,data},{html:0,module:0,data:0});
    assert.equal(location.pathname,"/");
    assert.equal(document.querySelector("h1").textContent,"Home");
  }finally{await router.destroy();}
});

test("global guards disable intent warming without running the guard before accepted navigation", async () => {
  const audit = { html: 0, module: 0, guard: 0 };
  const router = createPageRouter({pages:{
    html:{home:async()=>`<h1>Home</h1>${optLink("target","/target")}`,
      target:async()=>{audit.html++;return "<h1>Target</h1>";}},
    modules:{target:async()=>{audit.module++;return {};}}
  }},{beforeEach:({to})=>{if(to.path==="/target")audit.guard++;return true;}});
  try {
    await router.init(); intent("target"); intent("target","focusin"); await tick();
    assert.deepEqual(audit,{html:0,module:0,guard:0});
    assert.equal(await router.navigate("/target"),true);
    assert.deepEqual(audit,{html:1,module:1,guard:1});
  } finally { await router.destroy(); }
});

test("legacy page override cannot warm guarded resources on intent", async () => {
  let loaded = 0, guards = 0;
  const router = createPageRouter({pages:{
    html:{home:async()=>'<h1>Home</h1><a id="target" href="/secret" data-vd-path="private" data-vd-nav data-vd-prefetch><span>Legacy</span></a>',
      "private/secret":async()=>{loaded++;return "<h1>Secret</h1>";}},
    configs:{"private/secret":{beforeEnter(){guards++;return false;}}},
    modules:{"private/secret":async()=>{loaded++;return {};}}
  }});
  try {
    await router.init(); intent("target"); await tick();
    assert.equal(loaded,0); assert.equal(guards,0);
  } finally { await router.destroy(); }
});

test("root-relative href under external document base does not warm local route", async () => {
  let loaded = 0;
  const base = document.createElement("base");
  base.href = "https://outside.invalid/";
  document.head.append(base);
  const router = createPageRouter({pages:{
    html:{home:async()=>`<h1>Home</h1>${optLink("target","/target")}`,
      target:async()=>{loaded++;return "<h1>Target</h1>";}}
  }});
  try {
    await router.init(); intent("target"); await tick();
    assert.equal(loaded,0);
  } finally { base.remove(); await router.destroy(); }
});

test("legacy navigation runs global then mapped-page guard once, and blocks all protected loaders", async () => {
  const calls = [];
  const router = createPageRouter({pages:{
    html:{home:async()=>"<h1>Home</h1>", secret:async()=>{calls.push("wrong-html");return "Wrong";},
      "private/secret":async()=>{calls.push("html");return "<h1>Secret</h1>";}},
    configs:{
      secret:{beforeEnter(){calls.push("wrong-guard");return true;}},
      "private/secret":{path:"/secret",meta:{private:true},beforeEnter({to}){
        calls.push("page");
        assert.equal(to.page,"private/secret");
        assert.equal(to.meta.private,true);
        return to.query.access === "allowed";
      }}
    },
    modules:{"private/secret":async()=>{calls.push("module");return {};}},
    manifests:{"private/secret":async()=>{calls.push("manifest");return {features:[],directives:[]};}},
    data:{"private/secret":async()=>{calls.push("data");return {load(){return {};}};}}
  }},{beforeEach:({to})=>{if(to.path==="/secret")calls.push("global");return true;}});
  try {
    await router.init();
    assert.equal(await router.navigate("/secret?access=denied","private"),false);
    assert.deepEqual(calls,["global","page"]);
    assert.equal(location.pathname,"/");
    assert.equal(document.querySelector("h1").textContent,"Home");
    calls.length = 0;
    assert.equal(await router.navigate("/secret?access=allowed","private"),true);
    assert.deepEqual(calls.slice(0,2),["global","page"]);
    assert.equal(calls.filter(call=>call==="global"||call==="page").length,2);
    assert.deepEqual(calls.slice(2).sort(),["data","html","manifest","module"]);
    assert.equal(document.querySelector("h1").textContent,"Secret");
  } finally { await router.destroy(); }
});
