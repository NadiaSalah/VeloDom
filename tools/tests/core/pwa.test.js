/**
 * ----------------------------------------
 * Tests: Optional PWA Build Integration
 * ----------------------------------------
 *
 * Verifies manifest diagnostics, bounded cache strategies, generated worker
 * behavior, and the absence of registration assets until explicitly enabled.
 * ----------------------------------------
 */

import assert from "node:assert/strict";
import test from "node:test";
import { Script } from "node:vm";
import {
  createPwaRegistrationScript,
  createPwaServiceWorker,
  definePwaCacheStrategies,
  definePwaManifest,
  inspectPwaManifest,
  velodomPwa
} from "../../../packages/velodom/src/pwa.ts";

const manifest = {
  name: "VeloDom Notes",
  short_name: "VD Notes",
  start_url: "/",
  scope: "/",
  display: "standalone",
  theme_color: "#5445ee",
  icons: [
    { src: "/icons/app-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icons/app-512.png", sizes: "512x512", type: "image/png" }
  ]
};

test("PWA manifest helpers expose stable installability diagnostics", () => {
  assert.equal(definePwaManifest(manifest), manifest);
  assert.deepEqual(inspectPwaManifest(manifest), []);

  const diagnostics = inspectPwaManifest({
    start_url: "https://example.com",
    display: "browser",
    icons: []
  });

  assert.ok(diagnostics.some(item => item.code === "VD_PWA_NAME" && item.severity === "error"));
  assert.ok(diagnostics.some(item => item.code === "VD_PWA_START_URL"));
  assert.ok(diagnostics.some(item => item.code === "VD_PWA_ICONS"));
  assert.ok(diagnostics.some(item => item.path === "display" && item.severity === "warning"));
});

test("PWA service worker generation accepts only bounded declarative routes", () => {
  const strategies = definePwaCacheStrategies([
    {
      cacheName: "articles",
      match: "path-prefix",
      pathPrefix: "/articles/",
      strategy: "network-first"
    }
  ]);
  const worker = createPwaServiceWorker({
    offlineFallback: "/offline.html",
    precache: ["/assets/logo.svg"],
    strategies,
    version: "docs-v2"
  });

  assert.match(worker, /\/offline\.html/);
  assert.match(worker, /\/articles\//);
  assert.match(worker, /stale-while-revalidate|network-first/);
  assert.doesNotMatch(worker, /eval\(|new Function/);
  assert.doesNotThrow(() => new Script(worker));
  assert.throws(() => definePwaCacheStrategies([{
    cacheName: "bad",
    match: "path-prefix",
    strategy: "cache-first"
  }]), /pathPrefix/);

  const registration = createPwaRegistrationScript({
    serviceWorkerUrl: "/velodom-sw.js",
    scope: "/"
  });

  assert.match(registration, /serviceWorker\.register/);
  assert.match(registration, /velodom-sw\.js/);
  assert.doesNotThrow(() => new Script(registration));
  assert.match(createPwaRegistrationScript({
    serviceWorkerUrl: "./velodom-sw.js"
  }), /\.\/velodom-sw\.js/);
});

test("PWA Vite plugin emits runtime assets only with explicit serviceWorker options", () => {
  const manifestOnlyFiles = [];
  const manifestOnly = velodomPwa({ manifest });

  manifestOnly.generateBundle.call({
    emitFile: file => manifestOnlyFiles.push(file),
    error: message => { throw new Error(String(message)); }
  }, {}, {});
  assert.deepEqual(manifestOnlyFiles.map(file => file.fileName), [
    "manifest.webmanifest"
  ]);
  assert.equal(manifestOnly.transformIndexHtml().some(tag => tag.tag === "script"), false);

  const emitted = [];
  const warnings = [];
  const plugin = velodomPwa({
    manifest,
    serviceWorker: {
      offlineHtml: "<!doctype html><title>Offline</title><main>Offline</main>",
      precache: ["/"],
      register: true
    }
  });

  plugin.configResolved({ base: "/" });
  plugin.buildStart.call({
    error: message => { throw new Error(String(message)); },
    warn: message => warnings.push(String(message))
  });
  plugin.generateBundle.call({
    emitFile: file => emitted.push(file),
    error: message => { throw new Error(String(message)); }
  }, {}, {});

  assert.deepEqual(emitted.map(file => file.fileName).sort(), [
    "manifest.webmanifest",
    "offline.html",
    "velodom-pwa-register.js",
    "velodom-sw.js"
  ]);
  assert.equal(warnings.length, 0);
  assert.ok(plugin.transformIndexHtml().some(tag => (
    tag.tag === "script" && tag.attrs.src === "/velodom-pwa-register.js"
  )));

  const relativeBasePlugin = velodomPwa({
    manifest,
    serviceWorker: { register: true }
  });
  const relativeFiles = [];
  relativeBasePlugin.configResolved({ base: "./" });
  relativeBasePlugin.generateBundle.call({
    emitFile: file => relativeFiles.push(file),
    error: message => { throw new Error(String(message)); }
  }, {}, {});
  const relativeRegistration = relativeFiles.find(file => (
    file.fileName === "velodom-pwa-register.js"
  ));

  assert.match(String(relativeRegistration?.source), /\.\/velodom-sw\.js/);
  assert.match(String(relativeRegistration?.source), /scope: "\/"/);
});

// Execute the emitted worker itself. Keep a small CacheStorage double which,
// like the browser Cache API, does not enforce HTTP cache-control directives.
function workerHarness(options = {}) {
  const handlers = new Map();
  const stores = new Map();
  const origin = "https://app.test";
  const key = request => typeof request === "string" ? new URL(request, origin).href : request.url;
  const requests = [];
  let transport = async () => new Response("public", { headers: { "Cache-Control": "public, max-age=60" } });
  const open = async name => {
    if (!stores.has(name)) stores.set(name, new Map());
    return {
      match: async request => stores.get(name)?.get(key(request))?.clone(),
      put: async (request, response) => stores.get(name).set(key(request), response.clone()),
      delete: async request => stores.get(name).delete(key(request))
    };
  };
  new Script(createPwaServiceWorker(options)).runInNewContext({
    self: {
      location: { origin },
      addEventListener: (name, handler) => handlers.set(name, handler),
      skipWaiting: async () => undefined,
      clients: { claim: async () => undefined }
    },
    Request, Response, URL,
    caches: {
      open,
      keys: async () => [...stores.keys()],
      delete: async name => stores.delete(name)
    },
    fetch: async request => {
      requests.push(request);
      return transport(request);
    }
  });
  return {
    stores, requests, open,
    respond: handler => { transport = handler; },
    lifecycle: async name => {
      const work = [];
      handlers.get(name)({ waitUntil: promise => work.push(promise) });
      await Promise.all(work);
    },
    fetch: async request => {
      const work = [];
      let result;
      handlers.get("fetch")({
        request, respondWith: promise => { result = promise; },
        waitUntil: promise => work.push(promise)
      });
      const response = await result;
      await Promise.all(work);
      return response;
    }
  };
}

function cacheOptions(strategy = "cache-first") {
  return {
    cachePrefix: "vd-test",
    strategies: [{ cacheName: "reads", match: "same-origin", strategy }]
  };
}

test("generated PWA worker never serves or stores authorization and no-store requests", async () => {
  const worker = workerHarness(cacheOptions());
  const url = "https://app.test/api/read";
  const publicRequest = new Request(url, { credentials: "same-origin" });
  assert.equal(await (await worker.fetch(publicRequest)).text(), "public");

  let count = 0;
  worker.respond(async () => new Response("private-" + ++count, {
    headers: { "Cache-Control": "private, no-store" }
  }));
  for (const request of [
    new Request(url, { headers: { Authorization: "Bearer demo" } }),
    new Request(url, { cache: "no-store" }),
    new Request(url, { headers: { "Cache-Control": "no-cache" } })
  ]) {
    assert.match(await (await worker.fetch(request)).text(), /^private-/);
  }
  assert.equal(count, 3);
  assert.equal(await (await worker.fetch(publicRequest)).text(), "public");
  assert.equal([...worker.stores.values()].reduce((n, entries) => n + entries.size, 0), 1);
});

test("generated PWA worker requires public opt-in for cookie-capable responses and honors private directives", async () => {
  const worker = workerHarness(cacheOptions("network-first"));
  const request = new Request("https://app.test/api/read", { credentials: "include" });
  await worker.fetch(request); // server explicitly says public
  assert.equal([...worker.stores.values()][0].size, 1);

  for (const headers of [
    { "Cache-Control": "PUBLIC, private" },
    { "Cache-Control": "public, no-store" },
    { "Cache-Control": "public, no-cache" },
    { "Cache-Control": "public", Vary: "Accept, Cookie" },
    { "Cache-Control": "public", Vary: "Authorization" },
    { "Cache-Control": "public", Vary: "*" },
    { "Cache-Control": "max-age=300" }
  ]) {
    worker.respond(async () => new Response("sensitive", { headers }));
    assert.equal(await (await worker.fetch(request)).text(), "sensitive");
    assert.equal([...worker.stores.values()][0].size, 0);
    worker.respond(async () => new Response("public", { headers: { "Cache-Control": "public" } }));
    await worker.fetch(request);
    assert.equal([...worker.stores.values()][0].size, 1);
  }

  // Anonymous explicitly cache-enabled paths still work without a public header.
  const anonymous = new Request("https://app.test/static/picture.png", { credentials: "omit" });
  worker.respond(async () => new Response("image", { headers: { "Cache-Control": "max-age=300" } }));
  await worker.fetch(anonymous);
  assert.equal([...worker.stores.values()][0].size, 2);
  worker.respond(async () => { throw new Error("offline"); });
  assert.equal(await (await worker.fetch(anonymous)).text(), "image");
  // A cookie-capable request may not reuse the anonymous entry without explicit public.
  assert.equal((await worker.fetch(new Request(anonymous.url))).type, "error");
});

test("generated worker rotates the cache namespace and only precaches anonymous eligible responses", async () => {
  const worker = workerHarness({
    cachePrefix: "vd-test",
    precache: ["/secret", "/logo.png"],
    offlineFallback: "/offline.html"
  });
  const oldCache = await worker.open("vd-test-v1-assets");
  await oldCache.put("/secret", new Response("obsolete secret"));
  const unrelated = await worker.open("unrelated");
  await unrelated.put("/offline.html", new Response("unrelated fallback"));
  worker.respond(async request => new Response(request.url.endsWith("/secret") ? "secret" : "offline asset", {
    headers: { "Cache-Control": request.url.endsWith("/secret") ? "no-store" : "max-age=60" }
  }));
  await worker.lifecycle("install");
  await worker.lifecycle("activate");
  assert.ok(worker.requests.every(request => request.credentials === "omit"));
  assert.equal(worker.stores.has("vd-test-v1-assets"), false);
  assert.equal(worker.stores.has("unrelated"), true);
  const precache = [...worker.stores].find(([name]) => name.endsWith("-precache"))[1];
  assert.equal(precache.has("https://app.test/secret"), false);
  assert.equal(precache.has("https://app.test/logo.png"), true);

  worker.respond(async () => { throw new Error("offline"); });
  const navigation = { url: "https://app.test/page", method: "GET", mode: "navigate" };
  assert.equal(await (await worker.fetch(navigation)).text(), "offline asset");
  precache.delete("https://app.test/offline.html");
  assert.equal((await worker.fetch(navigation)).type, "error");
});

test("stale-while-revalidate evicts a public cached response when the server makes it private", async () => {
  const worker = workerHarness(cacheOptions("stale-while-revalidate"));
  const request = new Request("https://app.test/api/read", { credentials: "same-origin" });
  await worker.fetch(request);
  worker.respond(async () => new Response("now private", { headers: { "Cache-Control": "no-store" } }));
  assert.equal(await (await worker.fetch(request)).text(), "public");
  assert.equal([...worker.stores.values()][0].size, 0);
  assert.equal(await (await worker.fetch(request)).text(), "now private");
  assert.equal([...worker.stores.values()][0].size, 0);
});

test("PWA paths reject hidden whitespace which can change URL origin", () => {
  for (const path of ["/\t/other.test/data", "/\n/other.test/data", "/\r/other.test/data"]) {
    assert.throws(() => createPwaServiceWorker({ precache: [path] }), /app-relative path/);
    assert.throws(() => createPwaRegistrationScript({ serviceWorkerUrl: path }), /same-origin path/);
  }
});
