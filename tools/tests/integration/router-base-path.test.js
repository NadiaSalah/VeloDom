/**
 * ----------------------------------------
 * Module: Router Deployment Prefix Tests
 * ----------------------------------------
 * Verifies direct loads, history writes and native links under static hosting.
 * ----------------------------------------
 */
import assert from "node:assert/strict";
import test from "node:test";
import { createPageRouter } from "../../../packages/velodom/src/page-router.ts";
import { normalizeBasePath, stripBasePath } from "../../../packages/velodom/src/shared/path.ts";
import { installDeploymentLinks } from "../../../examples/velodom-blog/src/deployment-links.js";
import { installDom, waitFor } from "../../test-support/dom.js";

test("history restores the departing page's saved position under a deployment prefix", async () => {
  const removeDom = installDom("http://velodom.test/project/?view=all");
  document.body.innerHTML = '<main id="app"></main>';
  let y = 0;
  Object.defineProperty(window, "scrollY", { configurable: true, get: () => y });
  window.scrollTo = (_, next) => { y = next; };
  const router = createPageRouter({ pages: { html: {
    home: async () => "<h1>Home</h1>", about: async () => "<h1>About</h1>"
  } } }, { basePath: "/project/" });
  try {
    await router.init();
    y = 145;
    await router.navigate("/about");
    y = 32;
    history.replaceState({}, "", "/project/?view=all");
    window.dispatchEvent(new Event("popstate"));
    await waitFor(() => {
      assert.equal(document.querySelector("h1")?.textContent, "Home");
      assert.equal(y, 145);
    });
  } finally {
    await router.destroy();
    removeDom();
  }
});

test("router resolves and writes logical routes under a deployment prefix", async () => {
  const removeDom = installDom("http://velodom.test/VeloDom/about?lang=en#intro");
  document.body.innerHTML = '<main id="app"></main>';
  const router = createPageRouter({ pages: { html: {
    home: async () => "<h1>Home</h1>",
    about: async () => '<h1 id="intro">About</h1>'
  } } }, { basePath: "/VeloDom/" });
  try {
    await router.init();
    assert.equal(document.querySelector("h1")?.textContent, "About");
    await router.navigate("/VeloDom/about?lang=en#intro");
    assert.equal(location.pathname, "/VeloDom/about");
    await router.navigate("/");
    assert.equal(location.pathname, "/VeloDom/");
    assert.equal(document.querySelector("h1")?.textContent, "Home");
    await router.navigate("/about");
    assert.equal(location.pathname, "/VeloDom/about");
  } finally {
    await router.destroy();
    removeDom();
  }
});

test("prefix validation respects segment boundaries and updates dynamic native links", async () => {
  assert.throws(() => normalizeBasePath("//other.test"));
  assert.throws(() => normalizeBasePath("/a/../b"));
  assert.equal(stripBasePath("/VeloDomExtra", "/VeloDom"), "/VeloDomExtra");
  const removeDom = installDom();
  const stop = installDeploymentLinks("/VeloDom/");
  try {
    document.body.innerHTML = '<a vd-nav href="/about">About</a><a vd-nav href="https://example.com">External</a>';
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(document.querySelector("a")?.getAttribute("href"), "/VeloDom/about");
    assert.equal(document.querySelectorAll("a")[1]?.getAttribute("href"), "https://example.com");
  } finally {
    stop();
    removeDom();
  }
});

test("top positions need no retained URL entry and non-zero history survives long fragment navigation", async t => {
  const rootPath = "/project/?memory=1";
  const removeDom = installDom("http://velodom.test" + rootPath + "#old");
  document.body.innerHTML = '<main id="app"></main>';
  let x = 0, y = 0;
  Object.defineProperty(window, "scrollX", { configurable: true, get: () => x });
  Object.defineProperty(window, "scrollY", { configurable: true, get: () => y });
  window.scrollTo = (nextX, nextY) => { x = nextX; y = nextY; };
  // Observe the router's private position map, not the browser's history.
  const originalSet = Map.prototype.set;
  const originalDelete = Map.prototype.delete;
  let positions;
  function identify(key) {
    if (typeof key === "string" && key.startsWith(rootPath + "#")) positions = this;
  }
  t.mock.method(Map.prototype, "set", function (key, value) {
    if (value && Object.hasOwn(value, "x") && Object.hasOwn(value, "y")) identify.call(this, key);
    return originalSet.call(this, key, value);
  });
  t.mock.method(Map.prototype, "delete", function (key) {
    identify.call(this, key);
    return originalDelete.call(this, key);
  });
  let mounted = 0;
  const router = createPageRouter({ pages: {
    html: { home: async () => "<h1>Home</h1>" },
    modules: { home: async () => ({ mounted() { mounted++; } }) }
  } }, { basePath: "/project/" });
  try {
    await router.init();
    x = 25; y = 145;
    await router.navigate("/?memory=1#top-0");
    for (let index = 1; index <= 500; index++) await router.navigate("/?memory=1#top-" + index);
    assert.equal(mounted, 1);
    assert.ok(positions);
    // Only a meaningful non-top position needs storage. All 500 top positions
    // have precisely the same restoration behavior as absent entries.
    assert.equal(positions.size, 1);
    assert.deepEqual(positions.get(rootPath + "#old"), { x: 25, y: 145 });
    history.replaceState({ foreign: true }, "", rootPath + "#old");
    window.dispatchEvent(new Event("popstate"));
    assert.deepEqual([x, y], [25, 145]);
    assert.deepEqual(history.state, { foreign: true });
    // Saving a later top visit must forget an older non-zero value.
    x = y = 0;
    await router.navigate("/?memory=1#another");
    assert.equal(positions.size, 0);
    history.replaceState({}, "", rootPath + "#old");
    window.dispatchEvent(new Event("popstate"));
    assert.deepEqual([x, y], [0, 0]);
    // Do not impose an LRU bound: even old nonzero coordinates, including
    // fractional / RTL positions, must remain restorable exactly as before.
    for (let index = 0; index < 500; index++) {
      x = -index - 0.5;
      y = index + 0.25;
      await router.navigate("/?memory=1#nonzero-" + index);
    }
    assert.equal(positions.size, 500);
    history.replaceState({}, "", rootPath + "#nonzero-0");
    window.dispatchEvent(new Event("popstate"));
    assert.deepEqual([x, y], [-1.5, 1.25]);
    history.replaceState({}, "", rootPath + "#old");
    window.dispatchEvent(new Event("popstate"));
    assert.deepEqual([x, y], [-0.5, 0.25]);
    assert.equal(mounted, 1);
  } finally {
    await router.destroy();
    t.mock.restoreAll();
    removeDom();
  }
});
