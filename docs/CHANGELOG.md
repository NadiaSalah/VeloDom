# Changelog

All notable public changes to VeloDom will be documented in this file.

VeloDom follows Semantic Versioning for the public `velodom` package. The
authoritative local package version is defined in
`packages/velodom/package.json`.

## Unreleased

- Omit redundant top scroll entries; retain non-zero history and persistent
  page state. Reuse bounded validated folder style selections without sharing
  CSS, loaders or scopes. Reuse manifest-prepared directive applicators for
  the same activation instead of selecting and checking them again.
- Reuse the normalized compiler source fingerprint and invariant SEO shell
  preparation without changing output or freshness.
- Document and test optional application-owned lazy API handlers using the
  existing explicit route registry; eager discovery and server auth unchanged.

- Decode HTML entities once with original source locations, scan interpolation
  through comparisons and quoted delimiters, keep escaped tags literal, bound
  malformed interpolation rescans, preserve nested literal blocks,
  and warn instead of injecting spans in textarea/title. Warn on duplicate
  aliases, unsupported modifiers, malformed loop/model syntax; report physical
  Vite locations and enforce errors in virtual `.vd` template imports.

- Refresh local JS/TS folder-config dependency graphs for each SEO build;
  replace balanced nested app-shell content and discard deleted Lab records.
  Keep detailed compiler records out of production and non-Lab sessions.

- Reject ignored command options and surplus arguments before dispatch, report
  test-mode/preset conflicts before writing, protect unrelated preset targets
  and render safe scaffold next-step paths.

- Preserve continuous optional-chain short-circuiting, grouping boundaries,
  method receivers and blocked-member rules; reject optional-chain update targets.
  Evaluate a postfix update's computed key and getter only once.
- Consolidate request throttle/debounce delay parsing with identical priority,
  validation, diagnostics and legacy aliases.

- Reserve app mount ownership before plugin setup; fence stale page navigation
  and invalid paths; unsubscribe a failed initial effect. Bind request routes,
  auth, middleware and hooks to the app that owns the active page.
- Abort all active cache-owned page reads on app destroy, including invalidated
  and saturated reads. Request caching requires explicit public responses for
  unscoped same-origin cookie-capable reads and does not coalesce such cold reads.
  Track the earliest expiry to avoid repeated full scans on warm cache hits.
- Preserve native Request method/headers and structured HTTP failure status.
- Keep layout and page style scopes together and release each owner on abort.
- Preflight resource and feature file plans, refuse unsafe linked paths below
  the selected project root and roll back owned writes on failure.
- Consolidate equivalent binding lifecycle and resource indexing code without
  changing directive order, validation or public entry points.

- Offer Vanilla JavaScript or TypeScript and opt-in offline AI documentation in
  both interactive setup modes. `--agent-docs` copies versioned package context
  and lessons; `--no-agent-docs` avoids an extra copy. `vd docs agent-status`
  checks version and content; `vd docs agent-sync` updates only managed,
  unchanged snapshots or explicitly opts in. No browser runtime change.

- Observe synchronous late lifecycle cleanup failures without escaping the
  disposed owner; fence synchronous plugin reinstallation during teardown.
- Deduplicate reentrant prefetch intent before invoking loaders; observe
  synchronous and asynchronous failures and allow retry without touching data.
- Keep historical QA runs separate from strict current tests, verify freshly
  installed packed artifacts, gate packed Prefetch/Lazy/Plugins in CI, and
  refuse stale release-site deployments. Verify
  every generated Pages route, referenced assets, sitemap and 404 fallback.

- Fence asynchronous plugin setup against destroy/remount, roll back completed
  plugins on setup rejection, and run every registered cleanup despite failures.

- Restrict runtime intent prefetch to unguarded app-relative routes. Skip
  global/page guards without evaluating them, and ignore external or ambiguous
  link targets; preserve ordinary opt-in public code warming. Legacy mapped
  navigation retains its resolved page guard, metadata and route query.

- Preserve the committed page and data on native or router-driven fragment-only
  navigation at the same path/query; keep guards for actual path/query changes.
  Prepare manifest-selected directive features before candidate insertion and
  abort failed candidate work without changing request authorization.
- Deduplicate conflicting page SEO metadata/canonical/locale keys, preserve
  unrelated metadata, and add an explicit, off-by-default experimental
  route-document modulepreload option with conservative eligibility checks.
- Cancel duplicate submits from the same enhanced progressive form while a
  request is pending, including the native default action. Server idempotency
  and ambiguous-outcome recovery remain application concerns.
- Add a runnable opt-in scoped-live application/backend example: authorized
  revision invalidation, typed delta/reset, fixed 25 ms batching and optional
  server-side smaller-envelope selection. No default adaptive scheduler,
  Core live API or universal performance claim.
- Apply learning-site deployment only after both the strict release browser
  matrix and the separate Request/Form/CRUD CI job succeed on main; manual
  reruns go through the release workflow. This does not publish npm.

- Synchronized security examples in the educational API/auth/compiler/runtime
  lessons and generated AI lesson links; added precise Firefox form-input
  assertions for the intermittent step-2 regression.

- Hardened request and form URL boundaries: named-only HTML requests, no
  transport overrides from directive config, strict relative/HTTP(S) API
  targets, same-origin form actions/redirects with separate opt-in origin
  lists, and safe default redirect handling. Server-session reads are no-store.
- Hardened request memory cache and optional PWA storage against private or
  non-retainable responses; fenced stale cache writes and rotated old worker
  cache namespaces. Preserved public reads, scoped identities and cancellation.
- Guarded framework-managed state, URL dictionaries, request parameter maps
  and component/DOM refs against prototype-sensitive keys without treating
  arbitrary nested application data as sanitized. Measured the security cost
  and narrowly adjusted browser graph/showcase ceilings; retained all other
  artifact and size gates.

- Hardened dedicated and generic reactive URL/attribute bindings: reject
  executable URL schemes, unsafe active-element targets, inline event
  attributes and `srcdoc`, and preserve normal links, image assets and ARIA
  semantics. Documented the developer-authored expression trust boundary.
- Reduced generated learning-page size by escaping quotes only in HTML
  attributes, not text nodes, preserving the existing JavaScript budget.

- Normalize npm binary paths so publishing preserves the CLI entries instead of
  silently removing them from package metadata.

- The Store browser regression now waits for the documented reload focus handoff
  before editing a draft, avoiding a race between focus restoration and input.

- Clarified the HTML-first application-framework identity across the handbook,
  package introduction and learning site, including backend and SSR boundaries.

- Fixed back-navigation scroll restoration under deployment prefixes and
  static SEO URLs for sites mounted below the origin root. The learning site
  now uses the framework's sitemap and robots output directly.
- Extracted the shared declaration formatter from the CLI without changing
  commands or generated project types.
- Consolidated the Pages and browser-test servers and reduced repeated lesson
  markup to stay within the existing site JavaScript budget.

- Added GitHub Pages deployment for the learning site, with an optional router
  base path and static-hosting link handling. The workflow builds from `main`.

- Moved the teaching site's Features and Reference explanations into packaged
  Markdown lessons. The site renders them during Vite builds and development;
  `docs:sync` regenerates the lesson index and `docs:check` verifies it.

- Aligned the roadmap link, HTTP helper reference, package boundary map and
  teaching-route catalog with the current source. Documentation checks now
  validate local Markdown links and anchors across maintained guides.

- Refined the desktop roadmap into an optional platform contract and added
  backend-neutral client recipe recommendations without introducing runtime APIs.

- Recorded opt-in desktop compatibility, security and starter research and
  additional production/DX recommendations in the roadmap; no runtime added.

- Split CLI source heuristics, graph construction and Markdown formatting into internal modules;
  preserved command formats and compatibility inputs. Added focused source
  analysis and local HTTP contract regressions.
- Clarified minimal authoring choices, expression boundaries and backend error
  ownership in the handbook, package AI context, syntax reference and blog.
- Made the blog's build-time prerender example escape text and added a test
  that executes the displayed code. Documented static HTML trust boundaries.

- Added opt-in `createHttpClient` over the JSON transport, public environment
  and development-proxy starter configuration, and separate-backend guidance.
  Server-side security policy remains application-owned.

- Split CLI build attribution and size analysis into an internal module, with
  regression coverage. Added human/AI authoring and backend interoperability
  proposals to the roadmap; no new backend runtime or syntax is implied.

- Extracted CLI build attribution, size summaries and suggestions into an
  internal build-analysis module. Preserved report fields and command syntax.
  Added authoring-clarity review tasks to the roadmap; no backend integrations
  or public syntax were added.

- Consolidated internal CLI graph serialization and shared regular-expression
  escaping across CLI, CSS inspection and single-file parsing. No public API,
  command syntax or generated starter changes. Recorded scoped cleanup candidates
  in the roadmap.

The current repository is the V1 source baseline. Its package manifests now use
`1.0.1`, but this changelog does not yet represent an official public release
or claim that a matching package is available from a registry.

Aligned the framework, scaffolder, workspace consumers, plugin version, starter
examples and package guides to `1.0.1` after the earlier `1.0.0` unpublish.
Publication and tagging remain separate owner-authorized actions.

The documentation showcase now offers a bounded reload and accessible fallback
for failed lazy module loads after deployment or network interruption. This
application-only recovery does not change the public router contract.

### Roadmap prioritization

- Updated locked build/test dependencies and raised the Vite baseline for
  generated projects. Added a mock order response assertion to the browser
  gate to distinguish checkout activation/backend failures from rendering.

- Fixed original-file coordinates for single-file CLI diagnostics. Added a
  stable malformed-template finding, precise literal navigation locations and
  text explanations with source positions.

- Aligned the Minimal JavaScript/TypeScript beginner path across packed docs,
  generated README, CLI help and the showcase. Fixed the generated folder
  component's implicit-any hook for `vd create component --ts`. The packed
  consumer audit builds both copied lessons and type-checks the TypeScript one.

- Added a pristine Minimal JS baseline to the packed consumer audit: static
  entry/deferred raw and gzip payloads, separate rendered-module attribution,
  artifact fingerprint and fixture ceilings. Added repeated navigation cleanup
  coverage without changing runtime or showcase budgets.

- Added two real Vite builds to the existing browser gate to verify deployment
  transitions, old asset retention, route SEO, and the showcase's automatic and
  manual recovery. No package runtime or CLI changes.

- Fixed late initial scroll reset after asynchronous mounting. Initial URLs
  without hashes preserve existing scroll; subsequent navigation, history and
  hash targeting keep their behavior. Added lifecycle regressions and synchronized
  the handbook, package syntax/AI context and blog routing lesson. Browser Store
  failures now distinguish category clicks from Back/Forward transitions.
- Reserved the blog navbar's layout space before its lazy component mounts;
  a controlled browser regression verifies that content remains stationary.
- Completed local M1 verification: 445 Node tests, build/consumer/package checks
  and nine browser runs passed on 2026-12-30. P0 is 1/3; M2 is next. This does
  not close historical Store monitoring, hosted incidents or release CI gates.

- Started M1/M2 verification: retain three independent Firefox and WebKit CI
  runs, protect the policy with a regression assertion, and extract the local
  static fixture from the browser runner. Missing assets now return 404 instead
  of HTML; tests cover route HTML, cache headers, release switching, backend
  passthrough and encoded traversal. Full browser rollout scenarios remain open.
- Reordered TODO around V1 reliability/deployment evidence, measurable runtime
  weight, beginner onboarding and one independent backend-connected pilot.
- Added owners, complexity, CLI impact and observable acceptance criteria;
  retained release gates R1–R4, beginner study P1, conditional P2/C08 and research
  decisions without marking unimplemented work complete.
- Updated README, handbook handoff and engineering notes. This is planning-only:
  no runtime, public API, syntax, template, dependency or version change.

### Maintenance consolidation

- Consolidated current README, TODO and engineering decisions, keeping detailed
  syntax/examples in the handbook and historical changes in this file/Git.
- Unified CLI/scaffolder package-version reading and added a local release-drift
  gate across workspace manifests, lockfile, runtime metadata and install docs.
- Kept the framework candidate at `1.0.1`; generated app and protocol versions
  are intentionally independent. No registry/tag/push/deployment is implied.
- Bounded showcase chunk recovery across routes to one automatic reload per tab
  per minute, without recording URL/query data; retained manual offline/storage
  failure recovery. The original hosted import failure remains unconfirmed.
- Corrected handbook links after documentation consolidation and clarified
  independent application/plugin versions in the blog's architecture lesson.
- Strengthened the Firefox form gate with pointer focus and an immediate input
  value assertion. A local trace showed the initial fill sometimes produced no
  input event; five click/fill/validation probes passed without retry or longer
  timeouts. No Core form behavior changed and temporary trace code was removed.

Earlier browser investigations observed intermittent stale Store administration
form values. Instrumentation now checks PUT payload/response, private detail
reads and dirty-state transitions; repeated WebKit runs remain a release gate.
Historical passing retries are not proof of root cause or of this candidate.

### Added

- Added a JSON-client regression for forwarding standard `fetch` options and
  strengthened the Store browser gate to match the private detail request
  initiated after navigation, reporting revision/cache source on stale reads.
- Strengthened the Store administration browser gate after an intermittent
  WebKit failure: a saved product must be returned by a fresh private detail
  GET and rendered in the detail heading. The HTTP fixture test asserts the
  same post-write read contract. No timeout, Core API, or example behavior was
  changed; the underlying intermittent cause remains under verification.
- Added concise GitHub Actions annotations for failed browser targets. They
  identify the target, step, URL, and root error without exposing page-body
  snapshots in the public annotation; the strict matrix still fails normally.
- Recorded the feasibility boundary for future API-contract generation and
  fine-grained reactivity, evaluated the hybrid-rendering boundary without
  promotion, and triaged islands, streaming/Edge transport, and critical CSS.
  The AI, migration, CMS, locale, virtualization and realtime research entries
  also received explicit no-promotion decisions based on current source and
  example evidence.
  Recorded an independent-developer observation protocol and blank study sheet
  for still-open starter/navigation decisions. No new runtime or CLI API.
- Stabilized the `/forms` browser gate by waiting for its reactive step marker
  before typing; this does not change the framework or page's public syntax.
- Added an opt-in Store-owned production diagnostics recipe over existing
  request hooks and recoverable boundaries. It samples allowlisted metadata,
  isolates sink failures and disposes pending work; no collector is mounted
  by default and no Core telemetry API or dependency was added. Documentation
  covers explicit sink choice, private source maps and client-only IDs.
- Added C07 larger-project regression evidence: a deterministic 80-page,
  32-component compiler graph with warm/invalidation checks; repeated real
  Vite builds including `/preview/` asset base; and 160 route mounts checking
  guard changes, listener removal and owner cleanup. Build/test gates assert
  structure rather than unstable wall-clock thresholds. Store response
  sampling remains a small local fixture, not throughput evidence.
- Completed C06 without a form DSL: the store's edit page composes an
  application-owned dirty baseline with existing route guards for links/Back
  and a best-effort native unload prompt. Optional progressive forms now
  associate server field errors accessibly, abort detached uploads, fence
  ignored-abort completions, and keep accepted-submit success distinct from a
  redirect failure. Corrected the package syntax guide's misleading combined
  `vd-form`/`vd-request` example. The separate `/forms` teaching route now
  exercises keyed repeatable fields, native multi-step review and cancellable
  latest-only local validation. Repaired the documented `$event` alias in the
  safe expression evaluator, with DOM and browser regressions. The optional
  schema adapter was evaluated but not introduced; no new public import,
  directive, dependency or CLI option. The lesson remains a lazy route and
  initial blog JavaScript budget is unchanged.
- Added explicit app and page/component-context page-data invalidation/refetch
  over the existing public-only loader cache. Fresh reads update mounted
  `state.data` without remounting or replacing drafts; concurrent reads
  coalesce, and failed/aborted reads retain last good state. Store admin writes
  and account changes now invalidate affected public catalog pages; the list
  refetches authoritative filters/totals and retries a failed post-write GET
  without resending the accepted mutation. Removed superseded manual row patch
  and one-off edit reload handler; retained public request-route compatibility.
  Added Core, real HTTP-consumer, installed-package and browser regressions.
  No new standalone export, CLI prompt, dependency or version bump.
- Fixed stale navigation commits across resource/layout/data/style/module/hook
  and fallback awaits. Client PageDataContext now offers optional signal;
  cached read cancellation is subscriber-aware, SWR stays cache-owned, and app
  destroy aborts tracked background work. Mounted components clean captured
  owners instead of a reused page root; directive/loop cleanup awaits async
  ownership release. Added 23 regressions plus installed runtime/TS checks and
  aligned package/AI/blog guidance. Consolidated cancellation coordination;
  preserved hash/guard behavior, destroy-before-onCleanup, public exports,
  CLI choices and version. Explicit page invalidation/refetch remains C05 work.

- Unified retry cancellation across declarative requests and the optional
  retry wrapper. Aborted contexts and AbortError never retry; middleware stops
  before another operation, preserves cancellation, and rejects ignored-abort
  completions. Disposed/replaced bindings suppress late completion effects
  after async success callbacks. Added twelve regressions and removed the
  duplicate/uncancellable waits; running backend writes are never claimed to
  be rolled back. C05 remains open for page-data/router/refetch work.
- Hardened the existing optional request cache with bounded LRU/in-flight
  retention, GET coalescing with independent cancellation, header/credential
  identity, explicit private-scope fencing and pending-write invalidation.
  Moved cache coordination to one Core module and removed its superseded
  helpers while retaining public imports, custom keys and zero-TTL behavior.
  Added ten regression tests and installed-consumer option checks; C05 remains
  open for page-data/router/retry auditing rather than claiming full completion.
- Completed C04 with a large-application organization recipe, optional
  app-owned store wire contracts/JSDoc, explicit browser/server/deployment
  boundaries, and matching educational/AI guidance. The installed-package gate
  now inspects and builds both real reference consumers outside the workspace
  and strictly checks the JS HTTP wrapper plus the handbook's JS/TS snippets.
  Fixed two documentation links' explicit noopener attributes exposed by that
  gate. No Core API, discovery rule, starter, dependency or version changed.
- Completed the store backend/session boundary with a replaceable local HTTP
  fixture, server-session auth provider, guarded administration routes,
  authoritative cart tax/totals, CSRF-protected optimistic writes, idempotent
  no-charge mock orders, owner/role/tenant denial, expiry/logout/account-change
  behavior, private-cache headers, and abortable reads. Browser output is
  checked for server-only secrets; focused contract and production browser
  coverage close commerce milestones C02 and C03 without changing Core APIs.
- Extended `examples/velodom-store` with a separate administration layout and
  shared catalog repository: URL-backed server pagination, detail/edit routes,
  native validation, optimistic revision conflict recovery, focus-restored
  request feedback, readable statuses, and confirmed bulk publication actions.
  Deterministic unit/browser coverage proves failed/conflicting drafts remain
  intact. The completed C03 fixture now supplies actual session/role denial.
- Added the separate `examples/velodom-store` public-package consumer with
  deterministic catalog/product/cart/quote data, URL-backed filtering,
  versioned id/quantity-only persistence, direct product SEO entries, RTL, and
  an explicitly non-transactional checkout. Unit and desktop/mobile browser
  gates cover its critical state and navigation outcomes.
- Added one ordered Minimal + JavaScript + plain-CSS beginner journey to the
  shipped Quick Start and generated Minimal README. The installed-tarball gate
  now creates its documented component, applies the lesson, and builds it before
  the existing six-starter compatibility and size checks complete.
- Added source-tested list and progressive-form recipes that demonstrate
  loading, success, empty, request-error, native-invalid, and server-field-error
  states using existing directives and optional plugins.
- Added installed-tarball copy-to-project verification for the literal beginner
  lesson, generated component/scoped style, public favicon, and production asset
  URLs while retaining the existing Vite and browser parity coverage.
- Repository-only `pack:report` checks both real npm artifacts for allowed files,
  declared entry points, known private/generated paths, and download/install/file
  budgets while retaining debugging source maps. No new framework API or dependency.
- Tested two-file first-feature lesson on the teaching homepage, with an explicit
  distinction between the source repository, educational site, and generated starter.
- Organized repository checks into package/quality/browser/performance folders;
  npm entry commands remain stable and CI uses `browser:check`. ESLint now covers
  the current tools/tests/scripts paths instead of obsolete root folders.
- Consolidated repetitive root README history into links to the existing changelog
  and notes; added a separately counted V1 simplicity/adoption follow-up roadmap.

- HTML-first pages and components with compiler-validated `vd-*` directives,
  safe expressions, text interpolation, reactive state, lifecycle cleanup,
  refs, events, slots, scoped styles, and optional `.vd` single-file modules.
- Folder-first routing with nested and dynamic routes, params, query values,
  hash navigation, layouts, navigation guards, prefetch, focus management, and
  scroll restoration.
- Declarative requests with application-owned API routes and middleware,
  authentication providers, role checks, status state, cancellation, hooks,
  debounce, throttle, retry, optional caching, and progressive native forms.
- Build-time static SEO output, visible fallback content, canonical and social
  metadata, structured data, sitemap/robots helpers, content collections,
  localization, native `Intl` helpers, RTL direction support, and asset checks.
- Optional public package entry points for compiler, Vite, content,
  localization, assets, Node integration, devtools, testing, CLI, and project
  scaffolding without adding unused capabilities to the browser runtime.
- Local project intelligence through `vd inspect`, `doctor`, `stats`, `routes`,
  `graph`, `health`, `benchmark`, `build-report`, `docs`, and `types`.
- Experimental optional VeloDom Lab with a versioned read-only protocol,
  bounded safe serialization, mounted route/component/state/binding views,
  request/event timeline, compiler metadata, highlighting, search, themes,
  responsive UI, and Vite hot-update refresh.
- `vd lab`, deterministic `vd explain`, focused `vd inspect` views, Lab setup
  diagnostics, and an optional Lab choice in the shared project scaffolder.
- A shared project scaffolder used by `vd create`, `vd init`, package binaries,
  and the separate `create-velodom` wrapper. It composes Minimal, Blog, and
  Empty starters with optional JavaScript/TypeScript, CSS/Tailwind, ESLint,
  Prettier, route examples, localization, tests, Git, install, and startup.
- Package-local quick start, syntax reference, feature inventory, and AI
  guidance that ship with the package artifact.
- A repeatable compiler-cache benchmark that reports cold compilation, warm
  reuse, and an invalidated rebuild without imposing machine-specific timing
  as a release threshold.
- An internal build-time Project Index that discovers source resources once and
  shares cached template, companion script, page config, and compiler metadata
  across CLI inspection, diagnostics, types, docs, graph, health, security, and
  build reporting without becoming a browser API.
- Stable project diagnostic IDs and categories, source locations for statically
  located template findings, conservative component/request/directive typo
  suggestions, and deterministic `vd explain <diagnostic-code>` guidance.
- A read-only `vd check` composition that reports compiler, accessibility,
  relationship, security, build/configuration, generated-type, and
  maintainability steps while explicitly marking real browser tests as not run.
- Preview-first `vd fix` support for a reviewed syntax-only allowlist covering
  legacy directive/event attributes and the request-state alias, with an
  explicit guarded `--write` mode that never edits application scripts or
  deletes files.
- Project-Index doctor checks for invalid app-relative navigation, unwritable
  request targets, explicit TypeScript prop-contract mismatches, missing child
  expose members, and conservatively unused shallow state.
- Richer optional application declarations that preserve route parameters,
  request names, static `vd-props` keys, and required/optional facts from an
  explicit `ComponentInitContext<Props>` contract while retaining `unknown`
  value types.
- Versioned, source-free Rollup build metadata emitted by the Vite plugin and
  consumed by `vd build-report` for initial/route/component/shared/lazy-feature
  attribution plus measured rendered-module dependency duplication.
- Idempotent `vd add i18n|pwa|tests|lab` installation with preflight conflict
  checks, explicit dependency installation, and a hashed generated-file /
  controlled-modification manifest at `.velodom/features.json`.
- Read-only Lab ownership hierarchy, recent state diffs, payload-free request
  waterfall, ID-correlated route timeline, directive/source inspection, and
  Clipboard-backed local diagnostic commands.
- A thin `vd test` command that runs existing application package scripts for
  all, unit, browser, compiler, route, request, component, or accessibility
  layers and fails honestly when the selected layer is not configured.
- A dependency-free VeloDom CLI wordmark for interactive help and scaffolding,
  with ANSI colors only when requested/safe and explicit `--no-logo` and
  `--no-color` controls that keep JSON, version, CI, and piped output stable.
- Public `velodom/testing` compiler-fixture, route-resolution, recorded request
  mock, DOM-event, and compiler-backed accessibility-smoke helpers alongside
  the existing page and component mounts.
- Safe first-party feature lifecycle commands: `vd features`, hash-guarded
  `vd remove`, transactional `vd upgrade`, and versioned data-only
  `vd preset export/apply`. Controlled files carry reversible source snapshots;
  legacy or user-modified ownership entries are reported and never deleted.
- Optional localization plurals through `Intl.PluralRules`, named primitive
  interpolation, inferred/validated locale direction, typed key completions,
  stable missing/extra/unused/unknown/direction diagnostics, and static
  `vd i18n extract|check` project commands that never execute app modules.
- Build-only `vd inspect css|assets` intelligence with route/resource CSS
  attribution, cross-resource declaration duplication, conservative unused
  selectors, logical-property guidance, local asset hashes and references,
  intrinsic-dimension checks, responsive-image advice, and possible LCP hints.
- Optional `velodom/pwa` build integration with static manifest diagnostics,
  bounded declarative cache strategies, an explicit offline fallback and
  external registration asset, plus reversible `--pwa`/`vd add pwa`
  scaffolding. Projects that do not enable it receive no service worker or
  registration runtime.
- Structured runtime diagnostics with stable error IDs, bounded normalized
  source frames, compiler/router/request/component/runtime grouping, and
  hierarchical application ownership. Recoverable error hooks receive the
  structured report, while the opt-in `velodom/devtools` overlay observes and
  groups reports without taking over application fallback or retry behavior.
- Optional plugin manifests with exact plugin versions, documented VeloDom
  compatibility ranges, browser/build/Node capability declarations, duplicate
  and named-conflict diagnostics, plus a pure `inspectPluginConformance()`
  report that never executes third-party setup or cleanup code.
- Expanded release gates with mobile Chromium, unexpected browser-error
  detection, a six-case Minimal/Blog/Empty JavaScript/TypeScript starter matrix,
  generated-starter bundle ceilings, compiler/render benchmark execution, and
  browser-runtime size measurement derived from real public import reachability
  rather than unrelated optional package modules. Local browser checks now
  default to required desktop/mobile Chromium, while strict CI explicitly owns
  the complete five-target matrix; the static test server is force-closed after
  the gate so failed optional launches cannot retain it.
- An enforced first TypeScript `strict` slice for stable/shared contracts and
  low-dependency Core utilities, wired into normal checks and package builds.

### Changed

- `requestJson` now honors standard `RequestInit` options advertised by its
  TypeScript contract. The Store example requests `cache: "no-store"` for
  private session, order, and admin reads as well as returning server no-store
  headers; no new directive, CLI option, export, or dependency is involved.
- Consolidated reusable framework behavior under `packages/velodom/src` and
  kept the documentation blog under `examples/velodom-blog` as an ordinary
  application consuming public package entry points.
- Replaced the obsolete standalone starter copy with composable shared files
  under `packages/velodom/templates/default` and starter-specific overlays
  under `packages/velodom/templates/starters`.
- Kept Vanilla JavaScript and TypeScript as equivalent application authoring
  choices while framework implementation and generated declarations remain
  typed.
- Kept static rendering, Node integration, editor intelligence, devtools, and
  project analysis optional and outside the default browser runtime.
- Split the tiny production inspection hook from the full development session
  and Lab UI so normal builds can remove all Lab bootstrap code.
- Added a plugin-instance incremental compiler cache keyed by normalized source
  and effective compiler options, with exact-source diagnostic safety,
  automatic source/HMR invalidation, and a bounded 256-entry LRU policy. The
  standalone compiler remains deterministic and uncached.
- Tightened reactive callback, dynamic init-result, and DOM-ref typing without
  changing emitted behavior or the Vanilla/TypeScript application contract.
- Expanded the enforced TypeScript `strict` boundary through the compiler and
  optimizer implementation, safe expression parser, language-service compiler
  path, and `.vd` source-position helpers. Internal AST, attribute, diagnostic,
  and optimizer-error contracts are now explicit without changing public
  template syntax or generated output.
- Expanded the same monotonic strict boundary through directive registration
  and lazy feature modules, safe-expression evaluation, and the auth,
  middleware, binding, and request-router dependencies used by declarative
  requests. Unknown thrown-value inspection is now shared instead of duplicated
  across compiler and request paths; public syntax and exports are unchanged.
- Expanded the strict boundary through component mounting, page routing and
  matching, resource-adapter validation, page data, scoped styles, runtime SEO,
  page events, lifecycle-hook dispatch, and recoverable error boundaries. The
  runtime contracts now narrow DOM roots, route state, component refs, lazy
  modules, and cleanup ownership without changing application authoring.
- Completed the staged TypeScript `strict` migration through CLI/project
  intelligence and scaffolding, then replaced the transitional file allowlist
  with `src/**/*.ts`. All package sources, including optional public subpaths,
  adapters, and Vite build modules, now enter the same strict gate automatically.
- Replaced repeated CLI template reads and compiler passes with the internal
  Project Index while preserving the existing `vd inspect --json` report shape.

### Fixed

- Bounded opt-in public page-data retention and pending-read tracking at 100,
  coalesced matching cold/SWR loads, and observed background refresh failures
  without extending the original freshness age. Added internal invalidation
  fences and app-destroy cleanup, rejected non-finite stale windows, and removed
  the old unbounded refresh helper. Thirteen regressions plus an installed
  public-app smoke check cover the behavior. Public invalidation/refetch and
  loader navigation cancellation remain open in C05; no new directive/API/CLI.

- Forwarded the optional direction controller from the current page context to
  component lifecycle hooks and synchronized the public TypeScript context, so
  documented `ctx.direction` behavior now matches pages and components.
- Fixed production blog logos by importing assets through Vite rather than
  referencing `/src` from runtime templates; constrained playground grid cards
  and single-file lesson grids so wide code samples scroll internally on phones.

- Unified CLI parse and asynchronous error handling; made command help
  side-effect free; accepted branding flags during scaffolding and added
  narrow-terminal fallback. Git completion output now reflects actual setup.
- Removed false navigation errors for bound href expressions by reusing the
  compiler AST instead of a second regular-expression attribute parser.
- Corrected ARIA boolean tokens, case-sensitive CSS variables, and stale
  string-to-object style bindings. Existing generic HTML booleans are unchanged.
- Preserved readable diagnostics for unusual thrown values and excluded form
  values from diagnostic markup snapshots without touching the live DOM.
- Improved starter keyboard focus/responsive styles and documentation sidebar
  reachability/reduced motion. Corrected stale roadmap and SSR/hydration labels.

- Made the public application and plugin `navigate()` implementation honor its
  declared Promise contract even when an invalid or empty target is rejected.
- Reported a missing `#app` HTML-shell mount element as one actionable router
  diagnostic instead of allowing the optional error boundary to receive a null
  target and trigger a secondary failure.
- Restored `.vd` page lazy-loading parity by extracting only `<config>` as
  eager route metadata and reusing one lazy module loader for template, script,
  style, and manifest exports; production verification now rejects leakage of
  the showcase single-file page into the entry chunk.
- Reconciled stable keyed `vd-for` updates by moving existing DOM/component
  ownership ranges, preserving focus, form edits, listeners, refs, and local
  component state across reorder/insert/remove operations, with conservative
  rebuilding for unkeyed, ambiguous, or same-key/new-object items.
- Made components that own `vd-for` receive current and nested loop-scope
  values through `vd-props`, resolve dynamic component keys, remount after
  asynchronous list replacement, and dispose lifecycle/ref ownership safely.
- Corrected the Blog starter and `vd create feature --blog` output to pass
  expression-derived component values through `vd-props` instead of the
  static-string `vd-prop-*` family, and added empty/list rendering states.
- Corrected stale showcase examples for the root page convention, full-path
  hash navigation, progressive `vd-form`, and the localization formatter API.
- Hardened navigation guards against invalid handlers and unsafe redirects,
  prevented stale asynchronous navigation from winning races, and restored
  the active URL when history navigation is blocked.
- Supported same-route hash scrolling without remounting and kept navigation
  focus and sidebar state aligned with route/hash changes.
- Improved expression diagnostics, optional access handling, recoverable page
  and component boundaries, request-state validation, and source-aware errors.
- Made generated projects reject unsafe paths, non-empty destinations, unknown
  or contradictory flags, and Windows-reserved names.
- Made Windows package-manager execution reliable and ensured generated
  Prettier projects pass their format check immediately.
- Added a production output scan that rejects Lab globals, endpoints, or UI
  bootstrap imports in emitted application JavaScript.
- Made the development-only Lab bootstrap use a Vite-resolvable module URL and
  made the router discover plugin-installed inspection sessions at navigation
  time, so the initial route, page, components, state, and events are visible.

### Documentation

- Synchronized the academic showcase with the source-derived V1 contract: 14
  package exports, 80 public values, 43 preferred directives, and 25 CLI
  commands, including every supported package entry point.
- Added named-function JSDoc coverage across all framework TypeScript modules
  and made the documentation gate reject undocumented function declarations.
- Consolidated the repository handbook, roadmap, engineering decisions, and
  release policy under `docs/` while keeping consumer and AI references beside
  the publishable package.
- Documented the HTML-first authoring model, folder and `.vd` conventions,
  public imports, routing, requests, middleware, auth, SEO, localization, RTL,
  testing, scaffolding, and explicit non-goals.
- Standardized the showcase documentation path as `examples/velodom-blog` and
  added an audit that rejects the obsolete pre-rename path in maintained
  current-state guides.

### Tooling

- Made the documentation consistency audit validate the live showcase counts,
  package map, CLI list, and known obsolete syntax patterns.
- Removed comments from compiled JavaScript while preserving documented source
  and declaration output, keeping documentation quality out of runtime weight.
- Added package-boundary, installed-tarball, generated-starter, documentation,
  TypeScript, ESLint, production-build, performance-budget, and real-browser
  verification gates.
- Added isolated checks for both `velodom` and `create-velodom`, including
  representative JavaScript/TypeScript, Tailwind, localization, and test
  combinations.

## Pre-public development

VeloDom went through private repository and registry experiments before the
current public-source baseline was established. Those discarded experiments,
temporary package uploads, and internal development milestones are
intentionally not part of the official public release history.

No official public release is represented above yet. When V1 is deliberately
released, move the verified user-visible entries from `Unreleased` into a
dated section for the approved publishable version and record only that
official release onward. Do not reuse the unpublished `velodom@1.0.0` version.
