---
page: features
id: quality
label: "Quality and recovery"
order: 16
eyebrow: "16 · reliability"
---

## Data, recovery, and browser safety stay explicit.

A page data module owns initial public data before a page initializes. The compiler reports common accessibility and security mistakes before delivery, while an application error boundary decides how a recoverable failure should look. None of these features creates a hidden server or a second rendering model.


Public page freshness is optional and bounded. A failed background refresh never renews stale data or creates an unhandled promise rejection; once the stale window expires, the next navigation waits for a new load. Request-cache invalidation does not clear page data. The explicit `invalidatePageData(page?)` and `refetchPageData()` controls belong to the app/page context, not the request cache.


Forward the optional client loader `signal` to I/O, and use `ctx.signal` in async hooks. New accepted navigation cancels the pending replacement and Core fences late results; blocked guards preserve the accepted load. Same-page hash links keep the mounted scope. Cached subscribers cancel independently; SWR survives departure; app destruction aborts every cache-owned read. Dead page navigation is blocked; code ignoring abort can still write to state, DOM or backend.


<!-- code-meta: {"title":"src/pages/catalog/data.js","label":"initial public data"} -->
```js
export async function load({ params, query, mode, signal }) {
  const response = await fetch(`/api/catalog?tag=${encodeURIComponent(query.tag || "all")}`, { signal });
  if (!response.ok) throw new Error("Catalog read failed");

  return {
    products: await response.json(),
    source: mode
  };
}

// Optional: public data only. This cache is memory-only.
export const cache = {
  maxAgeMs: 30_000,
  staleWhileRevalidateMs: 120_000
};
```

<!-- code-meta: {"title":"src/main.js","label":"recoverable boundary"} -->
```js
await mountVeloDom({
  errorBoundary({ title, message, diagnostic, retry }) {
    console.error(diagnostic.code, diagnostic.ownership);

    const fallback = document.createElement("section");
    fallback.setAttribute("role", "alert");
    fallback.textContent = `${title}: ${message}`;

    const button = document.createElement("button");
    button.textContent = "Try again";
    button.addEventListener("click", () => retry());
    fallback.append(button);
    return fallback;
  }
});
```


Failures carry diagnostic IDs, bounded source stacks and ownership. Late cleanup errors are reported too; the optional overlay observes, not retries or chooses fallback.


<!-- code-meta: {"title":"safe navigation and assets","label":"compiler + browser defaults"} -->
```text
<a href="/blog/posts/html-first" vd-nav vd-prefetch>
  Read the article when intent is clear
</a>

<img
  src="/hero-960.webp"
  alt="Developer reading VeloDom source"
  width="960"
  height="540"
  loading="lazy"
>
```


<!-- vd-html -->
<div class="callout"><strong>Guardrails, not guesses:</strong> fix compiler accessibility and unsafe-URL warnings. Intent prefetch warms only unguarded local routes (no guard execution), coalesces reentrant calls and allows later retry after loader failure. Keep private data out of static output.</div>
<!-- /vd-html -->
