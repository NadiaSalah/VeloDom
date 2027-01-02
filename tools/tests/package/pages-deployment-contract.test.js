import assert from "node:assert/strict";
import test from "node:test";
import { readFile, mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { verifyPagesBuild } from "../../scripts/quality/check-pages-build.mjs";

test("Pages deploy waits for both release gates and refuses superseded main", async () => {
  const release = await readFile(new URL("../../../.github/workflows/release-browser-matrix.yml", import.meta.url), "utf8");
  const pages = await readFile(new URL("../../../.github/workflows/deploy-pages.yml", import.meta.url), "utf8");

  assert.match(release, /concurrency:\s+group: release-\$\{\{ github\.ref \}\}\s+cancel-in-progress: true/);
  assert.match(release, /deploy-learning-site:\s+needs: \[browser-matrix, request-form-crud\]/);
  assert.match(release, /CURRENT_TARBALL="\$VELODOM_TEST_TARBALL" bash tools\/qa\/prefetch-lazy-plugins\/build\.sh/);
  assert.match(release, /node tools\/qa\/prefetch-lazy-plugins\/run\.mjs/);
  assert.match(release, /node tools\/scripts\/browser\/check-learning-pages\.mjs/);
  assert.match(release, /github\.ref == 'refs\/heads\/main'/);
  assert.match(pages, /on:\s+workflow_call:/);
  assert.match(pages, /needs: build/);
  const guard = pages.indexOf("Confirm the tested revision is still main");
  const deploy = pages.indexOf("uses: actions/deploy-pages@v4");
  assert.ok(guard >= 0 && deploy > guard);
  assert.match(pages, /git\/ref\/heads\/main/);
  assert.match(pages, /if \[\[ "\$current_main" != "\$GITHUB_SHA" \]\]; then[\s\S]*?exit 1/);
});

test("Pages verifier checks all generated routes, assets, fallback and sitemap", async () => {
  const root = await mkdtemp(join(tmpdir(), "vd-pages-gate-"));
  const site = "https://nadiasalah.github.io/VeloDom/";
  const routes = ["", "features", "reference", "playground", "forms", "single-file", "blog/posts/example", "404"];
  const render = (route, asset = "/VeloDom/assets/entry.js") =>
    `<script type="module" src="${asset}"></script><link rel="canonical" href="${site + route}"><meta name="robots" content="${route === "404" ? "noindex,nofollow" : "index,follow"}">`;
  try {
    await mkdir(join(root, "assets"));
    await writeFile(join(root, "assets/entry.js"), "");
    await writeFile(join(root, ".nojekyll"), "");
    for (const route of routes) {
      await mkdir(join(root, route), { recursive: true });
      await writeFile(join(root, route, "index.html"), render(route));
    }
    await writeFile(join(root, "404.html"), render("404"));
    const goodSitemap = "<urlset>" + routes.filter(r => r !== "404").map(r => `<url><loc>${site + r}</loc></url>`).join("") + "</urlset>";
    await writeFile(join(root, "sitemap.xml"), goodSitemap);
    assert.equal(await verifyPagesBuild(root), routes.length);

    const blog = join(root, "blog/posts/example/index.html");
    await writeFile(blog, render("blog/posts/example", "/assets/entry.js"));
    await assert.rejects(verifyPagesBuild(root), /unprefixed asset/);
    await writeFile(blog, render("blog/posts/example", "/VeloDom/assets/missing.js"));
    await assert.rejects(verifyPagesBuild(root), /ENOENT/);
    await writeFile(blog, render("blog/posts/example"));
    await writeFile(join(root, "sitemap.xml"), goodSitemap.replace(`<url><loc>${site}blog/posts/example</loc></url>`, ""));
    await assert.rejects(verifyPagesBuild(root), /sitemap must match/);
    await writeFile(join(root, "sitemap.xml"), goodSitemap);
    await writeFile(join(root, "404.html"), "<h1>Stale fallback</h1>");
    await assert.rejects(verifyPagesBuild(root), /404 fallback matches/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
