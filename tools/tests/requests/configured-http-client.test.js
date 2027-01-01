import assert from "node:assert/strict";
import test from "node:test";
import { createHttpClient } from "../../../packages/velodom/src/requests/http-client-configured.ts";
import { ApiError, requestJson } from "../../../packages/velodom/src/requests/http-client.ts";

test("configured HTTP client scopes URLs, forwards cancellation and adds CSRF only to writes", async t => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, options });
    return Response.json({ ok: true });
  });
  const client = createHttpClient({
    baseUrl: "/api/", credentials: "include", getCsrfToken: () => "test-token"
  });
  const signal = new AbortController().signal;
  assert.deepEqual(await client.request("/products?page=1", { signal }), { ok: true });
  await client.request("products", { method: "post", body: { name: "Book" } });
  assert.equal(calls[0].url, "/api/products?page=1");
  assert.equal(calls[0].options.signal, signal);
  assert.equal(calls[0].options.credentials, "include");
  assert.equal(new Headers(calls[0].options.headers).has("X-CSRF-Token"), false);
  const headers = new Headers(calls[1].options.headers);
  assert.equal(headers.get("X-CSRF-Token"), "test-token");
  assert.equal(headers.get("Content-Type"), "application/json");
  assert.equal(calls[1].options.redirect, "error");
});

test("configured HTTP client rejects ambiguous targets and missing CSRF tokens", async () => {
  for (const baseUrl of ["//evil.test", "https://user:pass@example.test", "ftp://example.test", "/api/../private"]) {
    assert.throws(() => createHttpClient({ baseUrl }), TypeError);
  }
  const client = createHttpClient({ baseUrl: "https://api.example.test/v1", getCsrfToken: () => null });
  for (const path of ["https://evil.test", "//evil.test", "../x", "%2e%2e/x", "a%2fb", "a%252fb", "a%00b", "a%0ab"]) {
    await assert.rejects(client.request(path), TypeError);
  }
  await assert.rejects(client.request("products", { method: "POST" }), /CSRF token/);
});

test("JSON transport preserves case-insensitive headers and exposes server failures", async t => {
  let sent;
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    sent = options.headers;
    return Response.json({ message: "Forbidden" }, { status: 403 });
  });
  await assert.rejects(requestJson("/api/products", {
    method: "POST", headers: { accept: "application/problem+json", "content-type": "application/json" },
    body: { name: "Book" }
  }), error => error instanceof ApiError && error.status === 403 && error.body.message === "Forbidden");
  assert.equal(Object.keys(sent).filter(key => key.toLowerCase() === "accept").length, 1);
  assert.equal(Object.keys(sent).filter(key => key.toLowerCase() === "content-type").length, 1);
  assert.equal(new Headers(sent).get("accept"), "application/problem+json");
});
