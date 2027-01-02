import assert from "node:assert/strict";
import test from "node:test";
import {
  ApiError,
  requestJson
} from "../../../packages/velodom/src/requests/index.ts";

test("GET requests do not send a JSON content type", async () => {
  const originalFetch = globalThis.fetch;
  let capturedOptions;

  globalThis.fetch = async (url, options) => {
    capturedOptions = options;

    return new Response(JSON.stringify({
      ok: true
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json"
      }
    });
  };

  try {
    const result = await requestJson("https://example.test/data");

    assert.deepEqual(result, {
      ok: true
    });
    assert.equal(capturedOptions.headers["Content-Type"], undefined);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JSON requests forward supported fetch options without replacing JSON defaults", async () => {
  const originalFetch = globalThis.fetch;
  const controller = new AbortController();
  let capturedOptions;

  globalThis.fetch = async (_url, options) => {
    capturedOptions = options;
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  try {
    await requestJson("https://example.test/private", {
      cache: "no-store",
      credentials: "same-origin",
      redirect: "error",
      signal: controller.signal,
      method: "post",
      body: { value: 1 }
    });

    assert.equal(capturedOptions.cache, "no-store");
    assert.equal(capturedOptions.credentials, "same-origin");
    assert.equal(capturedOptions.redirect, "error");
    assert.equal(capturedOptions.signal, controller.signal);
    assert.equal(capturedOptions.method, "POST");
    assert.equal(capturedOptions.body, '{"value":1}');
    assert.equal(capturedOptions.headers.Accept, "application/json");
    assert.equal(capturedOptions.headers["Content-Type"], "application/json");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("204 responses return null", async () => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async () => new Response(null, {
    status: 204
  });

  try {
    assert.equal(
      await requestJson("https://example.test/no-content"),
      null
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("HTTP failures expose status, URL, and response body", async () => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async () => new Response(JSON.stringify({
    message: "Not found"
  }), {
    status: 404,
    headers: {
      "Content-Type": "application/json"
    }
  });

  try {
    await assert.rejects(
      requestJson("https://example.test/missing"),
      error => (
        error instanceof ApiError
        && error.status === 404
        && error.url === "https://example.test/missing"
        && error.body.message === "Not found"
      )
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JSON transport rejects executable, ambiguous and credential-bearing destinations before fetch", async t => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, options });
    return Response.json({ ok: true });
  });
  for (const url of [
    "javascript:void(0)", "data:application/json,{}", "blob:https://example.test/id",
    "//example.test/api", "/\\example.test/api", "/\t/example.test/api",
    "https:example.test/api", "https://user:pass@example.test/api",
    new URL("https://user:pass@example.test/api")
  ]) {
    await assert.rejects(requestJson(url), TypeError);
  }
  assert.equal(calls.length, 0);
  await requestJson("/api/items", { redirect: undefined });
  await requestJson("https://api.example.test/items", { redirect: "follow" });
  assert.equal(calls[0].options.redirect, "error");
  assert.equal(calls[1].options.redirect, "follow");
});

test("relative API URLs cannot silently follow an external document base", async t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "document");
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "document", { configurable: true, value: { baseURI: "https://unexpected.example/" } });
  Object.defineProperty(globalThis, "window", { configurable: true, value: { location: new URL("https://app.example/") } });
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => { calls++; return Response.json({ ok: true }); });
  try {
    await assert.rejects(requestJson("/api/items"), /application origin/);
    assert.equal(calls, 0);
    await requestJson("https://api.example.test/items");
    assert.equal(calls, 1);
  } finally {
    if (previous) Object.defineProperty(globalThis, "document", previous);
    else delete globalThis.document;
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow);
    else delete globalThis.window;
  }
});

test("native Request preserves method, body, headers and transport policy", async t => {
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const actual = new Request(url, options);
    requests.push(actual);
    return Response.json({ body: actual.body ? await actual.text() : null });
  });
  const endpoint = "https://example.test/api";
  const post = new Request(endpoint, { method: "POST", body: '{"ok":true}',
    headers: { Authorization: "Bearer fixture", "Content-Type": "application/json" }, credentials: "omit" });
  assert.deepEqual(await requestJson(post), { body: '{"ok":true}' });
  assert.equal(requests[0].method, "POST");
  assert.equal(requests[0].headers.get("authorization"), "Bearer fixture");
  assert.equal(requests[0].headers.get("content-type"), "application/json");
  assert.equal(requests[0].headers.get("accept"), "application/json");
  assert.equal(requests[0].credentials, "omit");
  assert.equal(requests[0].redirect, "error");
  const get = new Request(endpoint, { headers: { Authorization: "Bearer fixture" } });
  await requestJson(get);
  assert.equal(requests[1].headers.get("authorization"), "Bearer fixture");
  await requestJson(get, { headers: { "X-Custom": "yes" } });
  assert.equal(requests[2].headers.get("authorization"), null);
  assert.equal(requests[2].headers.get("x-custom"), "yes");
});

test("malformed server error fields preserve ApiError and HTTP status", async t => {
  for (const body of [{ message: { toString: null } }, { error: { toString: null } }, { message: 2, error: "fallback" }]) {
    const mock = t.mock.method(globalThis, "fetch", async () => Response.json(body, { status: 429 }));
    await assert.rejects(requestJson("https://example.test/api"), error =>
      error instanceof ApiError && error.status === 429
      && JSON.stringify(error.body) === JSON.stringify(body)
      && error.message === (typeof body.error === "string" ? body.error : "Request failed (429) for https://example.test/api"));
    mock.mock.restore();
  }
});
