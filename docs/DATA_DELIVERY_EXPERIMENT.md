# Priority and reuse data lab (experimental; no release)

Base: PR #4 evidence head `4064ff3c35781b6d9d4e4ec9b4fed7fc7323e6bb`, active
public-document preload candidate from the prior experiment. Main remains
unchanged. See [progressive-route experiment](PROGRESSIVE_ROUTE_EXPERIMENT.md)
for 176/176 functional cases, 66 cold/warm trials and rejected alternatives.
The earlier warm hash experiment found four redundant full GET catalog responses
(869,484 additional uncompressed bytes) across two detail/catalog cycles.
This is a targeted follow-up rather than a new default policy or publication.

## Lessons from other production ecosystems

Reviewed their own documentation (2027-01-02). Use the ideas, not their syntax
or architecture; distinguish framework features from external state libraries.

- [React Suspense](https://react.dev/reference/react/Suspense) lets a developer
  reveal independent boundaries as async work becomes available and use
  transitions to avoid hiding already revealed UI. React Suspense does not
  magically track arbitrary fetches in ordinary effects; caching is provided
  by the integration/framework or app. VeloDom should prioritize independent
  requests and use existing loading/conditional bindings; avoid a mandatory
  scheduler/runtime for every app.
- [Vue async components](https://vuejs.org/guide/components/async.html) load
  component code on demand; [KeepAlive](https://vuejs.org/guide/built-ins/keep-alive.html)
  can retain component state with explicit lifecycle and bounded instances.
  Retained component instances are not the same as a trustworthy HTTP data
  cache. Preserve VeloDom page scope for true hash-only history navigation,
  without reusing protected routes or bypassing actual guards.
- [Svelte await blocks](https://svelte.dev/docs/svelte/await) provide explicit
  pending/success/failure UI. [SvelteKit performance](https://svelte.dev/docs/kit/performance)
  and [navigation invalidation](https://svelte.dev/docs/kit/%24app-navigation)
  separate needed assets and rerun dependent loads when they change. SvelteKit
  is an application framework, not bare Svelte. Prefer parallel independent
  reads, not a general new serial waterfall.
- [Angular deferrable views](https://angular.dev/guide/templates/defer)
  split code and let the app use triggers and stable placeholders; this
  does not automatically provide server-side pagination or a data cache.
- [TanStack Query freshness](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults)
  and [targeted invalidation](https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation)
  demonstrate stable query keys, bounded retention, stale/fresh policy and
  refetch following successful mutations. TanStack Query is an independent
  library, not built-in React. Reuse VeloDom's existing request/page data cache
  contract before adding features.
- [HTTP conditional requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/ETag)
  and [304 status](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/304)
  permit revalidation when the server supplies a representation validator.
  A 304 has no response body; it still incurs a request and does not guarantee
  validation of a different identity, locale, permission or variant. HTTP
  cache policy is server-controlled; browser Fetch may supply a cached 200
  representation after wire-level 304.

## VeloDom already has important primitives

- Named request handlers, request-scoped loading/error, template conditionals
  and event cleanup via the public lifecycle API; critical reads can begin
  from application-owned init when safe, independent optional panels load on
  demand.
- `createRequestCache`: explicit bounded memory cache, coalesced equivalent
  GET reads with independent cancellation, TTL capped by HTTP policy,
  cache.clear fencing older pending writes. Do not change its conservative
  no-store/no-cache/private/credential/explicit transport bypasses.
- Public page data loader caching with bounded retention, stale-while-
  revalidate for later navigation, `ctx.invalidatePageData(page)` and
  `ctx.refetchPageData()` after a successful write; never treat it as account
  session data or a hidden background request for private routes.
- Optional PWA asset strategy is not an automatic permission to cache personal
  API responses, authenticated prices, checkout, stock guarantees or sessions.

## Experiments

1. **True native hash-only navigation and history**: keep current page scope
   alive when path/query are unchanged; verify scroll, focus, cancellation and
   guards for actual route changes. Compare exact same Atlas source and public
   API, before/after warm route loops.
2. **Application/API prioritization**: a tiny summary/first 24 products is
   critical; search, filters, sorting, paginated reads and details remain
   accurate. Fetch independent necessary reads in parallel when useful;
   optional large data follows explicit demand rather than immediately
   downloading a 1200-row full catalog. This is an API/workload change,
   not a framework-only benchmark or proof that small responses always
   deserve priority.
3. **Public data reuse**: finite freshness and key/scope correctness,
   deduplication, no change/refetch/changed item, mutation invalidation,
   conditional 304 body savings where safe, private/no-store refusal and
   stale pending write fencing. No blanket cache forever rule: the server
   must communicate freshness or invalidate/validate changed data. Final order
   price and inventory always server authoritative.

Use exact source/package hashes, unchanged backend/fixture within each causal
comparison, raw bytes and request counts, functional and strict safety tests.
Do not claim benchmark improvement from a changed backend as a framework
optimization. Preserve default budgets; separate experimental patches from
eligible active Core changes. No main merge or package publication.
