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
issue or a Core defect. M1 remains open pending isolation of event readiness and
the new fixture cache policy. All 443 Node tests and static checks passed; this
does not turn the failed real-browser matrix into a pass.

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

## Independent beginner study (unfilled)

No independent participant results are recorded. Recruit 3–5 volunteers,
including beginners, using one fixed commit/package artifact. For local tarballs,
label the study pre-release local setup rather than registry onboarding.

1. Follow the package Quick Start without coaching. Change a home heading,
   use the counter, add/render a component, edit ordinary CSS, build and preview.
2. Add a small inventory page with three local records, a filter and empty state.
   Record repeated setup and which Store reference files participants reuse.
3. Find request/auth/RTL lessons using navigation, without direct links.

Record anonymous participant ID, experience, artifact SHA, setup time, time to
first working page, build outcome, commands/files edited, unclear diagnostics,
failed navigation paths, and suggested simplifications. Do not collect secrets;
obtain consent for recordings. Automated reenactments are not independent users.

Promote guide splitting only after repeated navigation friction. Promote a
Store/Admin starter only after a minimal prototype measurably reduces repeated
setup and passes installed JS/TS combinations.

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
