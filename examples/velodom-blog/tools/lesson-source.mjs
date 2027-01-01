/**
 * ----------------------------------------
 * Module: Educational Lesson Sources
 * ----------------------------------------
 *
 * Renders the repository's trusted Markdown lessons for the documentation
 * site. Raw HTML blocks are explicit, reviewed application markup, not user
 * content. Code fences are always escaped and protected from VeloDom parsing.
 * ----------------------------------------
 */
import { readFile, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
export const lessonRoot = join(dirname(require.resolve("velodom/package.json")), "docs", "lessons");
const shellRoot = fileURLToPath(new URL("../src/pages/", import.meta.url));
const pages = ["features", "reference"];

/** Reads and validates lesson metadata and stable section identifiers. */
export async function readLessons() {
  const result = {};
  for (const page of pages) {
    const directory = join(lessonRoot, page);
    const files = (await readdir(directory)).filter(file => file.endsWith(".md")).sort();
    const lessons = await Promise.all(files.map(async file => {
      const source = (await readFile(join(directory, file), "utf8")).replace(/\r\n/g, "\n");
      const match = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      if (!match) throw new Error(`Missing lesson metadata: ${page}/${file}`);
      const meta = {};
      for (const line of match[1].split("\n")) {
        const entry = line.match(/^([a-z]+):\s*(.+)$/);
        if (!entry) throw new Error(`Invalid metadata in ${page}/${file}: ${line}`);
        meta[entry[1]] = JSON.parse(entry[2].startsWith('"') ? entry[2] : JSON.stringify(entry[2]));
      }
      if (meta.page !== page || !/^[a-z][a-z0-9-]*$/.test(meta.id || "") ||
          file !== `${meta.id}.md` || !meta.label || !meta.eyebrow ||
          !/^[1-9]\d*$/.test(meta.order || "")) {
        throw new Error(`Invalid lesson identity: ${page}/${file}`);
      }
      return { ...meta, order: Number(meta.order), body: match[2], file };
    }));
    lessons.sort((a, b) => a.order - b.order);
    if (!lessons.length || new Set(lessons.map(item => item.order)).size !== lessons.length) {
      throw new Error(`Missing or duplicate lesson order in ${page}`);
    }
    result[page] = lessons;
  }
  return result;
}

/** Renders a complete site template without shipping a Markdown parser to browsers. */
export async function renderLessonPage(page, lessons) {
  if (!pages.includes(page)) throw new Error(`Unknown lesson page: ${page}`);
  const items = lessons[page];
  const shell = await readFile(join(shellRoot, page, "index.html"), "utf8");
  if (!shell.includes("<!-- vd-sidebar -->") || !shell.includes("<!-- vd-lessons -->")) {
    throw new Error(`Missing lesson shell markers: ${page}`);
  }
  const sidebar = items.map(item =>
    `<a class="docs-sidebar-link" href="/${page}#${item.id}" vd-nav>${escapeText(item.label)}</a>`
  ).join("\n    ");
  const sections = items.map(item =>
    `<section id="${item.id}" class="doc-section">\n<p class="eyebrow">${escapeText(item.eyebrow)}</p>\n${renderBody(item.body)}\n</section>`
  ).join("\n");
  return shell.replace("<!-- vd-sidebar -->", () => sidebar)
    .replace("<!-- vd-lessons -->", () => sections);
}

/** Renders the small documented Markdown subset used by the lessons. */
export function renderBody(body) {
  const lines = body.split("\n");
  const output = [];
  let meta = {};
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const codeMeta = line.match(/^<!-- code-meta: (.+) -->$/);
    if (codeMeta) { meta = JSON.parse(codeMeta[1]); continue; }
    if (line === "<!-- vd-html -->") {
      const end = lines.indexOf("<!-- /vd-html -->", i + 1);
      if (end < 0) throw new Error("Unclosed vd-html block");
      // Literal interpolation in instructional HTML must not become a binding.
      output.push(lines.slice(i + 1, end).join("\n").replace(
        /<code(?![^>]*\bvd-pre\b)([^>]*)>([\s\S]*?)<\/code>/g,
        (all, attrs, content) => content.includes("{{")
          ? `<code${attrs} vd-pre>${content}</code>` : all
      ));
      i = end;
      continue;
    }
    const fence = line.match(/^(`{3,})([\w-]*)\s*$/);
    if (fence) {
      const end = lines.findIndex((value, index) => index > i && value.trim() === fence[1]);
      if (end < 0) throw new Error("Unclosed code fence");
      const recipe = meta.recipe ? ` data-recipe="${escapeAttribute(meta.recipe)}"` : "";
      output.push(`<div class="code-window"><header><span>${escapeText(meta.title || "Example")}</span><span>${escapeText(meta.label || fence[2] || "Code")}</span></header><pre class="code-example"${recipe} vd-pre><code>${escapeText(lines.slice(i + 1, end).join("\n"))}</code></pre></div>`);
      meta = {};
      i = end;
      continue;
    }
    if (!line.trim()) continue;
    const heading = line.match(/^(#{2,3})\s+(.+)$/);
    if (heading) {
      output.push(`<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`);
      continue;
    }
    const paragraph = [line.trim()];
    while (i + 1 < lines.length && lines[i + 1].trim() &&
      !/^(?:#{2,3}\s|<!-- |`{3,})/.test(lines[i + 1])) {
      paragraph.push(lines[++i].trim());
    }
    output.push(`<p>${inline(paragraph.join(" "))}</p>`);
  }
  return output.join("\n");
}

/** Text nodes do not need quote entities; preserve copyable code without extra bytes. */
function escapeText(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

/** Attribute values still require quote escaping. */
function escapeAttribute(value) {
  return escapeText(value).replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

/** Supports inline code and app-relative or HTTPS links without interpreting HTML. */
function inline(value) {
  return value.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).map(part => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return `<code vd-pre>${escapeText(part.slice(1, -1))}</code>`;
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return `<strong>${escapeText(part.slice(2, -2))}</strong>`;
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link && /^(?:\/(?!\/)|https:\/\/)/.test(link[2])) {
      const nav = link[2].startsWith("/") ? " vd-nav" : ' rel="noopener noreferrer"';
      return `<a href="${escapeAttribute(link[2])}"${nav}>${escapeText(link[1])}</a>`;
    }
    return escapeText(part);
  }).join("");
}
