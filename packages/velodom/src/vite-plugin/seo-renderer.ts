/**
 * ----------------------------------------
 * Module: Static SEO Renderer
 * ----------------------------------------
 *
 * Reads page-owned config.js/config.ts files after a Vite build and emits
 * route-specific
 * HTML containing metadata plus a concise, visible content fallback.
 * ----------------------------------------
 */

import {
  mkdir,
  readFile,
  readdir,
  stat,
  writeFile
} from "node:fs/promises";
import {
  dirname,
  join,
  relative,
  resolve,
  sep
} from "node:path";
import type { ViteDevServer } from "vite";
import {
  VD_RESOURCE_ADAPTER,
  VD_SEO,
  VD_SINGLE_FILE
} from "../constants.ts";
import {
  normalizeSeoConfig,
  resolvePageSeo
} from "../seo.ts";
import {
  parseVeloDomSingleFile
} from "./single-file.ts";
import {
  renderPageDataTransfer
} from "../page-data.ts";
import type {
  PageConfig,
  SeoConfig,
  SeoEntriesContext,
  SeoEntriesHook,
  SeoMetadata,
  SeoRouteEntry,
  SeoStaticContent,
  SeoStaticRenderHook,
  PagePrerenderConfig,
  PrerenderEntry,
  UnknownRecord
} from "../types.ts";

/** Options controlling production SEO artifact generation. */
export interface StaticSeoBuildOptions {
  root: string;
  outDir: string;
  siteUrl?: string;
  generateSitemap?: boolean;
  generateRobots?: boolean;
  entries?: SeoEntriesHook;
  renderPage?: SeoStaticRenderHook;
}

/** Result summary returned by the production SEO renderer. */
export interface StaticSeoBuildResult {
  routes: string[];
  files: string[];
}

interface StaticSeoPage {
  page: string;
  route: string;
  seo: SeoMetadata;
  renderPage?: SeoStaticRenderHook;
  data?: unknown;
}

interface StaticSeoSource {
  folder: string;
  path: string;
  type: "folder" | "single-file";
}

interface DiscoverStaticSeoOptions {
  root: string;
  loadConfigModule: (path: string) => Promise<{ default?: PageConfig }>;
  entries?: SeoEntriesHook;
}

interface RenderSeoDocumentOptions {
  defaultTitle?: string;
  defaultLang?: string;
  siteUrl?: string;
  page?: string;
  route?: string;
  staticContent?: SeoStaticContent;
  staticData?: unknown;
}

/**
 * Generates route HTML, sitemap, and robots artifacts from page config SEO.
 */
export async function generateStaticSeoPages(
  options: StaticSeoBuildOptions
): Promise<StaticSeoBuildResult> {
  const root = resolve(options.root);
  const outDir = resolve(root, options.outDir);
  const baseHtmlPath = join(outDir, "index.html");
  const pagesRoot = join(root, "src", "pages");

  const baseHtml = await readFile(baseHtmlPath, "utf8");
  const loader = createBuildConfigLoader(root);

  try {
    const pages = await discoverStaticSeoPages(pagesRoot, {
      root,
      loadConfigModule: loader.load,
      entries: options.entries
    });
    const files: string[] = [];

    const uniquePages = dedupePages(pages);
    const preparedHtml = prepareSeoDocument(baseHtml);

    for (const page of uniquePages) {
      const outputPath = resolveRouteOutput(outDir, page.route);
      const staticContent = await resolveStaticContent(page, {
        root,
        renderPage: options.renderPage
      });

      assertInsideRoot(outputPath, outDir, "SEO route output");
      await mkdir(dirname(outputPath), {
        recursive: true
      });
      await writeFile(
        outputPath,
        renderPreparedSeoDocument(preparedHtml, page.seo, {
          page: page.page,
          siteUrl: options.siteUrl,
          route: page.route,
          staticContent,
          staticData: page.data
        })
      );
      files.push(outputPath);
    }

    const routes = uniquePages.map(page => page.route);
    const indexableRoutes = uniquePages
      .filter(page => isIndexable(page.seo))
      .map(page => page.route);
    const siteUrl = normalizeSiteUrl(options.siteUrl);
    const shouldWriteSitemap = Boolean(
      siteUrl
      && options.generateSitemap !== false
      && indexableRoutes.length
    );

    if (siteUrl && shouldWriteSitemap) {
      const sitemapPath = join(outDir, "sitemap.xml");

      await writeFile(
        sitemapPath,
        createSitemap(siteUrl, indexableRoutes)
      );
      files.push(sitemapPath);
    }

    if (siteUrl && options.generateRobots !== false) {
      const robotsPath = join(outDir, "robots.txt");

      await writeFile(
        robotsPath,
        createRobots(siteUrl, shouldWriteSitemap)
      );
      files.push(robotsPath);
    }

    return {
      routes,
      files
    };
  } finally {
    await loader.close();
  }
}

/**
 * Renders normalized SEO metadata and fallback content into one HTML document.
 */
export function renderSeoDocument(
  source: string,
  seo: SeoMetadata,
  options: RenderSeoDocumentOptions = {}
): string {
  return renderPreparedSeoDocument(prepareSeoDocument(source, options), seo, options);
}

/** Prepares route-independent default attributes once per base document. */
function prepareSeoDocument(source: string, options: RenderSeoDocumentOptions = {}) {
  return preserveDocumentDefaults(
    source,
    options.defaultTitle || readDocumentTitle(source),
    options.defaultLang ?? readDocumentLang(source)
  );
}

/** Renders route-specific head and mount content into the prepared shell. */
function renderPreparedSeoDocument(
  source: string,
  seo: SeoMetadata,
  options: RenderSeoDocumentOptions
): string {
  const canonical = resolveCanonical(
    seo.canonical || options.route,
    options.siteUrl
  );
  const metadata = renderHeadMetadata(seo, canonical, options.siteUrl);
  const summary = seo.summary || {
    heading: seo.title,
    text: seo.description
  };
  let html = replaceDocumentLang(source, seo.lang);
  html = replaceDocumentTitle(html, seo.title);
  html = removeSupersededHeadMetadata(html, metadata);
  html = html.replace(
    /<\/head>/i,
    () => `${metadata}\n</head>`
  );

  const interior = findAppInterior(html);

  if (!interior) return html;

  const content = renderAppStaticContent(
    options.staticContent,
    summary.heading,
    summary.text,
    options.page,
    options.route,
    options.staticData
  );

  return html.slice(0, interior.start) + "\n" + content + "\n" + html.slice(interior.end);
}

/**
 * Locates the explicitly closed app mount without rewriting the surrounding
 * HTML. Quoted attributes, comments, raw-text/RCDATA and inert templates
 * cannot create or close the real mount. Count only the mount's own tag:
 * other elements do not have to be balanced (e.g. HTML void elements).
 */
function findAppInterior(source: string) {
  const token = /<!--[\s\S]*?-->|<!(?:"[^"]*"|'[^']*'|[^'">])*?>|<(\/?)([a-z][a-z0-9:-]*)(?=[\s/>])((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
  const rawText = /^(?:script|style|textarea|title|xmp|iframe|noembed|noframes|noscript)$/;
  let mount: { tag: string; start: number } | undefined;
  let depth = 0;
  let templates = 0;
  let match: RegExpExecArray | null;

  while ((match = token.exec(source))) {
    const name = match[2]?.toLowerCase();
    if (!name) continue;
    const closing = match[1] === "/";
    if (!closing && (rawText.test(name) || name === "plaintext")) {
      if (name === "plaintext") return undefined;
      const end = new RegExp(`</${name}\\s*>`, "gi");
      end.lastIndex = token.lastIndex;
      const rawEnd = end.exec(source);
      if (!rawEnd) return undefined;
      token.lastIndex = end.lastIndex;
      continue;
    }

    if (name === "template") {
      templates = Math.max(0, templates + (closing ? -1 : 1));
      continue;
    }

    if (templates) continue;

    if (mount) {
      if (name === mount.tag) {
        depth += closing ? -1 : 1;
        if (depth === 0) return { start: mount.start, end: match.index };
      }
      continue;
    }

    if (closing || (name !== "div" && name !== "main")) continue;

    for (const attribute of (match[3] || "").matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      if (attribute[1]?.toLowerCase() !== "id") continue;
      if ((attribute[2] ?? attribute[3] ?? attribute[4]) === "app") {
        mount = { tag: name, start: token.lastIndex };
        depth = 1;
      }
      break;
    }
  }

  return undefined;
}

/** Discovers the static SEO pages. */
async function discoverStaticSeoPages(
  pagesRoot: string,
  options: DiscoverStaticSeoOptions
): Promise<StaticSeoPage[]> {
  const templates = await findPageTemplates(pagesRoot);
  // Wait for every config/hook to settle before disposal, even on failure.
  const groups = await Promise.allSettled(
    templates.map(async template => {
      const config = await loadPageConfig(template, options.loadConfigModule);

      if (!config?.seo && !config?.prerender) return [];

      const seo = normalizeSeoConfig(
        config.seo,
        `SEO config for page "${template.folder}"`
      );

      if (config.prerender && !seo) {
        throw new TypeError(
          `Page "${template.folder}" prerender requires a seo config`
        );
      }

      const pages: StaticSeoPage[] = [];
      const route = normalizeStaticRoute(
        config.path || folderToRoute(template.folder)
      );
      const isDynamic = /(^|\/)\[[^/]+\](\/|$)/.test(template.folder);
      const context = {
        page: template.folder,
        route,
        root: options.root
      };

      if (seo && route && !isDynamic && !config.prerender) {
        pages.push({
          page: template.folder,
          route,
          seo: resolvePageSeo(seo, route) || seo
        });
      }

      const entries = await resolveBuildSeoEntries(
        config.seo,
        seo,
        context,
        options.entries
      );

      for (const entry of entries) {
        const entryRoute = normalizeStaticRoute(entry.path);

        if (!entryRoute) continue;

        pages.push({
          page: template.folder,
          route: entryRoute,
          seo: entry
        });
      }

      if (config.prerender) {
        pages.push(...await resolvePrerenderPages(
          template,
          config.prerender,
          seo,
          route,
          options.root
        ));
      }

      return pages;
    })
  );

  return groups.flatMap(group => {
    if (group.status === "rejected") throw group.reason;
    return group.value;
  });
}

/** Resolves the prerender pages. */
async function resolvePrerenderPages(
  template: StaticSeoSource,
  prerender: PagePrerenderConfig,
  seo: SeoConfig | undefined,
  configuredRoute: string,
  root: string
): Promise<StaticSeoPage[]> {
  const entries = prerender.entries
    ? await prerender.entries()
    : configuredRoute
      ? [{ path: configuredRoute }]
      : [];

  if (!Array.isArray(entries)) {
    throw new TypeError(
      `Prerender entries for page "${template.folder}" must return an array`
    );
  }

  if (!entries.length) {
    throw new Error(
      `Prerender page "${template.folder}" needs at least one concrete entry`
    );
  }

  return entries.map((entry: PrerenderEntry, index) => {
    if (!entry || typeof entry !== "object") {
      throw new TypeError(
        `Prerender entry ${index} for page "${template.folder}" must be an object`
      );
    }

    const route = normalizeStaticRoute(entry.path);

    if (!route) {
      throw new TypeError(
        `Prerender entry ${index} for page "${template.folder}" must use a concrete path`
      );
    }

    const resolvedSeo = resolvePageSeo(seo, route);

    if (!resolvedSeo) {
      throw new TypeError(
        `Prerender entry "${route}" for page "${template.folder}" has no SEO metadata`
      );
    }

    return {
      page: template.folder,
      route,
      seo: resolvedSeo,
      renderPage: context => prerender.render({
        ...context,
        data: entry.data,
        root
      }),
      data: entry.data
    };
  });
}

/** Resolves the build SEO entries. */
async function resolveBuildSeoEntries(
  rawSeo: PageConfig["seo"],
  baseSeo: SeoConfig | undefined,
  context: SeoEntriesContext,
  globalHook: SeoEntriesHook | undefined
) {
  const rawEntries = await collectRawSeoEntries(
    rawSeo,
    context,
    globalHook
  );

  if (!rawEntries.length) return [];

  return normalizeSeoConfig({
    ...baseSeo,
    entries: rawEntries
  }, `SEO entries for page "${context.page}"`)?.entries as SeoRouteEntry[] || [];
}

/** Collects the raw SEO entries. */
async function collectRawSeoEntries(
  rawSeo: PageConfig["seo"],
  context: SeoEntriesContext,
  globalHook: SeoEntriesHook | undefined
) {
  const entries: unknown[] = [];
  const rawRecord = rawSeo as unknown as UnknownRecord | undefined;
  const rawValue = rawRecord?.entries;

  if (Array.isArray(rawValue)) {
    entries.push(...rawValue);
  }

  if (typeof rawValue === "function") {
    entries.push(...await runSeoEntriesHook(
      rawValue as SeoEntriesHook,
      context
    ));
  }

  if (globalHook) {
    entries.push(...await runSeoEntriesHook(globalHook, context));
  }

  return entries;
}

/** Runs the SEO entries hook. */
async function runSeoEntriesHook(
  hook: SeoEntriesHook,
  context: SeoEntriesContext
) {
  const result = await hook(context);

  if (result === undefined || result === null) return [];

  if (!Array.isArray(result)) {
    throw new TypeError(
      `SEO entries hook for page "${context.page}" must return an array`
    );
  }

  return result;
}

/** Finds the page templates. */
async function findPageTemplates(directory: string): Promise<StaticSeoSource[]> {
  const discovered = await findPageTemplateCandidates(directory, directory);
  const byFolder = new Map<string, StaticSeoSource>();

  for (const source of discovered) {
    const existing = byFolder.get(source.folder);

    if (!existing || source.type === "folder") {
      byFolder.set(source.folder, source);
    }
  }

  return [...byFolder.values()];
}

/** Finds the page template candidates. */
async function findPageTemplateCandidates(
  root: string,
  directory: string
): Promise<StaticSeoSource[]> {
  let entries;

  try {
    entries = await readdir(directory, {
      withFileTypes: true
    });
  } catch (error) {
    if (
      error instanceof Error
      && "code" in error
      && error.code === "ENOENT"
    ) {
      return [];
    }

    throw error;
  }

  const nested = await Promise.all(
    entries.map(async entry => {
      const path = join(directory, entry.name);

      if (entry.isDirectory()) {
        return findPageTemplateCandidates(root, path);
      }

      if (!entry.isFile()) return [];

      if (entry.name === "index.html") {
        const folder = relative(root, directory)
          .split(sep)
          .join("/");

        return [{
          folder,
          path,
          type: "folder" as const
        }];
      }

      if (entry.name.endsWith(VD_SINGLE_FILE.EXTENSION)) {
        const folder = relative(
          root,
          path.slice(0, -VD_SINGLE_FILE.EXTENSION.length)
        ).split(sep).join("/");

        return [{
          folder,
          path,
          type: "single-file" as const
        }];
      }

      return [];
    })
  );

  return nested.flat();
}

/**
 * One isolated source module graph per SEO pass. Native ESM caches child
 * modules for the process lifetime, even if the entry URL has a new mtime.
 * A fresh Vite server-side runner evaluates current local JS/TS dependencies
 * once per build (including imports invoked later inside prerender hooks).
 * External Node/package modules retain ordinary external module semantics.
 */
function createBuildConfigLoader(root: string) {
  let server: Promise<ViteDevServer> | undefined;

  return {
    async load(path: string): Promise<{ default?: PageConfig }> {
      server ||= import("vite").then(({ createServer }) => createServer({
        root,
        configFile: false,
        envFile: false,
        mode: "production",
        appType: "custom",
        logLevel: "silent",
        server: {
          middlewareMode: true,
          watch: null,
          hmr: false,
          ws: false
        },
        optimizeDeps: { noDiscovery: true, include: [] }
      }));

      return (await server).ssrLoadModule(path);
    },
    async close() {
      const active = await server?.catch(() => undefined);
      await active?.close();
    }
  };
}

/** Loads the page config. */
async function loadPageConfig(
  source: StaticSeoSource,
  loadModule: DiscoverStaticSeoOptions["loadConfigModule"]
): Promise<PageConfig | undefined> {
  if (source.type === "single-file") {
    return loadSingleFilePageConfig(source.path);
  }

  const pageDirectory = dirname(source.path);

  for (const filename of VD_RESOURCE_ADAPTER.FILES.CONFIG_VARIANTS) {
    const path = join(pageDirectory, filename);

    try {
      await stat(path);
    } catch (error) {
      if (
        error instanceof Error
        && "code" in error
        && error.code === "ENOENT"
      ) {
        continue;
      }

      throw error;
    }

    // Do not swallow an ENOENT from an existing config or its dependency.
    return (await loadModule(path)).default;
  }

  return undefined;
}

/** Loads the single file page config. */
async function loadSingleFilePageConfig(
  path: string
): Promise<PageConfig | undefined> {
  const source = await readFile(path, "utf8");
  const descriptor = parseVeloDomSingleFile(source, path);

  if (!descriptor.config) return undefined;

  const module = await import(
    `data:text/javascript;charset=utf-8,${encodeURIComponent(descriptor.config)}`
  );

  return module.default as PageConfig | undefined;
}

/** Deduplicates the pages. */
function dedupePages(pages: StaticSeoPage[]) {
  const byRoute = new Map<string, StaticSeoPage>();

  for (const page of pages) {
    if (byRoute.has(page.route)) {
      throw new Error(
        `Duplicate static SEO route "${page.route}" in page configs`
      );
    }

    byRoute.set(page.route, page);
  }

  return [...byRoute.values()];
}

/** Resolves the static content. */
async function resolveStaticContent(
  page: StaticSeoPage,
  options: {
    root: string;
    renderPage?: SeoStaticRenderHook;
  }
): Promise<SeoStaticContent | undefined> {
  const renderPage = page.renderPage || options.renderPage;

  if (!renderPage) return undefined;

  const result = await renderPage({
    page: page.page,
    route: page.route,
    root: options.root,
    seo: page.seo,
    data: page.data
  });

  if (result === undefined || result === null) return undefined;

  const content = typeof result === "string"
    ? {
      html: result
    }
    : result;

  if (
    typeof content !== "object"
    || typeof content.html !== "string"
  ) {
    throw new TypeError(
      `Static SEO render hook for "${page.route}" must return HTML or a static content object`
    );
  }

  if (!content.html.trim()) return undefined;

  if (
    content.mode !== undefined
    && content.mode !== "replace"
    && content.mode !== "append"
  ) {
    throw new TypeError(
      `Static SEO render hook for "${page.route}" returned unsupported mode "${String(content.mode)}"`
    );
  }

  assertSafeStaticContent(content.html, page.route);

  return {
    html: content.html.trim(),
    mode: content.mode,
    hydration: content.hydration === false
      ? false
      : "client-takeover"
  };
}

/** Normalizes the static route. */
function normalizeStaticRoute(value: string) {
  const route = String(value || "").trim();

  if (
    !route.startsWith("/")
    || route.includes("..")
    || /[:*[\]?#]/.test(route)
  ) {
    return "";
  }

  if (route === "/") return route;

  return route.replace(/\/{2,}/g, "/").replace(/\/+$/, "");
}

/** Performs the internal `folderToRoute()` operation. */
function folderToRoute(folder: string) {
  return folder === "home" ? "/" : `/${folder}`;
}

/** Resolves the route output. */
function resolveRouteOutput(outDir: string, route: string) {
  if (route === "/") return join(outDir, "index.html");

  return join(
    outDir,
    ...route.slice(1).split("/"),
    "index.html"
  );
}

/** Preserves the document defaults. */
function preserveDocumentDefaults(
  source: string,
  title: string,
  lang: string
) {
  return source.replace(/<html\b([^>]*)>/i, (_match, attributes) => {
    const cleaned = String(attributes)
      .replace(
        new RegExp(`\\s${VD_SEO.DEFAULT_TITLE_ATTRIBUTE}=(["']).*?\\1`, "i"),
        ""
      )
      .replace(
        new RegExp(`\\s${VD_SEO.DEFAULT_LANG_ATTRIBUTE}=(["']).*?\\1`, "i"),
        ""
      );

    return [
      "<html",
      cleaned,
      ` ${VD_SEO.DEFAULT_TITLE_ATTRIBUTE}="${escapeAttribute(title)}"`,
      ` ${VD_SEO.DEFAULT_LANG_ATTRIBUTE}="${escapeAttribute(lang)}">`
    ].join("");
  });
}

/** Replaces the document lang. */
function replaceDocumentLang(source: string, lang: string | undefined) {
  if (!lang) return source;

  return source.replace(/<html\b([^>]*)>/i, (_match, attributes) => {
    const cleaned = String(attributes).replace(
      /\slang=(["']).*?\1/i,
      ""
    );

    return `<html${cleaned} lang="${escapeAttribute(lang)}">`;
  });
}

/** Replaces the document title. */
function replaceDocumentTitle(source: string, title: string) {
  const value = `<title>${escapeText(title)}</title>`;

  if (/<title\b[^>]*>[\s\S]*?<\/title>/i.test(source)) {
    return source.replace(
      /<title\b[^>]*>[\s\S]*?<\/title>/i,
      () => value
    );
  }

  return source.replace(/<\/head>/i, () => `${value}\n</head>`);
}

/**
 * Keeps unrelated author-provided head nodes, while page-owned SEO keys have
 * exactly one value. Match whole quoted tags and skip raw text/comments.
 */
function removeSupersededHeadMetadata(source: string, metadata: string) {
  const token = /<!--[\s\S]*?-->|<(script|style)\b(?:"[^"]*"|'[^']*'|[^'">])*?>[\s\S]*?<\/\1\s*>|<(meta|link)\b(?:"[^"]*"|'[^']*'|[^'">])*?>/gi;
  const identity = (tag: string, kind: string | undefined) => {
    if (!kind) return undefined;
    const attributes = new Map<string, string>();
    const body = tag.slice(kind.length + 1, -1);
    for (const match of body.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      attributes.set((match[1] ?? "").toLowerCase(), match[2] ?? match[3] ?? match[4] ?? "");
    }
    if (kind.toLowerCase() === "meta") {
      const name = attributes.get("name");
      const property = attributes.get("property");
      return name ? `name:${name.toLowerCase()}`
        : property ? `property:${property.toLowerCase()}` : undefined;
    }
    const rel = attributes.get("rel")?.toLowerCase();
    if (rel === "canonical") return "link:canonical";
    const lang = attributes.get("hreflang");
    if (rel === "alternate" && lang) return `link:alternate:${lang.toLowerCase()}`;
    return undefined;
  };
  const keys = new Set<string>();
  for (const match of metadata.matchAll(token)) {
    const key = identity(match[0], match[2]);
    if (key) keys.add(key);
  }
  return source.replace(/(<head\b[^>]*>)([\s\S]*?)(<\/head>)/i,
    (_head, start: string, content: string, end: string) =>
      start + content.replace(token, (tag, raw, kind) => {
        if (raw) return tag;
        const key = identity(tag, kind);
        return key && keys.has(key) ? "" : tag;
      }) + end);
}

/** Renders the head metadata. */
function renderHeadMetadata(
  seo: SeoMetadata,
  canonical: string,
  siteUrl?: string
) {
  const tags = [
    renderMeta("name", "description", seo.description),
    renderMeta("name", "robots", seo.robots),
    renderMeta("name", "keywords", seo.keywords?.join(", "))
  ];
  const graph = seo.openGraph || {};

  if (canonical) {
    tags.push(
      `<link rel="canonical" href="${escapeAttribute(canonical)}" ${VD_SEO.MANAGED_ATTRIBUTE}>`
    );
  }

  tags.push(...renderAlternateLinks(seo.alternates, canonical, siteUrl));

  tags.push(
    renderMeta("property", "og:title", graph.title || seo.title),
    renderMeta(
      "property",
      "og:description",
      graph.description || seo.description
    ),
    renderMeta("property", "og:type", graph.type),
    renderMeta("property", "og:url", graph.url || canonical),
    renderMeta("property", "og:image", graph.image),
    renderMeta("property", "og:image:alt", graph.imageAlt)
  );

  if (seo.twitter) {
    tags.push(
      renderMeta("name", "twitter:card", seo.twitter.card),
      renderMeta(
        "name",
        "twitter:title",
        seo.twitter.title || seo.title
      ),
      renderMeta(
        "name",
        "twitter:description",
        seo.twitter.description || seo.description
      ),
      renderMeta("name", "twitter:image", seo.twitter.image),
      renderMeta(
        "name",
        "twitter:image:alt",
        seo.twitter.imageAlt
      )
    );
  }

  if (seo.jsonLd) {
    tags.push(
      `<script type="${VD_SEO.JSON_LD_TYPE}" ${VD_SEO.MANAGED_ATTRIBUTE}>${
        JSON.stringify(seo.jsonLd).replace(/</g, "\\u003c")
      }</script>`
    );
  }

  return tags.filter(Boolean).join("\n");
}

/** Renders the meta. */
function renderMeta(
  attribute: "name" | "property",
  key: string,
  content: string | undefined
) {
  if (!content) return "";

  return `<meta ${attribute}="${escapeAttribute(key)}" content="${escapeAttribute(content)}" ${VD_SEO.MANAGED_ATTRIBUTE}>`;
}

/** Renders the alternate links. */
function renderAlternateLinks(
  alternates: Record<string, string> | undefined,
  canonical: string,
  siteUrl?: string
) {
  if (!alternates) return [];

  return Object.entries(alternates).map(([lang, href]) => {
    const localizedHref = href.startsWith("/") && siteUrl
      ? resolveCanonical(href, siteUrl)
      : resolveAlternateHref(href, canonical);

    return `<link rel="alternate" hreflang="${escapeAttribute(lang)}" href="${escapeAttribute(localizedHref)}" ${VD_SEO.MANAGED_ATTRIBUTE}>`;
  });
}

/** Resolves the alternate href. */
function resolveAlternateHref(href: string, canonical: string) {
  if (!canonical) return href;

  try {
    return new URL(href, canonical).href;
  } catch {
    return href;
  }
}

/** Renders the summary. */
function renderSummary(heading: string, text: string) {
  return [
    `<section ${VD_SEO.FALLBACK_ATTRIBUTE} aria-label="Page summary">`,
    `  <h1>${escapeText(heading)}</h1>`,
    `  <p>${escapeText(text)}</p>`,
    "</section>"
  ].join("\n");
}

/** Renders the app static content. */
function renderAppStaticContent(
  staticContent: SeoStaticContent | undefined,
  heading: string,
  text: string,
  page: string | undefined,
  route: string | undefined,
  data: unknown
) {
  const dataTransfer = page && route
    ? renderPageDataTransfer(page, route, data)
    : "";

  if (!staticContent?.html) {
    return `${renderSummary(heading, text)}${dataTransfer}`;
  }

  const staticHtml = renderStaticContent(staticContent);

  if (staticContent.mode === "append") {
    return [
      renderSummary(heading, text),
      staticHtml,
      dataTransfer
    ].join("\n");
  }

  return `${staticHtml}${dataTransfer}`;
}

/** Renders the static content. */
function renderStaticContent(staticContent: SeoStaticContent) {
  const hydration = staticContent.hydration === false
    ? ""
    : ` ${VD_SEO.STATIC_HYDRATION_ATTRIBUTE}="client-takeover"`;

  return [
    `<section ${VD_SEO.STATIC_CONTENT_ATTRIBUTE}${hydration} aria-label="Static page content">`,
    staticContent.html,
    "</section>"
  ].join("\n");
}

/** Validates the safe static content. */
function assertSafeStaticContent(html: string, route: string) {
  if (/<\/?script\b/i.test(html)) {
    throw new Error(
      `Static SEO render hook for "${route}" must not return script tags; use seo.jsonLd or the application shell instead`
    );
  }
}

/** Resolves the canonical. */
function resolveCanonical(
  value: string | undefined,
  siteUrl: string | undefined
) {
  const base = normalizeSiteUrl(siteUrl);

  if (!value) return "";

  if (!base) return value;

  try {
    // A logical route starts at the application's mount, not the host root.
    // Leave absolute URLs and protocol-relative URLs under normal URL rules.
    const reference = value.startsWith("/") && !value.startsWith("//") ? `.${value}` : value;
    return new URL(reference, `${base}/`).href;
  } catch {
    return value;
  }
}

/** Normalizes the site URL. */
function normalizeSiteUrl(value: string | undefined) {
  if (!value) return "";

  try {
    const url = new URL(value);

    if (!["http:", "https:"].includes(url.protocol)) return "";

    return url.href.replace(/\/+$/, "");
  } catch {
    return "";
  }
}

/** Creates the sitemap. */
function createSitemap(siteUrl: string, routes: string[]) {
  const urls = routes
    .map(route => (
      `  <url><loc>${escapeText(resolveCanonical(route, siteUrl))}</loc></url>`
    ))
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls,
    "</urlset>",
    ""
  ].join("\n");
}

/** Creates the robots. */
function createRobots(siteUrl: string, includeSitemap: boolean) {
  const lines = [
    "User-agent: *",
    "Allow: /"
  ];

  if (includeSitemap) {
    lines.push(`Sitemap: ${siteUrl}/sitemap.xml`);
  }

  return `${lines.join("\n")}\n`;
}

/** Evaluates the `isIndexable()` condition for the supplied input. */
function isIndexable(seo: SeoMetadata) {
  return !seo.robots?.toLowerCase().includes("noindex");
}

/** Reads the document title. */
function readDocumentTitle(source: string) {
  return source.match(
    /<title\b[^>]*>([\s\S]*?)<\/title>/i
  )?.[1]?.trim() || "";
}

/** Reads the document lang. */
function readDocumentLang(source: string) {
  return source.match(
    /<html\b[^>]*\slang=(["'])(.*?)\1/i
  )?.[2] || "";
}

/** Escapes the text. */
function escapeText(value: string) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Escapes the attribute. */
function escapeAttribute(value: string) {
  return escapeText(value)
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Validates the inside root. */
function assertInsideRoot(
  target: string,
  root: string,
  label: string
) {
  const resolvedTarget = resolve(target);
  const resolvedRoot = resolve(root);

  if (
    resolvedTarget !== resolvedRoot
    && !resolvedTarget.startsWith(`${resolvedRoot}${sep}`)
  ) {
    throw new Error(
      `${label} must stay inside "${resolvedRoot}"`
    );
  }
}
