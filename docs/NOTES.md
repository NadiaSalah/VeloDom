# VeloDom Engineering Notes

These are current architectural decisions and unresolved constraints, not a
second feature inventory or a log of every command. Historical implementation
details remain in [CHANGELOG](CHANGELOG.md) and Git history.

## Package identity and publication

- `packages/velodom/package.json` owns the framework's release version.
  The wrapper, private workspace/editor/examples, lockfile and plugin metadata
  follow it. `npm run version:check` detects drift without changing files.
- The CLI and scaffolder share a Node-only package-version reader. It must
  never enter a browser bundle. Generated applications start at `0.0.0`;
  their dependency is the framework version, not their own product version.
- Maintenance CLI configuration impact: **NONE**. Existing version/create
  commands use the shared reader; no new prompt, starter option or dependency
  is needed. `version:check` is repository tooling, not a new installed `vd`
  command. The six existing starter/language combinations remain the contract.
- Protocol, compiler manifest, cache and feature-ownership schema versions are
  independent contracts. Do not globally replace numeric version literals.
- `1.0.1` is the local candidate. The recorded earlier `1.0.0` unpublish is
  historical, not a reason to erase history or claim a new publication.
  Recheck registry/account state at release time.
- A successful website deployment, package build, or local tarball install
  cannot prove npm publication. Never store npm tokens, recovery codes, or
  authentication data in source/docs.

## Framework and application boundaries

- Reusable behavior belongs in `packages/velodom/src`; branding, route content,
  backend policy and domain logic belong to applications.
- Public imports are `velodom` and documented subpaths. `@`, `#app/*` and
  relative imports address application code, not hidden framework internals.
- Folder mode is the default; optional `.vd` files use the same compiler and
  runtime contracts. Folder resources win on same-name conflicts.
- Keep ordinary HTML, shallow reactive state and scoped lifecycle cleanup.
  Do not introduce mandatory deep proxies, signals, JSX or virtual DOM based
  only on a benchmark or a competitor's feature list.
- Keep legacy `data-vd-*`, supported aliases and semantic-version compatibility
  fixtures. They are compatibility inputs, not dead code.

## Routing, data and request ownership

- Resource discovery belongs to adapters. The router consumes logical resource
  maps; cancellation fences departed pages and releases the exact owning scope.
- Page data caching is public-only and bounded. Invalidating after a confirmed
  write and refetching visible data are explicit operations.
- Forward caller Fetch options through the JSON client; never change a private
  no-store request into an implicit cached read.
- Request retry must respect abort and error semantics. Middleware cancellation
  must not allow late success from ignored signals.
- Form drafts, dirty state, conflicts and backend validation are application
  policies. Progressive native forms and declarative request forms are distinct
  supported paths, not two submit handlers to mount on the same form.
- Client guards/auth providers are UX helpers. The server must independently
  enforce session, roles, tenant boundaries, CSRF and authoritative pricing.

## Build, rendering and optional tooling

- Static SEO pages are built HTML followed by client takeover, not automatic
  request-time SSR or hydration. The Node adapter is a buffered HTTP bridge.
- Vite `base` prefixes assets, not automatic route/API paths. Subdirectory
  deployment requires an explicit application/hosting route policy and tests.
- Lab, PWA, localization, diagnostics and feature installers remain opt-in.
  Production code must not contain Lab controls or require telemetry.
- CLI intelligence is static and advisory where dynamic values cannot be proven.
  CSS hints do not justify deleting selectors or extracting critical CSS.
- npm contains built ESM, types, bins, consumer docs and small starter layers.
  Repository examples, raw Core source, tests, configs and deployment artifacts
  are not npm payload. Source maps are intentional and budgeted.

## Hosted navigation recovery

The reported failed import of a hashed text chunk existed in the saved Site
artifact along with its dependencies. Its original browser/network failure has
not been reproduced conclusively; do not relabel it as a proven router bug.

The documentation blog uses the existing error-boundary hook to offer a manual
reload and at most one automatic reload per tab per minute for recognized
module-fetch failures. It avoids automatic retry offline or when storage is
blocked/corrupt, records no URL/query data, and leaves unrelated application
errors to normal diagnostics. This is application deployment policy.

Keep previous hashed assets through rollouts and revalidate HTML. Verify both
fresh direct entry and navigation from an already-open tab. Do not overwrite
generated route-specific SEO HTML with the home page while preparing hosting.

The deployment browser fixture builds a minimal consumer with the public Vite
adapter and imports the showcase recovery policy directly. Old modules are
tested in a tab that has not loaded the article yet. Independent contexts
exercise retention, missing hashed asset (404 with plain-text MIME), offline
mode and denied session storage; the second stale navigation in one tab must
offer manual recovery. It does not substitute for checking the hosted incident.

## Browser release evidence

M1 local disposition (2026-12-29): source baseline `8a16e99`, Node 24.12.0,
Windows x64, Playwright 1.61.1. The strict target list
`firefox,firefox,firefox,webkit,webkit,webkit` returned six passes with fresh
browser instances and reset backend fixtures. Existing checks verified input
delivery, dirty-state transitions, submitted/accepted writes and private reads.
The Store stale-value report was not reproduced and remains open for release
monitoring; passing repetitions are not a root-cause explanation. Firefox's
pointer-focus delivery regression remains explicitly checked. No timeout or
failure assertion was relaxed. Remote CI has not been run for these changes.
After the server extraction, a desktop matrix passed Chromium/WebKit but failed
Firefox in `storefront`, waiting for category/history navigation while still at
`/?category=workspace&sort=price-asc`. This is not proven to be the old submit
issue. All 443 Node tests and static checks passed at that checkpoint; this
does not turn the failed real-browser matrix into a pass.

Follow-up isolated a late initial scroll reset. In Firefox, a category press
reached the anchor but pointer-up/click could reach its surrounding DIV. A
coordinate probe observed the original node still connected, while scroll
changed; a scroll-call probe recorded Core's initial `scrollTo(0, 0)` at 226 ms
with the viewport already at y=514, just before pointer-down at 228 ms. The
Store's smooth scrolling amplified the asynchronous mount/interaction race.
This is evidence for the initial navigation failure, not the older stale-value
report, nor evidence that HTTP cache headers caused it.

Core now preserves existing scroll on initial mounting without a hash. Normal
navigation, Back/Forward and initial hash targeting remain unchanged. Two
deterministic lifecycle tests cover delayed mounting and initial hashes;
all 445 Node tests pass. Temporary pointer/scroll probes were removed, and
Store browser failure labels distinguish link/back/forward operations. The
three pre-fix diagnostic runs passed intermittently and are not post-fix proof.
Fresh build and package-content gates passed, including all six JS/TS starter
combinations and installed Blog/Store consumers. The first sandboxed build was
blocked by Windows junction permissions; the authorized rerun passed. CLI impact: NONE;
no exports, signatures, directives, starter options or version changed. Existing
templates inherit the runtime fix; the package syntax/AI context, handbook and
blog routing lesson teach the same behavior.

The first post-router-fix nine-run matrix passed Chromium/mobile Chromium, one
Firefox, three WebKit and mobile WebKit, but two Firefox runs failed in the
Playground. A controlled delayed-navigation-chunk regression then reproduced a
separate 65px layout shift while the page button was already interactive. The
blog's default layout now reserves its navbar's space and owns its sticky shell;
this application CSS is not part of Core. The regression clicks the live binding
while the navbar is held, then checks the main content position after release.
No sleeps, retries, timeout increases or disabled animations were introduced.
Temporary pointer diagnostics were removed.

Final local matrix (2026-12-30) passed all nine independent runs:
`chromium,mobile-chromium,firefox,firefox,firefox,webkit,webkit,webkit,mobile-webkit`.
It includes the delayed-navbar regression, unchanged Playground assertions,
Store writes/fresh reads, history, hashes, native forms and static SEO. All six
generated starter cases and installed Blog/Store consumers passed again after
the layout change. M1's local criteria are complete; the historical stale-write
report remains unreproduced/open for R1 monitoring. No remote CI or hosted-site
verification is implied. M2 remains the next local task.

Final blog fingerprint: 54 files,
`548231dccf4b652ed30e21ae6e8611bd8f7661cb77cd195b9e9b70590175c593`.
The Store artifact below is unchanged by the blog-only layout fix.

Router-only artifact fingerprints, superseded by the navbar layout rebuild
(SHA-256 of each sorted relative filename followed
by its file bytes, recursively; Node 24.12.0, Windows x64):

- Blog: 54 files, `5ad295efce06c6e619272d16605be1e93613efacb2c5e76d84dab613e0f47834`.
- Store: 67 files, `feaafc27ab5775c8d06d822736f50b4f1d3bc56b382297587774333e328abff6`.

Package dry-run: velodom 338 files / 692.0 KiB packed; create-velodom 4 files /
1.9 KiB packed. All current performance ceilings passed without increases.
These are local artifacts, not registry releases or exact-commit CI evidence.

The local browser fixture is shared in `tools/scripts/browser/static-server.mjs`.
Missing assets must return 404, never a 200 HTML SPA fallback; otherwise module
failures are misclassified as successful HTTP responses with a wrong MIME type.
HTML uses revalidation and built assets use immutable caching. Release-directory
selection is test-owned, not a hosting service or Core API. HTTP fixture tests
do not replace the planned two-build browser deployment test. CLI impact: NONE;
no npm payload, template, syntax or application behavior changes.

Use the exact candidate SHA for browser CI. Local DOM tests cannot replace
Chromium, mobile Chromium, Firefox, WebKit and mobile WebKit. A local graphics
or browser-installation failure is an environment limitation, not a passing
browser gate.

An intermittent Store administration failure previously returned/submitted stale
form data. Current instrumentation observes the submitted PUT, accepted response,
private detail read and dirty-state transitions. Desktop WebKit is repeated in
CI while this remains under observation. Historical green runs do not establish
the original root cause or verify a later commit.

The 2026-12-18 local Firefox investigation observed an initial Playwright fill
returning without an input event or inserted value on the forms lesson. A
standalone native input worked, subsequent fills worked, and five fresh-route
click/fill/validation probes passed. The browser gate now clicks the field and
asserts the delivered value before waiting for validation. This distinguishes
input delivery from validation errors; no Core behavior, retries or timeout
budgets changed. Browser-version and CI reproduction remain relevant; this
observation does not establish a universal Firefox or VeloDom defect.
The subsequent strict local matrix passed Chromium, mobile Chromium, Firefox,
WebKit and mobile WebKit. Keep the exact-commit CI requirement and historical
Store investigation separate from this successful local run.

## Minimal build baseline (M3)

Dependency refresh comparison (Vite 8.4.6, same Node/OS as below): the
pristine Minimal entry measured 118802 raw / 39596 gzip bytes and the remaining
chunks 17393 raw / 8548 gzip bytes. JavaScript SHA-256:
`0a4d9c9f706aa69614d7899fa782ffa9369694b9fd7824f88ca5797fdedfa0a6`.
The original readings below are retained for comparison.

The packed-consumer check measures a pristine Minimal JavaScript starter before
applying the separate beginner lesson. Reproduce with `npm run package:consumer`.
Two independent builds agreed on Node 24.12.0, Vite 8.1.3, Windows x64:

| JavaScript group | Emitted bytes | Sum of per-file gzip bytes | Framework / app / other rendered estimates |
| --- | ---: | ---: | ---: |
| HTML entry and transitive static imports | 119703 | 40066 | 215481 / 250 / 3408 |
| Remaining emitted chunks | 17700 | 8566 | 32362 / 1122 / 0 |

JS artifact SHA-256:
`54001ed448274a4837f703d8e0b10cf87346da12f0f6040c27694cfbce583fc6`.
It hashes sorted asset names and byte lengths followed by each file's bytes.
Rendered estimates are bundler metadata, not additive shares of minified or
compressed bytes. Deferred means outside the static entry graph; the home
route can still request some deferred chunks on first visit. Gzip is an
estimate for separately compressed responses, not a network measurement.
The pristine fixture ceilings are 120/140 KiB raw and 41/50 KiB gzip for
entry/all JS. Existing showcase and edited-starter ceilings did not change.

Showcase baseline: 128.7/130 KiB initial and 262.5/264 KiB total. The largest
initial asset is the app entry (68071 bytes; router, mount and Vite adapter
among its largest modules). Request routing is also static (28843 bytes;
runtime configuration imports it). The largest deferred asset is the features
lesson (47600 bytes of compiled application HTML). No runtime optimization
was justified in this measurement change: splitting request setup needs a
separate before/after check of boot, plugin and navigation semantics, and
splitting the lesson is conditional on usability evidence. Before/after
Minimal artifact and showcase budgets stayed unchanged.

Second security pass, measured 2027-01-01 (Node 24.24.0, Linux x64, locked
workspace dependencies, `npm run build` and `npm run performance:check`):
the previous security merge measured 129.2 KiB initial, 262.9 KiB total
showcase JS and 377.1 KiB package browser graph. The hardened candidate
measured 131.7, 265.7 and 386.6 KiB respectively. Security checks account
for the modest cost; the optional Minimal starter still meets its existing
120/140 KiB raw and 41/50 KiB gzip ceilings. Record the new narrowly bounded
showcase ceilings of 133/267 KiB and package browser graph ceiling of
389 KiB (previously 130/264/380), leaving largest-chunk, gzip, module and
package-artifact budgets unchanged. These changes are for the measured
privacy, URL, and prototype safety work, not a general license to raise
budgets or claim faster runtime.

Lifecycle regression: 25 round trips delivered one event per active owner,
zero per departed owner, and left no page listener or non-aborted home scope
after router destruction. This is an ownership check, not a browser heap claim.

## Independent validation handoff

Use [VALIDATION.md](VALIDATION.md) to prepare one artifact, run the independent
beginner study, and agree on the backend pilot's acceptance checks. No participant
or pilot findings have been recorded. Automated consumer checks do not count
as independent feedback, and the in-memory Store does not prove persistence.

## Deferred decisions

[TODO](TODO.md) now separates V1 reliability, beginner experience and real-world
validation from conditional V1.x additions and release governance. Reuse current
benchmark scripts, diagnostics, starters and Store contracts before introducing
new systems. Completing a roadmap-writing task does not complete its proposed
implementation. Current CLI impact: NONE; future per-task classifications in
TODO apply only if those tasks are implemented. No package docs, starter files
or educational UI should present the proposed work as already available.

[TODO](TODO.md) owns the research queue and acceptance criteria. SSR/hydration,
fine-grained reactivity, streaming/Edge, critical CSS, AI/migrations, vendor CMS,
request-time locale policy, virtualization and realtime remain unpromoted.
Use current generic helpers and native browser/server APIs first.

For API-contract generation, current `vd types` discovers request names with
unknown payloads; it is not an OpenAPI generator. Any future importer needs a
real local schema consumer, deterministic ownership, reviewed output, refusal to
overwrite user code and independent server validation.

## Handoff

Read the root README, TODO, package AI context and affected syntax first.
Use source/tests as evidence, update related docs and executable examples, and
record limitations honestly. Never count an external gate as complete from
local checks; do not bump, publish, push or change site access without authority.
## Backend interoperability proposal

Prefer a language-independent HTTP contract over bundling backend runtimes.
OpenAPI can describe that contract without requiring the backend source language;
browser CORS is enforced by server response headers, not by a frontend flag.
See the [OpenAPI specification](https://spec.openapis.org/oas/latest.html) and
[MDN CORS guide](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS).
For cookie sessions, configure credentials, allowed origins and CSRF protection
on the actual server; never put secrets in browser code. B1's scoped client and
development configuration are implemented; B2/B3 remain research or deferred.

## Runtime consolidation review

- `page-router.ts` owns accepted navigation, guards, history, scroll/focus and
  page lifecycle cancellation. `mount.ts` owns component instances, slots and
  subtree disposal. Similar cleanup code is not interchangeable: it must
  release the captured owner, not a newly mounted root.
- `requests/request-router.ts` owns declarative request scheduling, status,
  authorization/middleware coordination and latest-request fencing. Its
  cancellation semantics differ from navigation; do not merge the two merely
  to reduce line count. Extract pure normalization helpers only with targeted
  tests and browser regression evidence.
- The compiler owns parsing, source locations and diagnostics. Keep parser
  changes separate from runtime cleanup; compare generated metadata and
  production output before moving code.
- The blog's code blocks intentionally retain literal examples and anchor
  URLs. A UI abstraction is worthwhile only if it preserves copied snippets,
  section navigation and readability; do not replace them with runtime HTML
  injection just to shorten the page.

## CLI and authoring synchronization

CLI impact for the source-analysis and graph-builder extraction is **NONE**:
the existing commands, flags, output shape and starter files are unchanged.
The new modules are internal build-time tooling, not public imports or browser
services. Keep compatibility aliases in the static analysis until a separately
approved deprecation; do not treat heuristics as a security parser.

The prerender lesson uses trusted application HTML with explicit text escaping.
Script-tag rejection is not a general sanitizer. Client takeover replaces the
static view; it is not hydration. No SSR server or backend SDK was added.
