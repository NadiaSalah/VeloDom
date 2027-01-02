/**
 * ----------------------------------------
 * Module: Route Preload Experiment
 * ----------------------------------------
 * Opt-in document-specific modulepreload hints. Only emitted chunks and their
 * static import graph participate; dynamic imports are deliberately not chased.
 * Modulepreload fetches/compiles modules without changing their evaluation order.
 */
import { readFile, realpath, writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { VD_DIRECTIVE_RUNTIME_FEATURES } from "../constants.ts";
import type {
  VeloDomBuildChunkMetadata,
  VeloDomBuildMetadata
} from "../build-metadata.ts";

/** One explicitly mapped concrete document and its logical route resources. */
export interface VeloDomRoutePreloadEntry {
  /** Logical name below src/pages, e.g. "posts/[id]". */
  page: string;
  /** Resolved layout name below src/layouts; omit or false for no layout. */
  layout?: string | false;
}

/** Explicit opt-in for safe public route documents. */
export interface VeloDomRoutePreloadOptions {
  /**
   * Map concrete document paths to their known initial page/layout. The
   * application guarantees these mappings and serves each generated document
   * only for its route (never an unrelated SPA fallback).
   */
  routes: Record<string, VeloDomRoutePreloadEntry>;
}

const resourceNames = new Set([
  "index.html", "script.ts", "script.js", "page.js",
  "data.ts", "data.js", "style.css"
]);

/** Only simple, local, canonical paths are eligible for generated hints. */
function safeSegments(path: string, allowParams = false): boolean {
  return path.split("/").every(part => (
    Boolean(part)
    && part !== "." && part !== ".."
    && (allowParams
      ? /^[A-Za-z0-9._~-]+$|^\[[A-Za-z0-9_-]+\]$/.test(part)
      : /^[A-Za-z0-9._~-]+$/.test(part))
  ));
}

/** Checks a logical page or layout resource path. */
function validResource(value: unknown): value is string {
  return typeof value === "string" && safeSegments(value, true);
}

/** Checks a concrete local document path. */
function validRoute(route: string): boolean {
  return route === "/" || (route.startsWith("/") && safeSegments(route.slice(1)));
}

/** Validates a same-origin deployment base. */
function validBase(base: string): boolean {
  return base === "/" || (
    base.startsWith("/") && base.endsWith("/")
    && safeSegments(base.slice(1, -1))
  );
}

/** Checks a local emitted JavaScript filename. */
function safeChunk(filename: string): boolean {
  return safeSegments(filename) && /\.m?js$/.test(filename);
}

/** Identifies resources belonging directly to one route folder. */
function ownedModule(
  id: string,
  directory: "pages" | "layouts",
  name: string | false | undefined
): boolean {
  if (!name) return false;
  const prefix = `src/${directory}/${name}`;
  if (id === prefix + ".vd") return true;
  if (!id.startsWith(prefix + "/")) return false;
  const file = id.slice(prefix.length + 1);
  return directory === "layouts"
    ? file === "index.html" || file === "style.css"
    : resourceNames.has(file);
}

/** Determines whether the chunk belongs to the chosen page or layout. */
function ownsResource(
  id: string,
  entry: VeloDomRoutePreloadEntry
): boolean {
  return ownedModule(id, "pages", entry.page)
    || ownedModule(id, "layouts", entry.layout);
}

/** Recognize only the framework's known runtime feature module IDs. */
function runtimeFeature(id: string): string | undefined {
  const match = id.match(
    /^(?:node_modules\/velodom\/lib|packages\/velodom\/(?:lib|src))\/directives\/features\/([a-z-]+)\.(?:js|ts)$/
  );
  return match?.[1];
}

/** Returns route-owned JS plus only its provable static dependencies. */
export function collectRoutePreloadFiles(
  metadata: VeloDomBuildMetadata,
  entry: VeloDomRoutePreloadEntry,
  manifests?: ReadonlyMap<string, readonly string[]>
): string[] {
  if (!validResource(entry.page)
    || (entry.layout !== undefined && entry.layout !== false
      && !validResource(entry.layout))) {
    throw new TypeError("routePreload requires safe logical page/layout names");
  }

  const chunks = new Map(metadata.chunks.map(chunk => [chunk.fileName, chunk]));
  const entries = metadata.chunks.filter(chunk => chunk.isEntry);
  // The HTML-to-entry mapping is unambiguous only for a single app entry.
  if (entries.length !== 1) return [];
  const eager = new Set<string>();
  /** Walks already-loaded entry dependencies without following dynamic imports. */
  function markEager(filename: string) {
    if (eager.has(filename)) return;
    eager.add(filename);
    for (const dependency of chunks.get(filename)?.imports || []) {
      markEager(dependency);
    }
  }
  markEager(entries[0]!.fileName);

  // Folder resources win over an identically named .vd file in the adapter.
  const isFolder = (directory: string, name: string | false | undefined) => (
    Boolean(name && metadata.chunks.some(chunk => chunk.modules.some(module =>
      module.id === `src/${directory}/${name}/index.html`
    )))
  );
  const pageIsFolder = isFolder("pages", entry.page);
  const layoutIsFolder = isFolder("layouts", entry.layout);
  const targetOwns = (id: string) => ownsResource(id, entry)
    && !(pageIsFolder && id === `src/pages/${entry.page}.vd`)
    && !(layoutIsFolder && id === `src/layouts/${entry.layout}.vd`);

  // Require an actual matching page template (or its single-file runtime).
  const pageFound = metadata.chunks.some(chunk => !eager.has(chunk.fileName)
    && chunk.modules.some(module => (
      module.id === `src/pages/${entry.page}/index.html`
      || (!pageIsFolder && module.id === `src/pages/${entry.page}.vd`)
    )));
  if (!pageFound) return [];

  // Exact compiler manifest records establish which directive runtime chunks
  // the initial page and layout will request. Components may be dynamic, so
  // their templates/manifests are intentionally not traversed.
  const selectedFeatures = new Set<string>();
  const pageTemplate = pageIsFolder
    ? `src/pages/${entry.page}/index.html` : `src/pages/${entry.page}.vd`;
  const layoutTemplate = entry.layout && (layoutIsFolder
    ? `src/layouts/${entry.layout}/index.html` : `src/layouts/${entry.layout}.vd`);
  for (const template of [pageTemplate, layoutTemplate]) {
    if (!template) continue;
    for (const feature of manifests?.get(template) || []) {
      if (VD_DIRECTIVE_RUNTIME_FEATURES.some(value => value === feature)) {
        selectedFeatures.add(feature);
      }
    }
  }
  const selectsFeature = (id: string) => {
    const feature = runtimeFeature(id);
    return feature !== undefined && selectedFeatures.has(feature);
  };
  const hasUnrelatedResource = (chunk: VeloDomBuildChunkMetadata) =>
    chunk.modules.some(module => (
      (/^src\/(?:pages|layouts)\//.test(module.id) && !targetOwns(module.id))
      || (runtimeFeature(module.id) !== undefined && !selectsFeature(module.id))
    ));

  const selected = new Set<string>();
  for (const chunk of metadata.chunks) {
    if (eager.has(chunk.fileName)
      || !chunk.modules.some(module => targetOwns(module.id) || selectsFeature(module.id))) continue;
    const closure = new Set<string>();
    const visit = (filename: string): boolean => {
      if (eager.has(filename) || closure.has(filename)) return true;
      const dependency = chunks.get(filename);
      if (!dependency || !safeChunk(filename)
        || hasUnrelatedResource(dependency)) return false;
      closure.add(filename);
      return dependency.imports.every(visit);
    };
    if (visit(chunk.fileName)) {
      for (const filename of closure) selected.add(filename);
    }
  }
  return [...selected].sort();
}

/** A document base may retarget root-relative URLs to another origin. */
function hasDocumentBase(html: string): boolean {
  return /<base(?:\s|\/?>)/i.test(html);
}

/** Adds links without introducing evaluation, inline code, or URL guessing. */
export function injectRoutePreloadLinks(
  html: string,
  files: string[],
  base: string
): string {
  if (!validBase(base) || hasDocumentBase(html) || !/<\/head>/i.test(html)) return html;
  const existing = new Set<string>();
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const href = match[0].match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    const rel = match[0].match(/\brel\s*=\s*["']([^"']+)["']/i)?.[1];
    if (href && rel?.toLowerCase().split(/\s+/).includes("modulepreload")) {
      existing.add(href);
    }
  }
  const links: string[] = [];
  for (const file of new Set(files)) {
    if (!safeChunk(file)) continue;
    const href = base + file;
    if (existing.has(href)) continue;
    existing.add(href);
    links.push(`<link rel="modulepreload" crossorigin href="${href}">`);
  }
  return links.length
    ? html.replace(/<\/head>/i, match => links.join("\n") + "\n" + match)
    : html;
}

/**
 * Annotates the existing route documents after static SEO generation, so the
 * root hints cannot leak into the source copied to other SEO documents.
 * Missing documents are skipped; this experiment does not alter routing or
 * create new SEO artifacts.
 */
export async function writeRoutePreloadDocuments(options: {
  outDir: string;
  base: string;
  metadata: VeloDomBuildMetadata;
  routes: VeloDomRoutePreloadOptions["routes"];
  manifests?: ReadonlyMap<string, readonly string[]>;
}): Promise<string[]> {
  const skipped: string[] = [];
  const root = resolve(options.outDir);
  const realRoot = await realpath(root);
  for (const [route, entry] of Object.entries(options.routes)) {
    if (!validRoute(route) || !entry || typeof entry !== "object") {
      throw new TypeError("routePreload routes require concrete local paths");
    }
    const files = collectRoutePreloadFiles(options.metadata, entry, options.manifests);
    if (!validBase(options.base) || !files.length) {
      skipped.push(route);
      continue;
    }
    const filename = resolve(root, "." + route, "index.html");
    if (!filename.startsWith(root + sep)) {
      throw new TypeError("routePreload document escaped build directory");
    }
    let html: string;
    try {
      const realFilename = await realpath(filename);
      if (!realFilename.startsWith(realRoot + sep)) {
        throw new TypeError("routePreload document symlink escaped build directory");
      }
      html = await readFile(realFilename, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      skipped.push(route);
      continue;
    }
    if (hasDocumentBase(html)) {
      skipped.push(route);
      continue;
    }
    const updated = injectRoutePreloadLinks(html, files, options.base);
    if (updated !== html) await writeFile(filename, updated, "utf8");
  }
  return skipped;
}
