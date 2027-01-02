import assert from "node:assert/strict";
import test from "node:test";
import { createPluginManager } from "../../../packages/velodom/src/plugins.ts";
import {
  createDevtoolsPlugin,
  createRequestCache,
  withRequestRetry
} from "../../../packages/velodom/src/request-tools.ts";
import { installDom } from "../../test-support/dom.js";

const removeDom = installDom();

test.after(() => {
  removeDom();
});

test("request cache caches GET requests and leaves mutations uncached", async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  const cache = createRequestCache();

  globalThis.fetch = async () => {
    calls += 1;

    return new Response(JSON.stringify({
      calls
    }), {
      headers: {
        "Content-Type": "application/json"
      }
    });
  };

  try {
    assert.deepEqual(await cache.requestJson("https://example.test/posts"), {
      calls: 1
    });
    assert.deepEqual(await cache.requestJson("https://example.test/posts"), {
      calls: 1
    });
    assert.equal(cache.size, 1);

    assert.deepEqual(await cache.requestJson("https://example.test/posts", {
      method: "POST",
      body: {
        title: "New"
      }
    }), {
      calls: 2
    });
    assert.deepEqual(await cache.requestJson("https://example.test/posts", {
      method: "POST",
      body: {
        title: "New"
      }
    }), {
      calls: 3
    });

    cache.clear();
    assert.equal(cache.size, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("request retry wrapper retries explicit handler failures", async () => {
  let attempts = 0;
  const handler = withRequestRetry(async () => {
    attempts += 1;

    if (attempts < 3) {
      throw new Error("Temporary failure");
    }

    return {
      ok: true
    };
  }, {
    retries: 2
  });

  assert.deepEqual(await handler({}, {
    signal: new AbortController().signal
  }), {
    ok: true
  });
  assert.equal(attempts, 3);
});

test("clearing the request cache fences an older pending read", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const cache = createRequestCache();
  let finish;
  globalThis.fetch = () => new Promise(resolve => { finish = resolve; });
  const pending = cache.requestJson("/catalog");

  cache.clear();
  finish(jsonResponse({ revision: 1 }));
  assert.deepEqual(await pending, { revision: 1 });
  assert.equal(cache.size, 0, "a stale completion must not repopulate an invalidated cache");
});

test("identical pending GETs coalesce with independently abortable consumers", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let calls = 0;
  let finish;
  let transportSignal;
  globalThis.fetch = (_url, options) => {
    calls++;
    transportSignal = options.signal;
    return new Promise(resolve => { finish = resolve; });
  };
  const cache = createRequestCache();
  const controller = new AbortController();
  const first = cache.requestJson("/catalog", { signal: controller.signal, credentials: "omit" });
  const rejected = assert.rejects(first, { name: "AbortError" });
  const second = cache.requestJson("/catalog", { credentials: "omit" });

  controller.abort();
  assert.equal(calls, 1);
  assert.equal(transportSignal.aborted, false, "one consumer cannot abort another's read");
  finish(jsonResponse({ revision: 2 }));
  await rejected;
  assert.deepEqual(await second, { revision: 2 });
  assert.equal(cache.size, 1);
});

test("scope changes fence private pending responses, including switch-back", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let scope = "north:user-a:session-1";
  const completions = [];
  globalThis.fetch = () => new Promise(resolve => { completions.push(resolve); });
  const cache = createRequestCache({ scope: () => scope });
  const first = cache.requestJson("/account");
  scope = "south:user-b:session-2";
  const second = cache.requestJson("/account");
  scope = "north:user-a:session-1";
  const third = cache.requestJson("/account");

  completions[0](jsonResponse({ user: "old-a" }));
  await first;
  assert.equal(cache.size, 0);
  completions[1](jsonResponse({ user: "b" }));
  await second;
  assert.equal(cache.size, 0);
  completions[2](jsonResponse({ user: "new-a" }));
  assert.deepEqual(await third, { user: "new-a" });
  assert.deepEqual(await cache.requestJson("/account"), { user: "new-a" });
});

test("cache identity includes request headers and credentials", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let calls = 0;
  globalThis.fetch = async () => jsonResponse({ calls: ++calls });
  const cache = createRequestCache({ scope: "tenant:user:session" });
  const url = "/account";

  assert.deepEqual(await cache.requestJson(url, { headers: { Authorization: "A" } }), { calls: 1 });
  assert.deepEqual(await cache.requestJson(url, { headers: { authorization: "B" } }), { calls: 2 });
  assert.deepEqual(await cache.requestJson(url, { headers: { authorization: "A" } }), { calls: 1 });
  assert.deepEqual(await cache.requestJson(url, { headers: { Authorization: "A" }, credentials: "omit" }), { calls: 3 });
  cache.clear("GET /account");
  assert.equal(cache.size, 0, "the legacy default base key clears every header variant");
});

test("explicit fetch cache policy bypasses retained and pending application data", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const requests = [];
  globalThis.fetch = async (_url, options) => {
    requests.push(options);
    return jsonResponse({ calls: requests.length });
  };
  const cache = createRequestCache();
  const url = "/catalog";
  await cache.requestJson(url);
  assert.equal(cache.size, 1);
  for (const mode of ["no-store", "no-cache", "reload", "force-cache", "only-if-cached"]) {
    const count = requests.length;
    assert.deepEqual(await cache.requestJson(url, { cache: mode }), { calls: count + 1 });
    assert.deepEqual(await cache.requestJson(url, { cache: mode }), { calls: count + 2 });
    assert.equal(requests.at(-1).cache, mode);
    assert.equal(cache.size, 0);
  }
  for (const headers of [{ "Cache-Control": "no-store" }, { Pragma: "no-cache" }]) {
    const count = requests.length;
    assert.deepEqual(await cache.requestJson(url, { headers }), { calls: count + 1 });
    assert.deepEqual(await cache.requestJson(url, { headers }), { calls: count + 2 });
    assert.equal(cache.size, 0);
  }
  await cache.requestJson(url);
  assert.equal(cache.size, 1);
  const count = requests.length;
  assert.deepEqual(await cache.requestJson(url, { redirect: "error" }), { calls: count + 1 });
  assert.equal(requests.at(-1).redirect, "error");
});

test("unscoped credential-bearing GETs do not coalesce or retain responses", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const completions = [];
  globalThis.fetch = () => new Promise(resolve => { completions.push(resolve); });
  const cache = createRequestCache();
  for (const options of [{ headers: { Authorization: "example" } }, { credentials: "include" }]) {
    const start = completions.length;
    const first = cache.requestJson("/account", options);
    const second = cache.requestJson("/account", options);
    assert.equal(completions.length, start + 2);
    completions[start](jsonResponse({ id: 1 }));
    completions[start + 1](jsonResponse({ id: 2 }));
    assert.deepEqual(await first, { id: 1 });
    assert.deepEqual(await second, { id: 2 });
    assert.equal(cache.size, 0);
  }
});

test("server cache directives block retention and preserve explicitly scoped private reads", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let calls = 0;
  let responseHeaders = {};
  globalThis.fetch = async () => new Response(JSON.stringify({ calls: ++calls }), {
    headers: { "Content-Type": "application/json", ...responseHeaders }
  });
  const publicCache = createRequestCache();
  const scopedCache = createRequestCache({ scope: "tenant:user:session" });
  for (const directive of ["no-store", "NO-CACHE", 'private="Set-Cookie", no-store', "max-age=0"]) {
    responseHeaders = { "Cache-Control": directive };
    for (const cache of [publicCache, scopedCache]) {
      const count = calls;
      assert.deepEqual(await cache.requestJson("/profile"), { calls: count + 1 });
      assert.deepEqual(await cache.requestJson("/profile"), { calls: count + 2 });
      assert.equal(cache.size, 0);
    }
  }
  responseHeaders = { "Cache-Control": "private" };
  const count = calls;
  assert.deepEqual(await publicCache.requestJson("/profile"), { calls: count + 1 });
  assert.deepEqual(await publicCache.requestJson("/profile"), { calls: count + 2 });
  assert.equal(publicCache.size, 0);
  assert.deepEqual(await scopedCache.requestJson("/profile"), { calls: count + 3 });
  assert.deepEqual(await scopedCache.requestJson("/profile"), { calls: count + 3 });
  assert.equal(scopedCache.size, 1);
  for (const vary of ["*", "Cookie", "Authorization"]) {
    responseHeaders = { Vary: vary };
    const start = calls;
    assert.deepEqual(await publicCache.requestJson("/vary"), { calls: start + 1 });
    assert.deepEqual(await publicCache.requestJson("/vary"), { calls: start + 2 });
    assert.equal(publicCache.size, 0);
  }
});

test("HTTP max-age and Age cap the application-owned retention period", async t => {
  const originalFetch = globalThis.fetch;
  const originalNow = Date.now;
  t.after(() => { globalThis.fetch = originalFetch; Date.now = originalNow; });
  let now = 1_000;
  let calls = 0;
  Date.now = () => now;
  globalThis.fetch = async () => new Response(JSON.stringify({ calls: ++calls }), {
    headers: { "Cache-Control": "public, max-age=3", Age: "2" }
  });
  const cache = createRequestCache({ ttlMs: 0 });
  assert.deepEqual(await cache.requestJson("/public"), { calls: 1 });
  now += 999;
  assert.deepEqual(await cache.requestJson("/public"), { calls: 1 });
  now += 1;
  assert.equal(cache.size, 0);
  assert.deepEqual(await cache.requestJson("/public"), { calls: 2 });
});

test("server no-store invalidates retained variants and fences pending variants", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const completions = [];
  globalThis.fetch = () => new Promise(resolve => { completions.push(resolve); });
  const cache = createRequestCache();
  const existing = cache.requestJson("/profile");
  completions[0](jsonResponse({ old: true }));
  await existing;
  assert.equal(cache.size, 1);
  const pending = cache.requestJson("/profile", { headers: { "Accept-Language": "en" } });
  const fresh = cache.requestJson("/profile", { headers: { "Accept-Language": "ar" } });
  completions[2](new Response('{"fresh":true}', { headers: { "Cache-Control": "no-store" } }));
  assert.deepEqual(await fresh, { fresh: true });
  assert.equal(cache.size, 0);
  completions[1](jsonResponse({ late: true }));
  assert.deepEqual(await pending, { late: true });
  assert.equal(cache.size, 0);
});

test("a fresh no-store request fences older pending cache writes", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const completions = [];
  globalThis.fetch = () => new Promise(resolve => { completions.push(resolve); });
  const cache = createRequestCache();
  const older = cache.requestJson("/catalog");
  const fresh = cache.requestJson("/catalog", { cache: "no-store" });
  assert.equal(completions.length, 2);
  completions[1](jsonResponse({ revision: 2 }));
  assert.deepEqual(await fresh, { revision: 2 });
  completions[0](jsonResponse({ revision: 1 }));
  assert.deepEqual(await older, { revision: 1 });
  assert.equal(cache.size, 0);
});

test("a custom key cannot disguise an invalid request URL as a cache hit", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let calls = 0;
  globalThis.fetch = async () => jsonResponse({ calls: ++calls });
  const cache = createRequestCache({ key: () => "catalog" });
  await cache.requestJson("/catalog");
  await assert.rejects(cache.requestJson("javascript:void(0)"), TypeError);
  assert.equal(calls, 1);
});

test("request cache bounds memory using LRU and rejects aborted cache hits", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let calls = 0;
  globalThis.fetch = async () => jsonResponse({ calls: ++calls });
  const cache = createRequestCache({ maxEntries: 2 });
  await cache.requestJson("/one");
  await cache.requestJson("/two");
  await cache.requestJson("/one");
  await cache.requestJson("/three");
  assert.equal(cache.size, 2);
  assert.deepEqual(await cache.requestJson("/one"), { calls: 1 });
  assert.deepEqual(await cache.requestJson("/two"), { calls: 4 });
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(cache.requestJson("/two", { signal: controller.signal }), { name: "AbortError" });
  assert.equal(calls, 4);
});

function jsonResponse(value) {
  return new Response(JSON.stringify(value), {
    headers: { "Content-Type": "application/json", "Cache-Control": "public" }
  });
}

test("the last cancellation aborts transport and fences ignored-abort completion", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let transportSignal;
  let finish;
  globalThis.fetch = (_url, options) => {
    transportSignal = options.signal;
    return new Promise(resolve => { finish = resolve; });
  };
  const cache = createRequestCache();
  const controller = new AbortController();
  const pending = cache.requestJson("/catalog", { signal: controller.signal });
  const rejected = assert.rejects(pending, { name: "AbortError" });
  controller.abort();
  assert.equal(transportSignal.aborted, true);
  finish(jsonResponse({ ignoredAbort: true }));
  await rejected;
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(cache.size, 0);
});

test("failed reads are evicted and failed writes preserve cached reads until explicit clear", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let calls = 0;
  globalThis.fetch = async (_url, options) => {
    calls++;
    return options.method === "POST" || calls === 1
      ? new Response('{"message":"failed"}', { status: 500 })
      : jsonResponse({ revision: calls });
  };
  const cache = createRequestCache();
  await assert.rejects(cache.requestJson("/catalog"));
  assert.equal(cache.size, 0);
  assert.deepEqual(await cache.requestJson("/catalog"), { revision: 2 });
  await assert.rejects(cache.requestJson("/catalog", { method: "POST", body: {} }));
  assert.deepEqual(await cache.requestJson("/catalog"), { revision: 2 });
  assert.equal(calls, 3);
  cache.clear("GET /catalog");
  assert.deepEqual(await cache.requestJson("/catalog"), { revision: 4 });
});

test("custom-key invalidation fences old work without deleting a newer read", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const completions = [];
  globalThis.fetch = () => new Promise(resolve => { completions.push(resolve); });
  const cache = createRequestCache({ key: () => "catalog" });
  const first = cache.requestJson("/catalog");
  cache.clear("catalog");
  const second = cache.requestJson("/catalog");
  completions[0](jsonResponse({ revision: 1 }));
  await first;
  assert.equal(cache.size, 0);
  completions[1](jsonResponse({ revision: 2 }));
  await second;
  assert.deepEqual(await cache.requestJson("/catalog"), { revision: 2 });
});

test("TTL pruning, disabled cache and option validation retain the legacy zero-TTL contract", async t => {
  const originalFetch = globalThis.fetch;
  const originalNow = Date.now;
  t.after(() => { globalThis.fetch = originalFetch; Date.now = originalNow; });
  let now = 1_000;
  let calls = 0;
  Date.now = () => now;
  globalThis.fetch = async () => jsonResponse({ calls: ++calls });
  const cache = createRequestCache({ ttlMs: 10 });
  await cache.requestJson("/catalog");
  now += 10;
  assert.equal(cache.size, 0);
  await cache.requestJson("/catalog");
  const retained = createRequestCache({ ttlMs: 0 });
  await retained.requestJson("/forever");
  now += 1_000_000;
  assert.deepEqual(await retained.requestJson("/forever"), { calls: 3 });
  const disabled = createRequestCache({ maxEntries: 0 });
  await disabled.requestJson("/disabled");
  await disabled.requestJson("/disabled");
  assert.equal(disabled.size, 0);
  assert.equal(calls, 5);
  assert.throws(() => createRequestCache({ maxEntries: -1 }), /maxEntries/);
  assert.throws(() => createRequestCache({ maxEntries: 1.5 }), /maxEntries/);
  assert.throws(() => createRequestCache({ ttlMs: Infinity }), /TTL/);
});

test("bounded in-flight tracking bypasses saturated entries instead of dropping reads", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const completions = [];
  globalThis.fetch = () => new Promise(resolve => { completions.push(resolve); });
  const cache = createRequestCache({ maxEntries: 1 });
  const first = cache.requestJson("/one");
  const second = cache.requestJson("/two");
  completions[1](jsonResponse({ id: 2 }));
  assert.deepEqual(await second, { id: 2 });
  assert.equal(cache.size, 0);
  completions[0](jsonResponse({ id: 1 }));
  await first;
  assert.equal(cache.size, 1);
});

test("request retry wrapper stops when shouldRetry rejects the error", async () => {
  let attempts = 0;
  const handler = withRequestRetry(async () => {
    attempts += 1;
    throw new Error("Permanent failure");
  }, {
    retries: 5,
    shouldRetry() {
      return false;
    }
  });

  await assert.rejects(
    () => handler({}, {
      signal: new AbortController().signal
    }),
    /Permanent failure/
  );
  assert.equal(attempts, 1);
});

test("retry does not call a handler for an already cancelled request", async () => {
  let calls = 0;
  const controller = new AbortController();
  controller.abort();
  const handler = withRequestRetry(() => { calls++; return "unexpected"; });

  await assert.rejects(handler({}, { signal: controller.signal }), { name: "AbortError" });
  assert.equal(calls, 0);
});

test("retry never repeats an AbortError, even without a cancelled context signal", async () => {
  let calls = 0;
  let policyCalls = 0;
  const abort = new Error("transport cancelled");
  abort.name = "AbortError";
  const handler = withRequestRetry(() => {
    calls++;
    throw abort;
  }, { retries: 3, shouldRetry: () => { policyCalls++; return true; } });

  await assert.rejects(handler({}, {}), error => error === abort);
  assert.equal(calls, 1);
  assert.equal(policyCalls, 0);
});

test("cancelling during a retry wait stops the next handler attempt", async () => {
  let calls = 0;
  const controller = new AbortController();
  const handler = withRequestRetry(() => {
    calls++;
    if (calls === 1) throw new Error("temporary");
    return "unexpected retry";
  }, {
    retries: 2,
    delayMs: 25,
    shouldRetry: () => {
      queueMicrotask(() => controller.abort());
      return true;
    }
  });

  await assert.rejects(handler({}, { signal: controller.signal }), { name: "AbortError" });
  assert.equal(calls, 1);
});

test("retry wait removes its abort listener on successful completion", async () => {
  const controller = new AbortController();
  const signal = controller.signal;
  const add = signal.addEventListener.bind(signal);
  const remove = signal.removeEventListener.bind(signal);
  let listeners = 0;
  let subscriptions = 0;
  signal.addEventListener = (name, ...args) => { if (name === "abort") { listeners++; subscriptions++; } add(name, ...args); };
  signal.removeEventListener = (name, ...args) => { if (name === "abort") listeners--; remove(name, ...args); };
  let calls = 0;
  const handler = withRequestRetry(() => {
    calls++;
    if (calls === 1) throw new Error("temporary");
    return "recovered";
  }, { delayMs: 1 });

  assert.equal(await handler({}, { signal }), "recovered");
  assert.equal(subscriptions, 1);
  assert.equal(listeners, 0);
});

test("retry discards an ignored-abort completion without starting another attempt", async () => {
  let finish;
  let calls = 0;
  const controller = new AbortController();
  const handler = withRequestRetry(() => {
    calls++;
    return new Promise(resolve => { finish = resolve; });
  }, { retries: 3 });
  const pending = handler({}, { signal: controller.signal });
  controller.abort();
  finish("late result");
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(calls, 1);
});

test("devtools bridge installs only through its plugin", async () => {
  const app = {
    shared: {
      ui: {}
    }
  };
  const navigate = async () => {};
  const manager = createPluginManager([
    createDevtoolsPlugin({
      globalName: "__VD_TEST_DEVTOOLS__"
    })
  ], () => ({
    app,
    navigate
  }));

  assert.equal(window.__VD_TEST_DEVTOOLS__, undefined);

  await manager.setup();

  const snapshot = window.__VD_TEST_DEVTOOLS__.inspect();

  assert.deepEqual(snapshot.sharedStateNames, ["ui"]);
  assert.equal(snapshot.protocolVersion, 1);
  assert.equal(snapshot.scopes[0].kind, "shared");
  assert.equal(snapshot.scopes[0].name, "ui");
  assert.equal(window.__VD_TEST_DEVTOOLS__.protocolVersion, 1);
  assert.equal(window.__VD_TEST_DEVTOOLS__.app, app);

  await manager.destroy();

  assert.equal(window.__VD_TEST_DEVTOOLS__, undefined);
});

test("unscoped same-origin cookie-capable requests require a public response and never coalesce cold reads", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const completions = [];
  globalThis.fetch = () => new Promise(resolve => { completions.push(resolve); });
  const cache = createRequestCache();
  const url = new URL("/profile", window.location.href).href;
  const first = cache.requestJson(url);
  const second = cache.requestJson(url);
  assert.equal(completions.length, 2);
  completions[0](Response.json({ user: "alice" }));
  completions[1](Response.json({ user: "bob" }));
  assert.deepEqual(await first, { user: "alice" });
  assert.deepEqual(await second, { user: "bob" });
  assert.equal(cache.size, 0);
  const third = cache.requestJson(url, { credentials: "same-origin" });
  completions[2](Response.json({ user: "current" }));
  assert.deepEqual(await third, { user: "current" });
  assert.equal(cache.size, 0);
  const publicRead = cache.requestJson(url);
  completions[3](jsonResponse({ public: true }));
  assert.deepEqual(await publicRead, { public: true });
  assert.deepEqual(await cache.requestJson(url), { public: true });
  assert.equal(completions.length, 4);
});

test("anonymous or explicitly scoped reads retain unmarked responses", async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let calls = 0;
  globalThis.fetch = async () => Response.json({ calls: ++calls });
  const cache = createRequestCache();
  for (const url of ["/profile", "https://other.example/profile"]) {
    const first = await cache.requestJson(url, { credentials: "omit" });
    assert.deepEqual(await cache.requestJson(url, { credentials: "omit" }), first);
  }
  const scoped = createRequestCache({ scope: "user.session" });
  const first = await scoped.requestJson("/profile");
  assert.deepEqual(await scoped.requestJson("/profile"), first);
  assert.equal(calls, 3);
});

test("warm cache hits avoid repeated full expiry scans and still respect freshness", async t => {
  const originalFetch = globalThis.fetch;
  const originalNow = Date.now;
  t.after(() => { globalThis.fetch = originalFetch; Date.now = originalNow; });
  let now = 0;
  let calls = 0;
  let clockReads = 0;
  Date.now = () => { clockReads++; return now; };
  globalThis.fetch = async () => jsonResponse({ calls: ++calls });
  const cache = createRequestCache({ ttlMs: 100, maxEntries: 100 });
  for (let i = 0; i < 100; i++) await cache.requestJson(`/probe/${i}`, { credentials: "omit" });
  clockReads = 0;
  for (let i = 0; i < 1000; i++) assert.deepEqual(await cache.requestJson("/probe/0", { credentials: "omit" }), { calls: 1 });
  assert.equal(calls, 100);
  assert.ok(clockReads <= 1000, `warm hits read the clock ${clockReads} times`);
  now = 100;
  assert.equal(cache.size, 0);
  assert.deepEqual(await cache.requestJson("/probe/0", { credentials: "omit" }), { calls: 101 });
});
