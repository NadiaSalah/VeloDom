# Experimental opt-in: document-specific route preloads

For a deployment with distinct HTML documents for concrete routes (including
static SEO entries), an explicit mapping can add local modulepreload hints
during production builds. For example:

```js
velodom({
  routePreload: {
    routes: {
      "/catalog": { page: "catalog", layout: "default" },
      "/posts/example": { page: "posts/[id]", layout: false }
    }
  }
})
```

Names are the logical page and layout names under `src/pages` and
`src/layouts`; specify the resolved layout explicitly, or omit it if you do
not want layout hints. The mapping is application-owned, not automatic route
discovery. Only existing built route documents are annotated, after static SEO
generation. Missing documents, missing chunks, relative/external Vite bases, documents
with any HTML `<base>` element, and ambiguous multiple-entry output are skipped
with a warning. An HTML base is skipped conservatively because deployment
origin and URL resolution cannot be proved at build time.

Use a root mapping (`"/"`) **only** when that document serves the same initial
page for every URL at which it is returned (for example, a single page with
hash-based sections). Do not map the root if your host serves it as the generic
fallback for unrelated routes. Keep the fallback document unannotated instead.
Build hints do not enforce runtime guards or change route matching; avoid
mapping guarded pages if fetching their public client code before acceptance is
not desired. Guards and server authorization remain necessary.

Hints identify the route's emitted template/manifest, script, data and direct
style modules, optional layout, compiler-manifest-selected directive features
and proven static imports. They do not traverse lazy component graphs, dynamic
imports, unselected features or unrelated pages. Mixed chunks containing
unrelated resource modules are conservatively skipped. Existing modulepreload
links are deduplicated, and the path is qualified with a local absolute Vite
base. This fetch/compile hint does not evaluate application modules, alter
request lifecycles, or replace normal dynamic imports. The default is off;
`routePreload: false` explicitly disables it. Measure cold-load performance
for your own deployment before enabling this experiment.
