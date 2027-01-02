import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../../../packages/velodom/src/index.ts";
import { configureRequestRuntime } from "../../../packages/velodom/src/requests/request-router.ts";
import { applyDirectives } from "../../../packages/velodom/src/directives.ts";
import { createState } from "../../../packages/velodom/src/reactive.ts";
import { installDom, waitFor } from "../../test-support/dom.js";

const restore = installDom();
test.after(restore);
test.beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  history.replaceState({}, "", "/");
  configureRequestRuntime();
});
const adapter = {
  pages: {
    html: { home: async () => `
      <button id="page" data-vd-request="owned" data-vd-target="result">Page</button>
      <p id="result" data-vd-text="result"></p>
      <div data-vd-for="item in items" data-vd-key="item"><button class="loop" data-vd-request="owned" data-vd-target="result">Loop</button></div>
      <vd-component name="card"></vd-component>
    ` },
    modules: { home: async () => ({ state: { result: "", items: [1] } }) }
  },
  components: {
    html: { card: async () => '<button id="component" data-vd-request="owned" data-vd-target="result">Component</button>' }
  }
};

test("constructing another app or invalid adapter cannot replace mounted request routes", async () => {
  let callsA = 0;
  let callsB = 0;
  const app = createApp({ adapter, routes: { owned() { callsA++; return "A"; } } });
  await app.mount();
  try {
    createApp({ adapter, routes: { owned() { callsB++; return "B"; } } });
    assert.throws(() => createApp({ adapter: { pages: { html: { home: 42 } } },
      routes: { owned() { callsB++; return "invalid"; } } }));
    for (const selector of ["#page", ".loop", "#component"]) {
      document.querySelector(selector).click();
      await waitFor(() => assert.equal(callsA, ["#page", ".loop", "#component"].indexOf(selector) + 1));
    }
    assert.equal(document.querySelector("#result").textContent, "A");
    assert.equal(callsB, 0);
  } finally { await app.destroy(); }
});

test("in-flight authorization, registered middleware and hooks remain with their application", async () => {
  const events = [];
  let authorize;
  const app = createApp({
    adapter,
    routes: { owned: { roles: ["editor"], middleware: ["own"], handler(params) { events.push("A-handler"); return params.result; } } },
    auth: { defaultProvider: "fixture", providers: { fixture: () => {
      events.push("A-auth");
      return new Promise(resolve => { authorize = resolve; });
    } } },
    middleware: { own(params) { events.push("A-middleware"); return { ...params, result: "A" }; } },
    requestHooks: {
      beforeRequest() { events.push("A-before"); },
      afterRequest() { events.push("A-after"); }
    }
  });
  await app.mount();
  try {
    document.querySelector("#page").click();
    await waitFor(() => assert.equal(typeof authorize, "function"));
    createApp({
      adapter,
      routes: { owned() { events.push("B-handler"); return "B"; } },
      requestHooks: { beforeRequest() { events.push("B-before"); }, afterRequest() { events.push("B-after"); } }
    });
    authorize({ authenticated: true, roles: ["editor"] });
    await waitFor(() => assert.equal(document.querySelector("#result").textContent, "A"));
    await waitFor(() => assert.deepEqual(events, ["A-auth", "A-before", "A-middleware", "A-handler", "A-after"]));
  } finally { await app.destroy(); }
});

test("standalone request defaults are independent from app construction", async () => {
  configureRequestRuntime({ routes: { owned: () => "standalone" } });
  createApp({ adapter, routes: { owned: () => "app" } });
  const root = document.createElement("div");
  root.innerHTML = '<button data-vd-request="owned" data-vd-target="result">Load</button>';
  document.body.append(root);
  const state = createState({ result: "" });
  const cleanup = await applyDirectives(root, state);
  try {
    root.querySelector("button").click();
    await waitFor(() => assert.equal(state.result, "standalone"));
  } finally { await cleanup(); root.remove(); }
});
