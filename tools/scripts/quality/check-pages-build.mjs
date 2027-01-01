/**
 * ----------------------------------------
 * Module: GitHub Pages Build Verification
 * ----------------------------------------
 * Checks deployable HTML, asset prefixes and the static-host fallback.
 * ----------------------------------------
 */
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const output = fileURLToPath(new URL("../../../examples/velodom-blog/dist/", import.meta.url));
for (const route of ["", "features", "reference", "playground"]) {
  const html = await readFile(join(output, route, "index.html"), "utf8");
  assert.match(html, /(?:src|href)="\/VeloDom\/assets\//, `${route}: prefixed assets`);
  assert.doesNotMatch(html, /(?:src|href)="\/assets\//, `${route}: root assets`);
}
await access(join(output, "404.html"));
assert.match(await readFile(join(output, "404.html"), "utf8"), /noindex/);
await access(join(output, ".nojekyll"));
assert.match(await readFile(join(output, "sitemap.xml"), "utf8"),
  /https:\/\/nadiasalah\.github\.io\/VeloDom\/features/);
console.log("GitHub Pages output verified.");
