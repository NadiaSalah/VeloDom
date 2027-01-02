# AI Guide for VeloDom Projects

<!-- lessons:generated:start -->
## Related educational lessons

- [Architecture](lessons/features/architecture.md) — VeloDom is an HTML-first application framework with a compiler-first frontend. Use it for a small site or a larger app such as a storefront or admin dashboard. The browser can call an independent HTTP backend written in any language;…
- [Directives](lessons/features/directives.md) — Preferred vd-* syntax is compiled and checked; legacy data-vd-* remains compatible.
- [API and middleware](lessons/features/api.md) — VeloDom discovers a nested default export in src/api as a named route. Root API modules remain helpers; routes.js declares middleware, roles and custom names.
- [Requests and forms](lessons/features/requests.md) — File routes and explicit registries produce named handlers. vd-request accepts route names, never URLs or transport overrides in HTML. The handler chooses its HTTP(S) API; use a configured HTTP client and validated/encoded inputs. JSON…
- [Authentication](lessons/features/auth.md) — Register providers at bootstrap, then declare route policy. The built-in server-session provider validates its HTTP(S) URL, uses no-store and rejects HTTP redirects. The localStorage provider is for demos only.
- [Cache and resilience](lessons/features/cache.md) — Public page data may use memory cache. Request cache/retry are explicit; mutations bypass it. Keep sessions/private/no-store reads uncached.
- [Optional PWA](lessons/features/pwa.md) — The normal VeloDom runtime never installs a service worker. Projects that need installability can add a static manifest, application-owned offline page, and bounded cache policy through the separate velodom/pwa entry point.
- [Tooling and testing](lessons/features/tooling.md) — The vd CLI reads the visible project structure and compiler metadata. It can diagnose, describe, graph, and measure an application without adding a telemetry service or a runtime panel to every page.
<!-- lessons:generated:end -->

This guide tells coding assistants how to inspect and modify a VeloDom
application without inventing framework behavior. Read `../AI_CONTEXT.md`
first, then use `SYNTAX_REFERENCE.md` for exact syntax and
`FEATURE_INVENTORY.md` for status.

## Identify a VeloDom Project

Look for several of these signals:

- dependency on `velodom`
- `mountVeloDom` from `velodom/vite`
- `velodom()` from `velodom/vite-plugin`
- `src/pages`, `src/components`, or `src/layouts`
- `.vd` files
- `vd-*` directives in ordinary HTML

Do not classify a project from one mustache expression alone. Inspect its
manifest, Vite config, and existing directory conventions.

## Source Priority

When information disagrees, use this order:

1. installed package implementation and types
2. passing project/package tests
3. `FEATURE_INVENTORY.md`
4. `SYNTAX_REFERENCE.md`
5. `AI_CONTEXT.md`
6. package `README.md`
7. external or historical examples

Never promote a TODO or issue into an implemented feature.

Check the installed version with `vd --version` and read that package's docs.
Do not infer npm publication from a Git tag or source manifest. The generated
application's own version is independent of its `velodom` dependency; protocol
and schema numbers are not framework release versions.

For accessible bindings, use `vd-attr="{ 'aria-busy': loading }"` directly:
booleans serialize as ARIA tokens. Preserve CSS variable casing in `vd-style`
maps. Static CLI navigation diagnostics inspect literal `href` attributes;
dynamic binding results still need runtime tests. See the
[directives lesson](lessons/features/directives.md) for the runtime URL and
attribute safeguards. They are not a sanitizer or an expression sandbox;
keep template source, attribute names and executable code developer-owned. Inspect CLI options safely
with `vd <command> --help` or `-h` before invoking a mutating command.

## Create VeloDom Code

1. Inspect the existing project shape and language choice.
2. Prefer a folder resource when behavior may grow.
3. Use `.vd` only for a small cohesive page/component/layout.
4. Write semantic HTML before adding directives.
5. Use shallow exported state for defaults.
6. Put methods, async work, and cleanup in lifecycle functions.
7. Keep application APIs, auth policy, and business rules outside Core.
8. Add loading, error, empty, accessibility, and SEO behavior when relevant.

Minimal preferred example:

```html
<main>
  <h1>{{ title }}</h1>
  <button type="button" vd-on:click="increment()">
    Count: {{ count }}
  </button>
</main>
```

```js
export const state = { title: "Counter", count: 0 };

export function init({ state }) {
  state.increment = () => { state.count += 1; };
}
```

## Growing an application without new framework machinery

Keep `src/pages`, `components`, `layouts`, and `api` discovery unchanged. Put
feature-owned helpers behind explicit imports, using any clear application
folder name such as `domain`. Pages own presentation and drafts; shared modules
must not import page scripts. Components communicate through documented props
and events rather than another page's implementation. Domain types belong to
the app, while framework lifecycle/request types come from `velodom`.

Use JS JSDoc with `.d.ts` contracts or adopt TS one module at a time. Do not
generate two versions of the application or describe static types as runtime
validation. Separate server authority from browser wrappers; `VITE_*` values
are public client configuration. A static build does not deploy a backend.
Vite asset `base` does not automatically change page paths or `vd-nav` links;
coordinate routes, SEO, API paths and hosting explicitly for subdirectories.

The source repository's store example illustrates these boundaries and the
educational blog explains them; neither full application ships in this package.
Use installed `vd inspect`, `vd routes`, `vd doctor` and application builds to
verify real conventions before introducing architecture abstractions.

## Validate Syntax

For read/mutation recipes, reuse `createRequestCache` rather than inventing a
fetch engine. Set finite TTL/capacity, clear only after successful mutation and
explicitly refetch. In-flight deduplication isolates aborts; clearing/scope
changes prevent late cache writes, not stale UI assignments. Unscoped cookie-capable same-origin cold reads do not coalesce and require explicit public responses to retain. For permitted
private read caching, include tenant/user/session epoch in app-owned scope and
clear/abort on auth changes. Session/no-store endpoints use direct `requestJson`
with `cache: "no-store"` and backend no-store headers. Do not
claim it automatically clears the separate router page-data cache.

Keep complex forms native and application-owned. `vd-form` plus the optional
progressive plugin preserves `action`/GET/POST/`FormData`; `vd-request` is a
different submit path and should not be placed on the same form. Server field
errors are linked/focused by the plugin. Multipart upload needs native
`enctype="multipart/form-data"` and a server; there is no built-in progress or
resume. Pending enhanced forms cancel duplicate submit events including native
fallback and abort on removal or teardown, but abort does not roll back a
server-accepted write. For unsaved edits, compose the existing
global router guard and a page-owned dirty baseline, plus a best-effort native
unload prompt. Do not generate a global form store or claim native dialogs are
guaranteed.
For a repeatable list, use stable IDs with `vd-for`/`vd-key` and reassign the
array when one row changes. For steps, keep a small page-owned step/draft and
call native `reportValidity()` before advancing. An optional async field
validator should abort its prior check and ignore a late response even when
transport ignores abort; clean it with `ctx.onCleanup`. The `/forms` lesson is
local-only; a backend must revalidate submissions. Do not imply an optional
schema adapter already exists.

Page-data caching is opt-in and public-only, with 100-value LRU/100-read limits
and matching-read coalescing. SWR updates the next visit; a failed background
refresh keeps the original stale-window age and is observed without an
unhandled rejection. Expired/cold errors propagate normally. After a confirmed
write, `ctx.invalidatePageData("home")` clears all variants of a discovered
logical page; `await ctx.refetchPageData()` re-reads only the mounted loader and
updates `state.data` without replacing drafts or remounting. Both also exist
on `app`. Handle an accepted write plus failed refetch as a read error; retry
the read, never blindly repeat the mutation. Private/session loaders stay
uncached; do not generate private `page-data` imports.

Forward optional `data.load({ signal })` to I/O; build/server contexts can omit
it. Shared cached reads use a transport signal, not one subscriber's signal.
SWR belongs to the cache and survives departure; all active cache-owned reads abort on destroy, even after invalidation.
Use `ctx.signal` in async hooks and check it before direct application writes
after awaits. Core fences stale navigation results across resources, styles,
data, init, mounted and fallback work; it cannot undo writes from app code
ignoring abort. Aborted page contexts cannot navigate. Preserve destroy-before-onCleanup and normal hash/guard behavior; request registries/hooks are app-owned.
Use intent prefetch only on likely unguarded local links: it can evaluate
public code but does not mount or load data. Global/page guards disable warming;
legacy page mappings retain guards. Build route-document preload is a separate,
off-by-default experimental fetch hint, not authorization.

Retry only safe operations. `withRequestRetry` and declarative retries exclude
AbortError/aborted contexts, stop waiting on abort and clean up listeners/timers.
Pass the existing context signal into the transport; do not add another
controller for every retry. Middleware cannot proceed into another operation
after cancellation. Cancellation fences late success, not accepted server
writes or state applied before a callback. Resolve uncertain writes through
backend status/idempotency rather than blindly repeating them.

Encode HTML attribute expressions normally, including comparisons and quotes.
Use `vd-model` on textarea and `vd-text` on title rather than interpolation;
review duplicate-alias, modifier, loop and model warnings via `vd explain`.
Optional chains follow nullish short-circuiting across continuous member/call
operations; grouping ends the chain. Guard separately nullable nested values.
Never use an optional chain as an update target.

For a large app, explicit API route policy can wrap known dynamic imports
outside the nested eager `src/api` convention. Recheck the request signal
after import; code evaluation is not cancellable or secret. Keep server auth.

Before using a directive:

1. Find it in `SYNTAX_REFERENCE.md`.
2. Confirm its status in `FEATURE_INVENTORY.md`.
3. Check the current project for an established equivalent.
4. Run `npm run build` so the compiler validates templates.
5. Run project tests and, for framework work, the repository checks.

Use `vd doctor` for static project diagnostics. Use `vd inspect`, `vd routes`,
or `vd graph` when structure is unclear. These commands analyze local project
files and do not add runtime features.

Use `vd inspect css` for route ownership, repeated declarations, possible dead
selectors, and logical-property advice. Use `vd inspect assets` for local file
hashes/references, image dimensions, responsive markup, and possible LCP hints.
Review advisory findings before editing because dynamic names, URLs, and visual
position are not statically provable.

Use `vd check --json` for one non-destructive summary of the static gates. Its
browser step is deliberately `not-run`; execute real project E2E tests when
browser evidence is required.

Do not ignore a CLI argument error or test-mode mismatch. Inspect `vd features`,
remove only clean owned test files, then add the desired mode; do not overwrite
application JSON with a preset export.

Use `vd test` only as a thin entry point to the project's real package scripts.
Select `unit`, `browser`, `compiler`, `route`, `request`, `component`, or
`a11y` when that focused script exists. A missing layer is untested, not a pass.
For small fixtures, import compiler, route, request-mock, interaction,
accessibility-smoke, and mount helpers from `velodom/testing`.

For localized apps, keep dictionaries in application source and use
`definePluralMessage()` only for plural leaves. Pass primitive `{name}` values
to `t()` and counts to `plural()`; do not invent an i18n directive or full ICU
syntax. `vd i18n extract|check` is static and cannot prove dynamic configs.
The optional direction plugin exposes one controller as `ctx.direction` in
both page and component hooks and `$direction` in templates. Guard component
code when the plugin is optional; do not create a second document-direction
store merely because the control lives in a component.

Run `vd fix` without flags and review the file/line preview. Use `--write` only
for the built-in preferred-directive alias migration; it intentionally leaves
scripts, business logic, and unknown syntax unchanged.

Before changing installed optional features, run `vd features`. Use
`vd remove` only when ownership is clean and reversible; never bypass a hash
refusal. `vd upgrade` is for first-party generated files, while presets are
data-only feature choices and not general code templates.

Treat PWA support as an explicit build choice. Import it from `velodom/pwa`,
keep the manifest, offline page, and cache policy application-owned, and never
add a service worker to an unrequested project. Prefer network-only navigation
and same-origin asset caching; the worker rejects private/no-store/no-cache responses and auth headers, and requires explicit public cache headers for cookie-capable requests. Do not cache private API paths. Use `--pwa` or `vd add pwa` for the supported
starter shape.

Treat advanced doctor checks as proof-driven. Declare component props through a
`ComponentInitContext<Props>` interface/type when exact prop diagnostics are
valuable; VeloDom deliberately skips dynamic `vd-props` and control-flow guesses.

Use `vd explain <file|topic|diagnostic-code>` for deterministic local
explanations. Prefer the stable `code`, `category`, `location`, and `suggestion`
fields from `vd doctor --json` over parsing human messages. Use
`vd lab --check` before `vd lab` when a visual, read-only view of mounted
routes, components, state, bindings, events, requests, or compiler metadata
would help. Lab is optional; do not add it to production code or assume it can
mutate application state or source. Its ownership, diff, request, route, and
compiler/source views are read-only and deliberately omit network payloads.

Application `errorBoundary` callbacks receive `context.diagnostic`, a
`VeloDomErrorReport` with a stable ID, owner group, bounded normalized source
stack, and hierarchical ownership. Use this record for logging or display, but
keep fallback/retry decisions in the application. A custom development host
may explicitly mount `mountVeloDomErrorOverlay` from `velodom/devtools`; never
add it to a production entry or treat it as the recovery boundary. For optional
production diagnostics, compose public request hooks and `errorBoundary` in
application code with explicit redaction, sampling, cleanup and a chosen sink;
the Store recipe is not a Core export or default network collector.

## Use Public Package Exports

Allowed imports are documented in the package README. Common forms:

```js
import { createApp, requestJson } from "velodom";
import { mountVeloDom } from "velodom/vite";
import { velodom } from "velodom/vite-plugin";
```

Do not import from package `lib` internals or from repository
`packages/velodom/src` paths. An unexported implementation file is not a stable
API, even if it exists in the installed tarball or repository checkout.

For a small application-owned plugin, prefer a plain setup function. Use an
optional manifest only for a reusable integration that needs compatibility,
host-capability, or conflict metadata. The public fields are `name`, exact
`version`, `velodom`, `capabilities`, and optional `conflicts`; supported host
capabilities are `browser`, `build`, and `node`. Run
`inspectPluginConformance()` or `assertPluginConformance()` statically. Do not
execute third-party setup while validating it, fetch remote catalogs, or infer
that conformance means security approval. Plugin setup failures roll back
completed plugins; destroy fences pending mounts and disposes a late cleanup
once it is returned. Retry mount after pending work settles. All registered
cleanups are attempted in reverse even when one fails; plugin code remains
responsible for its own I/O and partial setup failures.

## Choose Canonical Versus Legacy Syntax

- Write `vd-*`; accept existing `data-vd-*` only as compatibility syntax.
- Write `vd-auto-state`; preserve `vd-request-state` only in existing code when
  a migration is not part of the request.
- Address nested components with `name="folder/component"`.
- Pass literal component strings with `vd-prop-*`. Pass dynamic values with a
  single `vd-props` object; a value such as
  `vd-prop-title="posts[0].title"` is literal text, not an expression.
- A component may own `vd-for`; pass the current item through `vd-props` and
  use an expression such as `vd-key="post.id"` when identity matters.
- Keep each `vd-key` unique and stable. Reordering the same item objects reuses
  their DOM/component instances; replacing an object or using ambiguous keys
  intentionally takes the safe remount path.
- Use app-relative navigation such as `/features#requests`, never a bare hash
  with `vd-nav` and never an external URL as a router target.
- Prefer interpolation for inline text and `vd-text` when the whole node is a
  binding.

Do not mechanically rewrite working legacy syntax unless requested; explain
the compatibility status when it matters.

## Verify a Feature Exists

Search the inventory by capability, then inspect its public import or directive
in the syntax reference. For uncertain or high-risk behavior, inspect package
types/tests. If implementation status remains unclear, describe the uncertainty
instead of inventing a solution.

Examples:

- Static SEO exists; universal automatic SSR does not. Folder config local
  JS/TS imports refresh per SEO build, including async prerender hooks;
  external module caching is unchanged.
- Client navigation guards exist; they do not secure server data.
- Optional localization helpers exist; AI translation is not required.
- Project intelligence CLI exists; an always-running browser telemetry panel
  is not implied.

## Modify the Generated Starter Safely

The generated starter is copied into the user's directory and is fully
editable. Safe workflow:

1. Edit the generated project, never `node_modules/velodom/templates`.
2. Preserve `src/main.js` and `vite.config.js` public imports unless changing
   the adapter intentionally.
3. Keep one `<vd-page>` in each layout.
4. Add routes below `src/pages` using existing folder/`.vd` conventions.
5. Keep public assets in `public` and application styles in `src`.
6. Run `npm run build` after changes.

The starter's `AGENTS.md` routes assistants to the selected references; it
is not a second syntax manual.

Both setup modes offer Vanilla JavaScript or TypeScript. Add offline AI docs
with `--agent-docs`, or skip the copy with `--no-agent-docs` (default).
The snapshot lives in `.velodom/agent-docs/`, outside the app runtime.
After an upgrade, run `npx vd docs agent-status` and `npx vd docs agent-sync`.
Sync uses locally installed package docs (or the invoking CLI before install),
refuses modified/unowned files, and does not rewrite app source or `AGENTS.md`.
An existing project can opt in later with `agent-sync`; add a pointer to its
`AGENTS.md` manually if desired. Prefer installed references when a copy is stale.

## Common AI Mistakes

Do not:

- invent `v-if`, `v-model`, `@click`, `:prop`, or Vue composition APIs
- invent React components/hooks or return JSX
- invent Svelte `$:` declarations or runes
- invent Alpine `x-*` directives
- import internal compiler/runtime modules
- add a global store for local page state without a real cross-page need
- place business auth/data policy inside framework Core
- claim a planned migration/AI/SSR feature is already supported
- put statements or arrow functions inside template expressions
- use `innerHTML` for ordinary text binding
- omit error/loading/empty states from request-driven UI
- use client guards as authorization
- edit packaged starter files in `node_modules`

Treat `src/api` as browser-owned request organization, not hidden server code.
Generate a separate backend boundary for credentials, session/CSRF enforcement,
tenant/resource authorization, authoritative business totals, and sensitive
state transitions. Do not add payment credentials to a VeloDom client or retry
non-idempotent writes without an explicit server contract.

## Separate HTTP backends

Use `createHttpClient({ baseUrl: import.meta.env.VITE_API_BASE_URL || "/api" })`
only when a scoped client is useful; direct `requestJson` remains supported.
Pass the lifecycle signal to requests. For cookie writes, configure the
application's CSRF token reader/header to match the server. Never invent a
token or put secrets in `VITE_*`. The generated `.env.example` documents the
development-only proxy. Configure production routing/CORS, server validation,
authorization and CSRF independently. `src/api` is browser code, not a server.

## Completion Checklist

- syntax is listed in the canonical reference
- imports use public package entry points
- folder ownership remains clear
- Vanilla/TypeScript choice is preserved
- semantic HTML and accessibility are maintained
- request UI covers loading, error, and empty outcomes
- page config includes relevant SEO
- compiler/build/tests pass
