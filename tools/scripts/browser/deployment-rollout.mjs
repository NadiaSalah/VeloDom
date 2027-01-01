/** Verifies real Vite builds and the example's deployment recovery in browsers. */
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { build } from "vite";
import { velodom } from "velodom/vite-plugin";
import { createStaticServer } from "./static-server.mjs";

const articlePath = "/posts/welcome";

/** Build once per matrix; each browser switches releases on its own origin. */
export async function withDeploymentBuilds(projectRoot, run) {
  const temp = await mkdtemp(join(tmpdir(), "velodom-rollout-"));
  const root = join(projectRoot, "tools", "test-fixtures", "deployment");
  const releases = { A: join(temp, "a"), B: join(temp, "b") };
  try {
    for (const [release, outDir] of Object.entries(releases)) {
      await build({
        root,
        configFile: false,
        logLevel: "warn",
        define: { __ROLLOUT_RELEASE__: JSON.stringify(release) },
        plugins: [velodom()],
        build: { outDir, emptyOutDir: false }
      });
    }
    await run(releases);
  } finally {
    if (dirname(resolve(temp)) === resolve(tmpdir()) && basename(temp).startsWith("velodom-rollout-")) {
      await rm(temp, { recursive: true, force: true });
    }
  }
}

/** Exercise independent tabs so a cached import cannot make a scenario pass. */
export async function assertDeploymentRollout(browser, contextOptions, releases) {
  let release = "A";
  let retain = false;
  const server = await createStaticServer(() => releases[release], {
    previousAssetsRoot: () => retain ? releases.A : null
  });
  const { origin } = server;
  async function scenario(name, action) {
    release = "A";
    retain = false;
    const context = await browser.newContext(contextOptions);
    try {
      await action(await context.newPage(), context);
    } catch (cause) {
      throw new Error(`Deployment rollout: ${name}: ${cause.message}`, { cause });
    } finally {
      await context.close();
    }
  }

  try {
    await scenario("retain old hashed chunks and serve fresh HTML", async (page, context) => {
      await openOldHome(page, origin);
      release = "B";
      retain = true;
      const fresh = await context.newPage();
      const direct = await fresh.goto(origin + articlePath);
      assert.equal(direct.status(), 200);
      assert.equal(direct.headers()["cache-control"], "no-cache");
      assert.match(direct.headers()["content-type"], /text\/html/);
      const html = await direct.text();
      assert.match(html, /<title>Welcome rollout article<\/title>/);
      assert.match(html, /Welcome static article/);
      await heading(fresh, "Rollout article B");
      await fresh.getByText("welcome", { exact: true }).waitFor();

      const oldChunk = page.waitForResponse(response => isArticleChunk(response.url()));
      await openArticle(page);
      const response = await oldChunk;
      assert.equal(response.status(), 200);
      assert.match(response.headers()["content-type"], /javascript/);
      assert.match(response.headers()["cache-control"], /immutable/);
      await heading(page, "Rollout article A");
      await page.getByRole("button", { name: "0", exact: true }).click();
      await page.getByRole("link", { name: "Jump to more" }).click();
      await page.waitForURL(url => url.hash === "#more");
      await page.getByRole("button", { name: "1", exact: true }).waitFor();
      await page.waitForFunction(() => document.activeElement?.id === "more");
    });

    await scenario("missing old chunk reloads once per tab", async page => {
      await openOldHome(page, origin);
      release = "B";
      const documents = watchDocuments(page);
      const missing = page.waitForResponse(response => isArticleChunk(response.url()) && response.status() === 404);
      await openArticle(page);
      const response = await missing;
      assert.match(response.headers()["content-type"], /text\/plain/);
      await heading(page, "Rollout article B");
      assert.equal(documents.length, 1);
      assert.equal(new URL(page.url()).hash, "#details");

      release = "A";
      await openOldHome(page, origin);
      release = "B";
      const count = documents.length;
      await openArticle(page);
      await manualFallback(page);
      assert.equal(documents.length, count);
      await page.getByRole("button", { name: "Reload page" }).click();
      await heading(page, "Rollout article B");
      assert.equal(documents.length, count + 1);
    });

    await scenario("offline keeps manual recovery", async (page, context) => {
      await openOldHome(page, origin);
      release = "B";
      await context.setOffline(true);
      await page.waitForFunction(() => navigator.onLine === false);
      const documents = watchDocuments(page);
      await openArticle(page);
      await manualFallback(page);
      assert.equal(documents.length, 0);
      await context.setOffline(false);
      await page.getByRole("button", { name: "Reload page" }).click();
      await heading(page, "Rollout article B");
      assert.equal(documents.length, 1);
    });

    await scenario("denied session storage keeps manual recovery", async (page, context) => {
      await context.addInitScript(() => {
        Object.defineProperty(window, "sessionStorage", {
          get() { throw new DOMException("Storage denied by fixture", "SecurityError"); }
        });
      });
      await openOldHome(page, origin);
      release = "B";
      const documents = watchDocuments(page);
      await openArticle(page);
      await manualFallback(page);
      assert.equal(documents.length, 0);
      await page.getByRole("button", { name: "Reload page" }).click();
      await heading(page, "Rollout article B");
      assert.equal(documents.length, 1);
    });
  } finally {
    await server.close();
  }
}

function heading(page, name) {
  return page.getByRole("heading", { name, exact: true }).waitFor();
}

async function openOldHome(page, origin) {
  await page.goto(origin);
  await heading(page, "Rollout home A");
}

function openArticle(page) {
  return page.getByRole("link", { name: "Open rollout article" }).click();
}

function watchDocuments(page) {
  const requests = [];
  page.on("request", request => {
    if (request.resourceType() === "document") requests.push(request.url());
  });
  return requests;
}

function isArticleChunk(url) {
  return /\/assets\/(?:_slug_|\[slug\])-[^/]+\.js$/.test(decodeURIComponent(new URL(url).pathname));
}

async function manualFallback(page) {
  await page.getByRole("alert").getByRole("heading", { name: "This page could not be loaded" }).waitFor();
  await page.getByRole("button", { name: "Reload page" }).waitFor();
}
