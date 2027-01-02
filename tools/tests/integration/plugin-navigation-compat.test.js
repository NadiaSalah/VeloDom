import assert from "node:assert/strict";
import test from "node:test";
import {
  createApp, createDirectionPlugin, createSharedState, createValidationPlugin,
  createProgressiveFormsPlugin
} from "../../../packages/velodom/src/index.ts";
import { createPluginManager } from "../../../packages/velodom/src/plugins.ts";
import { installDom, waitFor } from "../../test-support/dom.js";

const restore = installDom();
test.after(restore);
test.beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  document.documentElement.lang = "en";
  document.documentElement.dir = "ltr";
  history.replaceState({}, "", "/");
});

test("custom plugin manager installs once per completed lifetime and destroys in reverse order", async () => {
  const order = [];
  const manager = createPluginManager([
    () => { order.push("setup-a"); return () => order.push("cleanup-a"); },
    { setup() { order.push("setup-b"); }, cleanup() { order.push("cleanup-b"); } }
  ]);
  await manager.setup();
  await manager.setup();
  await manager.destroy();
  await manager.destroy();
  assert.deepEqual(order, ["setup-a", "setup-b", "cleanup-b", "cleanup-a"]);
  await manager.setup();
  await manager.destroy();
  assert.deepEqual(order, ["setup-a", "setup-b", "cleanup-b", "cleanup-a",
    "setup-a", "setup-b", "cleanup-b", "cleanup-a"]);
});

test("custom and built-in app plugins survive hash/navigation; guarded lazy page remains unevaluated", async () => {
  const shared = createSharedState({ count: 0 }, { name: "compat" });
  const lifecycle = [];
  const loaders = [];
  let delivered = 0;
  let allow = false;
  let homeCtx;
  const listener = () => { delivered++; };
  const custom = {
    manifest: { name: "compat-custom", version: "1.0.0", velodom: "^1.0.0", capabilities: ["browser"] },
    setup() {
      lifecycle.push("setup");
      window.addEventListener("compat-test", listener);
      return () => { lifecycle.push("cleanup"); window.removeEventListener("compat-test", listener); };
    }
  };
  const app = createApp({
    plugins: [custom, shared.plugin, createDirectionPlugin({
      defaultLocale: "en",
      locales: { en: { lang:"en", direction:"ltr" }, ar: { lang:"ar", direction:"rtl" } }
    })],
    adapter: { pages: {
      html: {
        home: async () => '<h1>Home</h1><div id="section"></div><p data-vd-text="$direction.direction"></p>',
        other: async () => "<h1>Other</h1>",
        guarded: async () => { loaders.push("html"); return "<h1>Guarded</h1>"; }
      },
      modules: {
        home: async () => ({ init({ctx}) { homeCtx = ctx; lifecycle.push("home-mount"); ctx.onCleanup(() => lifecycle.push("home-cleanup")); } }),
        guarded: async () => { loaders.push("module"); return { init() { loaders.push("init"); } }; }
      },
      data: { guarded: async () => { loaders.push("data"); return {load: () => ({})}; } },
      manifests: {
        home: async () => ({directives:["data-vd-text"],features:["text"]}),
        other: async () => ({directives:[],features:[]}),
        guarded: async () => { loaders.push("manifest"); return {directives:[],features:[]}; }
      },
      styles: { "guarded/style.css": async () => { loaders.push("style"); return "h1 { color: red; }"; } }
    } },
    router: { beforeEach: ({to}) => to.path !== "/guarded" || allow }
  });
  try {
    await app.mount();
    const first = homeCtx;
    const heading = document.querySelector("h1");
    assert.deepEqual(lifecycle, ["setup", "home-mount"]);
    assert.equal(app.shared.compat, shared.state);
    app.direction.setLocale("ar");
    await waitFor(() => assert.equal(document.querySelector("p").textContent, "rtl"));
    assert.equal(await app.navigate("/#section"), true);
    assert.equal(document.querySelector("h1"), heading);
    assert.equal(homeCtx, first);
    assert.equal(first.signal.aborted, false);
    window.dispatchEvent(new Event("compat-test"));
    assert.equal(delivered, 1);
    assert.equal(await app.navigate("/guarded"), false);
    assert.deepEqual(loaders, []);
    assert.equal(first.signal.aborted, false);
    assert.equal(document.documentElement.dir, "rtl");
    await app.navigate("/other");
    assert.equal(first.signal.aborted, true);
    assert.deepEqual(lifecycle, ["setup","home-mount","home-cleanup"]);
    await app.navigate("/");
    assert.notEqual(homeCtx, first);
    allow = true;
    await app.navigate("/guarded");
    assert.equal(document.querySelector("h1").textContent, "Guarded");
    assert.deepEqual(new Set(loaders), new Set(["data","module","html","manifest","style","init"]));
    assert.equal(loaders.length, 6);
    assert.deepEqual(lifecycle, ["setup","home-mount","home-cleanup","home-mount","home-cleanup"]);
    window.dispatchEvent(new Event("compat-test"));
    assert.equal(delivered, 2);
  } finally {
    await app.destroy();
  }
  assert.equal(app.shared, undefined);
  assert.equal(document.documentElement.dir, "ltr");
  assert.equal(lifecycle.filter(x => x === "cleanup").length, 1);
  window.dispatchEvent(new Event("compat-test"));
  assert.equal(delivered, 2);
});

test("validation + progressive forms keep current owner and suppress stale response on navigation", async () => {
  let calls = 0;
  let resolve;
  let signal;
  let successes = 0;
  let cleanups = 0;
  const app = createApp({
    plugins: [
      createValidationPlugin(),
      createProgressiveFormsPlugin({fetch: async (_url, options) => {
        calls++; signal = options.signal;
        return new Promise(done => { resolve = done; });
      }})
    ],
    adapter: {pages: {
      html: {
        home: async () => '<h1>Home</h1><div id="section"></div><form data-vd-form data-vd-validate action="/contact" method="post"><input name="title" required><button type="submit">Save</button><p data-vd-form-status></p></form>',
        other: async () => "<h1>Other</h1>"
      },
      modules: {home: async () => ({init({ctx}) {ctx.onCleanup(() => {cleanups++;});}})},
      manifests: {home: async () => ({directives:[],features:[]}), other: async () => ({directives:[],features:[]})}
    }}
  });
  const submit = form => {
    const e = new Event("submit",{bubbles:true,cancelable:true});
    form.dispatchEvent(e);
    return e;
  };
  try {
    await app.mount();
    const form = document.querySelector("form");
    form.addEventListener("vd:form-success", () => {successes++;});
    assert.equal(submit(form).defaultPrevented, true);
    assert.equal(calls, 0);
    form.querySelector("input").value = "Book";
    await app.navigate("/#section");
    assert.equal(document.querySelector("form"), form);
    assert.equal(cleanups, 0);
    assert.equal(submit(form).defaultPrevented, true);
    await waitFor(() => assert.equal(calls, 1));
    assert.equal(submit(form).defaultPrevented, true);
    assert.equal(calls, 1);
    await app.navigate("/other");
    await waitFor(() => assert.equal(signal.aborted,true));
    assert.equal(cleanups, 1);
    resolve(Response.json({message:"Accepted",redirect:"/"}));
    await new Promise(done => setTimeout(done,5));
    assert.equal(document.querySelector("h1").textContent,"Other");
    assert.equal(location.pathname,"/other");
    assert.equal(successes, 0);
  } finally {
    await app.destroy();
  }
});
