/**
 * ----------------------------------------
 * Module: GitHub Pages Browser Smoke Test
 * ----------------------------------------
 * Serves the built site like Pages, including its 404 fallback, and exercises
 * direct loads and navigation under the repository prefix.
 * ----------------------------------------
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = fileURLToPath(new URL("../../../examples/velodom-blog/dist/", import.meta.url));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json" };
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url || "/", "http://localhost").pathname;
  if (!pathname.startsWith("/VeloDom/")) { response.writeHead(404).end(); return; }
  const file = resolve(root, `.${decodeURIComponent(pathname.slice("/VeloDom".length))}`);
  if (file !== resolve(root) && !file.startsWith(`${resolve(root)}${sep}`)) {
    response.writeHead(404).end(); return;
  }
  try {
    const target = (await stat(file)).isDirectory() ? join(file, "index.html") : file;
    response.writeHead(200, { "content-type": types[extname(target)] || "application/octet-stream" });
    response.end(await readFile(target));
  } catch {
    response.writeHead(404, { "content-type": "text/html" });
    response.end(await readFile(join(root, "404.html")));
  }
});
await new Promise(resolveListen => server.listen(0, "127.0.0.1", resolveListen));
let browser;
try {
  browser = await chromium.launch(process.env.VELODOM_CHROME_PATH
    ? { executablePath: process.env.VELODOM_CHROME_PATH } : {});
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const origin = `http://127.0.0.1:${server.address().port}`;
  await page.goto(`${origin}/VeloDom/features/`);
  await page.getByRole("heading", { name: /Pages stay visible/i }).waitFor();
  await page.locator("nav a").filter({ hasText: "API" }).first().click();
  await page.waitForURL("**/VeloDom/reference");
  await page.reload();
  await page.getByRole("heading", { name: /One public contract/i }).waitFor();
  await page.goto(`${origin}/VeloDom/features/#directives`);
  await page.getByRole("heading", { name: /Pages stay visible/i }).waitFor();
  assert.equal(await page.locator("nav a").filter({ hasText: "API" }).first().getAttribute("href"), "/VeloDom/reference");
  assert.deepEqual(errors, []);
  console.log("GitHub Pages browser smoke test passed.");
} finally {
  await browser?.close();
  server.close();
}
