/**
 * ----------------------------------------
 * Module: GitHub Pages Build Verification
 * ----------------------------------------
 * Checks every deployable HTML page, linked asset, canonical/sitemap and the
 * static-host fallback; missing or stale documents must not be published.
 * ----------------------------------------
 */
import assert from "node:assert/strict";
import { readFile, access, readdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join, relative, sep } from "node:path";

const base = "/VeloDom/";
const site = "https://nadiasalah.github.io" + base;
const requiredRoutes = ["", "features", "reference", "playground", "forms", "single-file", "404"];

/** Verify a complete prefixed learning-site output before creating the Pages artifact. */
export async function verifyPagesBuild(output) {
  for (const route of requiredRoutes) await access(join(output, route, "index.html"));
  await access(join(output, ".nojekyll"));
  const fallback = await readFile(join(output, "404.html"), "utf8");
  assert.equal(fallback, await readFile(join(output, "404/index.html"), "utf8"), "404 fallback matches the generated page");
  const sitemap = await readFile(join(output, "sitemap.xml"), "utf8");
  const advertised = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]));
  const files = (await readdir(output, { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile() && entry.name === "index.html")
    .map(entry => join(entry.parentPath, entry.name))
    .sort();
  assert.ok(files.length >= requiredRoutes.length, "generated HTML routes exist");
  const expected = new Set();
  for (const file of files) {
    const path = relative(output, file).split(sep).join("/");
    const html = await readFile(file, "utf8");
    const assets = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(match => match[1])
      .filter(url => url.startsWith("/assets/") || url.startsWith(base + "assets/"));
    assert.ok(assets.length, path + ": missing emitted assets");
    for (const asset of assets) {
      assert.ok(asset.startsWith(base), path + ": unprefixed asset " + asset);
      const local = new URL(asset, site).pathname.slice(base.length);
      await access(join(output, local));
    }

    const canonical = html.match(/<link\b[^>]*\brel="canonical"[^>]*\bhref="([^"]+)"/)?.[1];
    assert.ok(canonical?.startsWith(site), path + ": missing or incorrect canonical");
    const robots = html.match(/<meta\b[^>]*\bname="robots"[^>]*\bcontent="([^"]+)"/)?.[1] || "";
    if (path === "404/index.html") {
      assert.match(robots, /noindex/, "404 must not be indexed");
      assert.ok(!advertised.has(canonical), "404 must not be listed in sitemap");
    } else {
      assert.doesNotMatch(robots, /noindex/, path + ": unexpectedly excluded from index");
      const route = path === "index.html" ? "" : path.slice(0, -"/index.html".length);
      assert.equal(canonical, site + route, path + ": canonical must match generated route");
      expected.add(canonical);
    }
  }
  assert.deepEqual(advertised, expected, "sitemap must match all indexable generated routes");
  return files.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const output = fileURLToPath(new URL("../../../examples/velodom-blog/dist/", import.meta.url));
  const count = await verifyPagesBuild(output);
  console.log(`GitHub Pages output verified (${count} HTML routes, sitemap and emitted assets).`);
}
