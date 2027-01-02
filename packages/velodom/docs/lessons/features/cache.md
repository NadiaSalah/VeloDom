---
page: features
id: cache
label: "Cache and resilience"
order: 9
eyebrow: "09 · cache and resilience"
---

## Cache public data deliberately; retry only failures that are safe to repeat.

Public page data may use memory cache. Request cache/retry are explicit; mutations bypass it. Keep sessions/private/no-store reads uncached.

Page cache: 100 LRU route/query values, 100 pending reads. Identical cached reads coalesce; uncached reads are independent. SWR refreshes next visit, not mounted UI. Failed refresh retains stale age; cold/expired failures reach boundary. Destroy aborts all active cache-owned reads, even invalidated ones. After confirmed write, invalidate logical page and refetch mounted data.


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


Eligible GETs coalesce with independent cancellation and bounded LRU (100). `clear()` fences older writes. Clear only on confirmed mutation, then explicitly reload UI; failed writes retain last good data.


Retries wait abortably and never repeat aborted requests. Middleware stops before its next step. Forward `context.signal` to I/O; ignoring it cannot be forcibly stopped. Disposed bindings suppress late completion notifications. Abort cannot undo accepted writes/state; recover using status and idempotency.


<!-- vd-html -->
<div class="callout"><strong>Privacy and freshness:</strong> explicit cache/transport policies bypass memory. HTTP no-store/no-cache and Vary:* prevent retention; max-age/Age cap freshness. Unscoped cookie-capable same-origin cold reads never coalesce and retain only explicit public responses. Use direct no-store requests for sessions; cached hits cannot infer changing HTTP headers or HttpOnly identity. Permitted private caching requires a tenant/user/session scope and clearing on auth changes. Page data is public-only; prefer a finite TTL. TTL is not proof of unchanged data: browser ETag validation may return a bodyless 304 (still a request).</div>
<!-- /vd-html -->

### Application-owned scoped live delivery

Authorize a snapshot, then validate revision-only invalidations and delta/reset reads before committing keyed rows. Stop on owner departure; clear private data on hide, disconnect or denial. Reauthorize on resume. The [local example](https://github.com/NadiaSalah/VeloDom/tree/main/examples/scoped-live-delivery) uses fixed batching and optional smallest-envelope selection. No automatic Core live API, adaptive scheduler or performance guarantee.
