# Atlas Market — VeloDom

This implementation is one entry in the shared Atlas Market benchmark. It is a client-rendered JavaScript SPA authored using VeloDom templates, page state and lifecycle, keyed loops, conditions and declarative event/attribute bindings. Native browser hash navigation is deliberately used because the benchmark contract requires `#catalog`, `#cart`, `#orders`, `#dashboard`, and `#product/<id>` rather than framework-specific path routes. VeloDom's public `createHttpClient` performs API requests; the independent shared HTTP/SQLite backend owns pricing, validation, inventory and order records. Shared CSS is copied verbatim. No extra UI library, external fonts or images are used.

## Commands

Required: Node 24 and adjacent `../artifacts/velodom-1.0.1.tgz`, the locally packed VeloDom distribution; `../shared` contains the common API and browser tooling.

```sh
npm ci
npm run build
npm run check
DIST_DIR="$PWD/dist" node ../shared/server.mjs
# http://127.0.0.1:4500
```

Application build: `dist/`. Default shared backend uses an in-memory SQLite database; use `DB_PATH` if you want persistence across server restarts. The browser smoke uses an isolated ephemeral backend. From this directory after `../shared` installs its dependencies:

```sh
npm run test:browser
```

Browser smoke checks the 1,200-item dataset, stable pagination of 24 items, category/sort/search, detail route, reactive quantity and total, tab reload cart persistence, actual checkout POST/receipt, orders, dashboard, mobile and desktop horizontal overflow, and uncaught errors. Shared harness is the source of comparable performance data; do not compare timing collected during parallel builds.

This is a simulated demo store, no real payments or fulfillment. It does not claim production security, UX or generalized performance superiority.
