import assert from "node:assert/strict";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import {
  join
} from "node:path";
import {
  tmpdir
} from "node:os";
import test from "node:test";
import {
  generateStaticSeoPages,
  renderSeoDocument
} from "../../../packages/velodom/src/vite-plugin/seo-renderer.ts";
import {
  structuredDataFixtures
} from "../../test-support/structured-data-fixtures.js";

const shell = `<!doctype html>
<html lang="en">
<head><title>VeloDom</title></head>
<body><div id="app"></div><script src="/app.js"></script></body>
</html>`;

test("static SEO renderer emits metadata and visible fallback content", () => {
  const html = renderSeoDocument(shell, {
    title: "Guide & Examples",
    description: "Learn <VeloDom> safely.",
    canonical: "/guide",
    alternates: {
      en: "/guide",
      ar: "/ar/guide"
    },
    lang: "ar",
    keywords: ["VeloDom", "HTML first"],
    openGraph: {
      type: "article"
    },
    summary: {
      heading: "A concise guide",
      text: "Server-delivered content for visitors and crawlers."
    },
    jsonLd: {
      "@context": "https://schema.org",
      name: "</script><script>alert(1)</script>"
    }
  }, {
    siteUrl: "https://example.com"
  });

  assert.match(html, /<title>Guide &amp; Examples<\/title>/);
  assert.match(html, /content="Learn &lt;VeloDom&gt; safely\."/);
  assert.match(html, /href="https:\/\/example\.com\/guide"/);
  assert.match(
    html,
    /rel="alternate" hreflang="ar" href="https:\/\/example\.com\/ar\/guide"/
  );
  assert.match(html, /data-vd-seo-fallback/);
  assert.match(html, /<h1>A concise guide<\/h1>/);
  assert.match(html, /lang="ar"/);
  assert.match(html, /data-vd-default-title="VeloDom"/);
  assert.doesNotMatch(
    html,
    /<\/script><script>alert\(1\)<\/script>/
  );
  assert.match(html, /\\u003c\/script>/);
});

test("static SEO renderer falls back to title and description summary", () => {
  const html = renderSeoDocument(shell, {
    title: "Fallback title",
    description: "Fallback description"
  });

  assert.match(html, /<h1>Fallback title<\/h1>/);
  assert.match(html, /<p>Fallback description<\/p>/);
});

test("static SEO renderer emits structured-data fixture arrays", () => {
  const jsonLd = structuredDataFixtures.map(fixture => fixture.jsonLd);
  const html = renderSeoDocument(shell, {
    title: "Structured content",
    description: "Page with multiple JSON-LD records",
    jsonLd
  });

  assert.match(html, /application\/ld\+json/);
  assert.match(html, /"@type":"WebSite"/);
  assert.match(html, /"@type":"BlogPosting"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /"@type":"FAQPage"/);
  assert.match(html, /"@type":"Product"/);
});

test("static SEO renderer can replace fallback with static app content", () => {
  const html = renderSeoDocument(shell, {
    title: "Static article",
    description: "Server-delivered article preview"
  }, {
    staticContent: {
      html: "<article><h1>Static article</h1><p>Rendered at build time.</p></article>"
    }
  });

  assert.match(html, /data-vd-static-content/);
  assert.match(html, /data-vd-static-hydration="client-takeover"/);
  assert.match(html, /<article><h1>Static article<\/h1>/);
  assert.doesNotMatch(html, /data-vd-seo-fallback/);
});

test("static SEO renderer resolves async page entry hooks", async () => {
  const root = await mkdtemp(join(tmpdir(), "velodom-seo-hook-"));

  try {
    await mkdir(join(root, "dist"), {
      recursive: true
    });
    await mkdir(join(root, "src", "pages", "blog", "posts", "[id]"), {
      recursive: true
    });
    await writeFile(join(root, "dist", "index.html"), shell);
    await writeFile(
      join(root, "src", "pages", "blog", "posts", "[id]", "index.html"),
      "<main>Post</main>"
    );
    await writeFile(
      join(root, "src", "pages", "blog", "posts", "[id]", "config.js"),
      `
        export default {
          seo: {
            title: "Post",
            description: "Post fallback",
            entries: async ({ page, route }) => [{
              path: "/blog/posts/7",
              title: "CMS post",
              description: page + " " + route,
              summary: {
                heading: "CMS post",
                text: "Loaded from a hook"
              }
            }]
          }
        };
      `
    );

    const result = await generateStaticSeoPages({
      root,
      outDir: "dist",
      siteUrl: "https://example.org/project/"
    });
    const html = await readFile(
      join(root, "dist", "blog", "posts", "7", "index.html"),
      "utf8"
    );

    assert.deepEqual(result.routes, [
      "/blog/posts/7"
    ]);
    assert.match(html, /<title>CMS post<\/title>/);
    assert.match(html, /Loaded from a hook/);
    const publicUrl = "https://example.org/project/blog/posts/7";
    assert.ok(html.includes(`rel="canonical" href="${publicUrl}"`));
    assert.ok((await readFile(join(root, "dist/sitemap.xml"), "utf8")).includes(`<loc>${publicUrl}</loc>`));
  } finally {
    await rm(root, {
      recursive: true,
      force: true
    });
  }
});

test("static SEO renderer invokes optional full-content render hooks", async () => {
  const root = await mkdtemp(join(tmpdir(), "velodom-seo-content-"));

  try {
    await mkdir(join(root, "dist"), {
      recursive: true
    });
    await mkdir(join(root, "src", "pages", "docs"), {
      recursive: true
    });
    await writeFile(join(root, "dist", "index.html"), shell);
    await writeFile(
      join(root, "src", "pages", "docs", "index.html"),
      "<main>Docs</main>"
    );
    await writeFile(
      join(root, "src", "pages", "docs", "config.js"),
      `
        export default {
          path: "/docs",
          seo: {
            title: "Docs",
            description: "Documentation page"
          }
        };
      `
    );

    const result = await generateStaticSeoPages({
      root,
      outDir: "dist",
      renderPage: ({ page, route, seo }) => ({
        html: "<article><h1>" + seo.title + "</h1><p>" + page + " " + route + "</p></article>"
      })
    });
    const html = await readFile(
      join(root, "dist", "docs", "index.html"),
      "utf8"
    );

    assert.deepEqual(result.routes, [
      "/docs"
    ]);
    assert.match(html, /data-vd-static-content/);
    assert.match(html, /client-takeover/);
    assert.match(html, /<p>docs \/docs<\/p>/);
  } finally {
    await rm(root, {
      recursive: true,
      force: true
    });
  }
});

test("static SEO renderer emits complete routes from page prerender entries", async () => {
  const root = await mkdtemp(join(tmpdir(), "velodom-prerender-"));

  try {
    await mkdir(join(root, "dist"), {
      recursive: true
    });
    await mkdir(join(root, "src", "pages", "blog", "[slug]"), {
      recursive: true
    });
    await writeFile(join(root, "dist", "index.html"), shell);
    await writeFile(
      join(root, "src", "pages", "blog", "[slug]", "index.html"),
      "<main>Blog post</main>"
    );
    await writeFile(
      join(root, "src", "pages", "blog", "[slug]", "config.js"),
      `
        export default {
          path: "/blog/:slug",
          seo: {
            title: "Blog",
            description: "Blog post"
          },
          prerender: {
            entries: async () => [
              { path: "/blog/html-first", data: { title: "HTML First" } },
              { path: "/blog/compiler-first", data: { title: "Compiler First" } }
            ],
            render: ({ data }) => ({
              html: "<article><h1>" + data.title + "</h1></article>",
              mode: "replace"
            })
          }
        };
      `
    );

    const result = await generateStaticSeoPages({
      root,
      outDir: "dist"
    });
    const html = await readFile(
      join(root, "dist", "blog", "html-first", "index.html"),
      "utf8"
    );

    assert.deepEqual(result.routes, [
      "/blog/html-first",
      "/blog/compiler-first"
    ]);
    assert.match(html, /data-vd-static-content/);
    assert.match(html, /data-vd-page-data-page="blog\/\[slug\]"/);
    assert.match(html, /data-vd-page-data-route="\/blog\/html-first"/);
    assert.match(html, /\{"title":"HTML First"\}/);
    assert.match(html, /<h1>HTML First<\/h1>/);
    assert.doesNotMatch(html, /data-vd-seo-fallback/);
  } finally {
    await rm(root, {
      recursive: true,
      force: true
    });
  }
});

test("static SEO renderer rejects script tags from content hooks", async () => {
  const root = await mkdtemp(join(tmpdir(), "velodom-seo-unsafe-"));

  try {
    await mkdir(join(root, "dist"), {
      recursive: true
    });
    await mkdir(join(root, "src", "pages", "unsafe"), {
      recursive: true
    });
    await writeFile(join(root, "dist", "index.html"), shell);
    await writeFile(
      join(root, "src", "pages", "unsafe", "index.html"),
      "<main>Unsafe</main>"
    );
    await writeFile(
      join(root, "src", "pages", "unsafe", "config.js"),
      `
        export default {
          seo: {
            title: "Unsafe",
            description: "Unsafe page"
          }
        };
      `
    );

    await assert.rejects(
      generateStaticSeoPages({
        root,
        outDir: "dist",
        renderPage: () => "<script>alert(1)</script>"
      }),
      /must not return script tags/
    );
  } finally {
    await rm(root, {
      recursive: true,
      force: true
    });
  }
});

test("static SEO renderer reads single-file page config blocks", async () => {
  const root = await mkdtemp(join(tmpdir(), "vd-seo-sfc-"));

  try {
    const shell = "<html><head><title>VeloDom</title></head><body><div id=\"app\"></div></body></html>";
    await mkdir(join(root, "dist"), {
      recursive: true
    });
    await writeFile(join(root, "dist", "index.html"), shell);
    await mkdir(join(root, "src", "pages"), {
      recursive: true
    });
    await writeFile(
      join(root, "src", "pages", "about.vd"),
      `
        <template>
          <main>
            <h1>About</h1>
          </main>
        </template>
        <config>
          export default {
            path: "/about",
            seo: {
              title: "About VeloDom",
              description: "Single-file SEO page.",
              summary: {
                heading: "About VeloDom",
                text: "Generated from a .vd config block."
              }
            }
          };
        </config>
      `
    );

    const result = await generateStaticSeoPages({
      root,
      outDir: "dist"
    });
    const html = await readFile(
      join(root, "dist", "about", "index.html"),
      "utf8"
    );

    assert.deepEqual(result.routes, [
      "/about"
    ]);
    assert.match(html, /<title>About VeloDom<\/title>/);
    assert.match(html, /Generated from a \.vd config block\./);
  } finally {
    await rm(root, {
      recursive: true,
      force: true
    });
  }
});

test("static SEO renderer transpiles self-contained TypeScript page config", async () => {
  const root = await mkdtemp(join(tmpdir(), "vd-seo-ts-config-"));

  try {
    await mkdir(join(root, "dist"), {
      recursive: true
    });
    await mkdir(join(root, "src", "pages", "typed"), {
      recursive: true
    });
    await writeFile(join(root, "dist", "index.html"), shell);
    await writeFile(
      join(root, "src", "pages", "typed", "index.html"),
      "<main>Typed config</main>"
    );
    await writeFile(
      join(root, "src", "pages", "typed", "config.ts"),
      `
        import type { PageConfig } from "velodom";

        export default {
          path: "/typed",
          seo: {
            title: "Typed config",
            description: "SEO loaded from TypeScript configuration."
          }
        } satisfies PageConfig;
      `
    );

    const result = await generateStaticSeoPages({
      root,
      outDir: "dist"
    });
    const html = await readFile(
      join(root, "dist", "typed", "index.html"),
      "utf8"
    );

    assert.deepEqual(result.routes, ["/typed"]);
    assert.match(html, /<title>Typed config<\/title>/);
    assert.match(html, /SEO loaded from TypeScript configuration/);
  } finally {
    await rm(root, {
      recursive: true,
      force: true
    });
  }
});

test("static route SEO overrides duplicate shell metadata and preserves unrelated nodes", () => {
  const source = shell.replace("</head>", `
    <meta NAME=description content="Default > text">
    <META content='Old' name='description' />
    <meta name="viewport" content="width=device-width">
    <meta property="og:title" content="Old">
    <link href="/old" rel='canonical'>
    <link rel="alternate" hreflang="ar" href="/old-ar">
    <link rel="alternate" type="application/rss+xml" href="/feed">
    <!-- <meta name="description" content="comment"> -->
    <script>const example = '<meta name="description" content="literal">';</script>
    </head>`);
  const html = renderSeoDocument(source, {
    title: "New", description: "New desc", canonical: "/new",
    alternates: { ar: "/ar/new" }
  }, {siteUrl: "https://example.com"});
  assert.doesNotMatch(html, /Default > text|content='Old'|content="Old"|href="\/old(?:-ar)?"/);
  assert.match(html, /name="viewport"/);
  assert.match(html, /href="\/feed"/);
  assert.match(html, /<!-- <meta name="description" content="comment"> -->/);
  assert.match(html, /const example = '<meta name="description" content="literal">'/);
  assert.equal((html.match(/name="description" content="New desc"/g) || []).length, 1);
  assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
});

test("static SEO replaces the complete app interior, ignoring inert and raw text tags", () => {
  for (const tag of ["div", "main"]) {
    const before = '<aside id="before">Keep before</aside>';
    const after = '<footer id="after">Keep after</footer>';
    const opening = `<${tag} class="boot" data-name="x > y" ID = app>`;
    const source = shell.replace('<div id="app"></div>', [
      '<!-- <div id="app">comment</div> -->',
      '<template><div id="app">inert</div></template>',
      '<div data-id="app" title="id=app">Not root</div>',
      before,
      opening,
      `<${tag}><div>Nested boot</div></${tag}>`,
      `<!-- </${tag}> -->`,
      `<script>const sample = "</${tag}>";</script>`,
      `<textarea></${tag}></textarea>`,
      '<template><div>inert nested template</div></template>',
      '<p id="stale-sibling">Old boot sibling</p>',
      `</${tag}>`,
      after
    ].join("\n"));
    const html = renderSeoDocument(source, {
      title: "Price $1",
      description: "Literal $& remains"
    });
    const start = html.indexOf(opening);
    const end = html.indexOf(after);
    const inner = html.slice(start + opening.length, end);
    assert.ok(start >= 0 && end >= 0);
    assert.match(inner, /<section data-vd-seo-fallback/);
    assert.match(inner, /<h1>Price \$1<\/h1>/);
    assert.ok(inner.includes("Literal $&amp; remains"));
    assert.doesNotMatch(inner, /Nested boot|Old boot sibling|inert nested template|const sample/);
    assert.equal((inner.match(new RegExp(`</${tag}>`, "g")) || []).length, 1);
    assert.ok(html.includes(before));
    assert.ok(html.includes('<!-- <div id="app">comment</div> -->'));
    assert.ok(html.includes('<template><div id="app">inert</div></template>'));
    assert.ok(html.includes('<div data-id="app" title="id=app">Not root</div>'));
    assert.match(html, /<title>Price \$1<\/title>/);
  }
});

test("same-process Vite builds refresh transitive config dependencies and hook-time imports", async () => {
  const { build } = await import("vite");
  const { velodom } = await import("../../../packages/velodom/src/vite-plugin/index.ts");
  const root = await mkdtemp(join(tmpdir(), "velodom-seo-repeat-"));
  const home = join(root, "src", "pages", "home");
  try {
    await mkdir(home, { recursive: true });
    await writeFile(join(root, "package.json"), '{"type":"module","private":true}');
    await writeFile(join(root, "index.html"), shell
      .replace('<div id="app"></div>', '<div id="app"><div>Nested boot</div><p id="stale-sibling">Old boot sibling</p></div>')
      .replace('<script src="/app.js"></script>', '<script type="module" src="/src/main.js"></script>'));
    await writeFile(join(root, "src", "main.js"), 'import config from "./pages/home/config.js"; document.body.dataset.title = config.seo.title;');
    await writeFile(join(home, "index.html"), "<main>Home</main>");
    const dependency = join(root, "src", "title-value.js");
    await writeFile(dependency, 'export const title = "Version one";');
    await writeFile(join(root, "src", "title.js"), 'export { title } from "./title-value.js";');
    await writeFile(join(root, "src", "hook-value.js"), 'export const summary = "Hook one";');
    await writeFile(join(home, "config.js"), `
      import { title } from "../../title.js";
      export default {
        path: "/",
        seo: { title, description: title },
        prerender: {
          entries: async () => [{path: "/", data: {title}}],
          render: async ({data}) => {
            const {summary} = await import("../../hook-value.js");
            return "<article>" + data.title + ": " + summary + "</article>";
          }
        }
      };
    `);
    const plugin = velodom();
    const config = {
      root, configFile: false, logLevel: "silent", plugins: [plugin],
      build: { outDir: "dist", emptyOutDir: true }
    };
    await build(config);
    const first = await readFile(join(root, "dist", "index.html"), "utf8");
    assert.match(first, /<title>Version one<\/title>/);
    assert.match(first, /Version one: Hook one/);
    assert.doesNotMatch(first, /stale-sibling|Nested boot/);
    await writeFile(dependency, 'export const title = "Version two";');
    await writeFile(join(root, "src", "hook-value.js"), 'export const summary = "Hook two";');
    await build(config);
    const second = await readFile(join(root, "dist", "index.html"), "utf8");
    assert.match(second, /<title>Version two<\/title>/);
    assert.match(second, /property="og:title" content="Version two"/);
    assert.match(second, /Version two: Hook two/);
    assert.doesNotMatch(second, /Version one|Hook one|stale-sibling|Nested boot/);
    const { readdir } = await import("node:fs/promises");
    const files = await readdir(join(root, "dist", "assets"));
    const client = (await Promise.all(files.filter(file => file.endsWith(".js"))
      .map(file => readFile(join(root, "dist", "assets", file), "utf8")))).join("\n");
    assert.match(client, /Version two/);
    assert.doesNotMatch(client, /Version one/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("TypeScript SEO configs resolve source imports in repeated builds", async () => {
  const root = await mkdtemp(join(tmpdir(), "velodom-seo-ts-import-"));
  const page = join(root, "src", "pages", "typed");
  try {
    await mkdir(page, { recursive: true });
    await mkdir(join(root, "dist"));
    await writeFile(join(page, "index.html"), "<main>Typed</main>");
    await writeFile(join(page, "config.ts"), `
      import { title } from "../title.ts";
      import type { PageConfig } from "velodom";
      export default { path: "/typed", seo: { title, description: title } } satisfies PageConfig;
    `);
    const dependency = join(root, "src", "pages", "title.ts");
    for (const title of ["Typed one", "Typed two"]) {
      await writeFile(dependency, `export const title: string = "${title}";`);
      await writeFile(join(root, "dist", "index.html"), shell);
      await generateStaticSeoPages({root, outDir: "dist"});
      const html = await readFile(join(root, "dist", "typed", "index.html"), "utf8");
      assert.ok(html.includes(`<title>${title}</title>`));
    }
  } finally {
    await rm(root, {recursive: true, force: true});
  }
});

test("SEO loader propagates missing file errors and recovers after an async render hook fails", async () => {
  const root = await mkdtemp(join(tmpdir(), "velodom-seo-recover-"));
  const page = join(root, "src", "pages", "home");
  try {
    await mkdir(page, {recursive: true});
    await mkdir(join(root, "dist"));
    await writeFile(join(root, "package.json"), '{"type":"module"}');
    await writeFile(join(page, "index.html"), "<main>Home</main>");
    const config = join(page, "config.js");
    await writeFile(join(root, "dist", "index.html"), shell);
    await writeFile(config, `
      import { readFile } from "node:fs/promises";
      const value = await readFile(new URL("./missing.txt", import.meta.url), "utf8");
      export default { seo: { title: value, description: value } };
    `);
    await assert.rejects(generateStaticSeoPages({root, outDir: "dist"}), /ENOENT.*missing.txt/);
    await writeFile(config, `
      export default {
        seo: { title: "Home", description: "Description" },
        prerender: { render: async () => {
          await Promise.resolve();
          throw new Error("render failure");
        } }
      };
    `);
    await assert.rejects(generateStaticSeoPages({root, outDir: "dist"}), /render failure/);
    await writeFile(config, 'export default { seo: { title: "Recovered", description: "Okay" } };');
    await generateStaticSeoPages({root, outDir: "dist"});
    assert.match(await readFile(join(root, "dist", "index.html"), "utf8"), /<title>Recovered<\/title>/);
  } finally {
    await rm(root, {recursive: true, force: true});
  }
});

test("static SEO prepares the invariant document defaults only once for multiple routes", async () => {
  const root = await mkdtemp(join(tmpdir(), "velodom-seo-shell-reuse-"));
  const source = shell.replace('<html lang="en">', '<html lang="en" data-vd-default-title="stale" data-vd-default-lang="stale">');
  const entries = [
    { path: "/one", title: "One", description: "First", lang: "en" },
    { path: "/two", title: "Two", description: "Second", lang: "ar" },
    { path: "/three", title: "Three", description: "Third", lang: "fr" }
  ];
  const replace = RegExp.prototype[Symbol.replace];
  let defaultScans = 0;
  try {
    await mkdir(join(root, "dist"), { recursive: true });
    await mkdir(join(root, "src", "pages", "posts"), { recursive: true });
    await writeFile(join(root, "dist", "index.html"), source);
    await writeFile(join(root, "src", "pages", "posts", "[id].vd"), `<template><main>Post</main></template><config>export default {seo:{title:"Post",description:"Fallback",entries:${JSON.stringify(entries)}}};</config>`);
    RegExp.prototype[Symbol.replace] = function(...args) {
      if (this.source.includes("data-vd-default-title=")) defaultScans += 1;
      return replace.apply(this, args);
    };
    const result = await generateStaticSeoPages({ root, outDir: "dist" });
    RegExp.prototype[Symbol.replace] = replace;
    assert.deepEqual(result.routes, entries.map(entry => entry.path));
    for (const entry of entries) {
      const actual = await readFile(join(root, "dist", entry.path.slice(1), "index.html"), "utf8");
      assert.equal(actual, renderSeoDocument(source, entry, { page: "posts/[id]", route: entry.path }));
    }
    assert.equal(defaultScans, 1);
  } finally {
    RegExp.prototype[Symbol.replace] = replace;
    await rm(root, { recursive: true, force: true });
  }
});
