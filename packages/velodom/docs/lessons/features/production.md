---
page: features
id: production
label: "SEO and production"
order: 12
eyebrow: "12 · production"
---

## Move SEO, content, localization, and asset intelligence to build time.

Page config owns SEO metadata. Static route HTML, prerender entries, JSON-LD, sitemap and robots records are build output. Content, localization, and image helpers live in explicit Node/build subpaths so ordinary browser pages do not pay for them.

When page SEO defines a head metadata key, it replaces a matching shell meta tag or canonical/locale link rather than appending a duplicate. Unrelated tags, such as the viewport or RSS feed link, remain untouched.

When the site lives under a project path, include it in the Vite plugin's
`seo.siteUrl`. For example, with `https://example.com/learn/` a page at
`/articles` gets a generated canonical URL and sitemap entry under
`https://example.com/learn/articles`. Keep route paths app-relative; configure
Vite's asset base and the client router's base path separately.


<!-- code-meta: {"title":"config.js","label":"route policy + SEO"} -->
```js
export default {
  path: "/articles/:slug",
  seo: {
    title: "VeloDom articles",
    description: "HTML-first framework lessons.",
    canonical: "/articles",
    keywords: ["VeloDom", "HTML-first"],
    jsonLd: { "@type": "WebSite", name: "VeloDom" }
  },
  prerender: {
    entries: async () => [
      { path: "/articles/html-first", data: { title: "HTML-first" } }
    ],
    render: ({ data }) => ({
      html: "<article><h1>" + escapeText(data.title) + "</h1></article>",
      mode: "replace"
    })
  }
};

function escapeText(value) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;" };
  return String(value).replace(/[&<>]/g, char => entities[char]);
}
```


<!-- code-meta: {"title":"build-time localization","label":"public subpath"} -->
```text
import {
  createLocaleFormatter,
  createLocalization,
  defineLocaleDictionary,
  definePluralMessage
} from "velodom/localization";

const i18n = createLocalization({
  defaultLocale: "en",
  locales: {
    en: { lang: "en", messages: defineLocaleDictionary({
      welcome: "Welcome {name}",
      posts: definePluralMessage({ one: "{count} post", other: "{count} posts" })
    }) },
    ar: { lang: "ar", messages: defineLocaleDictionary({
      welcome: "مرحبًا {name}",
      posts: definePluralMessage({ one: "مقال واحد", other: "{count} مقالات" })
    }) }
  }
});

i18n.t("ar", "welcome", { name: "Nadia" });
i18n.plural("en", "posts", 4);
createLocaleFormatter("ar-EG").formatCurrency(1200, "EGP");
```

<!-- code-meta: {"title":"content collection","label":"build only"} -->
```text
import { loadContentCollection } from "velodom/content";

const posts = await loadContentCollection({
  root: "src/content",
  collection: "posts",
  basePath: "/blog"
});
```


<!-- vd-html -->
<div class="callout"><strong>Terminology matters:</strong> static SEO HTML and prerender output are not request-time SSR. Client takeover is not hydration. <code>velodom/node</code> adapts Node HTTP to Fetch-style application handlers; it does not render templates or manage sessions automatically.</div>
<!-- /vd-html -->

Prerender HTML is trusted application output, not sanitized input. Escape text before inserting it into HTML and validate URLs separately. The renderer rejects script tags but is not an HTML sanitizer.


<!-- code-meta: {"title":"optional production diagnostics","label":"application-owned recipe"} -->
```text
const diagnostics = createProductionDiagnostics({
  sampleRate: 0.05,
  sink: report => sendToYourTrustedEndpoint(report)
});

await mountVeloDom({
  requestHooks: diagnostics.requestHooks,
  errorBoundary(context) {
    diagnostics.recordBoundary(context);
    return "This page could not load.";
  }
});
```

The Store reference keeps this helper unmounted by default. It sends only allowlisted code, logical route, outcome and timing to a sink you explicitly own; no params, sessions, cart or payment values, messages, stacks or automatic network call. Keep application source maps private and dispose the observer when the app closes. This is not a new Core export or Lab production mode.
