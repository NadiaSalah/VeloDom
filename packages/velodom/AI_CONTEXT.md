# VeloDom AI Context

<!-- lessons:generated:start -->
## Related educational lessons

- [Architecture](docs/lessons/features/architecture.md) — VeloDom is an HTML-first application framework with a compiler-first frontend. Use it for a small site or a larger app such as a storefront or admin dashboard. The browser can call an independent HTTP backend written in any language;…
- [Directives](docs/lessons/features/directives.md) — Preferred vd-* syntax is compiled and checked; legacy data-vd-* remains compatible.
- [Routing](docs/lessons/features/routing.md) — Nested/bracket folders define routes/params. Configure paths, guards, query, metadata, focus, scroll, hashes and opt-in prefetch.
- [API and middleware](docs/lessons/features/api.md) — VeloDom discovers a nested default export in src/api as a named route. Root API modules remain helpers; routes.js declares middleware, roles and custom names.
- [Requests and forms](docs/lessons/features/requests.md) — File routes and explicit registries produce named handlers. vd-request accepts route names, never URLs or transport overrides in HTML. The handler chooses its HTTP(S) API; use a configured HTTP client and validated/encoded inputs. JSON…
- [Authentication](docs/lessons/features/auth.md) — Register providers at bootstrap, then declare route policy. The built-in server-session provider validates its HTTP(S) URL, uses no-store and rejects HTTP redirects. The localStorage provider is for demos only.
- [Cache and resilience](docs/lessons/features/cache.md) — Public page data may use memory cache. Request cache/retry are explicit; mutations bypass it. Keep sessions/private/no-store reads uncached.
- [Optional PWA](docs/lessons/features/pwa.md) — The normal VeloDom runtime never installs a service worker. Projects that need installability can add a static manifest, application-owned offline page, and bounded cache policy through the separate velodom/pwa entry point.
<!-- lessons:generated:end -->

This file is the compact, package-local contract for coding assistants working
on a VeloDom application. Confirm details in `docs/SYNTAX_REFERENCE.md` and
implementation status in `docs/FEATURE_INVENTORY.md` before generating syntax.
For explanations and examples, start with `docs/LESSONS.md`. The linked
Markdown lessons also supply the repository's teaching site.

## Identity

VeloDom is:

- HTML-first and compiler-first
- folder-first with optional `.vd` single-file modules
- convention-over-configuration
- runtime-lightweight and Vanilla friendly
- compatible with application-authored JavaScript or TypeScript

VeloDom is not React, Vue, Svelte, Alpine, or Angular. Do not introduce JSX,
TSX, hooks, a virtual DOM, Vue directives, Svelte declarations, or an Angular
module model unless application code independently chooses another library.

## Create and Run

After the first official release makes both packages available:

```bash
npm create velodom@latest
cd my-app
npm run dev
```

Do not infer registry availability from this repository. In a source checkout,
build the package and run
`node packages/velodom/bin/create-velodom.js my-app --no-install`. Project
installation before release requires a local `npm pack` tarball and
`npm install ../velodom-1.0.1.tgz` inside the generated project; a bare
`npm install` would resolve the generated registry dependency. Use the actual
tarball filename if the local version changes. Project creation offers
Minimal, Blog, and Empty with JS/TS and optional `--agent-docs` (versioned
copy of package context and lessons in `.velodom/agent-docs/`), Tailwind, quality
tools, routing examples, localization, an optional PWA build, tests, local Lab, Git, install, and
server start.
See `docs/QUICK_START.md` for the full pre-release command sequence.
For a first project, follow its Minimal/plain-CSS lesson with JavaScript or
TypeScript. Use `vd help` for everyday commands first and advanced options later.

After upgrading, run `npx vd docs agent-status` and `npx vd docs agent-sync`
to check/refresh the optional local snapshot. Sync refuses edits and unowned
files and never rewrites application source or AGENTS.md.

The generated project is user-owned. Never edit `node_modules/velodom`.
Use `vd --version` to identify the installed framework. The application's own
version and internal protocol/schema numbers are independent of that release.
The repository's `examples/velodom-blog` is the complete educational website,
and `examples/velodom-store` is a separate storefront/admin reference consumer.
The Store's production diagnostics helper is an unmounted application recipe:
use public request hooks and the recoverable error boundary only after the
application explicitly chooses a redacted sink. VeloDom does not start
telemetry or ship that helper as a package export.
Its native forms, revision conflicts, bulk confirmation, cart, and checkout are
application patterns rather than Core APIs. Neither example is the generated
Blog starter or part of the npm artifact. Package docs
and small starter layers are shipped; repository tests and release records are not.
For an existing application, `vd add i18n|tests|lab|pwa` installs only those
first-party optional features and records generated ownership in
`.velodom/features.json`. Never invent other feature names or bypass a reported
file/script conflict. Project and resource writes reject symlinks below the chosen project root; feature and resource plans preflight before writing and roll back owned files after a failure.
Use `vd features` before `vd remove` or `vd upgrade`. Lifecycle commands trust
only the ownership manifest, refuse user-modified or legacy non-reversible
mutations, and never install dependencies. `vd preset export/apply` transfers
only validated first-party feature names/options, never application source.
Export refuses unrelated existing files. Test mode omission retains an installed
mode; explicit mismatch or preset mismatch refuses before changing files.
Unknown command options and surplus arguments fail before writes.
Run configured tests with `vd test` or a focused layer such as `vd test unit`
or `vd test --browser`. The command delegates to real package scripts and fails
if that layer is not configured; never describe an absent layer as tested.

## Application Ownership

```text
src/pages/       pages and route config
src/components/  reusable application UI
src/layouts/     shared shells containing one <vd-page>
src/api/         request routes and custom middleware
src/assets/      application assets
src/main.js      bootstrap
```

Reusable framework behavior belongs in the package; business logic stays in
the application. Import public package paths only.

For larger apps, keep discovered resources in those same folders and use
explicit application imports for feature-owned helpers (for example
`src/domain/catalog`, `cart`, `auth`, `admin`, and `backend`). These are optional
application names, not discovery conventions or a service registry. Shared
helpers must not import page scripts; never import a server module into browser
source. JS JSDoc and app-owned `.d.ts` contracts can support TS callers without
duplicating the application. Types are not runtime input/response validation.
Vite `base` handles assets, not automatic route/API path prefixes.
Initial mounting without a hash preserves existing scroll; it does not reset an
already interactive page when async mounting finishes. Hash targets and later
navigation/Back/Forward retain their documented scroll behavior.

For complex edits, compare an application-owned draft against its last saved
record and compose existing `router.beforeEach` for links/Back; register a
best-effort `beforeunload` listener only while the mounted draft is dirty, and
release it on save/reload/page cleanup. The store's `src/domain/forms/unsaved-edit.js`
is a reference, not a framework API. Optional progressive `vd-form` and
declarative `vd-request` are alternative submit paths. The progressive plugin
uses native `FormData` for multipart uploads, links server field errors to
controls, and aborts detached submissions. It does not provide upload
progress/resume or backend validation/authority.
The repository blog's `/forms` page demonstrates repeatable keyed fields,
native multi-step constraints, touched state and an application-owned latest-
only async check. Its reserved-name check is local teaching data, not backend
uniqueness. No schema package or global form state is required.

`createRequestCache` is optional: set finite `ttlMs`, bounded `maxEntries` and
an explicit scope when permitted private reads are cached. Eligible GETs coalesce; unscoped same-origin cookie-capable cold reads do not, and only explicit public responses are retained. It
isolates consumer cancellation and fences pending completions on `clear()` or
scope changes. Clear after successful writes, then explicitly refetch UI.
Use uncached `requestJson` with `cache: "no-store"` for session/no-store
endpoints, and return `Cache-Control: private, no-store` from the backend.
The JSON helper validates destinations, preserves native Request method/headers unless overridden, and defaults HTTP redirects to error. Explicit cache policies bypass the request cache; response HTTP no-store/no-cache/max-age and Vary constrain retention. HttpOnly cookie identity and page-data invalidation are not inferred. See the [requests lesson](docs/lessons/features/requests.md) and [cache lesson](docs/lessons/features/cache.md) for form origin allowlists and safe API authoring.
Legacy `ttlMs: 0` remains retained-until-clear/eviction; default capacity is 100.

Page `data.js|ts` caching is separately public-only: up to 100 LRU route/query
values and 100 tracked reads, shared matching loads, optional next-visit SWR.
Failed background refresh does not renew the original age; expired/cold read
errors propagate normally. Destroy clears cache identities. After a confirmed
write, call `ctx.invalidatePageData("home")` with a discovered logical page name
(or omit it for all pages), then `await ctx.refetchPageData()` for the mounted
page. `app` offers the same methods. Invalidation alone does not fetch or update
UI; refetch updates only `state.data` and returns the loader result, without
remounting or overwriting application drafts. Keep a failed write distinct from
an accepted write followed by a failed read; retry only the latter read.
Private/session loaders remain uncached. Request-cache clearing does not clear
page data, and neither cache infers HttpOnly cookie/tenant changes.

Client `data.load()` receives optional `signal`; build/server contexts may omit
it. Forward it to I/O. Cached subscribers cancel independently; the final abort
cancels/fences shared work. SWR is cache-owned, survives page departure, and
all active cache-owned reads abort on app destruction, including invalidated reads. Do not add a controller/cache by default.
Core prevents late resource/data/style/hook/fallback results from committing
after replacement, including navigation from an aborted page context. Request routes, auth, middleware and hooks belong to their application. Page/component `ctx.signal` follows its owner; use it in
async hooks and check it before direct writes after awaits. A rejected new guard
does not cancel an accepted load; same-page hash keeps the visible scope alive.
Destroy precedes onCleanup; application code ignoring abort can still write to
DOM/state/backend and a non-settling cleanup cannot be forcibly completed.

Retries never repeat AbortError or aborted contexts. Both declarative retry and
`withRequestRetry` use abortable waits with cleanup. Middleware stops before
another operation after cancellation; forward context.signal to real I/O.
Cancelled late completions/notifications are fenced, not rolled back. An
already accepted backend write or applied state is not undone by aborting.

## Public Imports

- `velodom`
- `velodom/vite`
- `velodom/vite-plugin`
- `velodom/compiler`
- `velodom/content`
- `velodom/localization`
- `velodom/node`
- `velodom/assets`
- `velodom/pwa`
- `velodom/devtools`
- `velodom/testing`
- `velodom/cli` (Node tooling only)
- `velodom/scaffolder` (Node tooling only)
- `velodom/package.json` (package metadata only)

Never import `velodom/lib/*`, `packages/velodom/src/*`, or other internals.

`velodom/pwa` is build-only and opt-in. A manifest alone never registers a
service worker. Generate one only through an explicit `serviceWorker` option,
use bounded declarative cache routes, and keep authenticated/API responses out
of caches unless the application deliberately owns that policy. `--pwa` and
`vd add pwa` create reviewable application files rather than hidden runtime
behavior.

## Pages

Folder page:

```text
src/pages/about/
  index.html
  script.js        optional
  style.css        optional and scoped
  data.js          optional page loader
  config.js        optional path, layout, guards, SEO
```

Small optional one-file page:

```html
<template><main><h1>{{ title }}</h1></main></template>
<script>export const state = { title: "About" };</script>
<style>main { padding: 2rem; }</style>
<config>export default { path: "/about" };</config>
```

Folder mode wins if both forms define the same resource.
Vite reads only a page's `<config>` block eagerly for route discovery; the
remaining `.vd` runtime stays lazy until navigation.
Vite's incremental compiler cache is automatic build tooling. Do not model it
as application state, add a browser cache for it, or generate user config for
it.

## State and Lifecycle

Use shallow initial state for simple values:

```js
export const state = { count: 0, query: "" };
```

Use lifecycle code for methods, async work, and cleanup:

```js
export function init({ state, ctx, data, props }) {
  state.increment = () => { state.count += 1; };
  ctx.onCleanup(() => { /* release application resources */ });
}
```

Page hooks read route parameters and query values through `ctx.params` and `ctx.query`, not top-level hook arguments.

Supported page/component lifecycle exports are `init`, `mounted`, and
`destroy`. Register ordinary cleanup with `ctx.onCleanup()`.

## Canonical Template Syntax

```html
<h1>{{ title }}</h1>
<p vd-text="summary"></p>
<button vd-on:click="save()">Save</button>
<input vd-model="query">
<p vd-if="loading">Loading…</p>
<p vd-elseif="error">Failed.</p>
<p vd-else>Ready.</p>
<li vd-for="item in items" vd-key="item.id">{{ item.title }}</li>
<a vd-bind:href="url" vd-nav>Open</a>
<section vd-class="{ active: selected }"></section>
```

Use `\{{ title }}` for one literal interpolation or put `vd-pre` on a
container of literal examples (including nested same-tag content). HTML
entities in expressions decode once, and quoted braces are recognized. Use
`vd-model` on `textarea` and `vd-text` on `title`; interpolation there stays
literal. Heed duplicate-alias, modifier, loop and model-path warnings.
Expressions are intentionally smaller than
JavaScript; move statements, declarations, arrow functions, and complex logic
into a script module. Optional chaining short-circuits a continuous chain;
parentheses end it, and a nullable nested member requires its own `?.`.
The evaluator is not a security sandbox: only compile
developer-authored templates, never untrusted expression or template source.
The [directives lesson](docs/lessons/features/directives.md) is the reference
for dynamic attribute protection and the expression trust boundary.

For `vd-attr`, ARIA booleans become `"true"`/`"false"`; `null`/`undefined`
remove them. Other generic booleans retain presence/removal semantics.
`vd-style` preserves CSS custom-property casing and clears stale bound styles
when changing between strings and objects. Bound navigation expressions are
validated at runtime, not treated as literal URLs by `vd doctor`.
Use `vd doctor` for a literal navigation problem or malformed `.vd` block, and
`vd explain <template-file>` for compiler findings at original file coordinates.
Import bundled images in scripts and bind their URLs with `vd-src`; runtime
HTML strings do not receive Vite entry-HTML rewriting of `/src/assets/...`.
Public-directory asset URLs are another supported option.

## Components and Layouts

```html
<vd-component
  name="cards/post-card"
  vd-prop-title="Hello"
></vd-component>

<vd-component
  vd-for="post in posts"
  vd-key="post.id"
  name="cards/post-card"
  vd-props="{ post }"
></vd-component>
```

Component names follow their path below `src/components`. Use `vd-props` for a
dynamic object; loop variables are available when the component owns
`vd-for`. `vd-prop-*` values are always static strings. Layouts live
below `src/layouts`, contain exactly one
`<vd-page></vd-page>`, and are selected with `layout` in page config.

Treat `vd-key` as stable item identity: use a unique non-empty string or finite
number. Reordering the same item objects preserves their DOM/component state.
Unkeyed, invalid, duplicate, or same-key/new-object items rebuild
conservatively; do not rely on positional instance reuse.

## Routing

```html
<a href="/posts/42?preview=true" vd-nav>Open</a>
<a href="/features#requests" vd-nav>Requests</a>
```

Use app-relative paths. Dynamic folders use `[id]`. Route context exposes
`ctx.params`, `ctx.query`, `ctx.meta`, and `ctx.route`. Native or router-driven same-path/query fragment changes (including clearing) retain the committed matched page, state and data; top scroll needs no retained entry; actual path/query changes still run guards. Guards return `true`/`undefined`, `false`, or an
absolute app path redirect. Legacy page mappings preserve the mapped guard,
metadata and query. Runtime `vd-prefetch` is opt-in unguarded local resource
warming (including module evaluation, not data or mount); global/page guards
disable warming without executing guards. External or ambiguous links are ignored.

Route-document modulepreload is an explicit off-by-default experimental Vite
build option: see `docs/ROUTE_PRELOAD_EXPERIMENT.md`. Do not annotate a
shared fallback for unrelated routes, infer private data prefetch, or invent
SSR/hydration. Build hints may fetch public emitted bytes before a guard; they
do not evaluate a page or guarantee confidentiality. Page SEO overrides matching shell metadata/canonical/locale
alternate keys and preserves unrelated entries. SEO reloads folder config
local JS/TS dependency graphs per build and replaces nested app-shell content.
External Node/package modules keep ordinary caching; `.vd` inline config keeps
its existing contract. Core prepares only selected
directive features ahead of page insertion.

Progressive forms cancel repeat submit events from the same enhanced form
while pending, including the native default action. Do not promise exactly-once
writes: backend idempotency/authorization and ambiguous-outcome recovery remain
application concerns. After a confirmed write invalidate/refetch explicitly;
retry the read after refresh failure, not the mutation.

For scoped live delivery, implement an application-owned authenticated backend
and route-owned client lifecycle (see the repository example
`examples/scoped-live-delivery`). Revision-only invalidation, delta/reset
validation, private no-store, keyed row identity and separate drafts remain
app responsibilities. The reference uses fixed 25 ms scheduling and optional
server-side smaller-envelope selection. Do not invent a Core live API,
adaptive default, device-based content reduction or telemetry. Stop and clear
private projections on hide/disconnect/owner departure/authorization loss;
resume via an authorized snapshot.

## Requests and Auth

Application request routes live in `src/api`. Trigger them declaratively:

`src/api` is discovered into the browser application; it is not a secret
server boundary. Keep credentials, authorization, CSRF/session policy,
authoritative pricing/inventory/tax, and sensitive state transitions on a real
backend. Browser guards and route `roles` improve UX but never replace server
checks. Retry writes only with safe backend idempotency. Nested API discovery is
eager; for rare handlers use static policy in `routes.js` with a dynamic import
outside nested `src/api` and recheck abort after loading, not data-derived imports.

Use optional `createHttpClient({ baseUrl })` for a scoped HTTP boundary to any
backend language. Configure public `VITE_API_BASE_URL` in the application; never
put secrets in VITE variables. Generated `.env.example` also documents the
development-only `VELODOM_API_PROXY_TARGET`; configure production separately.
The repository's `examples/velodom-store` demonstrates this separation with a local fixture.

```html
<button
  vd-request="posts.list"
  vd-params="{ page: page }"
  vd-target="posts"
  vd-auto-state
>Load</button>
```

Use package request/auth APIs from `velodom` and keep tokens, server policy,
credentials, and business authorization application-owned. Client guards and
visibility are never server authorization.

### Choose an authoring path

- Use `{{ title }}` inside text; use `vd-text="title"` when binding the
  element's entire text. Both are text, not HTML.
- Use `vd-nav` for app links; use `vd-bind:href` for a dynamic attribute.
  Combine them for a dynamic app link, and keep the URL app-relative.
- Use `vd-request` for a named browser `src/api` route with declarative
  loading/error state. Use `requestJson` or `createHttpClient` in application
  code for explicit sequencing or an independently deployed HTTP backend.
- Keep multi-step logic in `script.js` / `script.ts` and expose it through
  state in `init`. Template expressions do not support arrow functions or
  statements; for example, move `items.map(item => item.name)` into the script.
- Distinguish network errors (`ApiError.status === 0`), authorization (401/403)
  and validation (often 422). Propagate cancellation; it cannot undo an
  accepted write. See the syntax reference for the full contract.

## Styling, SEO, and Optional Capabilities

- Folder `style.css` and `.vd` `<style>` blocks are scoped to their resource. Layout and page rules coexist on the shared mount; use `:scope` for the root itself.
- Global application CSS is imported by `src/main.js`.
- Page SEO belongs in `config.js`/`config.ts` or the `.vd` `<config>` block.
- Static SEO, content, localization, RTL, validation, progressive forms,
  plugins, devtools, and Node integration are optional public capabilities.
- Localization stays application-owned: nested typed dictionaries may use
  `definePluralMessage`, `{name}` primitive interpolation, native plural rules,
  and explicit/inferred direction. Use `vd i18n extract|check` for static key
  evidence; there is no localization directive or required global store.
- When the optional direction plugin is registered, both page and component
  lifecycle hooks can use `ctx.direction`; templates receive reactive
  `$direction`. Without the plugin, the controller is absent.
- `vd lab` is an optional local Vite inspector. It is read-only,
  development-only, and never required to run or build an application.
- Error boundaries receive `diagnostic` with stable `code`, `group`,
  `sourceStack`, and `ownership`. Keep fallback/retry UI application-owned.
  `mountVeloDomErrorOverlay` from `velodom/devtools` is an explicit
  development-only observer, not a production default or recovery mechanism.
- Use `vd inspect css` and `vd inspect assets` for static build evidence about
  route style ownership, repeated rules, logical properties, local asset
  usage, dimensions, variants, and possible LCP candidates. Treat unused and
  LCP advice as conservative because dynamic source paths and visual layout are
  outside static proof. These commands do not transform or delete files.
- `velodom/testing` provides test-only compiler fixtures, route resolution,
  request doubles, DOM event dispatch, accessibility smoke diagnostics, and
  page/component mounts. It is not an application runtime service.
- Use only capabilities marked implemented in `docs/FEATURE_INVENTORY.md`.
- Plugin setup rejection rolls back completed plugins; every registered cleanup
  is attempted in reverse even on error. Destroy fences pending mounts; late
  cleanups run once when setup settles. Retry mount after pending plugin work
  settles. Plugins own cancellation of their I/O and partial setup failures.
- Keep ordinary application plugins manifest-free unless metadata solves a
  real integration problem. Published integrations may declare a static
  manifest with `name`, exact `version`, VeloDom range, capabilities, and
  conflicts. Inspect it with `inspectPluginConformance()`; validation must
  never execute third-party setup code or imply marketplace approval.

## Mandatory AI Rules

1. Read `docs/SYNTAX_REFERENCE.md` before writing VeloDom-specific syntax.
2. Check `docs/FEATURE_INVENTORY.md` before claiming a feature exists.
3. Prefer canonical `vd-*` syntax; `data-vd-*` is compatibility syntax.
4. Use public exports only.
5. Do not invent directives, hooks, filenames, runtime services, or CLI flags.
6. Do not implement TODO/planned work as if it were already supported.
7. Keep loading, error, empty, accessibility, and SEO states where relevant.
8. Preserve folder mode; use `.vd` only when co-location improves readability.

Deeper agent workflow: `docs/AI_GUIDE.md`. Human start: `docs/QUICK_START.md`.
