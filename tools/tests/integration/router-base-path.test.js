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
