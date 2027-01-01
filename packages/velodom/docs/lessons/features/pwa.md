---
page: features
id: pwa
label: "Optional PWA"
order: 13
eyebrow: "13 · optional PWA"
---

## Choose offline behavior explicitly at build time.


The normal VeloDom runtime never installs a service worker. Projects that need installability can add a static manifest, application-owned offline page, and bounded cache policy through the separate `velodom/pwa` entry point.


<!-- code-meta: {"title":"terminal","label":"optional setup"} -->
```bash
vd add pwa

# Or while creating a project:
npm create velodom@latest -- --pwa
```

<!-- code-meta: {"title":"src/pwa.js","label":"bounded cache policy"} -->
```js
export const pwaServiceWorker = {
  offlineFallback: "/offline.html",
  version: "v1",
  strategies: definePwaCacheStrategies([
    { cacheName: "pages", match: "navigation", strategy: "network-only" },
    { cacheName: "assets", match: "same-origin-assets",
      strategy: "stale-while-revalidate" }
  ])
};
```


<!-- vd-html -->
<div class="callout"><strong>Opt-in means opt-in:</strong> a manifest-only configuration emits no registration module. Navigation is network-only by default. Runtime caching requires anonymous requests or explicit public responses; authorization, no-store/private/no-cache and sensitive Vary prevent caching. Precache is anonymous; older unsafe caches are rotated. Never cache private API paths.</div>
<!-- /vd-html -->
