---
page: features
id: cache
label: "Cache and resilience"
order: 9
eyebrow: "09 · cache and resilience"
---

## Cache public data deliberately; retry only failures that are safe to repeat.

Page data may use a small memory cache for public, repeat-visited routes. Request caching and retries are explicit helpers. Mutations bypass the request cache; the application must keep private session and no-store endpoints outside it.

Page caching retains at most 100 LRU route/query values and tracks 100 pending reads. Matching cached reads share a load; uncached pages remain independent. SWR refreshes the next visit, not the mounted UI. Failed background refresh keeps the original stale-window age; expired/cold failures reach the page boundary. App destruction clears it. After a confirmed write, invalidate the logical page and explicitly refetch the mounted loader; private/session reads remain uncached.


<!-- code-meta: {"title":"src/pages/catalog/data.js","label":"page data cache"} -->
```js
export async function load() {
  const response = await fetch("/api/catalog");
  return { products: await response.json() };
}

// Public data only — memory is cleared on full refresh.
export const cache = {
  maxAgeMs: 30_000,
  staleWhileRevalidateMs: 120_000
};
```

<!-- code-meta: {"title":"src/api/posts.js","label":"GET cache + retry"} -->
```js
import { createRequestCache, withRequestRetry } from "velodom";

const cache = createRequestCache({
  ttlMs: 30_000, maxEntries: 40, scope: "public-posts"
});

export const getOne = withRequestRetry(
  ({ id }, context) => cache.requestJson(`/api/posts/${id}`, {
    signal: context.signal
  }),
  { retries: 2, delayMs: 250 }
);
```


<!-- code-meta: {"title":"src/pages/catalog/script.js","label":"confirmed write → fresh read"} -->
```js
export function init({ state, ctx }) {
  state.readError = "";
  state.afterSaveSuccess = async () => {
    ctx.invalidatePageData("catalog"); // logical page name, not /catalog
    try {
      await ctx.refetchPageData(); // state.data updates without remounting
    } catch (error) {
      if (!ctx.signal.aborted) state.readError = error.message;
    }
  };
}

// Call afterSaveSuccess only after the server confirms the write.
// On read failure keep the success message and draft; retry the read only.
```


The optional request cache coalesces concurrent GET reads with independent cancellation, uses bounded LRU retention (100 entries by default), and fences older cache writes after `clear()`. Clear only after a confirmed successful mutation, then explicitly reload the UI. A failed write preserves the last good read.


Both retry forms use abortable waiting and never repeat `AbortError` or a cancelled request. Middleware stops before the next operation after cancellation. Forward `context.signal` to I/O; custom work that ignores it cannot be forcibly stopped. A binding disposed/replaced during an async success callback no longer sends late completion notifications. Aborting does not undo state already applied or a write accepted by the backend: use status and idempotency to recover.


<!-- vd-html -->
<div class="callout"><strong>Privacy and freshness:</strong> headers and credentials affect request identity, but HttpOnly cookie changes and HTTP cache headers are not inferred. Read session/private endpoints directly with <code>requestJson(url, { cache: "no-store" })</code> and serve backend no-store headers; do not wrap them in the optional request cache. For explicitly permitted private read caching, an app-owned scope must include tenant/user/session identity and be cleared on auth changes. Page-data caching is separate and public-only here. Legacy <code>ttlMs: 0</code> means until clear/eviction; prefer a finite TTL. Never blindly retry checkout/create actions.</div>
<!-- /vd-html -->
