/** Verifies the browser fixture's route, asset and release-selection contracts. */
import assert from "node:assert/strict";
import test from "node:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createStaticServer, resolveStaticFile } from "../../scripts/browser/static-server.mjs";

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "velodom-static-server-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const version of ["a", "b"]) {
    const directory = join(root, version);
    await mkdir(join(directory, "assets"), { recursive: true });
    await mkdir(join(directory, "posts", "welcome"), { recursive: true });
    await writeFile(join(directory, "index.html"), `<title>Home ${version}</title>`);
    await writeFile(join(directory, "posts", "welcome", "index.html"), `<title>Article ${version}</title>`);
    await writeFile(join(directory, "assets", `${version}.js`), `export default '${version}';`);
  }
  return root;
}

test("static fixture preserves route HTML and returns 404 rather than HTML for missing assets", async t => {
  const root = await fixture(t);
  const server = await createStaticServer(join(root, "a"));
  try {
    const article = await fetch(`${server.origin}/posts/welcome?source=test`);
    assert.equal(await article.text(), "<title>Article a</title>");
    assert.equal(article.headers.get("cache-control"), "no-cache");
    const route = await fetch(`${server.origin}/client-route`);
    assert.equal(await route.text(), "<title>Home a</title>");
    for (const path of ["/assets/missing.js", "/assets/missing.css", "/assets/unknown/", "/missing.png"]) {
      const response = await fetch(server.origin + path);
      assert.equal(response.status, 404, path);
      assert.match(response.headers.get("content-type"), /text\/plain/);
      assert.equal(await response.text(), "Not found");
    }
    const asset = await fetch(`${server.origin}/assets/a.js`);
    assert.match(asset.headers.get("content-type"), /javascript/);
    assert.match(asset.headers.get("cache-control"), /immutable/);
  } finally { await server.close(); }
});

test("static fixture can switch releases on one origin without stale route HTML", async t => {
  const root = await fixture(t);
  let version = "a";
  const server = await createStaticServer(() => join(root, version));
  try {
    assert.match(await (await fetch(server.origin)).text(), /Home a/);
    version = "b";
    assert.match(await (await fetch(server.origin)).text(), /Home b/);
    assert.match(await (await fetch(`${server.origin}/posts/welcome/`)).text(), /Article b/);
    assert.equal((await fetch(`${server.origin}/assets/a.js`)).status, 404);
    assert.equal((await fetch(`${server.origin}/assets/b.js`)).status, 200);
  } finally { await server.close(); }
});

test("Pages fixture serves its project directory and returns real 404 responses", async t => {
  const root = join(await fixture(t), "a");
  await writeFile(join(root, "404.html"), "<title>Unavailable</title>");
  const server = await createStaticServer(root, { mountPath: "/project/", notFoundPage: "404.html" });
  try {
    const route = await fetch(server.origin + "/project/posts/welcome/");
    assert.equal(route.status, 200);
    assert.match(await route.text(), /Article a/);
    const missing = await fetch(server.origin + "/project/missing");
    assert.equal(missing.status, 404);
    assert.match(await missing.text(), /Unavailable/);
    const outside = await fetch(server.origin + "/other/");
    assert.equal(outside.status, 404);
    assert.equal(await outside.text(), "Not found");
  } finally { await server.close(); }
});

test("rollout retention preserves old assets without serving old route HTML", async t => {
  const root = await fixture(t);
  const server = await createStaticServer(join(root, "b"), { previousAssetsRoot: () => join(root, "a") });
  try {
    const old = await fetch(server.origin + "/assets/a.js");
    assert.equal(old.status, 200);
    assert.match(old.headers.get("cache-control"), /immutable/);
    assert.match(old.headers.get("content-type"), /javascript/);
    assert.match(await old.text(), /'a'/);
    const article = await fetch(server.origin + "/posts/welcome");
    assert.equal(await article.text(), "<title>Article b</title>");
    const missing = await fetch(server.origin + "/assets/missing.js");
    assert.equal(missing.status, 404);
  } finally { await server.close(); }
});

test("static fixture preserves backend handlers and rejects encoded traversal", async t => {
  const root = await fixture(t);
  await assert.rejects(resolveStaticFile(join(root, "a"), "/%2e%2e%2fb/index.html"), /Unsafe static path/);
  const server = await createStaticServer(join(root, "a"), { requestHandler(request, response) {
    if (request.url !== "/api/status") return false;
    response.writeHead(202, { "content-type": "application/json", "cache-control": "no-store" });
    response.end('{"accepted":true}');
    return true;
  } });
  try {
    const response = await fetch(`${server.origin}/api/status`);
    assert.equal(response.status, 202);
    assert.deepEqual(await response.json(), { accepted: true });
  } finally { await server.close(); }
});
