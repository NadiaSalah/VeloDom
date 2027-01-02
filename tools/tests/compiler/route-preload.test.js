import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile, symlink } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
  collectRoutePreloadFiles,
  injectRoutePreloadLinks,
  writeRoutePreloadDocuments
} from "../../../packages/velodom/src/vite-plugin/route-preload.ts";
import { velodom } from "../../../packages/velodom/src/vite-plugin/index.ts";

const chunk = (file, modules, imports = [], isEntry = false, dynamicImports = []) => ({
  fileName: `assets/${file}.js`, bytes: 100, isEntry,
  isDynamicEntry: !isEntry,
  imports: imports.map(name => `assets/${name}.js`),
  dynamicImports: dynamicImports.map(name => `assets/${name}.js`),
  modules: modules.map(id => ({ id, originalBytes: 100, renderedBytes: 100 }))
});
const graph = {
  chunks: [
    chunk("entry", ["src/main.js", "src/pages/home/config.js", "src/pages/about.vd"], ["core"], true, ["home", "about"]),
    chunk("core", ["src/core.js"]),
    chunk("home", ["src/pages/home/index.html"], [], false, ["about"]),
    chunk("home-script", ["src/pages/home/script.js"], ["shared"]),
    chunk("home-css", ["src/pages/home/style.css"]),
    chunk("about", ["src/pages/about.vd"]),
    chunk("detail", ["src/pages/posts/[id]/index.html"]),
    chunk("layout", ["src/layouts/default.vd"]),
    chunk("shared", ["src/helpers.js"]),
    chunk("mixed", ["src/pages/home/data.js", "src/pages/other/index.html"]),
    chunk("mixed-transitive", ["src/pages/home/page.js"], ["mixed"]),
    chunk("text", ["node_modules/velodom/lib/directives/features/text.js"], ["core"]),
    chunk("events", ["node_modules/velodom/lib/directives/features/events.js"]),
    chunk("loops", ["node_modules/velodom/lib/directives/features/loops.js"]),
    chunk("mixed-feature", ["node_modules/velodom/lib/directives/features/text.js", "node_modules/velodom/lib/directives/features/requests.js"])
  ],
  generator: "velodom/vite-plugin", version: 1
};
const manifests = new Map([
  ["src/pages/home/index.html", ["text"]],
  ["src/pages/about.vd", ["loops"]],
  ["src/layouts/default.vd", ["events"]]
]);
const home = { page: "home", layout: "default" };
const expected = ["events", "home", "home-css", "home-script", "layout", "shared", "text"].map(name => `assets/${name}.js`).sort();
const html = '<html><head><link rel="modulepreload" crossorigin href="/shop/assets/core.js"></head><body></body></html>';

test("collects own resources, selected features and static deps, but no speculative route", () => {
  assert.deepEqual(collectRoutePreloadFiles(graph, home, manifests), expected);
  assert.deepEqual(collectRoutePreloadFiles(graph, { page: "about", layout: false }, manifests), ["assets/about.js", "assets/loops.js"]);
  assert.deepEqual(collectRoutePreloadFiles(graph, { page: "posts/[id]" }), ["assets/detail.js"]);
  assert.deepEqual(collectRoutePreloadFiles(graph, { page: "missing" }), []);
  assert(!collectRoutePreloadFiles(graph, home).includes("assets/text.js"));
  const multipleEntries = { ...graph, chunks: [...graph.chunks, chunk("another", [], [], true)] };
  assert.deepEqual(collectRoutePreloadFiles(multipleEntries, home, manifests), []);
});

test("folder template wins and manual mixed chunks are rejected", () => {
  const both = { ...graph, chunks: [...graph.chunks, chunk("duplicate", ["src/pages/home.vd"])] };
  assert.deepEqual(collectRoutePreloadFiles(both, home, manifests), expected);
  assert.throws(() => collectRoutePreloadFiles(graph, { page: "../home" }), /safe logical/);
});

test("subpath links are stable, deduplicated and local only", () => {
  const result = injectRoutePreloadLinks(html, ["assets/core.js", ...expected, ...expected, "../escape.js", "https://external.com/evil.js"], "/shop/");
  assert.equal((result.match(/rel="modulepreload"/g) || []).length, expected.length + 1);
  for (const file of expected) assert(result.includes(`href="/shop/${file}"`));
  assert.equal(injectRoutePreloadLinks(result, expected, "/shop/"), result);
  assert.equal(injectRoutePreloadLinks(html, expected, "./"), html);
  assert.equal(injectRoutePreloadLinks(html, expected, "https://example.com/"), html);
  assert.equal(injectRoutePreloadLinks(html, expected, "//example.com/"), html);
  assert(!result.includes("escape.js"));
  for (const baseTag of ['<base href="https://external.example/">', '<BASE HREF="//external.example/">', '<base href="/shop/">']) {
    const baseDoc = html.replace("<head>", "<head>" + baseTag);
    assert.equal(injectRoutePreloadLinks(baseDoc, expected, "/shop/"), baseDoc);
  }
});

test("only modifies existing matched route documents and rejects traversal/symlink", async () => {
  const root = await mkdtemp(join(tmpdir(), "vd-route-preload-"));
  const outDir = join(root, "dist");
  const about = join(outDir, "about");
  const outside = join(root, "outside");
  try {
    await mkdir(about, { recursive: true });
    await mkdir(outside);
    await writeFile(join(outDir, "index.html"), html);
    await writeFile(join(about, "index.html"), html);
    await writeFile(join(outside, "index.html"), html);
    const options = {
      outDir, base: "/shop/", metadata: graph, manifests,
      routes: { "/": home, "/about": { page: "about" }, "/missing": home }
    };
    assert.deepEqual(await writeRoutePreloadDocuments(options), ["/missing"]);
    const homeDoc = await readFile(join(outDir, "index.html"), "utf8");
    const aboutDoc = await readFile(join(about, "index.html"), "utf8");
    assert.match(homeDoc, /assets\/home\.js/);
    assert.doesNotMatch(homeDoc, /assets\/about\.js/);
    assert.match(aboutDoc, /assets\/about\.js/);
    assert.doesNotMatch(aboutDoc, /assets\/home\.js/);
    const externalBaseDoc = html.replace("<head>", '<head><base href="https://external.example/">');
    await writeFile(join(about, "index.html"), externalBaseDoc);
    assert.deepEqual(await writeRoutePreloadDocuments({ ...options, routes: { "/about": { page: "about" } } }), ["/about"]);
    assert.equal(await readFile(join(about, "index.html"), "utf8"), externalBaseDoc);
    await assert.rejects(writeRoutePreloadDocuments({ ...options, routes: { "/../outside": home } }), /concrete local paths/);
    await symlink(outside, join(outDir, "escape"), "dir");
    await assert.rejects(writeRoutePreloadDocuments({ ...options, routes: { "/escape": home } }), /symlink escaped/);
    assert.equal(await readFile(join(outside, "index.html"), "utf8"), html);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("default and false option leave existing production documents unchanged", async () => {
  const root = await mkdtemp(join(tmpdir(), "vd-route-preload-default-"));
  try {
    for (const setting of [undefined, false]) {
      await writeFile(join(root, "index.html"), html);
      const plugin = velodom({ seo: false, routePreload: setting });
      plugin.configResolved({ root, command: "build", mode: "production",
        base: "/", build: { outDir: root, ssr: false, lib: false } });
      await plugin.writeBundle.call({});
      assert.equal(await readFile(join(root, "index.html"), "utf8"), html);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
