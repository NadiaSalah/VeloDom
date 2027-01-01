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

## Measured application and browser evidence

Baseline archive SHA-256:
`67034f33ae081b0838bada7be89eab340d3840cf079e02109b4c00c713607a9c`.
All experiments are local synthetic fixtures with no credentials, payments,
or production accounts.

### Reuse without duplicate requests — existing public cache APIs

19/19 measured scenarios pass against the exact packed baseline, independently
rerun by QA. Anonymous public catalog, bounded TTL (1000 ms fixture), credentials
omitted, server public cache policy. Compare the same nine logical reads:

| Scenario | HTTP requests | Response body bytes |
| --- | ---: | ---: |
| Nine uncached reads | 9 | 37116 |
| Five concurrent cached + four subsequent identical reads | 1 | 4124 |
| Browser initial + unchanged conditional ETag validation | 2 | 4124 |

The cache saved 88.9% of body bytes and requests within this fixture/freshness
window. Conditional validation sends another network request, but a matched
ETag produced a bodyless 304 and the browser returned its original correct
JSON representation. When the server's representation changed, a new 200
returned the fresh body. These are response body bytes, not zero network
traffic, wire transfer size, or latency estimates. A raw manual conditional
request in Node exposed a 304 ApiError in the generic JSON helper; no browser
HTTP cache exists there. Preserve that explicit behavior rather than teaching
the generic JSON layer to fabricate a missing body. Browser-owned cache with
correct public headers is the safe demonstration.

Expiration, concurrent-read coalescing, confirmed mutation clear/refetch,
failed write preserving the cached result, cancellation, failure, no-store,
credential/private safeguards, and public page loader warm reuse all tested.
Explicit page invalidation does not automatically fetch; mounted refetch
coalesced and retained the draft/DOM. Don't stack independent TTLs without
coordinated invalidation. Data that changed remotely cannot be known to be
unchanged indefinitely without a server validator, freshness policy or explicit
invalidation. Continue to validate price/stock on the server and never cache
account/session/cart/orders/checkout by default. No new Core cache API needed.
See browser fixture and raw results in the laboratory source below.

### Critical-first catalog design — paired application/API experiment

Same exact packed VeloDom package, CSS, SQLite seed, 1,200 products and public
observable features. Baseline returns the full array. Candidate fetches the
tiny category metadata and 24 summary cards independently in parallel, with
server-bounded pagination, filtering and sorting; product details, cart
summaries, dashboard aggregate, order history load on demand. The server does
not silently backfill all 1,200 products. All responses use Cache-Control:
no-store in this measurement, including prices/stock/orders; no change in
caching policy is being credited to payload prioritization. Server-authoritative
price/stock and transactional order rules remain independent of frontend state.

| Resource | Initial body bytes |
| --- | ---: |
| Full catalog baseline | 217371 |
| Critical-first metadata | 81 |
| Critical-first first 24 records | 2256 |
| Critical-first total | 2337 |

Initial raw JSON reduction: 98.925%; one full request versus two small parallel
requests. Real compressed payload depends on the server; same uncompressed
server used for comparison. The candidate's detail request (181 bytes example),
two-item cart lookup (192 bytes), metrics aggregate (46 bytes), and empty orders
(13 bytes) are fetched only on matching user action.

Developer backend 5/5 integration groups and independent HTTP 6/6: same seed,
bounded summary, safe query/filter/sort, duplicate/oversized input rejection,
detail/cart IDs, aggregate and atomic authoritative checkout. Both production
apps passed 16/16 common browser cases each. Deliberately slow old Amber search
was aborted when Birch replaced it; old results did not overwrite current UI.
Independent action traffic audit 10 common steps passed, baseline 7 API responses
/ 1,304,361 body bytes versus candidate 16 small responses / 20,491 bytes.
Thus more requests in this interaction sequence but ~98.43% fewer raw bytes.
The candidate can call a detail URL twice on detail + add; optimize later
without caching price/stock blindly. Mock order endpoints are local unauthenticated
fixtures, not suitable for production deployment.

### Native fragment-only navigation — core candidate and gate

Measured on identical previous matched-shell + route-preload Atlas source,
with only installed package bytes changed. Candidate archive SHA-256:
`ee4f62421333a261da7de54e6f19fe0cd3c60aeaf2b406bfc6dabd745a3c43ca`.
The earlier router fast path excluded native POPSTATE; after a fragment link
changed the visible URL, page navigation recreated the mounted scope and ran
the mounted catalog read. The candidate compares the committed same-path/query
route and live scope, supports fragment clearing and native hash/history,
does not synthesize a duplicate native hashchange, and cancels obsolete
pending navigation. Actual route/query changes still run guards and reload.
Fragment itself is not an authorization boundary (programmatic hash navigation
already retained scope).

514/514 full candidate Node tests passed; targeted navigation suite 25/25,
strict type and package build passed. Final independent normal functional
tests 32/32 (two apps). Actual Chromium native Atlas history: old package 7
GETs (initial plus six native fragment transitions), new package one initial
GET; 1,304,226 fewer uncompressed body bytes. Original DOM and cart preserved,
fresh query document reload correctly reads again. Separate anchor fixture:
candidate 6/7 versus baseline 5/7 strict cases. Both failed the *existing*
saved non-anchor scroll position restoration on returning to a fragment:
browser restored anchor top 970 rather than saved user scroll 1090. Both
focused actual Alpha/Beta anchors; actual query guard allowed/blocked and
cancellation assertions passed. Do not claim all saved-scroll behavior fixed;
record as separate follow-up.

Root same-code check/types/lint/package/build passed, but hard budgets DID NOT:
default learning total 267.4/267.0 KiB; browser runtime 389.2/389.0 KiB;
largest runtime module 40.4/40.0 KiB. The measured patch remains experimental
unless a smaller equivalent implementation independently passes both these
limits and all behavior checks. No limit increases.

## Timed browser results

Independent QA: final 64/64 functional acceptance cases (16 per four app
variants), cache 19/19 independent scenarios, priority API 6/6, and
12/12 **cold mobile** samples (three per paired variant). Dist artifacts were
frozen before quiet timing. Chromium 158, Node 24, 390x844, 4x CPU slowdown,
150 ms latency, 200000 bytes/s download and 93750 bytes/s upload. Same
backend dataset per pair; no CDN or real production load. Separate hash and
API cohorts; don't rank them against each other or earlier peer results.

### Critical-data pair (API/application architecture change)

| Variant | Catalog ready ms | API start ms | API end ms | FCP/LCP ms | Initial API body bytes | Observed shift |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Full catalog baseline | 3655.8 | 2028.5 | 3369.2 | 2196 | 217371 | 0.817 |
| Paged critical-first | 2781.5 | 2367.3 | 2539.8 | 2524 | 2337 | 0.817 |

Catalog ready improved ~23.9%, despite the primary API request starting later;
first visible paint was later in this unstabilized app cohort, and layout
shift did not improve. Do not overclaim a framework-only performance win:
server pagination and smaller representation are the experimental difference.
Both observed zero background API bytes through the 750ms post-ready window;
no backfill of all products. Two warm detail/catalog cycles: original 4 GETs
/869,484 body bytes; paged 12 smaller responses/~5,217 body bytes (trials
5,217, 5,036, 5,217). Cold and interaction outcomes are separate.

### Native fragment scope pair (same application and API)

| Original measured framework | Cold catalog ready ms | First warm detail/catalog ms | Second warm detail/catalog ms |
| --- | ---: | ---: | ---: |
| Existing router | 3389.6 | 2412.2 / 1788.9 | 1521.2 / 1713.1 |
| Frozen native hash candidate | 3161.4 | 413.9 / 640.1 | 290.1 / 291.6 |

Cold variance is not evidence of a startup improvement; the intended effect
is retained page scope during genuine native fragment-only transitions.
Across every timed two-cycle sequence, baseline made four redundant
GETs (869,484 extra body bytes), candidate made zero. FCP 560 vs 740ms and
same finite-window layout shift ~0.00159. The frozen candidate was measured
before the budget-preserving source refinement; do not silently attribute
these exact median timings to different package bytes. Raw data is retained.

## Recommended practices and unresolved work

- Adopt the existing public cache and targeted invalidation APIs as a clear
  learning/application recipe. Use ordinary HTTP validators where current
  data must be confirmed, rather than asserting every unchanged response
  can be skipped forever. No new general caching runtime is warranted.
- Adopt server pagination/projection and critical independent reads as an
  application/backend recipe, preserving safe authorization and database
  constraints. It is not the core's job to infer which resource is public,
  how large it is, or whether it has changed. Treat loading indicators and
  reserve space separately from data optimization.
- Preserve current page scope for genuine same-path/query fragment navigation
  only after guard/lifecycle/cancellation/budget checks. Keep server authority
  for prices and availability. Track existing saved-scroll behavior separately.
- Further investigation: combine the stable shell recipe and priority API
  on equal geometry, adaptive connection-based prefetch only after critical
  content, and explicit, bounded resource keys/tags for public read invalidation.
  No automatic speculative private reads, no data priority based solely on
  size, and no new scheduler until the existing public APIs prove insufficient.

Source and raw evidence in [the data delivery lab](../benchmarks/data-delivery-lab/README.md).

### Smaller hash fix: verified recommendation

We simplified the frozen implementation's route predicate/committed ownership
plumbing and native listener dispatch without changing its safety checks.
Measured lean archive SHA-256:
`b4398b85c2fdb446b721465fb3a37b86a855debd409e8d72d9c2cc241c66d40f`
(before doc-only synchronization). Full active-source regression suite
514/514 passed; independent focused integration tests 62/62 passed.
Dedicated exact-archive Chromium fixture: 8/9 strict checks passed. The
single failed check is the already reproduced baseline/frozen saved-scroll
anchor-priority limitation; it is documented, not silently passed. Added
browser checks for exactly one hashchange per native action (8 events for 8
transitions) and native fragment cancellation during a pending slow route
both passed. Actual query guard/remount and latest-route ownership passed.

The exact lean archive was independently installed in byte-identical Atlas app
source. With browser cache disabled, one initial GET 200 / 217,371 body bytes,
then **zero extra GETs across six real native detail/catalog/Back/Forward
actions**, no page error. This confirms the request-count win of the measured
candidate, but the exact earlier millisecond medians belong to the frozen
archive, not the lean one. Raw review scripts/results are retained.

Lean runtime size gate passes (388.5/389.0 KiB total, 39.7/40.0 KiB largest
module). The first lean learning build exceeded its total JS ceiling slightly
(267.2/267.0 KiB); clarified routing lesson behavior and shortened repetitive
routing/cache prose preserving all privacy, freshness, lifecycle and scroll
facts. Rebuilt learning site initial JS 132.4/133.0 KiB, total JS 266.6/267.0
KiB. All existing budgets pass; no ceiling changed. Recommend the verified lean
same-page fix for review, not the frozen heavier version. Full cross-engine CI
must still pass at exact PR head; the prior anchor-scroll limitation remains
a separate documented issue. No new Core cache/priority API.

## Integration decisions

- **Review active Core candidate:** lean hash-only scope fix, with regression
  tests, synced lessons and unchanged budgets; no automatic reload or bypass
  for real path/query changes. Authorization remains on server and appropriate
  route guards, not on fragment values.
- **Use existing API documentation and app recipe:** finite public request/page
  cache + explicit successful-mutation invalidation, and browser HTTP
  validators. Do not merge any new universal cache layer. 
- **Use critical-first app/API recipe:** projection and pagination, small
  independent critical reads, optional details/metrics on user demand.
  Compare peers with identical endpoints before any cross-framework claim.
- **Keep frozen heavier hash patch as evidence only**, not active candidate.
  No new weight or unsafe cache policy justified merely to save a request.
- **Follow-up:** anchor vs manual scroll restoration, exact cache key scopes
  and production permission checks; opt-in public revalidation by ETag or
  bounded TTL, not indefinite client certainty. No move to main or npm
  publication until separately authorized.

Final active local verification: npm run check and package report passed; the
lean package report contained 400 files, 756.7 KiB packed, creatable starter
package 4 files/1.9 KiB. After the final additional one-sentence cache lesson
clarification (browser ETag vs TTL freshness), documentation sync/link checks
and learning-site production build passed again. Final total site JS 266.7
KiB against 267.0 KiB, initial JS 132.4/133, package runtime 388.5/389 and
largest module 39.7/40; all pre-existing ceilings unchanged. Exact active
Core candidate commit 015ddb5751f5d78924955a6f03f742fe22c484f0 is under separate
[Draft PR #5](https://github.com/NadiaSalah/VeloDom/pull/5), stacked on the
green progressive route experiment. Retain evidence-only follow-up and require
the exact final CI head before any merge decision.
