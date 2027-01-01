# VeloDom Roadmap

Current source version: `1.0.1`.

This is the active roadmap, not a chronological build log. VeloDom remains
HTML-first, compiler-first, folder-first, convention-over-configuration,
runtime-light and Vanilla friendly. Preserve JS/TS parity and existing public APIs.

Completed capability details belong in the
[feature inventory](../packages/velodom/docs/FEATURE_INVENTORY.md) and
[handbook](README.md). Historical work remains in [CHANGELOG](CHANGELOG.md)
and Git history. Old green CI runs do not verify a new commit.

## Execution policy

Prioritize reliability, measurable weight, a small beginner path and independent
application evidence before adding more APIs. Execution is tracked below;
unchecked tasks are not implemented features and do not authorize publication.

Local implementation order: **M1–M3 → DX1–DX2 → CLEAN1–CLEAN3 → DX3–DX5**.
Continue with the conditional teaching cleanup (CLEAN4/P2) only where
measurements or learner evidence justify work.
CLEAN1–CLEAN2 and the CLEAN3 ownership review are now complete. CLEAN3 is not
an instruction to split runtime code without evidence.
Backend contract checks can run locally; do not wait for external pilots.
Independent developer studies (P1, APP1, DX6) and release gates R1–R4 are
separate tracks, not blockers for continued local development. Run release
gates only for an explicitly selected release candidate.
Do not carry an old R1 result across later implementation changes. Include
the reactive URL/attribute security regressions and the expression trust
boundary in the next release review; the [directives lesson](../packages/velodom/docs/lessons/features/directives.md)
describes the supported policy. Repeat the request/form URL, private cache, PWA and prototype-key regressions on the selected release commit.

When independent participants or backend access are unavailable, mark that task
blocked and continue independent local work. Never invent participant results,
registry availability or production evidence to make a counter reach 100%.

External validation: **P1** needs 3–5 independent volunteers; **APP1** needs an
independent application developer and a chosen persistent backend. Keep the
historical Store report under release monitoring and the hosted incident
separately open.

## AI-assisted application evaluations and maintenance

[Priority and reuse data lab](DATA_DELIVERY_EXPERIMENT.md): public cache and browser
validation work with current APIs, and critical-first pagination is an app/API recipe.
- [ ] Review the verified lean native fragment fix (514 Node tests, real-browser
  one-read proof, unchanged size ceilings); separately address existing anchor
  priority vs saved-scroll restoration.
- [ ] Teach bounded public freshness and confirmed-write invalidation; show
  server pagination/projection without inferring auth or freshness automatically.

The separate [progressive route experiment](PROGRESSIVE_ROUTE_EXPERIMENT.md) records
which proposals passed, failed, or remain opt-in. No default route-loading
change, blanket grouping, or npm publication follows from this lab.

- [ ] Repair redundant page/catalog reinitialization on native same-page hash
  and back/forward navigation, with query/true-route, guard, stale-read and
  scroll/focus regressions. The matched-shell lab observed four additional
  catalog GETs (869,484 body bytes) across two warm detail/catalog cycles.
- [ ] Review the explicit public-document preload option independently; retain
  lazy boundaries and do not promote the over-budget parallel data prototype.

See [benchmark evidence](BENCHMARKS.md) for the three-application lab, the
five-framework Atlas Market comparison, measured limitations and open follow-up.
These runs are not human pilot results or a release authorization.

- [x] Correct the page-init route-context documentation and deduplicate matching
  route-owned head metadata; cover static generation and runtime navigation.
- [x] Trace startup bottleneck and demonstrate isolated chunking/layout experiments;
  prepare selected runtime features before DOM insertion. Evidence: [performance diagnosis](PERFORMANCE_DIAGNOSIS.md).
- [ ] Eliminate remaining initial route discovery waves with a route-aware preload
  strategy while keeping lazy feature isolation; re-run all five frameworks under
  identical stable loading layouts and production-like transport.
- [ ] Improve programmatically invoked request/handler diagnostics, JS/MJS
  tooling and beginner recipes, and test docs examples as installed consumers.
- [ ] Verify public npm onboarding (both packages) only after an explicitly
  authorized release candidate is ready; no public publish in this study.
- [ ] Run a published-site Lighthouse/field study, cross-browser parity and
  independent human validation rather than extrapolating from local Chromium.

## V1 local baseline

Progress: **6/6 capability groups implemented (100%)**.
This measures source implementation, not release approval or ecosystem maturity.

- [x] Compiler, preferred directives, safe expressions, folder and optional `.vd` authoring.
- [x] Runtime state, components/slots, keyed loops, lifecycle and cleanup.
- [x] Routing, guards, params/query/hash navigation and explicit page-data freshness.
- [x] Requests, middleware, auth-provider hooks, native/progressive forms and public caching.
- [x] Build-time content, SEO/static output, localization/RTL, optional PWA and diagnostics.
- [x] CLI, composable starters, language tooling, installed-consumer tests and reference apps.

## P0 — V1 reliability and measurable runtime weight

Progress: **3/3 tasks completed (100%)**.

- [x] **M1 — Close reproducible browser regressions.** V1; complexity: medium;
  owner: maintainer; CLI impact: NONE.
  Extend the existing browser gate, not a second harness. Investigate the Store
  administration stale-value report and Firefox input-delivery observation with
  input events, write/read responses and lifecycle ownership. This improves
  confidence in normal HTML forms without adding framework abstractions.
  Done when a reproduced failure has a root-cause explanation and regression
  test, or an unreproduced report has a precise open disposition and evidence;
  verify three consecutive relevant runs with no hidden retries, relaxed
  assertions or increased timeouts. Keep unresolved release risks visible in R1.
  Local evidence collected on 2026-12-29: three independent Firefox runs and
  three WebKit runs passed, including native validation, Store writes, conflict
  handling and fresh post-write reads. CI retains the same repetition policy,
  protected by a contract test. The Store report remains unreproduced/open;
  no speculative Core fix or root-cause claim. See NOTES for evidence boundaries.
  Follow-up: pointer/scroll tracing isolated a late initial scroll reset after
  async mounting; Core now preserves initial no-hash scroll. Two lifecycle
  regressions, 445 Node tests, the full build/consumer matrix and pack content
  gates pass. A delayed-chunk regression also reproduced the blog navbar's 65px
  layout shift; the application layout now reserves that space. On 2026-12-30,
  the fresh nine-run matrix passed Chromium/mobile Chromium, three consecutive
  Firefox, three consecutive WebKit and mobile WebKit, including the new layout
  regression. Local M1 criteria are met; exact-commit CI and the unresolved
  historical stale-write report remain separate R1 concerns. See NOTES.
- [x] **M2 — Verify deployment transitions and lazy-load recovery.** V1;
  complexity: medium; owner: maintainer/site owner; CLI impact: NONE.
  Build on the blog's existing error boundary and static-hosting guidance.
  Add a local two-build fixture covering fresh entry, an already-open tab after
  rollout, direct dynamic routes, hash navigation, unavailable old chunks,
  offline mode and storage denial. Verify bounded recovery, usable manual
  feedback, retained assets and route-specific SEO HTML. This prevents blank
  pages without putting hosting policy inside Core. Document observed HTTP/MIME/
  cache failures, not assumed causes. Fixture success does not close the original
  hosted incident; that still needs an authorized authenticated browser check.
  Local verification: two real Vite builds on one origin; Chromium, Firefox,
  WebKit and both mobile profiles passed all rollout scenarios. The HTTP
  retention regression and the full Node suite passed (446 tests). The hosted
  incident and exact-commit release CI remain separately open.
- [x] **M3 — Prove and preserve lightweight behavior.** V1;
  complexity: medium; owner: maintainer; CLI impact: NONE.
  Extend existing performance/build reports with a reproducible Minimal app
  baseline, separately measuring framework code, application content, initial
  versus lazy JS, compressed transfer and repeated-navigation cleanup.
  Record environment, artifact SHA, method and before/after measurements.
  Investigate the narrow current showcase JS budget margin; optimize only traced
  costs, preserving source maps, compatibility and optional feature boundaries.
  Done when repeatable measurements and agreed ceilings are recorded, and any
  chosen optimization passes dependent tests. Do not raise ceilings merely to
  pass, create another benchmark command, or claim superiority from unlike apps.
  Verified: the packed consumer audit reports and enforces a reproducible
  pristine Minimal baseline. The 25-round-trip cleanup regression and existing
  showcase ceilings pass. See NOTES for byte counts, artifact fingerprint and
  attribution limits. No speculative runtime split was made.

## P1 — V1 beginner experience using the existing framework

Progress: **2/2 local tasks completed (100%)**. Independent validation is
tracked separately below.

- [x] **DX1 — One small recommended learning path.** V1;
  complexity: low–medium; owner: documentation/CLI maintainer;
  CLI impact: DEFAULT_INCLUDED for existing welcome/help copy, no new option.
  Refine the current Minimal starter and Quick Start rather than creating a
  fourth starter or more aliases. Teach HTML, small state, interpolation/events,
  one component and an optional request; introduce advanced features later.
  Group existing help into everyday and advanced commands without hiding or
  removing supported syntax. Done when the same copyable path works in JS and
  TS from a packed package, matches generated README/welcome content and the
  blog's first lesson, and distinguishes local pre-release from npm onboarding.
  Verified: the packed Quick Start snippets built in both plain-CSS projects;
  TypeScript passed strict checking after the folder-component scaffold fix.
  Seven generated combinations passed. This is not independent learner evidence.
- [x] **DX2 — Fix observed friction in existing diagnostics.** V1;
  complexity: medium; owner: maintainer; CLI impact: NONE (existing tools).
  Prioritize confirmed beginner failures from P1 or already reproducible issue
  reports. Improve existing compiler errors, stable diagnostic codes, `vd doctor`
  and `vd explain`; do not add a second error system or another health command.
  Done when each selected issue reports the relevant file/location, ownership
  and an actionable supported fix, with regression tests and synchronized lesson
  examples. Preserve safe production messages and avoid exposing secrets or
  inventing fixes that static analysis cannot prove.
  Reproduced and fixed `.vd` locations in doctor and explain. Literal navigation
  points to the actual href; malformed single-file blocks receive a stable code
  and remediation. Regression coverage includes CRLF and an earlier script.


## External developer validation — non-blocking

Progress: **0/3 independent evidence tasks completed (0%)**. These require
real participants or a chosen persistent backend; local tests do not close them.

- [ ] **P1 — Independent beginner study.** V1 validation;
  complexity: medium/external; owner: project owner and 3–5 volunteers;
  CLI impact: NONE.
  Use the [independent validation handoff](VALIDATION.md#p1-beginner-study)
  on the DX1 path. Record setup
  time, time to first page/component, manual edits, failed builds, unclear
  diagnostics and discovery of request/auth/RTL lessons. Include a small
  catalog/dashboard task to avoid judging only static pages. Done when consented,
  anonymized observations and prioritized findings exist. Agent reenactments
  and successful automated starter builds are not independent participant data.
  The handoff can validate the exact shared tarball with the existing consumer
  audit; this does not advance the participant counter.
- [ ] **APP1 — One independent backend-connected pilot.** V1 validation;
  complexity: high/external; owner: application developer/backend owner;
  CLI impact: NONE. Use the [pilot evidence checklist](VALIDATION.md#app1-persistent-backend-pilot).
  Reuse public requests, auth-provider hooks, forms, guards and freshness APIs in
  a small catalog/admin application connected to an explicitly chosen persistent
  backend. The existing mock Store is the reference, not evidence this pilot is
  complete. Exercise session expiry, slow/failing requests, conflicting edits,
  server validation, post-write reads, keyboard navigation and production builds.
  Record setup friction, defects and deployment observations against one artifact.
  Keep persistence, authorization, inventory and any payment policy on the server;
  no new Core backend or real payments. Use synthetic data and owner-approved
  infrastructure; credentials, hosting spend and external deployment require
  separate authority. Done when the workflow is repeatable and findings are
  triaged into fixes, documented boundaries or evidence-backed future work.

- [ ] **DX6 — Measure authoring friction before changing syntax.** Use the P1
  study and packed JS/TS consumers to record confusing names and AI-generated
  mistakes. Prefer actionable diagnostics and examples; only propose aliases
  with evidence and a compatibility plan. Medium/external; CLI: NONE unless
  a measured need warrants an existing-command improvement.

## V1.x — Conditional simplifications, not automatic expansion

Progress: **0/2 conditional items completed (0%)**.
These retain the original P2 and C08 identifiers. They are not release blockers
and should remain deferred if their prerequisite evidence does not exist.

- [ ] **P2 — Smaller teaching lessons when navigation evidence warrants it.**
  V1.x; complexity: medium; owner: documentation maintainer; CLI impact: NONE.
  Use P1 findings to split the long guide only where readers repeatedly get
  lost. Preserve `/features#...` links, literal code samples and the canonical
  syntax reference; do not maintain competing manuals. Done when affected users
  can find and complete the same tasks and navigation/accessibility checks pass.
  This also owns CLEAN4's optional UI extraction; do not maintain a second
  cleanup task for the same long feature page.
- [ ] **C08 — Optional Store/Admin starter when repeated setup warrants it.**
  V1.x; complexity: medium; owner: scaffolder/application maintainers;
  CLI impact: STARTER_SPECIFIC only if approved after P1 and APP1.
  Promote a minimal proven subset of the reference app, reusing existing feature
  installers and JS/TS choices. Require measured setup savings, safe placeholder
  backend boundaries and packed build/feature-combination tests. Avoid shipping
  the full Store or domain policy as framework code. No Store/Admin template
  flag exists today; this task does not add one.

## Release gates — separate from feature progress

Progress: **0/4 final release gates closed (0%)**.
Local checks and previous deployments are evidence, not substitutes for these gates.

- [ ] **R1 — Exact-commit verification.** Run `npm ci`, `npm run check`,
  `npm test`, `npm run build`, `npm run pack:check`, and the strict
  Chromium/mobile Chromium/Firefox/WebKit/mobile WebKit workflow on the exact
  candidate commit. Record the SHA and results in the release record.
  Candidate `84b0986` passed GitHub's strict browser matrix, build, regression
  and package checks; see RELEASING for evidence. This record-only change
  requires its own CI confirmation before selecting the final release SHA.
  Local verification of `e1f67b7` passed install, 450 tests, build and packing;
  one Firefox checkout run failed, and the dependency audit needs remediation.
  See [candidate evidence](RELEASING.md#local-candidate-verification--2026-12-30).
  Dependency remediation follow-up: the clean workspace install reported no
  known findings. The checkout test now distinguishes the order HTTP response
  from the success UI. Nine strict local runs passed after the update; the
  original Firefox root cause and exact-commit CI remain open.
  Keep the intermittent Store administration form report under observation;
  do not close it solely because one retry passed.
- [ ] **R2 — Registry and ownership check.** Immediately before an approved
  release, confirm both package names, owner account, authentication and version
  availability. The previous `velodom@1.0.0` unpublish is historical evidence;
  neither a 404 nor this repository guarantees that a name/version is reusable.
- [ ] **R3 — Explicit publication approval and clean-install smoke.** Publish
  `velodom` first, then the matching `create-velodom`. Verify registry
  dist-tags and create/build an app from an empty directory using npm, not
  workspace links or a local tarball.
- [ ] **R4 — Official release record.** After verification and owner approval,
  create the matching tag/release and move verified notes from `Unreleased`
  into a dated CHANGELOG section. Do not reset source history or claim npm
  publication from a website deployment.

## Maintenance evidence

Completed maintenance is recorded in [CHANGELOG](CHANGELOG.md); exact local
and release evidence lives in [RELEASING](RELEASING.md). The hosted navigation
report remains unconfirmed; a saved chunk and local recovery test do not prove
the original browser/network cause. Verify the deployed site separately.

## Code consolidation review — maintenance backlog

This is a targeted review, not authorization to remove compatibility paths.
The CLI graph formatting and repeated regex escaping were consolidated; existing
CLI output remains the contract. Prioritize the following only with regression
tests and no public API changes:

- [x] **CLEAN1 — Split CLI orchestration by responsibility.** `src/cli.ts` still
  contains command dispatch, inspection, report formatting and source heuristics.
  Build attribution, graph construction and serialization now live in
  `src/cli/` helpers, along with Markdown formatting. Keep dispatch and
  filesystem orchestration in the CLI entry point; splitting those further
  without a concrete boundary would add indirection. Existing CLI output and
  exit codes are preserved by regression and packed-consumer checks.
- [x] **CLEAN2 — Review CLI source analysis boundaries.** Group related state,
  event, component and ref extraction near the project index; check differences
  before consolidating regex heuristics. Medium–high complexity; preserve
  conservative diagnostics and original source locations with fixture tests.
  Extracted state, event, component, request, ref and slot heuristics without
  changing their rules; focused regression tests cover compatibility forms.
- [x] **CLEAN3 — Review large runtime modules.** Map request-router, page-router,
  compiler and mount ownership before splitting; distinguish lifecycle and
  cancellation semantics from superficially similar code. High complexity;
  require targeted integration and browser regression gates for each extraction.
  Ownership and cancellation boundaries are recorded in [NOTES](NOTES.md#runtime-consolidation-review).
  No speculative runtime split was made; revisit only with a concrete defect
  or measured benefit.
- [x] **Deployment and CLI cleanup:** remove duplicate blog SEO generation,
  verify subpath history restoration, and isolate the declaration formatter.

**CLEAN4** is tracked under P2, not as a separate task. Preserve anchors and
literal code when learner evidence justifies changing the long features page.

CLI impact: NONE for this internal cleanup. No new flags, templates, runtime
services or package exports are planned. File size alone is not proof of dead
code; retain compatibility and unknown paths until their usage is established.

## Authoring clarity — human and AI review

Keep existing syntax compatible. These are proposed documentation/tooling
improvements, not new directives or runtime services:

- [x] **DX3 — Show the shortest correct path.** In the handbook, package AI
  context and blog, pair a small state/event example with the point at which
  `init()` is useful. Explain template expressions versus script code and show
  a diagnostic for an unsupported expression. Low complexity; verify copied
  JS/TS examples against the packed starter and compiler tests. CLI: NONE.
  Existing packed Quick Start lessons remain the copyable path; the handbook,
  AI context and syntax reference now show the expression boundary.
- [x] **DX4 — Make directive choices discoverable.** Compare interpolation vs
  `vd-text`, `vd-bind:href` vs `vd-nav`, and `vd-request` vs `requestJson` with
  task-oriented examples. Keep the syntax reference authoritative and link to
  it from AI guidance and lessons rather than maintaining parallel inventories.
  Low–medium complexity; check links, snippets and compiler behavior. CLI: NONE.
  Added task-oriented comparisons to the handbook, package AI context and blog.
- [x] **DX5 — Clarify ownership and failures.** Teach that `src/api` runs in the
  browser, show an external HTTP call and distinguish transport, validation,
  and authorization errors. Document cancellation and safe write retries.
  Medium complexity; verify examples with a local backend fixture and avoid
  implying client guards enforce security. CLI: NONE. A loopback HTTP fixture
  covers success, 403, 422 and cancellation; production backend security and
  independent validation remain external.

## Backend interoperability — proposal for owner review

VeloDom is a browser frontend, not a backend language runtime. Existing
`requestJson`, request middleware and auth-provider hooks can call HTTP APIs
regardless of server language. `src/api` is browser code; the optional Node
adapter does not run PHP, Python, Java or .NET. The scoped HTTP client and
environment setup are implemented; real backend security validation remains
external. The remaining options require a separate decision:

1. **B1, portable HTTP recipe** (local implementation complete, low–medium).
   Scoped HTTP client, env template and dev proxy now exist; CLI impact:
   DEFAULT_INCLUDED for generated config. A loopback HTTP fixture verifies
   success, 403/422 and cancellation; read-only Laravel and FastAPI recipes
   share a JSON contract. Real session cookies, CORS/CSRF, reverse-proxy
   configuration and persistence require independent backend verification
   under APP1. Spring/.NET recipes are deferred until verified demand exists.
   Keep credentials and authorization on the server.
2. **B2, optional OpenAPI client types** (Future Research, high, CLI undecided).
   Evaluate a pinned local OpenAPI document, deterministic generated files,
   drift checks and safe regeneration without overwriting application code.
   Coordinate with C10; do not generate server handlers or imply TS validates
   responses at runtime. Require a real consumer before adding a dependency.
3. **B3, vendor adapters** (defer). Prefer ordinary HTTP and app-owned auth
   adapters; consider an optional separate integration only for demonstrated
   recurring needs. Do not add per-language Core runtimes or mandatory SDKs.

4. **B4, shared backend client recipes** (local teaching complete; CLI: NONE).
   [Backend examples](../examples/backend-contract/README.md) show one HTTP
   contract with interchangeable Laravel and FastAPI servers. Remaining real
   session, validation and authorization evidence belongs to APP1, not a second
   implementation task. Native IPC is separate from HTTP; OpenAPI generation
   remains under B2/C10.

## Rendering boundary — local teaching and future research

Progress: **1/1 local teaching task completed (100%)**. This does not mean
request-time SSR or hydration is implemented.

- [x] **SSG1 — Make the existing prerender boundary explicit.** The handbook
  and blog now show escaping text in build-time HTML and distinguish static
  output/client takeover from SSR. A test executes the blog snippet with
  hostile text. Validate URLs separately; the hook is not a sanitizer.
- [ ] **SSR1 — Research request-time rendering.** Future Research, high
  complexity, CLI undecided. Require a real use case and a design for
  per-request isolation, safe serialization, caching and failure handling.
  A separate backend may serve HTML today; do not claim the Node adapter
  renders templates or hydrates them. Defer until evidence warrants it.

## Universal platform adapters — opt-in roadmap

Keep one HTML/JS/TS renderer where possible; native capabilities differ by
host. Browser/PWA are web targets, Electron/Tauri are desktop hosts, and
Capacitor is a possible mobile host. No unified platform API or desktop CLI
flag is shipped. Do not add native dependencies to Core.

- [ ] **D1 — Define a minimal platform contract** (V1.x research, medium;
  CLI: NONE). Start from concrete file-open/save and external-link use cases.
  Evaluate a capability check and explicit unsupported/denied/cancelled results;
  propose typed app-owned adapters before adding any `ctx.platform` API.
  Browser fallbacks must not pretend to grant native filesystem access.
  Avoid generic raw IPC, universal secret storage or mandatory global state.
- [ ] **D2 — Prove Browser + Electron and the security boundary** (V1.x
  conditional after D1, medium–high; CLI: NONE). Build a minimal independent
  Vite renderer and secure main/preload bridge. Test input and sender
  validation, context isolation, sandboxing, CSP and navigation restrictions.
  Verify HMR, packaged offline startup, assets, nested routes, refresh and
  Back/Forward on Windows using a secure custom protocol or proven alternative;
  do not assume History API works on `file://`. Document capability differences.
- [ ] **D3 — Optional desktop scaffolding** (V1.x conditional after D2,
  medium–high; CLI: STARTER_SPECIFIC). Evaluate opt-in Electron scripts and
  JS/TS templates only after packaged tests pass. Preserve the web default;
  verify macOS/Linux separately and document signing and distribution.
- [ ] **D4 — Tauri and mobile feasibility** (Future Research, medium–high;
  CLI: undecided). Reuse the renderer contract where it fits; assess Tauri
  WebViews, permissions and narrow Rust commands first. Evaluate Capacitor
  separately for mobile lifecycle, permissions and safe areas. Require real
  device/platform evidence before starters; no Rust/mobile SDK in Core.

## Additional DX and production recommendations

These are candidates, not implemented APIs. Reuse existing tools before adding
new commands, dependencies or syntax.

**Q1** is covered by M2's deployment-transition fixture. Reopen only for a
newly reproduced gap; hosting cache/asset retention and bounded recovery
remain application-owned.
- [ ] **Q2 — Accessibility and performance evidence** (V1.x, medium;
  CLI: NONE). Add targeted keyboard/focus and screen-reader review recipes
  alongside existing automated checks. Measure route-level loading and
  bundle budgets on representative devices; do not claim automated checks
  establish accessibility or raise budgets without evidence.
- [ ] **Q3 — Larger-app authoring friction** (V1.x conditional, medium;
  CLI: NONE). Use the Store and independent APP1/P1 evidence to identify
  repeated pagination, session expiry and conflict-handling work. Prefer
  small app-owned recipes over new directives or mandatory global state.
- [ ] **Q4 — Editor and AI diagnostics** (V1.x conditional, medium;
  CLI: NONE). Evaluate existing language-service diagnostics and package
  guidance against reproducible JS/TS authoring mistakes. Add only proven
  fixes with source-location tests; preserve existing syntax and avoid
  mandatory AI services.

Keep OpenAPI generation, full SSR/hydration and vendor-specific adapters in
the existing research queue until real consumers justify their complexity.

## Future research — not promised APIs

| Topic | Decision and prerequisite | Complexity / CLI impact |
| --- | --- | --- |
| C10 API-contract generation | Tracked once under B2. Require a real local OpenAPI consumer, deterministic ownership and refusal to overwrite user code | High / undecided |
| Fine-grained reactivity | No promotion without a traced bottleneck and a measured net runtime benefit; preserve shallow-state semantics | High / NONE |
| SSR, hybrid rendering and hydration | Tracked under SSR1. Not implemented; require isolation, safe serialization, caching and takeover semantics | High / undecided |
| Islands and partial hydration | Depend on a proven server-rendered fragment contract; current lazy routes are not hydration | High / undecided |
| Streaming and Edge adapters | Need a named platform and abort/backpressure/cookie tests; current Node adapter is a buffered HTTP bridge | High / optional integration |
| Critical CSS | Need route-level LCP evidence and cascade-safe build analysis; current CSS advice is not extraction | High / optional build configuration |
| Optional AI providers and migrations | Separate opt-in tooling only, consent/redaction/reviewable diffs, no required services or compatibility runtime | High / separate tooling if approved |
| CMS vendor adapters and request-time locale policy | Use existing typed content/dictionary contracts first; require a real backend/domain policy | Medium–high / optional |
| Virtual lists | Need measured pagination limits plus keyboard/focus/screen-reader proofs | High / NONE |
| Realtime recipes | Start with application-owned native SSE/WebSocket, reconnect, auth changes, bounded buffers and cleanup | Medium–high / NONE |

The prior research tasks were evaluations, not completed implementations.
No research item authorizes a new directive, dependency, CLI flag or runtime.

## Rejected directions

Mandatory JSX/TSX, virtual DOM, global store, AI/telemetry, server runtime,
framework-specific CSS, or React/Vue/Angular compatibility layers.
Payments, inventory authority, tenant authorization and backend credentials
remain application/server responsibilities, never Core conveniences.

## Public package map

Checked against `packages/velodom/package.json#exports` by `docs:check`:

```text
velodom
velodom/compiler
velodom/content
velodom/localization
velodom/node
velodom/assets
velodom/pwa
velodom/devtools
velodom/vite
velodom/vite-plugin
velodom/testing
velodom/cli
velodom/scaffolder
velodom/package.json
```

## Completion rules

A checked item needs implementation or external evidence matching its acceptance
criteria. Never count a research decision as a shipped feature, a local test as
browser CI, or a packed tarball as a published npm package. Future tasks should
name the owner, developer value, complexity, CLI impact and verification needed.
