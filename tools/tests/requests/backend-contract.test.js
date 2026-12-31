import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";
import { createHttpClient } from "../../../packages/velodom/src/requests/http-client-configured.ts";
import { ApiError } from "../../../packages/velodom/src/requests/http-client.ts";

// This local contract fixture verifies transport behavior, not a production
// authentication implementation or a particular backend framework.
test("scoped client handles a separate backend's success and rejection responses", async t => {
  const server = createServer(async (request, response) => {
    const send = (status, body) => {
      response.writeHead(status, { "Content-Type": "application/json" });
      response.end(JSON.stringify(body));
    };
    if (request.url === "/api/products" && request.method === "GET") {
      return send(200, [{ id: 1, name: "Book" }]);
    }
    if (request.url === "/api/products" && request.method === "POST") {
      if (request.headers["x-csrf-token"] !== "fixture-token") {
        return send(403, { message: "Forbidden" });
      }
      let body = "";
      for await (const chunk of request) body += chunk;
      let product;
      try { product = JSON.parse(body); } catch { return send(400, { message: "Invalid JSON" }); }
      if (!product?.name) return send(422, { message: "Name is required" });
      return send(201, { id: 2, name: product.name });
    }
    return send(404, { message: "Not found" });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
    server.closeAllConnections();
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  const client = createHttpClient({ baseUrl, getCsrfToken: () => "fixture-token" });
  const anonymous = createHttpClient({ baseUrl });
  assert.deepEqual(await client.request("products"), [{ id: 1, name: "Book" }]);
  await assert.rejects(anonymous.request("products", { method: "POST", body: {} }),
    error => error instanceof ApiError && error.status === 403);
  await assert.rejects(client.request("products", { method: "POST", body: {} }),
    error => error instanceof ApiError && error.status === 422 && error.body.message === "Name is required");
  assert.deepEqual(await client.request("products", { method: "POST", body: { name: "Pen" } }),
    { id: 2, name: "Pen" });
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(client.request("products", { signal: controller.signal }),
    error => error.name === "AbortError");
});
