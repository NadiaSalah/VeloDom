/** Tests the documentation site's bounded lazy-chunk recovery policy. */
import assert from "node:assert/strict";
import test from "node:test";
import { Window } from "happy-dom";
import {
  isModuleLoadFailure,
  recoverNavigation
} from "../../../examples/velodom-blog/src/navigation-recovery.js";

test("only browser module loading failures are recovered", () => {
  assert.equal(isModuleLoadFailure(new TypeError("Failed to fetch dynamically imported module: /assets/page.js")), true);
  assert.equal(isModuleLoadFailure(new Error("error loading dynamically imported module: /assets/text.js")), true);
  assert.equal(isModuleLoadFailure(new Error("Invalid application state")), false);
  assert.equal(recoverNavigation({ phase: "component", error: new Error("error loading dynamically imported module") }, {}), false);
});

test("navigation recovery reloads once and offers a manual fallback when offline or repeated", () => {
  const dom = new Window();
  const stored = new Map();
  const callbacks = [];
  let reloads = 0;
  const browser = {
    document: dom.document,
    navigator: { onLine: true },
    location: { href: "https://example.test/single-file", reload: () => { reloads++; } },
    sessionStorage: {
      getItem: key => stored.get(key) ?? null,
      setItem: (key, value) => stored.set(key, value)
    },
    setTimeout: callback => callbacks.push(callback)
  };
  const context = { phase: "navigation", error: new Error("error loading dynamically imported module") };
  const fallback = recoverNavigation(context, browser);
  assert.equal(fallback.getAttribute("role"), "alert");
  callbacks.shift()();
  assert.equal(reloads, 1);
  const repeated = recoverNavigation(context, browser);
  assert.equal(callbacks.length, 0);
  repeated.querySelector("button").click();
  assert.equal(reloads, 2);
  browser.location.href = "https://example.test/other";
  recoverNavigation(context, browser);
  assert.equal(callbacks.length, 0, "changing routes must not bypass the cooldown");
  assert.ok([...stored.values()].every(value => /^\d+$/.test(value)), "do not store URL/query data");
  browser.navigator.onLine = false;
  browser.location.href = "https://example.test/other";
  recoverNavigation(context, browser);
  assert.equal(callbacks.length, 0);
  dom.happyDOM.abort();
});

test("blocked or legacy storage keeps manual recovery without automatic reload", () => {
  const dom = new Window();
  let timers = 0;
  const browser = {
    document: dom.document, navigator: { onLine: true },
    location: { reload() {} }, setTimeout() { timers++; },
    sessionStorage: { getItem: () => '{"url":"old","time":1}', setItem() {} }
  };
  const context = { phase: "navigation", error: new TypeError("Importing a module script failed.") };
  for (const value of ['{"url":"old","time":1}', "", " ", "not-a-time", "Infinity", "-1"]) {
    browser.sessionStorage.getItem = () => value;
    assert.ok(recoverNavigation(context, browser).querySelector("button"));
  }
  browser.sessionStorage.getItem = () => { throw new Error("blocked"); };
  assert.ok(recoverNavigation(context, browser).querySelector("button"));
  assert.equal(timers, 0);
  dom.happyDOM.abort();
});

test("automatic navigation recovery only resumes after the cooldown expires", t => {
  const dom = new Window();
  let now = 100_000;
  let stored = "100000";
  let timers = 0;
  t.mock.method(Date, "now", () => now);
  const browser = {
    document: dom.document, navigator: { onLine: true },
    location: { reload() {} }, setTimeout() { timers++; },
    sessionStorage: { getItem: () => stored, setItem: (_key, value) => { stored = value; } }
  };
  const context = { phase: "navigation", error: new TypeError("Importing a module script failed.") };
  now = 99_999;
  recoverNavigation(context, browser);
  now = 160_000;
  recoverNavigation(context, browser);
  assert.equal(timers, 0);
  now = 160_001;
  recoverNavigation(context, browser);
  assert.equal(timers, 1);
  assert.equal(stored, "160001");
  recoverNavigation(context, browser);
  assert.equal(timers, 1);
  dom.happyDOM.abort();
});
