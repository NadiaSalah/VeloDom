# VeloDom documentation blog

This directory is an application-owned showcase built with the public VeloDom
package. It is deliberately a real consumer: the framework lives in
`packages/velodom`, while branding, content, Tailwind classes, routes, and
request policy remain here.

The site teaches VeloDom as an HTML-first application framework with a
compiler-first frontend. Independent HTTP backends are supported; the store
reference demonstrates application-owned server boundaries. Neither example
implies automatic SSR, hydration, or built-in server authorization.

It is intentionally richer than the beginner project emitted by
`create-velodom`. After the first official release, use
`npm create velodom@latest` for a generated Minimal/Blog/Empty starting point.
Inside this repository, build the package and run its local
`bin/create-velodom.js` wrapper instead. `templates/default` is only an
internal shared layer, not a standalone application. Use this blog when you
need a complete documentation site with multiple routes, layouts, requests,
and content.

The separate `examples/velodom-store` consumer covers catalog, direct product,
guest-cart, RTL, and mock-checkout workflows with ordinary CSS. It is linked
from this site's beginner and direction lessons but intentionally does not
share the documentation app's Tailwind UI or become another starter.

## What the example demonstrates

| Route | Purpose |
| --- | --- |
| `/` | Two-file beginner walkthrough, learning path, and package/site boundaries |
| `/features` | Guided lessons for the framework capabilities |
| `/playground` | Live state, keyed loop reconciliation, components, refs, and request list states |
| `/forms` | Native multi-step/repeatable-field lesson with cancellable local async validation |
| `/reference` | Source-verified public package catalog |
| `/single-file` | Optional `.vd` authoring example |
| `/blog/posts/:id` | Dynamic route and content detail |
| `/404` | Route-not-found and recovery behavior |

The feature and reference pages use literal `<pre><code>` windows guarded by
`vd-pre`, active hash-aware sidebars, and semantic HTML. Interactive examples
live on `/playground`, keeping the long-form guide below the project-health
size practical. The long static feature catalog may still produce an advisory
template-size warning; it is not a compiler or runtime error. These lessons
are teaching material, not additional Core APIs.

The showcase handles navigation chunk-load failures with an accessible reload
fallback. When online it reloads at most once per tab per minute to acquire the current
build; offline or repeated failures leave a manual reload button. Static hosts
should retain prior hashed assets during rollout and revalidate HTML rather than
cache it indefinitely. This is application deployment policy, not Core behavior.
The retry timestamp is tab-local and contains no URL or query data. Changing
routes does not bypass the cooldown; unavailable or malformed storage leaves
the manual fallback available.

The cache lesson distinguishes request-cache clearing from explicit page-data
invalidation/refetch after a confirmed write. Its snippet updates mounted
`state.data`; the store consumer is the executable admin/catalog/account
reference for separate write and post-write-read failure handling.
The forms lesson keeps native `vd-form` separate from declarative `vd-request`,
and points to the store's application-owned unsaved-edit guard. Multipart
uploads and server field errors remain optional progressive-form behavior.
Its `/forms` route also proves keyed repeatable contacts, two native editing
steps, touched feedback and latest-only local async validation. The check is
not a uniqueness service: the backend must validate submitted values again.
The production lesson now points to the Store's optional, application-owned
redacted diagnostics recipe. It is not enabled in either example and is not a
Core telemetry service.

`/features#architecture` explains feature-owned application modules, optional
JSDoc/TS wire contracts, dependency direction and browser/server configuration.
Its plugin example distinguishes the plugin's own version from its supported
VeloDom range and the application package version.
It follows the store reference rather than inventing a service registry.
The repository package-consumer gate builds and inspects this site and the
store from an installed local artifact outside the workspace.

`/features#cache` teaches the existing request helper's bounded retention,
coalesced GETs, independent aborts and explicit invalidation/scope rules.
It distinguishes request-cache policy from public-only page-data freshness and
does not claim automatic private-session caching or post-write UI refresh.
The page-data lesson now covers 100-value LRU/100-read limits, matching-load
coalescing, next-visit SWR and safe failure/expiry behavior. Request-cache and
page-data freshness remain separate. The explicit page-data controls and the
confirmed-write/read-failure recipe now appear in the cache lesson.

`/features#quality` now forwards optional client loader `signal` and explains
navigation ownership across async resources/hooks/fallbacks, independent cached
read cancellation, cache-owned SWR and app destruction. The store's existing
loaders already forward that signal. Ignored-abort app writes are not rolled back.

The same lesson explains abortable retry waiting, signal forwarding and
middleware cancellation. Late completion notifications are suppressed after a
binding is disposed/replaced; an accepted backend write is never rolled back
by client cancellation.

The binding lesson on `/playground#bindings` demonstrates ARIA boolean tokens,
case-sensitive CSS variables, and removal of old object styles. The desktop
sidebar scrolls within short viewports; reduced-motion preferences disable
smooth scrolling and decorative transitions. Starter CSS is generated by the
package scaffolder, not copied from this Tailwind-based documentation site.
Header/footer logos are imported in component scripts and bound with `vd-src`,
so Vite emits working hashed production URLs. Only the Vite entry HTML can
rely on its own static asset rewriting; runtime templates use imports or public
asset URLs. Code cards have a zero minimum width to keep horizontal scrolling
inside the example rather than stretching the page.

The reference counts and command/import lists are derived from the package
manifest and public source by `npm run docs:check`. This prevents the teaching
site from drifting when a public subpath, runtime value, directive, or CLI
command changes.

## Application conventions

```text
src/
  pages/       # route folders and page policies
  components/  # reusable application UI
  layouts/     # shared shells
  api/         # application request handlers and middleware
  assets/      # logo and static visual assets
  content/     # application-owned learning copy and records
  utils/       # application-only navigation/content helpers
```

Both JavaScript and TypeScript page/config files are supported by VeloDom; the
showcase intentionally includes both forms to prove parity. Tailwind CSS and
daisyUI are visual choices of this example and are not framework requirements.
Tailwind v4 is loaded through its Vite plugin and CSS import, so the application
does not keep an unused legacy `tailwind.config.js`.

Static page copy is exported separately from lifecycle behavior. The home page
uses the short state-seed convention and reserves `init()` for asynchronous
work:

```js
export const state = {
  lessons: learningPath,
  posts: []
};

export async function init({ state }) {
  state.posts = (await listArticles()).posts;
}
```

The documentation sidebars listen to the router-restored `hashchange` contract
and pause viewport tracking until smooth hash scrolling settles. They do not
duplicate router click handling.

The loop playground increments one component before reordering the same item
objects. Its counter remains unchanged, demonstrating that stable `vd-key`
identity moves existing instances instead of remounting them.

The request lesson uses one `vd-target` plus `vd-auto-state` to demonstrate
loading, success, empty, and error outcomes without manual request-state
assignments. The exact displayed list and progressive-form snippets are
compiled and exercised by integration tests; loop sources remain iterable even
before their first result.

The `/single-file` route is also the production lazy-loading fixture: its
config is available for routing at startup while the remaining `.vd` module is
emitted as a separate route chunk and loaded only when opened.

During development, unchanged templates in this consumer also exercise the
Vite plugin's bounded incremental compiler cache. It is automatic build
tooling, so the example needs no application cache configuration or runtime
demo for it.

## Run and verify

From the repository root:

```bash
npm run dev
npm run lab --workspace @velodom/velodom-blog
npm run build
vd doctor --root examples/velodom-blog
vd health --root examples/velodom-blog
```

Build the package first with `npm run package:build` if this is a fresh checkout.
The workspace-targeted `lab` command opens the optional local read-only VeloDom Lab overlay while the
same application runs through Vite. The normal `dev` and production `build`
paths remain free of Lab bootstrap code.

The Features and Reference pages render the package's
[lessons](../../packages/velodom/docs/LESSONS.md) at build time. Edit those
Markdown files rather than duplicating text in the page shells. Run
`npm run docs:sync` and `npm run docs:check` from the repository root.
The Vite integration reloads changed lessons during development and keeps code
examples literal with `vd-pre`. Preserve section IDs for existing hash links.
See the [authoring guide](../../packages/velodom/docs/lessons/README.md).
