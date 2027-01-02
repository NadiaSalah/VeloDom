# VeloDom Feature Inventory

<!-- lessons:generated:start -->
## Related educational lessons

- [Architecture](lessons/features/architecture.md) — VeloDom is an HTML-first application framework with a compiler-first frontend. Use it for a small site or a larger app such as a storefront or admin dashboard. The browser can call an independent HTTP backend written in any language;…
- [Tooling and testing](lessons/features/tooling.md) — The vd CLI reads the visible project structure and compiler metadata. It can diagnose, describe, graph, and measure an application without adding a telemetry service or a runtime panel to every page.
- [SEO and production](lessons/features/production.md) — Page config owns SEO: static route HTML, prerender entries, JSON-LD, sitemap and robots are build output. Content, localization and image helpers use explicit build/Node subpaths without browser cost.
- [Optional PWA](lessons/features/pwa.md) — The normal VeloDom runtime never installs a service worker. Projects that need installability can add a static manifest, application-owned offline page, and bounded cache policy through the separate velodom/pwa entry point.
<!-- lessons:generated:end -->

Status reflects package version 1.0.1 implementation, public exports, and the
repository test suite. `Stable` is a public V1 contract; `Supported` is
implemented but optional/specialized; `Partial` names a deliberate boundary;
`Not provided` explicitly excludes a capability; `Legacy` exists for compatibility.
A feature not listed here must be verified
before use.

| Feature | Category | Status | Primary syntax or import | Alternatives | Public API | Tested |
| --- | --- | --- | --- | --- | --- | --- |
| Folder pages | Authoring | Stable | `src/pages/x/index.html` | `.vd` page | Vite adapter | Yes |
| Dynamic routes | Routing | Stable | `src/pages/posts/[id]/` | static `path` config | router context | Yes |
| One-file pages | Authoring | Stable | `src/pages/about.vd` | lazy runtime + build-extracted config | Vite plugin | Yes |
| Folder components | Components | Stable | `src/components/x/index.html` | `.vd` component | adapter | Yes |
| Nested components | Components | Stable | `name="blog/post-card"` | split path compatibility | adapter | Yes |
| One-file components | Components | Stable | `src/components/badge.vd` | folder component | Vite plugin | Yes |
| Layouts | Authoring | Stable | `src/layouts/default.vd` | folder layout | adapter | Yes |
| Text binding | Directives | Stable | `{{ value }}`, `vd-text` | `data-vd-text` legacy | compiler/runtime | Yes |
| Literal interpolation | Directives | Stable | `\{{ value }}`, `vd-pre` | nested literal content, RCDATA stays literal | compiler | Yes |
| Conditions | Directives | Stable | `vd-if/elseif/else` | `data-vd-*` legacy | compiler/runtime | Yes |
| Visibility | Directives | Stable | `vd-show` | `data-vd-show` legacy | compiler/runtime | Yes |
| Lists | Directives | Stable | `vd-for`, stable `vd-key` reconciliation | `$index`, conservative unkeyed rebuild | compiler/runtime | Yes |
| Components in lists | Components | Stable | `vd-component` + `vd-for` + `vd-props` | nested scopes, keyed state preservation | component runtime | Yes |
| Two-way model | Directives | Stable | `vd-model` | `data-vd-model` legacy | compiler/runtime | Yes |
| Bindings | Directives | Stable | `vd-bind:*` | target shorthands | compiler/runtime | Yes |
| Class/style/attr maps | Directives | Stable | `vd-class/style/attr` | `vd-bind:*` | compiler/runtime | Yes |
| DOM events | Directives | Stable | `vd-on:event`; `$event` or `event` in handlers | modifiers | compiler/runtime | Yes |
| Element refs | Lifecycle | Stable | `vd-ref` | grouped/keyed refs | lifecycle context | Yes |
| Component props | Components | Stable | `vd-prop-*`, `vd-props` | none | component context | Yes |
| Component expose | Components | Stable | `init` expose result | refs | component context | Yes |
| Named children/slots | Components | Stable | `vd-child/get-child` | default child | component runtime | Yes |
| Scoped styles | Styling | Stable | resource `style.css` / `<style>` | bounded folder selection, independent scopes and global imported CSS | Vite adapter | Yes |
| Client routing | Routing | Stable | `vd-nav` | `app.navigate()` | `createApp` | Yes |
| Params/query/meta | Routing | Stable | `ctx.params/query/meta` | route object | public contexts | Yes |
| Same-route hash navigation | Routing | Stable | native or `vd-nav` fragment change; committed same-path/query scope retained | path/query change still guarded | router | Yes |
| Scroll/focus restoration | Routing | Stable | automatic | `data-vd-focus` | router | Yes |
| Route prefetch | Routing | Supported | `vd-prefetch`: opted-in unguarded local route code on intent | no guarded/global-guard or external warming; no data or mount | router | Yes |
| Explicit route-document preload | Build | Experimental | `velodom({ routePreload: { routes } })` | off by default; distinct documents only; no automatic route/data prefetch | Vite plugin | Yes |
| Global/page guards | Routing | Stable | `beforeEach` then mapped `beforeEnter`, including legacy routes | async arrays; server authorization remains mandatory | public guard types | Yes |
| Page data loader | Data | Stable | page `data.js|ts`, optional client `signal`; cancelled navigation results fenced | build/server may omit signal | public loader types | Yes |
| Page data cache policy | Data | Supported | public-only `maxAgeMs`, SWR; bounded LRU/coalescing and background-failure age preserved | none | cache policy type | Yes |
| Explicit page data freshness | Data | Supported | `app`/page or component `ctx`: `invalidatePageData(page?)`, `refetchPageData()` | no automatic post-write refetch or private cache | public app/context types | Yes |
| File request routes | Requests | Stable | `src/api/**` browser modules | route registry; separate trusted backend | Vite adapter | Yes |
| Declarative requests | Requests | Stable | `vd-request` family | direct `requestJson` | request APIs | Yes |
| Configured HTTP client | Requests | Supported | `createHttpClient({ baseUrl })` | direct `requestJson` | public helper; opt-in CSRF header and cookie policy | Yes |
| Request middleware | Requests | Stable | `src/api/middleware.js` | inline function | middleware APIs | Yes |
| Request auth providers | Auth | Stable | app provider registry | server/local demo providers | auth APIs | Yes |
| Request cache/retry | Requests | Supported | helper wrappers; bounded eligible GET cache with HTTP retention limits, independent cancellation, explicit scope/clear fencing; abortable retry waits and no AbortError retry | application-owned; no automatic write refresh, rollback or private page caching | public helpers + cache/retry options | Yes |
| Native form requests | Forms | Stable | `vd-form` | ordinary submit handler | request runtime | Yes |
| Validation plugin | Forms | Supported | `vd-validate` | browser constraints | `createValidationPlugin` | Yes |
| Progressive forms | Forms | Supported | plugin opt-in; native GET/POST/multipart FormData, accessible errors, detached-request abort, pending duplicate submit blocked | declarative `vd-request` is separate; no upload progress/resume or server rollback | public plugin | Yes |
| Scoped live delivery / smaller authorized envelope | Application recipe | Not provided by Core | repository example: authenticated revision invalidation, delta/reset, fixed scheduling | private no-store; no default adaptive scheduler | application/backend code | See example |
| Shared state | State | Supported | `createSharedState` | page-local state | public helper | Yes |
| Computed/effect/watch | State | Supported | functions from `velodom` | direct state | public helpers | Yes |
| Plugin system | Extension | Stable | `definePlugin` / `createPluginManager`; reverse rollback/cleanup, late setup fenced | simple function or optional static manifest; app owns partial setup and I/O cancellation | public APIs | Yes |
| Plugin conformance | Extension | Supported | `inspectPluginConformance` / `assertPluginConformance` | shape-only diagnostics; no marketplace or third-party execution | public APIs | Yes |
| Structured error diagnosis | Resilience | Stable | app error handler, optional `velodom/devtools` overlay | stable IDs, grouped bounded source stacks, hierarchical ownership | public types + devtools helper | Yes |
| Error boundary hook | Resilience | Stable | app error handler | application-owned fallback/retry UI | public types | Yes |
| SEO metadata | Build | Stable | page `seo` config; replace conflicting shell metadata; fresh local config graph per SEO build | dynamic entries | Vite plugin | Yes |
| Static SEO route output | Build | Stable | SEO entries/prerender | summary shell | Vite plugin | Yes |
| Sitemap/robots output | Build | Stable | SEO build config | custom hosting files | Vite plugin | Yes |
| Content collections | Build | Supported | `velodom/content` | external loader | content APIs | Yes |
| Localization helpers | i18n | Supported | `velodom/localization` | nested keys, explicit plurals, parameters, locale paths/SEO, static key checks | localization APIs + `vd i18n` | Yes |
| Direction/RTL helpers | i18n | Supported | direction plugin, `vd-rtl-flip` | page/component `ctx.direction`, reactive `$direction`, project CSS | public helpers | Yes |
| Node Request adapter | Server | Supported | `velodom/node` | custom server adapter | `createNodeRequestAdapter` | Yes |
| Full automatic SSR | Server | Not provided | use explicit build-time static rendering instead | Node request adapter handles HTTP only | no universal SSR runtime | Boundary tested |
| Hydration | Server | Not provided | client takeover of static output instead | explicit static-content policy | no DOM reconciliation/hydration API | Boundary tested |
| Asset inspection | Build | Supported | `velodom/assets`, `vd inspect assets` | metadata helpers plus duplicate/usage/dimension/responsive/LCP advice | public helpers + package binary | Yes |
| CSS build intelligence | DX | Supported | `vd inspect css` | route attribution, repeated declarations, possible unused selectors, logical-property advice | package binary | Yes |
| Optional PWA build | Build | Supported | `velodom/pwa`, `--pwa`, `vd add pwa` | validated manifest, anonymous precache, private/nonretainable response exclusion, explicit offline fallback/registration | public build API + scaffolder | Yes |
| Devtools inspector | DX | Supported | `velodom/devtools` | read-only inspector and grouped error overlay | public helper | Yes |
| VeloDom Lab | DX | Experimental | `vd lab`, optional `--lab` starter choice | ownership tree, state diffs, request waterfall, route timeline, current source diagnostics | `velodom/devtools`, Vite plugin | Yes |
| Deterministic explain | DX | Supported | `vd explain <file|topic|diagnostic-code>` | compiler analysis and stable diagnostic catalog | package binary | Yes |
| Testing helpers | Testing | Stable | `velodom/testing` | compiler/route/request/event/a11y fixtures plus page/component mounts | public helpers | Yes |
| Project test dispatcher | DX | Supported | `vd test [layer]` | existing application package scripts only | package binary | Yes |
| Release compatibility matrix | Testing | Stable | repository gates | six starter/language builds, bundle ceilings, desktop/mobile browser engines | package consumer + Playwright | Yes |
| Compiler API | Compiler | Stable | `velodom/compiler` | Vite plugin | public compiler | Yes |
| Incremental compiler cache | Build | Supported | automatic Vite plugin behavior | source/HMR invalidation, bounded LRU | Vite plugin | Yes |
| Language analysis | Editor | Supported | compiler analysis APIs | VS Code package | public APIs | Yes |
| Feature-based project scaffolding | DX | Stable | `npm create velodom`, `vd create` | Minimal/Blog/Empty, scriptable flags | `velodom/cli`, `velodom/scaffolder` | Yes |
| CLI wordmark and output controls | DX | Stable | `vd help`, `vd create --help` | dependency-free ANSI-safe branding, plain CI/pipeline output, `--no-logo`/`--color`/`--no-color` | package binary | Yes |
| Project intelligence | DX | Supported | `vd doctor/inspect/...` | build-time Project Index, categorized source diagnostics, and Rollup-metadata build attribution | package binary | Yes |
| Static check composition | DX | Supported | `vd check` | existing project diagnostics and in-memory type generation | package binary | Yes |
| Safe syntax fixes | DX | Supported | `vd fix [--write]` | Project Index and fixed alias allowlist | package binary | Yes |
| Type generation | DX | Supported | `vd types` | Project Index routes, requests, static props, and explicit Props contracts | package binary | Yes |
| Optional feature lifecycle | DX | Supported | `vd add/features/remove/upgrade/preset` | hash-guarded ownership, explicit test mode conflict checks, data-only presets | package binary | Yes |

## Compatibility Inputs

| Feature | Status | Guidance |
| --- | --- | --- |
| `data-vd-*` authoring | Legacy | Accepted, but prefer `vd-*` in new code. |
| `vd-request-state` | Legacy | Supported alias; prefer `vd-auto-state`. |
| Split `path` addressing | Legacy | Prefer complete component/request names. |

## Explicitly Not Provided

These are not VeloDom 1.0.1 features:

- JSX/TSX rendering or React hooks
- a virtual DOM
- required global state
- Vue/Svelte/Alpine directive syntax
- universal server components
- automatic server authorization
- a security sandbox for untrusted templates or a general HTML/CSS sanitizer
- mandatory AI services
- automatic migration from other frameworks
- invisible business logic inside Core

Roadmap and internal audit documents are repository-owned and intentionally not
shipped as consumer contracts.
