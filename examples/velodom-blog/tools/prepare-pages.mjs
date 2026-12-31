/**
 * ----------------------------------------
 * Module: GitHub Pages Output
 * ----------------------------------------
 * Prepares the static build for a repository subpath and Pages' 404 fallback.
 * ----------------------------------------
 */
import { copyFile, readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const output = fileURLToPath(new URL("../dist/", import.meta.url));
const site = "https://nadiasalah.github.io/VeloDom";
const base = "/VeloDom";
const urls = [];

/** Updates generated metadata without changing the router's logical paths. */
async function prepareDirectory(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) {
      await prepareDirectory(file);
    } else if (entry.name === "index.html") {
      const route = relative(output, directory).split(sep).filter(Boolean).join("/");
      let html = await readFile(file, "utf8");
      html = html.replace(/(<link rel="canonical" href=")\/(?!\/)([^"]*)("[^>]*>)/g,
        (_, start, path, end) => `${start}${site}/${path}${end}`);
      html = html.replace(/(<meta property="og:url" content=")\/(?!\/)([^"]*)("[^>]*>)/g,
        (_, start, path, end) => `${start}${site}/${path}${end}`);
      await writeFile(file, html);
      if (!/(^|\/)404$/.test(route) && !/content="[^"<>]*noindex/i.test(html)) {
        urls.push(`${site}/${route}`);
      }
    }
  }
}

await prepareDirectory(output);
await copyFile(join(output, "index.html"), join(output, "404.html"));
await writeFile(join(output, ".nojekyll"), "");
await writeFile(join(output, "sitemap.xml"), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.sort().map(url => `  <url><loc>${url}</loc></url>`),
  "</urlset>", ""
].join("\n"));
await writeFile(join(output, "robots.txt"), `User-agent: *\nAllow: ${base}/\nSitemap: ${site}/sitemap.xml\n`);
