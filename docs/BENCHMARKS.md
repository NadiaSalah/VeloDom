# Application benchmark evidence (VeloDom 1.0.1)

Follow-up: [root-cause startup and layout diagnosis](PERFORMANCE_DIAGNOSIS.md).

This is a dated laboratory record, not a universal performance ranking, a
human-participant study, or a release certification. No npm publication or
external production deployment was performed. The developers and independent
QA roles were simulated by AI; the source, builds, HTTP/SQLite requests and
browser measurements were real. Keep the [maintenance roadmap](TODO.md)
separate from the [external-participant validation plan](VALIDATION.md).

## 2027-01-02 — Three-application consumer lab, before Atlas Market

Source commit: `cf715496f728242062f12fe62336358d6c38fe46`, installed from packed
VeloDom 1.0.1 artifact SHA-256
`323ee3c45c8e449c5e00b26c0b16cd9ab0a697d1065e7b740f2e3208b94032c9`.
The artifact was not downloaded from npm: the queried 1.0.1 release and
create-velodom returned 404 at the time. A local tarball cannot establish public
registry availability.

| Consumer app | Scope | Independent acceptance | Developer assessment |
| --- | --- | ---: | ---: |
| PaperTrail | Blog with articles, category/search, details and persisted comments | 23/23 | 21/25 |
| Cedar Supply | Store with catalog, cart, inventory and simulated checkout | 24/24 | 22/25 |
| Nawa Studio | Four bilingual RTL service pages and persisted contact form | 19/19 | 22/25 |
| Total | Three standalone Node HTTP/SQLite backends | **66/66** | 65/75 (qualitative) |

All three production builds, app-owned test suites (5, 4 and 1 respectively),
and desktop/mobile Chromium journeys succeeded. The app suite counts are
already included as steps in independent acceptance; do not add them to 66.
The separate TypeScript starter built, typechecked and passed two browser smoke
checks. This lab is not the framework's own 500-regression-test suite.

Additional 18 local page loads (3 per app/view): desktop 1440×900 and mobile
390×844, throttled CPU 4× slower and 4 Mbps down / 1 Mbps up / 80 ms latency.
Medians, milliseconds, and observed short-window layout-shift sum:

| App | Desktop FCP | Desktop LCP | Desktop shift | Mobile FCP | Mobile LCP | Mobile shift |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| PaperTrail | 48 | 76 | 0.125 | 408 | 888 | 0.086 |
| Cedar Supply | 36 | 84 | 0.060 | 308 | 888 | 0.000 |
| Nawa Studio | 28 | 76 | 0.058 | 324 | 324 | 0.034 |

Nawa's mobile LCP captured the static SEO fallback heading, not the completed
interactive page. These are lab observations, not Lighthouse or real-user Core
Web Vitals. The measured problems were incorrect top-level route arguments in
lifecycle examples, duplicate page description in production SEO output,
programmatically invoked requests falsely flagged as unused, starter lint
globs missing .mjs, incomplete end-to-end beginner recipes, and blog layout shift.
The first two are addressed in the candidate used below.

## 2027-01-02 — Atlas Market, five-framework comparison

### Test contract

The exact [specification](../benchmarks/atlas-market/shared/SPEC.md),
[reproduction instructions](../benchmarks/atlas-market/README.md), frontend source,
pinned lockfiles, SQLite server, developer notes and common harness live
in `benchmarks/atlas-market/`. Atlas Market is a catalog-heavy SPA with 1,200
synthetic products, 24 per page, filtering, sorting, search, detail, cart persistence,
atomic simulated checkout, order history and a dashboard. All apps consume the
same backend data and CSS; they use their own framework's normal state and
rendering. Native hash navigation avoids imposing different routing libraries.
No real money, accounts, external fonts/images, SSR or service-worker caching.
The VeloDom app is a genuine compiled folder page with HTML directives, public
state/lifecycle and public HTTP client; hash navigation is application-owned
under the common contract rather than a special framework router comparison.

VeloDom candidate: 1.0.1 built from the above commit plus the page-init documentation
and SEO deduplication fixes in this change. Tested package SHA-256:
`d144ac285fa0dff10ceacf3d4287c7448dc7d29c26317e9027fd346c68bf1646`.
Supplementary lesson documentation was synchronized after the measurement
artifact was packed, so a fresh package from the final commit can differ in
archive bytes; the runtime/compiler fixes are the measured implementation.
Use the original archive for a byte-identical repeat or rebuild and record the
new fingerprint. No package binary is committed.

The root framework regression suite passed **502/502**, including two new
SEO regressions, and lesson/documentation validation and strict package build
passed. These are separate from browser application evidence.

### Common measurement environment

- Node 24.24.0 / npm 11.21.3, Linux x64, Chromium 158.0.8127.0 (Playwright 1.61.1).
- Fresh browser context and separate SQLite database per functional or measured
  visit. Browser cache disabled; one common local HTTP server serves uncompressed
  production assets/API. 1440×900 desktop unthrottled, 390×844 mobile with 4×
  CPU slowdown, 150 ms latency, 200,000 B/s download (~1.6 Mbps) and 93,750 B/s upload.
- Three cold samples per framework per scenario (30 total), rotating framework
  and scenario order. All production builds and functional tests preceded the
  timing phase. Small-sample local lab results; not field data or Lighthouse.
- Catalog-ready is when the first exact 24 product cards are rendered, not
  merely when a shell, SEO fallback or title paints. Search is input-to-matching
  DOM across three queries per sample. FCP/LCP are observed browser entries in
  a finite initial window. The shift metric is the sum of observed layout
  shifts without recent input in that same short measurement, not p75 field CLS.
- Raw results: [benchmark-results.json](../benchmarks/atlas-market/shared/benchmark-results.json),
  [resource-audit.json](../benchmarks/atlas-market/shared/resource-audit.json).
  Raw Resource Timing JS/API zeros and quantized heap values are explicitly
  **unsupported**; do not interpret them as zero data or a memory ranking.

### Results

All five builds succeeded; **80/80** independent functional cases (16 per
framework, 8 per viewport), **30/30** performance runs, and **5/5** supplemental
resource audits completed. API integration tests: **3/3**, including an atomic
oversell regression with 40 concurrent checkout attempts. None of the frameworks
has a different backend capacity; the common server served 100/100 GETs at
concurrency 20, 154.64 requests/s, p50 86.69 ms and p95 161.74 ms. This is one
local backend sample, not scalable production capacity.

| Framework | Resolved version | All JS raw (B) | All JS gzip (B) | Initial JS body (B) | Initial script requests | Nonblank source LOC | Authored bytes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| VeloDom | 1.0.1 (packed) | 153,552 | 54,539 | 152,058 | 14 | 129 | 10,970 |
| React | 19.3.1 | 227,158 | 70,419 | 227,158 | 1 | 157 | 10,870 |
| Vue | 3.5.49 | 76,658 | 29,104 | 76,658 | 1 | 231 | 10,947 |
| Svelte | 5.64.0 | 52,944 | 20,185 | 52,944 | 1 | 237 | 10,467 |
| Angular | 22.3.4 | 120,771 | 40,320 | 120,771 | 1 | 341 | 14,118 |

All JS gzip is a standard local sum of independently gzip-compressed emitted
JavaScript chunks; not the actual compressed network payload. Initial body
counts use real HTTP Content-Length. The initial API response is exactly
217,371 uncompressed bytes for all frameworks. Source figures include authored
HTML shell + JS/TS/templates, exclude common CSS, dependencies, tests and build
output; formatting makes LOC highly noncomparable as a productivity score.

| Framework | Desktop catalog ready (ms) | Desktop FCP/LCP (ms) | Desktop shift | Mobile catalog ready (ms) | Mobile FCP/LCP (ms) | Mobile shift | Mobile search (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| VeloDom | 120.5 | 80/80 | 0.9 | 3271.3 | 1708/1708 | 0.98 | 85.03 |
| React | 78.8 | 52/52 | 0.73 | 3032.5 | 1664/1664 | 0.82 | 67.74 |
| Vue | 70.2 | 44/44 | 0.12 | 2186 | 832/832 | 0.43 | 62.54 |
| Svelte | 73.3 | 44/44 | 0.11 | 2095.4 | 728/728 | 0.12 | 62.24 |
| Angular | 103.2 | 76/76 | 0.12 | 2477.6 | 1148/1148 | 0.12 | 54.08 |

Build wall-time (one observed sequential run, not a robust performance ranking):
VeloDom 609.97 ms; React 546.77 ms; Vue 535.47 ms; Svelte 1708.3 ms; Angular 3046.21 ms.

### Interpretation and maintenance priorities

- The strongest VeloDom result is functional parity, HTML-first authoring and
  lower total compressed JavaScript than React (~22.6% lower in this workload).
  It has the fewest nonblank authored lines, but similar source bytes to the
  React/Vue/Svelte implementations. This does not prove lower developer effort.
- VeloDom is **slowest for catalog-ready in both measured scenarios** in this
  workload and has the largest initial layout-shift sum. Svelte was fastest on
  throttled mobile (2.095 s), Vue next (2.186 s). Vue led desktop (70.2 ms).
  Angular had the lowest observed mobile search median (54.08 ms).
  Svelte produced the smallest JS assets. These are clear opportunities, not
  results to hide or proof that the framework is inherently slower everywhere.
- VeloDom issued 14 initial script requests versus one for each peer; despite
  gzip weight below React, this fragmentation is a measurable lead for profiling
  the request dependency waterfall. Verify dependency chains before attributing
  latency to chunking; compare the effect of a route-aware bundle/prefetch
  policy while preserving lazy loading and cache semantics. Profile setup,
  evaluator and keyed-loop work using equivalent payloads.
- Reserve space for initial content/loading/skeletons and inspect the exact
  layout-shift nodes; app-specific loading hierarchy differs despite shared CSS.
  Use a consistently measured catalog-ready signal, not the heading LCP alone.
  Establish a fair identical-shell second experiment and rerun all five apps.
- Consider API compression/pagination as a separate, shared experiment: current
  217 KB full catalog is deliberately identical, and no special backend
  optimization should be attributed to one frontend framework.
- Keep programmatic request diagnostics, starter lint and docs recipes in
  the maintenance backlog. VeloDom's check had three nonblocking warnings for
  programmatic routes that worked over HTTP. No public deployment, real payments,
  human DX survey, accessibility certification, cross-browser lab, or reliable
  memory measurement in this experiment.

### Qualitative developer notes (AI developers, not human feedback)

- **VeloDom:** HTML directives/public lifecycle and request client were sufficient
  for the full app, with no extra runtime library. Explicit state/route sections
  and application-owned complex operations; diagnostic false positives remain.
- **React:** explicit JSX/hooks, memoized selectors and stable keys; routing,
  fetch/error/persistence glue remains application-owned.
- **Vue:** computed state, v-model and watchers made derivation/input and page
  reset concise; official Vite plugin and SFCs were straightforward.
- **Svelte:** runes and derived state/keyed blocks supported all features; compact
  compiled JS; no routing or UI library needed for this contract.
- **Angular:** standalone components, signals/computed and typed templates; more
  setup and TS boilerplate, normal async render scheduling in tests.
- Each implementation's README and evaluation JSON are provided. These are
  independent AI working notes, not time-to-completion or validated productivity
  comparisons; source layout and author choices differ.

Rerun the full harness after targeted fixes, record the new commit/artifact
digest, preserve raw evidence and compare under the same setup. Never claim
real-world Core Web Vitals compliance based on this small local lab.

### Post-change framework build and budget verification

The workspace check, package consumer audit, generated starters, learning-site
and Store production builds passed. The pre-existing happy-dom rendering
microbenchmark initially exhausted Node's default ~2 GB heap on the shared
lab host. Re-running that benchmark with `NODE_OPTIONS=--max-old-space-size=4096`
passed, as did the large-project compiler benchmark. This is not a browser
memory metric; profile the microbenchmark separately before treating it as a
runtime leak. An initial learning-site total-JS budget overage (267.4 KiB against
267.0 KiB) was corrected by tightening repetitive lesson prose while preserving
the examples, route/SEO contract and all existing budget ceilings. The final
rebuilt learning site passed: initial JS 132.0/133.0 KiB, total JS 266.7/267.0 KiB;
all other existing ceilings passed as well. Documentation sync/link checks passed
again. The tested Atlas runtime/compiler did not change in this prose-only
follow-up. GitHub Actions remains the independent PR gate.
