---
page: features
id: production
label: "SEO and production"
order: 12
eyebrow: "12 · production"
---

## Move SEO, content, localization, and asset intelligence to build time.

Page config owns SEO: static route HTML, prerender entries, JSON-LD, sitemap and robots are build output. Content, localization and image helpers use explicit build/Node subpaths without browser cost.

Page SEO replaces matching meta/canonical/locale keys, preserves viewport/RSS, and replaces nested app-shell contents intact. Each SEO pass reloads local JS/TS config dependencies, including async prerender imports. External packages retain normal module caching. Selected directives prepare before insertion; reserve loading space. Guards and write semantics remain.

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


Use [locale dictionaries and formatters](/reference#localization) for messages and locale SEO, and [content collections](/reference#content) for build-time records. The full examples live in those reference lessons.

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
