/**
 * ----------------------------------------
 * Module: GitHub Pages Browser Smoke Test
 * ----------------------------------------
 * Serves the built site like Pages, including its 404 fallback, and exercises
 * direct loads and navigation under the repository prefix.
 * ----------------------------------------
 */
import assert from "node:assert/strict";
import { createStaticServer } from "./static-server.mjs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = fileURLToPath(new URL("../../../examples/velodom-blog/dist/", import.meta.url));
const server = await createStaticServer(root, { mountPath: "/VeloDom/", notFoundPage: "404.html" });
let browser;
try {
  browser = await chromium.launch(process.env.VELODOM_CHROME_PATH
    ? { executablePath: process.env.VELODOM_CHROME_PATH } : {});
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const { origin } = server;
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
  await server.close();
}
