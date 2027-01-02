# VeloDom

<!-- lessons:generated:start -->
## Related educational lessons

- [Start here](docs/lessons/features/start.md) — VeloDom builds web applications with HTML, small vd-* directives and optional JavaScript or TypeScript behavior. Start with a page and add routing, requests or shared layouts as your app grows; no backend language or AI service is required.
- [Pages and state](docs/lessons/features/pages.md) — Folder mode is the default. Optional .vd co-locates template, script, style and config; both modes share compiler/runtime contracts.
- [Components](docs/lessons/features/components.md) — Components are discovered from src/components. Use props for input, slots for markup composition, refs for deliberate parent-to-child commands, and expose for the child API. Layouts share navigation and footer shells; each scope keeps…
- [Requests and forms](docs/lessons/features/requests.md) — File routes and explicit registries produce named handlers. vd-request accepts route names, never URLs or transport overrides in HTML. The handler chooses its HTTP(S) API; use a configured HTTP client and validated/encoded inputs. JSON…
<!-- lessons:generated:end -->

VeloDom is an HTML-first application framework with a compiler-first frontend.
Pages,
components, layouts, APIs, and styles remain visible as ordinary project files;
the compiler validates small `vd-*` directives and selects the runtime features
the page actually uses.

Build sites, storefronts and dashboards with an independent HTTP backend in any
language. Request helpers run on the client; server authorization remains the
backend's responsibility. Static build output is not automatic SSR or hydration.

It is folder-first, convention-over-configuration, runtime-lightweight, and
friendly to both Vanilla JavaScript and optional TypeScript. It does not use
JSX, TSX, a virtual DOM, or a required global store.

## Create a Project

After the first official V1 release makes `velodom` and `create-velodom`
available, npm's conventional interactive entry point will be:

```bash
npm create velodom@latest
```

The `velodom` package also provides this explicit form after release:

```bash
npx --yes --package velodom create-velodom my-app --no-install
cd my-app
npm install
npm run dev
```

Inside the VeloDom repository, use the local package build instead of assuming
registry availability:

```bash
npm run package:build
node packages/velodom/bin/create-velodom.js my-app --no-install
```

For a pre-release trial, also pack the built library from the repository root
with `npm pack ./packages/velodom --ignore-scripts --pack-destination .`, then
run `npm install ../velodom-1.0.1.tgz` in `my-app` before `npm run dev`.
Use the filename printed by `npm pack` if the version changes. The generator's
plain `npm install` hint assumes an already published registry version.

Or reuse the same scaffolder from the framework CLI:

```bash
vd create my-app
```

The interactive flow asks for Minimal, Blog, or Empty and then Recommended or
Customize mode. Scripted automation can pass options such as:

```bash
create-velodom my-app --template minimal --javascript --css --yes
create-velodom my-blog --template blog --typescript --tailwind --i18n --pwa --no-install
```

For a first project, use the first command and follow the generated README: edit
the home page, create one folder component, adjust ordinary CSS, then run the
production build and preview. Optional alternatives follow that verified path.

Both setup modes offer Vanilla JavaScript or TypeScript. Add offline AI docs
with `--agent-docs`, or skip the copy with `--no-agent-docs` (default).
The snapshot lives in `.velodom/agent-docs/`, outside the app runtime.
After an upgrade, run `npx vd docs agent-status` and `npx vd docs agent-sync`.
Sync uses locally installed package docs (or the invoking CLI before install),
refuses modified/unowned files, and does not rewrite app source or `AGENTS.md`.
An existing project can opt in later with `agent-sync`; add a pointer to its
`AGENTS.md` manually if desired. Prefer installed references when a copy is stale.

Optional layers include ESLint, Prettier, official route examples, localization,
an explicit installable PWA build, unit/E2E testing, the local VeloDom Lab
command, Git, dependency installation, and dev-server startup. The generator refuses non-empty destinations and never
edits `node_modules`.

## Smallest Authoring Example

```html
<!-- src/pages/home/index.html -->
<main>
  <h1>{{ title }}</h1>
  <button type="button" vd-on:click="count++">
    Count: {{ count }}
  </button>
</main>
```

```js
// src/pages/home/script.js
export const state = {
  title: "Hello VeloDom",
  count: 0
};
```

```js
// src/pages/home/config.js
export default {
  path: "/",
  seo: {
    title: "Home",
    description: "My VeloDom application."
  }
};
```

```js
// src/main.js
import { mountVeloDom } from "velodom/vite";
import "./style.css";

await mountVeloDom();
```

## Conventions

```text
src/
  pages/          routes: folder mode or optional .vd files
  components/     reusable HTML modules
  layouts/        shared page shells with one <vd-page>
  api/            application request routes and middleware
  assets/         application-owned assets
  main.js         browser bootstrap
```

Folder mode remains the default. Small pages, components, and layouts may use
the optional `.vd` format with `<template>`, `<script>`, `<style>`, and
`<config>` blocks. Both formats compile into the same internal resource model.
Page config is extracted for route discovery while the rest of each `.vd` page
remains a lazy route chunk.

The Vite plugin also reuses unchanged template compilation within its own
development/build process. Source edits and hot updates invalidate affected
entries, retained work is bounded, and no cache API or browser code is added to
applications.

## Documentation Shipped With the Package

The [lesson index](docs/LESSONS.md) links the canonical explanations and code
examples. The repository's educational site renders these same Markdown files;
no separate copy of the lessons needs editing.

Optional `createRequestCache` coordinates only explicitly cached GET reads:
finite `ttlMs`, bounded `maxEntries`, independent cancellation and app-owned
`scope`/`clear()` invalidation. Unscoped cookie-capable same-origin cold reads do not coalesce and only explicit public responses are retained. Session/no-store endpoints stay uncached;
post-write UI refresh is explicit and separate from page-data caching. See the
syntax guide for exact options and compatibility behavior.

Public page-data freshness is separately opt-in: bounded 100-value LRU/100-read
tracking, coalesced matching loads and optional next-visit SWR. Failed background
refresh does not renew freshness; expired/cold errors propagate normally.
App destruction clears it. `app.invalidatePageData("home")` (also on page/
component `ctx`) clears all route/query variants for a discovered logical page;
omitting the name clears all pages. It never fetches. `await
ctx.refetchPageData()` freshly reads the current page loader and updates
`state.data` without remounting or erasing a draft. Invoke these controls only
after a confirmed mutation, handle read failure separately, and retry the read
rather than repeating the write. Private/session loaders remain uncached.

Client page loaders receive optional `signal` (build/server may omit it).
Forward it to I/O, and use `ctx.signal` in async page/component hooks. Core
fences cancelled navigation results across data/resources/styles/hooks/fallbacks.
Cached subscribers cancel independently; SWR survives departure but all active
cache-owned reads abort on app destruction, even after invalidation. No setup option or controller is required.
Cancellation cannot undo direct application state/DOM writes or accepted backend
writes; check the signal before direct writes after an await.

Optional `createProgressiveFormsPlugin()` enhances native `vd-form` GET/POST
forms; it is an alternative to `vd-request`, not a second handler on the same
form. Server field messages link to invalid inputs accessibly. Native
`multipart/form-data` forwards `FormData` to the application backend; detached
forms and app teardown abort pending work and suppress late completion effects.
An accepted write remains successful if only its redirect fails. Unsaved-edit
confirmation is an app-owned `router.beforeEach` recipe, not Core form state.
For custom native form handlers, `vd-on:submit="save($event)"` receives the
current DOM event; `event` remains an alias. Keep touched state, repeated field
IDs and cancellable async checks in the application. The repository blog's
`/forms` route demonstrates this composition without a schema dependency.

Retries use abortable waits and never repeat AbortError/aborted requests;
middleware preserves cancellation and does not start another operation after
abort. Forward the request signal to I/O. Cancellation cannot roll back an
already accepted backend write; recover through status/idempotency and refetch.

- [Quick Start](docs/QUICK_START.md) — the Minimal/plain-CSS lesson in JavaScript
  or TypeScript, with separate registry and local-tarball setup.
- [Syntax Reference](docs/SYNTAX_REFERENCE.md) — canonical public syntax.
- [Feature Inventory](docs/FEATURE_INVENTORY.md) — implemented feature status.
- [AI Guide](docs/AI_GUIDE.md) — rules for coding assistants.
- [AI Context](AI_CONTEXT.md) — compact machine-oriented project contract.

The longer repository handbook and release notes remain in the
[VeloDom repository](https://github.com/NadiaSalah/VeloDom/tree/main/docs) and
are intentionally not included in the npm tarball.

## Application-owned delivery and production loading

Native and router-driven fragment-only navigation at the same committed
path/query retains its matched page and data. Top scroll stores no redundant
entry; non-zero history restoration and drafts remain unchanged. Real path/query changes still run
guards. Runtime `vd-prefetch` warms only explicitly opted-in, unguarded local
page code and resources (not data or mounting). Global/page guards disable
intent warming without running guards; legacy page mappings retain guard order.
Validated style maps reuse bounded folder selections without sharing CSS
content, loader results or per-instance scope. Optional plugin cleanup runs in reverse even on failure; pending setup cannot
resume a destroyed app, and late cleanup runs when setup settles. Retry mount
after pending plugin work settles. Plugin authors still own I/O and partial setup failures.
Page SEO replaces conflicting shell metadata, canonical and matching
locale alternates, preserving unrelated metadata. Each SEO build uses a fresh
local folder-config JS/TS dependency graph; external module caching is unchanged.
Nested app-shell content replacement preserves the outer document. The runtime prepares only
selected directive features before new page markup is inserted.

The Vite plugin's [experimental route-document preload option](docs/ROUTE_PRELOAD_EXPERIMENT.md)
is explicit and off by default; hints may fetch public emitted module bytes before
a runtime guard, but do not evaluate page modules or prefetch protected data.
This is not SSR/hydration or a confidentiality boundary. Reserve loading geometry in application
CSS and use an explicit coherent initial data projection where useful.

For many rarely used API handlers, the [optional lazy-handler recipe](https://github.com/NadiaSalah/VeloDom/tree/main/examples/lazy-api-delivery)
uses the existing static registry and dynamic imports outside nested eager
`src/api`. It trades smaller startup for first-call loading; code is public and
server authorization remains required.

The repository's [scoped live delivery example](https://github.com/NadiaSalah/VeloDom/tree/main/examples/scoped-live-delivery)
is optional application/backend code. It illustrates authorized revision
invalidation, typed delta/reset, private no-store lifecycle, and optional
smallest-envelope selection at the server with fixed invalidation scheduling.
It is not a Core export, automatic live data feature or default adaptive
scheduler. Evaluate actual latency, request count and total traffic for your
deployment; no blanket speed, network or memory improvement is implied.

Progressive forms cancel a duplicate submit from the same enhanced form while
its request is pending, preventing native fallback from sending a second write.
This does not replace backend idempotency. A confirmed write and any subsequent
refresh failure are different outcomes; retry the read rather than blindly
repeating the write.

## Public Package Entry Points

| Import | Purpose |
| --- | --- |
| `velodom` | App, reactive, requests, auth, plugins, and public types |
| `velodom/vite` | Convention adapter and `mountVeloDom()` |
| `velodom/vite-plugin` | Compiler, `.vd`, SEO, and build integration |
| `velodom/compiler` | Standalone compiler and language analysis |
| `velodom/content` | Build-time content collections |
| `velodom/localization` | Optional typed localization helpers |
| `velodom/node` | Optional Node request adapter |
| `velodom/assets` | Build-time image inspection helpers |
| `velodom/pwa` | Opt-in manifest validation and service-worker generation |
| `velodom/devtools` | Optional local inspector, grouped error overlay, and VeloDom Lab UI |
| `velodom/testing` | DOM-oriented page/component test mounts |
| `velodom/cli` | Node-only CLI dispatcher used by package binaries |
| `velodom/scaffolder` | Node-only reusable project creation engine |
| `velodom/package.json` | Package metadata for compatible tooling |

Do not import from `velodom/lib/*` or repository source paths. The compiler
decodes HTML entities using a pinned build/tooling dependency; it is not
imported by the browser runtime. `vd explain` provides source-backed warning
guidance for duplicate aliases, unsupported modifiers, malformed loops and
model paths, and interpolation inside raw-text elements.

## CLI

The `vd` binary provides project scaffolding and static project intelligence:

```text
vd create [project-name] [--template minimal|blog|empty]
vd init [project-name]
vd create page|component|api|demo|feature|middleware|plugin <name>
vd lab [--check]
vd doctor
vd check
vd fix [--write]
vd inspect
vd inspect css|assets
vd explain <file|topic|diagnostic-code>
vd routes
vd graph
vd health
vd stats
vd benchmark
vd build-report
vd docs
vd types
vd add i18n|tests|lab|pwa
vd features
vd remove i18n|tests|lab|pwa|all
vd upgrade i18n|tests|lab|pwa|all
vd preset export|apply
vd test [all|unit|browser|compiler|route|request|component|a11y]
vd i18n extract|check
vd version
```

Use `vd help` for the current options. CLI analysis is local and static; it does
not add browser runtime weight. `vd doctor --json` emits stable diagnostic IDs,
bounded categories, suggestions, and source locations when static analysis can
prove them; `vd explain <code>` documents those IDs offline. `vd check` composes
the available static gates and explicitly reports browser tests as not run.
`vd fix` previews a small syntax-preserving alias allowlist and writes only
after an explicit `--write` flag.
Project-Index doctor checks include app-relative navigation, writable request
targets, explicit typed prop contracts, child `expose` members, and
conservatively unused shallow state without guessing dynamic control flow.
`vd types` preserves route params, request names, static prop keys, and
required/optional facts from explicit `ComponentInitContext<Props>` contracts;
unprovable values remain `unknown` and JavaScript projects need no declarations.
Interactive help and project creation include a large VeloDom wordmark. The
logo uses ANSI colors only in a TTY (or with `--color`/`FORCE_COLOR`) and stays
plain in CI and piped output. Use `--no-logo` to hide it or `--no-color` to keep
the wordmark while removing ANSI sequences; JSON and version output remain
machine-readable and never include the logo. Below 64 columns the wordmark
becomes a compact title. `--no-color`/`NO_COLOR` override explicit color.
`vd <command> --help` or `-h` is read-only, including create/init/remove/fix.
Presentation flags work during creation; invalid arguments and asynchronous
failures use a concise error message and exit code 1. Unknown command-specific
options and surplus arguments fail before writes. Errors go to stderr, leaving
JSON stdout uncontaminated.
`vd build-report` reads the versioned metadata emitted by the Vite plugin to
attribute initial, route, component, shared, and lazy-feature chunks. Duplicate
dependency cost is shown only from Rollup rendered-module measurements; a
missing production artifact is reported as unavailable rather than guessed.
`vd add i18n|tests|lab|pwa` is an idempotent existing-project installer. It refuses
conflicting user files or scripts, records generated-file ownership in
`.velodom/features.json`, and leaves dependency installation explicit. Tests
default to unit; `--e2e` and `--all` select real Playwright layers. Omission
retains the installed mode; an explicit different mode requires safe removal
before installation. Preset apply preflights the same mismatch.
`vd features` reports clean, missing, modified, and reversible ownership.
`vd remove` deletes only unchanged generated files and restores only exact
controlled mutations; `vd upgrade` rolls back if regeneration fails. Preset
export/apply uses versioned JSON containing allowlisted feature options only;
export refuses unrelated existing files.
`vd test` delegates to one real package script already owned by the project.
Focused layers fail when their script is missing; browser accepts
`test:browser` or `test:e2e`, and no filter runs `test`. The explicit
`velodom/testing` subpath provides compiler fixtures, route resolution,
recorded request doubles, DOM event dispatch, accessibility smoke diagnostics,
and page/component mounts without adding production runtime code.
`velodom/localization` supports nested typed keys, explicit plural leaves,
named primitive interpolation, locale-direction validation, key extraction,
and editor completion records. `vd i18n extract|check` reads only static project
source; it never imports localization modules or adds a browser translation
store.
`vd inspect css|assets` adds read-only build intelligence for stylesheet route
ownership, duplicate declarations, possible unused selectors, logical CSS,
asset hashes/references, image dimensions, responsive markup, and possible LCP
candidates. Dynamic usage remains advisory, and the command never transforms
or deletes an application file.

`velodom/pwa` is an optional build-only entry point. `definePwaManifest()`
reports stable installability diagnostics, while `velodomPwa()` emits a web
manifest and—only when `serviceWorker` is explicitly configured—a generated
worker, offline fallback, and external registration module. Cache rules use a
small declarative matcher/strategy allowlist; application request/auth data is
never cached implicitly. Use `--pwa` during creation or `vd add pwa` later.

Runtime failures expose a stable `VeloDomErrorReport` to an application
`errorBoundary`. It contains an error ID, subsystem group, normalized bounded
source frames, and application ownership such as page/component/request.
Recovery stays application-owned. For a custom development host only, mount an
observational overlay explicitly:

```js
import { mountVeloDomErrorOverlay } from "velodom/devtools";

const errors = mountVeloDomErrorOverlay({ limit: 25 });
// errors.clear(); errors.destroy();
```

The overlay is not mounted by normal runtime imports, retains no network
payloads, and provides no retry or state-mutation controls.

Small application plugins still need only a setup function or `{ setup,
cleanup }`. Published integrations may add an optional static `manifest` with
an exact plugin version, a VeloDom compatibility range, explicit
`browser`/`build`/`node` capabilities, and named conflicts. Use
`inspectPluginConformance()` for a diagnostic report or
`assertPluginConformance()` for a throwing test assertion. Neither function
executes plugin code, and VeloDom provides no marketplace or remote discovery.

Choose `--lab` during scripted project creation or select it in Customize mode
to add `npm run lab`. The command starts the existing Vite server with an
experimental read-only panel for routes, mounted components, state, bindings,
recent state diffs, request waterfall, correlated route events, and compiler
directive/source diagnostics. Lab is development-only and absent
from normal production output; `--no-lab` adds nothing.

Repository release verification generates and builds Minimal, Blog, and Empty
starters in both JavaScript and TypeScript, including the full
Tailwind/localization/PWA/testing composition. Each generated build has total
and largest-chunk ceilings. The strict browser matrix covers desktop/mobile
Chromium, Firefox, and desktop/mobile WebKit and fails on unexpected browser
errors; these are repository gates, not code shipped into an application.

## What is installed

The npm package includes built ESM, debugging source maps, TypeScript declarations,
CLI binaries, portable documentation, and small editable starter layers. The full
educational website (`examples/velodom-blog`) and storefront/administration
reference consumer (`examples/velodom-store`) in the source repository,
maintainer tests, release
records, and development configuration are not installed.
The generated Blog starter is not a copy of the full documentation website.
Do not edit `node_modules/velodom`; own your application files and import the
public entry points. Installed package bytes are not the browser bundle size:
Node tooling, source maps, and docs are not normal runtime imports.

## Requirements

- Node.js `^20.19.0` or `>=22.12.0`
- Vite `>=6 <9` for the Vite integration
- TypeScript `>=5.7` only when typed authoring/builds are desired

Vite and TypeScript are optional peer dependencies so non-Vite adapters and
Vanilla JavaScript applications are not forced to install unused tooling.

## License

MIT © [Nadia Salah](https://github.com/NadiaSalah)
