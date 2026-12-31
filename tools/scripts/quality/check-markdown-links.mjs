/**
 * ----------------------------------------
 * Module: Markdown Link Audit
 * ----------------------------------------
 *
 * Checks repository-local Markdown links and heading anchors. Fenced code is
 * excluded because tutorial snippets are examples, not repository links.
 * ----------------------------------------
 */

import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const files = execFileSync("git", [
  "ls-files", "--cached", "--others", "--exclude-standard", "-z", "--", "*.md"
], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
const cache = new Map();
const violations = [];

for (const file of files) {
  const absolute = resolve(root, file);
  const source = withoutFences(readFileSync(absolute, "utf8"));

  for (const match of source.matchAll(/\[[^\]\n]+\]\(([^)\s]+)(?:\s+[^)]*)?\)/g)) {
    const target = match[1];
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/|<)/i.test(target)) continue;
    // Site routes in packaged lessons are checked by sync-lessons, not as
    // filesystem paths (the package can be installed without the site).
    if (file.replaceAll("\\", "/").startsWith("packages/velodom/docs/lessons/") &&
        target.startsWith("/")) continue;
    const [path, fragment] = target.split("#");
    let destination;
    try {
      destination = path ? resolve(dirname(absolute), decodeURIComponent(path)) : absolute;
      statSync(destination);
      if (fragment && extname(destination).toLowerCase() === ".md" &&
          !headingAnchors(destination).has(decodeURIComponent(fragment))) {
        throw new Error("missing heading");
      }
    } catch (error) {
      const line = source.slice(0, match.index).split("\n").length;
      violations.push(`${file}:${line}: ${target} (${error.message === "missing heading" ? "missing heading" : "missing or invalid target"})`);
    }
  }
}

if (violations.length) {
  console.error(["Markdown link audit failed:", ...violations].join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Markdown link audit passed (${files.length} files).`);
}

/**
 * Removes fenced examples while retaining line numbers for diagnostics.
 * @param {string} source Markdown source.
 * @returns {string} Source with fenced lines replaced by empty lines.
 */
function withoutFences(source) {
  let fence = "";
  return source.split(/\r?\n/).map(line => {
    const marker = line.match(/^\s*(`{3,}|~{3,})/);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = "";
      return "";
    }
    if (marker) {
      fence = marker[1];
      return "";
    }
    return line;
  }).join("\n");
}

/**
 * Collects GitHub-style heading IDs and explicit HTML anchors in a guide.
 * @param {string} path Absolute Markdown path.
 * @returns {Set<string>} Available anchors.
 */
function headingAnchors(path) {
  if (cache.has(path)) return cache.get(path);
  const source = withoutFences(readFileSync(path, "utf8"));
  const anchors = new Set([...source.matchAll(/\b(?:id|name)=["']([^"']+)["']/g)].map(m => m[1]));
  const counts = new Map();
  for (const match of source.matchAll(/^ {0,3}#{1,6}\s+(.+?)\s*#*\s*$/gm)) {
    const base = match[1].toLowerCase()
      .replace(/<[^>]*>/g, "")
      .replace(/[^\p{L}\p{N}_\- ]/gu, "")
      .replace(/ /g, "-");
    const count = counts.get(base) || 0;
    counts.set(base, count + 1);
    anchors.add(count ? `${base}-${count}` : base);
  }
  cache.set(path, anchors);
  return anchors;
}
