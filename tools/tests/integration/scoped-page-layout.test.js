import assert from "node:assert/strict";
import test from "node:test";
import { createPageRouter } from "../../../packages/velodom/src/page-router.ts";
import { installDom } from "../../test-support/dom.js";
const removeDom = installDom();
test.after(removeDom);
test.beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  history.replaceState({}, "", "/");
});
function fixture() {
  return {
    pages: {
      html: { home: () => '<main class="page"><h1>Home</h1></main>', other: () => '<h1>Other</h1>' },
      configs: { home: { layout: "frame" }, other: { layout: false } },
      styles: { "home/style.css": () => ".page { color: red; } :scope { --page: red; }" }
    },
    layouts: {
      html: { frame: () => '<header class="frame">Frame</header><vd-page></vd-page>' },
      styles: { "frame/style.css": () => ".frame { color: blue; } :scope { --frame: blue; }" }
    }
  };
}
test("layout and page scoped rules both match the shared mount, no wrapper, and release on navigation", async () => {
  const router = createPageRouter(fixture());
  try {
    await router.init();
    const app = document.getElementById("app");
    const styles = [...app.querySelectorAll("style")];
    assert.equal(styles.length, 2);
    assert.equal(app.querySelector(":scope > header").textContent, "Frame");
    assert.equal(app.querySelector(":scope > main h1").textContent, "Home");
    for (const [target, marker] of [[".frame", "--frame"], [".page", "--page"]]) {
      const css = styles.find(style => style.textContent.includes(marker)).textContent;
      const descendant = css.match(/([^{}]+)\s*\{/)[1].trim();
      assert.ok(document.querySelector(descendant) === app.querySelector(target), target);
      const root = [...css.matchAll(/([^{}]+)\s*\{/g)][1][1].trim();
      assert.ok(document.querySelector(root) === app, marker);
    }
    await router.navigate("/other");
    assert.equal(app.querySelectorAll("style").length, 0);
    assert.equal(app.hasAttribute("data-vd-scope"), false);
  } finally { await router.destroy(); }
});
test("destroy releases page and layout style ownership", async () => {
  const router = createPageRouter(fixture());
  await router.init();
  const app = document.getElementById("app");
  await router.destroy();
  assert.equal(app.querySelectorAll("style").length, 0);
  assert.equal(app.hasAttribute("data-vd-scope"), false);
});

test("late style cancellation cannot remove a newer page's scope", async () => {
  let resolveCss, started;
  const css = new Promise(resolve => { resolveCss = resolve; });
  const startedPromise = new Promise(resolve => { started = resolve; });
  const adapter = fixture();
  adapter.pages.styles["home/style.css"] = () => { started(); return css; };
  adapter.pages.styles["other/style.css"] = () => "h1 { color: green; }";
  const router = createPageRouter(adapter);
  try {
    const pending = router.init();
    await startedPromise;
    const app = document.getElementById("app");
    assert.equal(app.querySelectorAll("style").length, 1);
    await router.navigate("/other");
    const newScope = app.getAttribute("data-vd-scope");
    assert.ok(newScope);
    resolveCss("h1 { color: magenta; }");
    await pending;
    assert.equal(app.getAttribute("data-vd-scope"), newScope);
    assert.equal(app.querySelectorAll("style").length, 1);
    assert.match(app.querySelector("style").textContent, /green/);
    assert.doesNotMatch(app.querySelector("style").textContent, /magenta/);
  } finally { resolveCss(""); await router.destroy(); }
});
