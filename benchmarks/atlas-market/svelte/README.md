# Atlas Market — Svelte

Independent implementation of the common Atlas Market contract. Svelte 5.64.0, Vite 8.4.6, and the official Svelte Vite plugin 7.4.0 are pinned in the npm lock. Node v24.24.0, npm 11.21.3.

## Run

From this directory:

```sh
npm ci
npm run build
node ../shared/server.mjs dist
```

The shared backend serves the production build and API at http://127.0.0.1:4500. For development, run the shared backend on port 4500 and `npm run dev`; Vite forwards /api requests to it. From this directory, after installing the shared test dependencies and building, `node test/smoke.mjs` runs an isolated Chromium smoke against an in-memory shared SQLite backend.

## Implementation

Actual Svelte runes (`$state`, `$derived`, `$derived.by`), keyed each blocks, native form controls, and declarative conditional views drive the catalog, product details, cart, orders and dashboard. Client-side navigation uses the native hashchange event as required by the common contract. localStorage retains cart items; the shared backend owns pricing and stock. All application rendering and business orchestration were written for this Svelte version, with no additional UI/router/dependency shortcuts. The CSS is copied unchanged from shared/style.css.

Source LOC counts physical lines including blanks in src/App.svelte, src/main.js, index.html and vite.config.js; see evaluation.json. Shared CSS, manifests, npm lockfile, smoke tests, dependencies and generated build are excluded. Build timing in evaluation.json is only an informal local measurement during concurrent work: the QA harness should collect comparative timing under common conditions.

## Verification

The production build passed. One browser smoke passed: 1200 products, pagination, search/category/sort, details, cart quantity and persistence, real checkout and order listing, dashboard, mobile viewport overflow, and no uncaught browser errors. Standard benchmark verification and comparative measurements are owned by the shared QA harness.
