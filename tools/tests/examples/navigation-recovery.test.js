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
  browser.navigator.onLine = false;
  browser.location.href = "https://example.test/other";
  recoverNavigation(context, browser);
  assert.equal(callbacks.length, 0);
  dom.happyDOM.abort();
});
