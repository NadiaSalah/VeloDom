import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../../../packages/velodom/src/index.ts";
import { validateResourceAdapter } from "../../../packages/velodom/src/resource-adapter.ts";
import { applyScopedFolderStyles } from "../../../packages/velodom/src/styles.ts";
import { installDom } from "../../test-support/dom.js";

const restore = installDom();
test.after(restore);
test.beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  history.replaceState({}, "", "/");
});

test("validated app reuses bounded folder selections without sharing CSS or loader results", async () => {
  let loads = 0, visited = 0, traversals = 0;
  const styles = {
    "badge/z.css": () => ".label { color: blue; }",
    "badge/a.css": () => `@media (min-width: 0px) { :scope { --load: ${++loads}; } }`,
    "badge/nested/a.css": () => ':global(html[dir="rtl"]) .label { text-align: start; }',
    "badge-other/style.css": () => { throw Error("wrong prefix"); },
    "unrelated/style.css": () => { throw Error("unused style"); }
  };
  const entries = Object.entries;
  Object.entries = value => {
    const result = entries(value);
    if (value && typeof value === "object" && value !== styles && Object.hasOwn(value, "unrelated/style.css")) {
      traversals++;
      visited += result.length;
    }
    return result;
  };
  let app;
  try {
    app = createApp({ adapter: {
      pages: { html: { home: () => '<div data-vd-component="badge"></div>'.repeat(12) + '<div data-vd-component="bare"></div>'.repeat(12),
        other: () => '<main>Other</main>' } },
      components: { html: { badge: () => '<span class="label">Label</span>', bare: () => "<small>Bare</small>" }, styles }
    }});
    await app.mount();
    const hosts = [...document.querySelectorAll('[data-vd-component="badge"]')];
    assert.equal(hosts.length, 12);
    assert.equal(new Set(hosts.map(host => host.getAttribute("data-vd-scope"))).size, 12);
    assert.equal(loads, 12);
    for (const host of hosts) {
      const scope = host.getAttribute("data-vd-scope");
      const css = host.querySelector("style").textContent;
      assert.equal(host.querySelectorAll("style").length, 1);
      assert.ok(css.includes(`[data-vd-scope~="${scope}"]`));
      assert.ok(css.indexOf("--load:") < css.indexOf("text-align: start;"));
      assert.ok(css.indexOf("text-align: start;") < css.indexOf("color: blue;"));
    }
    assert.equal(document.querySelectorAll('[data-vd-component="bare"] style').length, 0);
    await app.navigate("/other");
    assert.equal(document.querySelectorAll("style").length, 0);
    await app.navigate("/");
    assert.equal(loads, 24, "dynamic custom styles still load per instance and visit");
    assert.equal(document.querySelectorAll("style").length, 12);
    assert.equal(traversals, 2, "one selection each for styled and style-less discovered folders");
    assert.equal(visited, 10);
  } finally {
    Object.entries = entries;
    await app?.destroy();
  }
});

test("direct mutable style maps remain fresh and scoped ownership is released per abort", async () => {
  const root = document.getElementById("app");
  const styles = { "badge/a.css": () => ".label { color: red; }" };
  const first = new AbortController();
  const second = new AbortController();
  await applyScopedFolderStyles(root, styles, "badge/", first.signal, true);
  const firstScope = root.getAttribute("data-vd-scope");
  styles["badge/a.css"] = () => ".label { color: green; }";
  styles["badge/b.css"] = () => ":scope { --mode: changed; }";
  await applyScopedFolderStyles(root, styles, "badge/", second.signal, true);
  assert.equal(root.querySelectorAll("style").length, 2);
  assert.match(root.firstElementChild.textContent, /color: green/);
  assert.match(root.firstElementChild.textContent, /--mode: changed/);
  first.abort();
  assert.equal(root.querySelectorAll("style").length, 1);
  assert.doesNotMatch(root.getAttribute("data-vd-scope"), new RegExp(firstScope + "(?:$| )"));
  second.abort();
  assert.equal(root.querySelectorAll("style").length, 0);
  assert.equal(root.hasAttribute("data-vd-scope"), false);
});

test("a new app validates a fresh style map and aborted loads are not retained", async () => {
  let resolves;
  const adapter = {
    pages: { html: { home: () => '<div data-vd-component="badge"></div>', other: () => '<p>Other</p>' } },
    components: { html: { badge: () => '<span class="label">Label</span>' }, styles: {
      "badge/a.css": () => ".label { color: red; }"
    }}
  };
  const app = createApp({ adapter });
  await app.mount();
  assert.match(document.querySelector("style").textContent, /color: red/);
  await app.destroy();
  let started;
  const loading = new Promise(resolve => { started = resolve; });
  adapter.components.styles["badge/a.css"] = () => { started(); return new Promise(resolve => { resolves = resolve; }); };
  adapter.components.styles["badge/b.css"] = () => ":scope { --new: true; }";
  history.replaceState({}, "", "/");
  const next = createApp({ adapter });
  try {
    const pending = next.mount();
    await loading;
    await next.destroy();
    resolves(".label { color: magenta; }");
    await pending.catch(() => {});
    assert.doesNotMatch(document.getElementById("app").innerHTML, /magenta/);
  } finally { resolves?.(""); await next.destroy(); }
  adapter.components.styles["badge/a.css"] = () => ".label { color: green; }";
  history.replaceState({}, "", "/");
  const final = createApp({ adapter });
  try {
    await final.mount();
    assert.match(document.querySelector("style").textContent, /color: green/);
    assert.match(document.querySelector("style").textContent, /--new: true/);
  } finally { await final.destroy(); }
});

test("style cache does not retain arbitrary names outside discovered template folders", async () => {
  const root = document.getElementById("app");
  const resources = validateResourceAdapter({
    pages: { html: { home: () => "Home" } },
    components: { html: { badge: () => "Badge" }, styles: {
      "unused/style.css": () => ":scope { color: blue; }"
    } }
  }).components;
  let traversals = 0;
  const entries = Object.entries;
  Object.entries = value => {
    if (value === resources.styles) traversals++;
    return entries(value);
  };
  try {
    for (const folder of ["unknown/", "unknown/", "badge/", "badge/"]) {
      await applyScopedFolderStyles(root, resources.styles, folder);
    }
    assert.equal(traversals, 3, "only the discovered badge folder can retain its empty result");
    assert.equal(root.querySelectorAll("style").length, 0);
  } finally { Object.entries = entries; }
});
