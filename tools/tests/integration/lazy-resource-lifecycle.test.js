import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { VD_DIRECTIVE_RUNTIME_FEATURES } from "../../../packages/velodom/src/constants.ts";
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

test("activated pages reuse the prepared directive applicators, including layout and loop features", async () => {
  const router = createPageRouter({
    pages: {
      html: {
        home: async () => "<h1>Home</h1>",
        detail: async () => '<ul><li data-vd-for="item in items"><span data-vd-text="item.label"></span></li></ul>'
      },
      manifests: {
        home: async () => ({ directives: [], features: [] }),
        detail: async () => ({ directives: [], features: ["loops", "text"] })
      },
      configs: { home: { layout: false } },
      modules: {
        detail: async () => ({
          init() { return { items: [{ label: "One" }, { label: "Two" }], count: 0,
            increment() { this.count++; } }; }
        })
      }
    },
    layouts: {
      html: { default: async () => '<button data-vd-on-click="increment()" data-vd-text="count"></button><vd-page></vd-page>' },
      manifests: { default: async () => ({ directives: [], features: ["events", "text"] }) }
    }
  });
  const filter = Array.prototype.filter;
  const get = Map.prototype.get;
  let selections = 0, cacheHits = 0;
  try {
    await router.init();
    // Prime the real module cache, then count only selections of the frozen
    // feature registry and successful reads of these exact feature functions.
    assert.equal(await router.navigate("/detail"), true);
    Array.prototype.filter = function (...args) {
      if (this === VD_DIRECTIVE_RUNTIME_FEATURES) selections++;
      return Reflect.apply(filter, this, args);
    };
    Map.prototype.get = function (key) {
      const value = Reflect.apply(get, this, [key]);
      if ((key === "text" && value?.name === "applyText")
        || (key === "events" && value?.name === "applyEvents")
        || (key === "loops" && value?.name === "applyLoops")) cacheHits++;
      return value;
    };
    for (let visit = 1; visit <= 20; visit++) {
      assert.equal(await router.navigate("/detail?visit=" + visit), true);
      assert.deepEqual([...document.querySelectorAll("li span")].map(node => node.textContent), ["One", "Two"]);
      const button = document.querySelector("button");
      assert.equal(button.textContent, "0");
      button.click();
      assert.equal(button.textContent, "1");
    }
    assert.deepEqual({ selections, cacheHits }, { selections: 20, cacheHits: 60 });
  } finally {
    Array.prototype.filter = filter;
    Map.prototype.get = get;
    await router.destroy();
  }
});

test("prepared features do not run when an initialized candidate loses ownership", async () => {
  const gate = deferred(), started = deferred();
  let evaluations = 0, mounted = 0, signal;
  const router = createPageRouter({
    pages: {
      html: {
        home: async () => "<h1>Home</h1>",
        candidate: async () => '<p data-vd-text="probe()"></p>'
      },
      manifests: {
        home: async () => ({ directives: [], features: [] }),
        candidate: async () => ({ directives: [], features: ["text"] })
      },
      modules: {
        candidate: async () => ({
          state: { probe() { evaluations++; return "Obsolete"; } },
          init({ ctx }) {
            signal = ctx.signal;
            started.resolve();
            return gate.promise;
          },
          mounted() { mounted++; }
        })
      }
    }
  });
  try {
    await router.init();
    const candidate = router.navigate("/candidate");
    await started.promise; // Preparation already completed before init.
    assert.equal(await router.navigate("/"), true);
    gate.resolve({});
    assert.equal(await candidate, false);
    assert.equal(signal.aborted, true);
    assert.equal(evaluations, 0);
    assert.equal(mounted, 0);
    assert.equal(document.querySelector("#app").textContent, "Home");
  } finally {
    gate.resolve({});
    await router.destroy();
  }
});
