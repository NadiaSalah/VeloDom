---
page: features
id: production
label: "SEO and production"
order: 12
eyebrow: "12 · production"
---

## Move SEO, content, localization, and asset intelligence to build time.

Page config owns SEO: static route HTML, prerender entries, JSON-LD, sitemap and robots are build output. Content, localization and image helpers use explicit build/Node subpaths without browser cost.

Page SEO replaces matching shell meta/canonical/locale keys; viewport/RSS remain. Selected directive chunks prepare before route HTML is inserted. Reserve loading space to avoid layout jumps. Failed preparation aborts the candidate; guards and write semantics remain.

For a project mount, set Vite plugin `seo.siteUrl` to e.g. `https://example.com/learn/`; `/articles` then gets canonical/sitemap URL `https://example.com/learn/articles`. Keep routes app-relative; configure asset base and router base separately.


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
<div class="callout"><strong>Terminology matters:</strong> static SEO/prerender is not request-time SSR; client takeover is not hydration. <code>velodom/node</code> adapts Node HTTP to Fetch handlers; no automatic template rendering or sessions.</div>
<!-- /vd-html -->

### Explicit document preloads

Experimental `routePreload` is off by default. Explicit distinct documents only; HTML base and shared fallback are ineligible. No guarded data fetch or module evaluation. [Contract](https://github.com/NadiaSalah/VeloDom/blob/main/packages/velodom/docs/ROUTE_PRELOAD_EXPERIMENT.md).

Prerender HTML is trusted output. Escape inserted text and validate URLs; script rejection is not HTML sanitization.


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

Store keeps this helper off by default: allowlisted code, logical route, outcome and timing go only to your explicit sink. No params, sessions, cart/payment data, messages, stacks or automatic network calls. Keep source maps private; dispose the observer on close. Not a Core export or production Lab.
