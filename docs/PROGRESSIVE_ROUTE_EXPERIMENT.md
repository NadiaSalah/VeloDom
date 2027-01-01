# Progressive route performance experiment (not a release)

**Branch:** experiment/progressive-route-performance. Baseline source commit
`ea09554fc385445a44b20a69de52d2807601ad23`, the CI-green performance-diagnosis
PR head, not main. No merge to main and no npm publication are authorized by
this experiment. Earlier comparative results remain immutable in
[BENCHMARKS.md](BENCHMARKS.md) and [PERFORMANCE_DIAGNOSIS.md](PERFORMANCE_DIAGNOSIS.md).

## Hypotheses and acceptance gates

A. **Route-specific initial preloading.** Reduce sequential module discovery
without eagerly evaluating page scripts, fetching unrelated routes, crossing
origins, breaking base paths, preloading private route data or defeating lazy
boundaries. Where route mapping is not provable, leave the baseline intact.
B. **Route grouping.** Package related production template/script/style
resources while retaining folder authoring. Measure cold and warm. Do not make
eager config import lazy page business code, break data-before-module ordering,
or combine unrelated pages into one eager bundle. If a grouping policy cannot
satisfy those semantics, it stays rejected/opt-in rather than a default.
C. **Parallel page data.** Only after an accepted route guard. Preserve transfer
data, invalidation, error/cancellation/cleanup, data-before-init, and server-side
auth/security. App must explicitly choose public read preparation where the
contract requires consent; never assume an arbitrary loader is public or pure.
D. **Shell-first / stable layout.** Trusted inert shell may precede the live app;
loading slots reserve space, real controls appear only when functional; no
duplicate IDs, event handlers or SEO claims. Use the same shell geometry across
five comparison apps and preserve an unchanged-app cohort for framework effects.
No automatically cloned/evaluated dynamic template and no unsafe HTML injection.

### Required tests

- Independent tests for each proposal plus framework full Node regression,
  strict TypeScript, lint, docs sync/link check, installed package/generated
  starters and production builds with unchanged existing performance ceilings.
- Multi-route cold/warm navigation, same-origin and deployment base, JS/TS and
  .vd where affected, lazy resource discovery, guards, superseded navigation,
  protected data, form/SEO/PWA/security regressions and browser cross-engine CI.
- Atlas Market five-framework equivalent user journeys against the same
  deterministic SQLite data, shared code-free backend, mock transactional
  checkout and 1,200 products, 24 per page. Measure actual populated catalog,
  fetch start, short-window layout shifts, initial resources, bundle bytes and
  warm route interactions. Repeated rotating trials after builds settle.
- Do not pass a skipped or failed assertion. Record first failures and repairs.
  No Lighthouse or real-user claims from local headless Chromium; no arbitrary
  increase of existing limits to make an experiment green.
- Classify each option: **eligible for review**, **opt-in/needs more evidence**,
  **reject**. Eligibility is not approval to merge. Preserve all raw data and
  exact artifact digests; note differences between framework and application
  changes.

Baseline packed distribution SHA-256:
`102664b7a38fac933b6e4a892019d66ad4ab769caba376fdfb7eee99b50977eb`.

## Strict compatibility observations

### A — Explicit public-document module preloads

The candidate adds an **off-by-default** Vite option:
```js
velodom({ routePreload: { routes: { "/": { page: "home" } } } })
```
Only the mapped existing concrete route document is annotated, using emitted
route-owned JavaScript, selected compiler-manifest features and verified static
dependencies. It does not import/evaluate the modules or prefetch API data.
The root Atlas document includes eight additional hints (13 total) while
JavaScript assets remain byte-identical to the exact baseline. Existing
unmapped docs and unknown SPA fallback are unchanged; the root document must
not be used as an unrelated fallback when it contains mapped hints. No
automatic inference of private/authenticated routes. A direct mapped guarded
/admin document can fetch its own public static JavaScript **bytes** before the
guard; the fixture confirmed no admin module evaluation or API request. Use
only known public routes for which that byte fetch is acceptable, not private
or sensitive speculative routes. Independent browser fixture 8/8 pass, with
base-path, .vd, route isolation and guard evidence. Standalone Node suite
509/509. Measured candidate archive SHA-256:
`00c29882ecbc057f1768fa1efb04620fd0711aed3238078000f724db8b07fc38`.
Additional source JSDoc required by local documentation gates does not change
browser runtime assets.

### B — Route compilation/grouping negative controls

The actual multi-page browser fixture used JS, TS, .vd, scoped CSS, route
guards, deferred loader and cancellation. Do not conflate it with Atlas
Market's one framework page and app-owned hash sections.

| Output strategy | Emitted JS files | All JS bytes | Initial unique JS requests | Decision |
| --- | ---: | ---: | ---: | --- |
| Standard lazy baseline | 28 | 144281 | 10 | Retain default |
| Strict template/style grouping | 32 | 150447 | 12 | Reject overhead |
| Strict template/script grouping | 32 | 150564 | 12 | Reject overhead |
| Aggressive incl. eager configs | 32 | 150669 | 14 | Reject eager unrelated bytes |
| Global single chunk | 1 | 143691 | 1 | Single-page opt-in control only |
| Naive script grouping | 31 | 145294 | 11 | Reject side-effect reordering |
| Experimental CSS-only aggregate | 25 | 144270 | 9 | Lab only; fragile adapter rewrite |

Naive grouping without strict execution ordering ran js-script before
js-data-module/js-data-start on a subsequently cancelled navigation; later
ts-script also ran before its data. It violates the existing lifecycle
contract irrespective of any speed result. The strict alternatives preserved
observed evaluation order but emitted wrappers and more requests. Aggressive
and single-bundle variants demonstrably downloaded unrelated route executable
bytes on home even though the guard prevented evaluation. Independent strict
fixture: standard 7/7; aggressive/single each 6/7 (lazy isolation failed),
naive 6/7 (ordering failed); CSS-only 7/7. The strict groups are not proven
across all possible .vd formats; their fixture navigation succeeded, but
grouping strategy targets folder resources.

CSS-only opt-in grouped separate inline style texts in one per-folder virtual
module. The probe passed exact CSS text/order, @charset/@import, scoped styles,
hashed relative SVG under /shop, cascade, cleanup and .vd styles. This saved
one initial request and only 11 raw emitted bytes in that fixture. It rewrites
the installed adapter via a version-specific regular expression and rejects
symlinks under its custom discovery; redesign using normal adapter/Vite glob
semantics before considering promotion. No benefit is claimed for the Atlas
global stylesheet. It remains an isolated patch, not an active core change.
Measured patched archive SHA-256:
`b9db09b72905e808498d05f151097df2d6be77bba7d682b429b18476d08c4a24`.

### C — Overlap explicit public read and route resources

The isolated patch adds page config `prepareData: "parallel-public"`, default
off. Only an accepted guard and declared matching page with a data module
can begin the opted-in read alongside template resources. Existing build
transfer markers keep original serial consumption; no speculative link intent
data request. Data-before-page-module order and the default path remain. Abort
pending work immediately on template failure or superseded route; honor cache
invalidation and do not commit stale state. Completed public cached reads can
remain in the existing cache even if later preparation fails; cache-owned SWR
retains existing lifetime. Only public read-only data qualifies, never
account/session data or writes. 516/516 isolated Node tests including 12
focused; independent actual-browser serial/parallel fixture 14/14 guard,
abort, lazy JS, ordering, .vd and newest-page assertions passed.

However, combining A+C and building the default learning site **failed the
existing hard budgets**, even when the new option was not used:

| Existing limit | Combined result | Outcome |
| --- | ---: | --- |
| Learning site total JS 267.0 KiB | 267.8 KiB | FAIL |
| Package browser runtime 389.0 KiB | 389.6 KiB | FAIL |
| Largest runtime module 40.0 KiB | 40.5 KiB | FAIL |

Typecheck, lint, docs and package build passed before this gate. No ceiling
was changed. The runtime patch was removed from active integrated source and
is retained in data-artifacts/parallel-public.patch for isolated review and
a future lighter design. The two C Atlas variants use identical code/config
except the opt-in. Both consume the public blocking page-data loader rather
than the historical mounted HTTP request: the paired comparison isolates the
new policy, not an unfair comparison against other application code. It is a
parallel-resource-preparation experiment, not a claim that live data is
always rendered non-blockingly. Exact tarball SHA-256:
`4eff1d696dbea0d1559a16cbe57b3d1c6f2ca111b4f70021426ef619aa029243`.

### D — App-owned static shell and stable loading state

All five receive identical app-owned inert welcome shell and shared
loading geometry, external same-origin failure guard, handover at initial
live DOM commit independent of API availability, 65vh loading grid reservation
and stable status slot. No fake active controls, duplicate IDs, static user data,
hydration or SSR claim. JS-disabled and blocked-entry scenarios show honest
fallback. The shell mounts separately from the live DOM root; don't assume
generic SEO prerender is safe for arbitrary nested app markup. Angular
inline-critical CSS helper disabled in this matched-shell cohort to keep all
scripts external; disclose that when comparing to historical Angular results.
Inert visual Cart (0) placeholder is not an actual persisted count; recommended
real recipe uses neutral Cart (…) label. Direct persisted cart reload was
verified across all five. These are application-level recipes, not runtime
defaults. Equal-shell + preload candidate differs only by A's config/package.

All 11 final Atlas variants passed the final **176/176 independent functional
cases**, including full catalog, search, sorting, pagination, detail, cart,
persisted reload, simulated checkout, orders/dashboard and viewport fit.
Independent shell fallback/actual handoff checks 18/18 pass (five peers plus
combined candidate). Retain the first-run DOM-readiness race: the tester
waited for the exact expected detail text rather than an initially visible
container; no correctness assertion relaxed. No real payment or production
user data.

Raw fixtures, source patches, exact runner and reproducibility instructions:
[progressive-route-lab](../benchmarks/progressive-route-lab/README.md).

## Controlled performance results

Environment: local Linux x64, Node 24.24, Chromium 158.0.8127.0, 1440x900 desktop
and 390x844 mobile. Throttled mobile 4x CPU slowdown, 150 ms latency,
200,000 B/s download (1.6 Mbps), 93,750 B/s upload. All builds and functional
tests completed before the timed quiet window; fresh context and database per
cold sample, cache off, rotating variant/scenario order, 3 repetitions per
variant/scenario. The benchmark waits for the exact 24 populated product
cards. Each warm cycle is real same-document hash interaction, not a new
browser load. The common uncompressed API is 217,371 bytes per catalog read.

### Unchanged Atlas source — cold startup controls

| Variant | Mobile catalog ready (ms) | Mobile API start (ms) | Mobile finite shift | Initial JS requests | Desktop catalog ready (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| VeloDom base | 3668.6 | 2192.709 | 0.817 | 14 | 120.8 |
| VeloDom route preloads | 3150.1 | 1612.871 | 0.817 | 14 | 186.5 |
| VeloDom single bundle control | 3517.9 | 1740.680 | 0.817 | 1 | 193.7 |

18/18 complete. Explicit preloads reduced mobile catalog-ready by 14.1% and
API start by 26.4% in this cohort, at unchanged JS bytes and lazy evaluation.
Desktop medians did not improve: small sample, cold first-run/noise, and
preload competition can hurt on a fast connection. Do not claim a universal
speedup or make it default. Single bundle saved ~4.1% mobile catalog time
here but failed the separate stringent multi-route isolation gate. No
broad grouping recommendation.

### Matched shell — five frameworks plus Shell + A

| Variant | Mobile ready (ms) | API start (ms) | FCP (ms) | Mobile short-window shift | Loaded JS body bytes | Desktop ready (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| VeloDom | 3621.9 | 2012.907 | 708 | 0.002 | 153224 | 210.8 |
| React | 3464.8 | 2066.865 | 528 | 0.002 | 228191 | 176.7 |
| Vue | 2377.6 | 909.922 | 500 | 0 | 77656 | 131.5 |
| Svelte | 2532.9 | 830.740 | 528 | 0 | 54667 | 158.0 |
| Angular | 2624.7 | 1292.251 | 492 | 0 | 126214 | 151.0 |
| VeloDom shell + preload | 3025.9 | 1513.596 | 540 | 0.002 | 153224 | 188.3 |

36/36 measurements completed. Within the matched shell cohort, A reduced
VeloDom catalog-ready by 16.5% and FCP by 23.7%, with unchanged loaded script
bytes. Shell stabilized all variants; this is primarily visible-loading UX,
not a guarantee of faster actual data. Vue, Svelte and Angular still lead
catalog-ready. The same shell intentionally reserves layout before available
data; FCP can show this shell, not the actual catalog. Values are finite
initial-window layout sums (not CrUX p75 or a field Core Web Vitals certificate).

### Important warm route behavior

Across all 6 cold/warm trials for each matched-shell variant, VeloDom baseline
and preload-enabled shell each issued exactly four redundant 217,371-byte
GET /api/products responses during two detail/catalog hash cycles; that is
869,484 extra uncompressed API body bytes on each sequence. Each other peer
issued zero in the same warm sequence. On throttled mobile the second
detail/catalog medians were 1819.2/1680.4 ms in VeloDom baseline and
1503.8/1837.3 ms with preload, versus React 233.4/271, Vue 274/326.3,
Svelte 142.5/205.4, Angular 110.7/195.5. These are observed app integration
costs, not pure rendering times. Base source has a same-page hash fast path
that explicitly excludes HISTORY_POP; native anchor navigation may use
popstate and then remount/execute the app's mounted load. Diagnose and add
regressions for native hash click/back/forward and query/true-route changes
in a separate targeted change. Do not globally suppress legitimate new reads,
change URL semantics or modify the frozen applications mid-comparison.

### Public page-data hook pair — controlled alternative application

| Variant | Mobile ready (ms) | Mobile API start (ms) | Mobile FCP/LCP (ms) | Mobile shift | Desktop ready (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Serial page-data contract | 3432.2 | 1759.662 | 3576 / 3576 | 0 | 264.8 |
| Explicit parallel-public option | 3681.8 | 1760.941 | 3848 / 3848 | 0 | 174.7 |

12/12 measured. The desktop result improved, but the same-source mobile
median got 7.3% slower with effectively unchanged API start. The very first
mobile trial improved; two following trials did not. The small repeated sample
does not support a mobile benefit. Combined with the failed default footprint
ceilings, this implementation is **not eligible for integration into active
source**. Continue as an isolated patch if a smaller route-aware scheduler can
meaningfully overlap real application work. Preserve the explicit opt-in,
data-before-module order, guards, cancellation and cache policy in any redesign.

All 66 planned timing samples across 11 admitted variants completed, all passed
the exact-data readiness criteria. 176/176 final functional tests pass. The
manifest explicitly skips group/data/combined entries in the unchanged-source
cohort because their relevant tests are separate multi-route fixture, data-hook
pair and matched-shell cohort; excluded variants are not counted as passing
timed cases. All first-run failures, strict negative controls and raw trial
values remain available. Read the independent
[measurement report](../benchmarks/progressive-route-lab/qa/MEASUREMENTS.md)
and individual variant JSON under qa/raw/; the split manifest retains global
trial order, cohort metadata, and omitted-candidate reasons.

## Integration recommendation before any main change

| Proposal | Decision | Rationale |
| --- | --- | --- |
| A: explicit route modulepreload | Candidate for review, public-route opt-in only | Unchanged JS and runtime defaults; mobile ~14-16% cold-ready improvement, no universal desktop gain. Separate mapped route HTML and public assets are required. |
| D: matched inert shell + reserved loading slot | Adopt as documented app-owned recipe, not automatic Core rewrite | All peers near-zero observed layout shift; fallback/accessibility and no premature interactive controls pass. |
| C: parallel-public API preparation | Retain isolated patch; not eligible for main yet | Behavior tests green but mobile not improved and three hard size limits failed. |
| B: naive or aggressive route grouping | Reject | Real ordering regression or unrelated route bytes. |
| B: strict grouping and CSS-only prototype | Keep lab evidence; not eligible as Core default | Strict grouping increased requests and bytes; CSS-only saved one request with brittle discovery/rewrite. |
| Global one-chunk production output | App-specific optional Vite recipe only | One SPA can benefit, true multi-route fixture fails lazy byte isolation. |
| Repeated same-page native hash fetch | Next high-priority separate fix | Warm sequence repeatedly transfers 869,484 extra bytes; confirm correct history/guard/abort and data invalidation with dedicated tests. |

No change is merged to main. The active experimental branch only contains A
and the full evidence/recipes (not C/B's candidate runtime). Its base is PR #3,
which remains a separate review prerequisite. Review the candidate commit
37baaf1759ee535a373be47573ddc5da103e02c7 independently or cherry-pick only
after its base dependencies and release checks are accepted. Do not merge the
whole evidence branch automatically or publish an npm release.

### Release gates of the active candidate

The actual A-only code commit 37baaf1759ee535a373be47573ddc5da103e02c7
passed [GitHub Release browser matrix run 43](https://github.com/NadiaSalah/VeloDom/actions/runs/53216193164):
workspace build, regression tests, package contents and size, and the strict
Chromium/mobile Chromium/Firefox/WebKit/mobile WebKit matrix succeeded. The
previous C-inclusive lab candidate's failed limits remain above and were not
changed. The evidence-only follow-up is not a merge approval; check its own
CI head if promoting. The strict matrix does not imply all experimental
opt-ins were independently timed in every browser; those app measurements use
Chromium and the route-specific fixtures detailed above.

Local integrated A-only verification after the performance quiet window:
509/509 Node regression tests, full workspace build (docs, strict types,
lint, installed package/starter consumer checks, learning site/Store, compiler,
rendering and large-project benchmarks) and pack report all passed. Default
learning site initial JS 132.1/133.0 KiB and total JS 266.9/267.0 KiB; package
runtime 387.9/389.0 KiB and largest runtime module 39.5/40.0 KiB, all unchanged
limits. VeloDom package report: 400 files, 756.3 KiB packed, 3145.8 KiB installed;
create-velodom 4 files/1.9 KiB packed. No publication.
