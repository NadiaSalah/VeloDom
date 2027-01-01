# Atlas Market — Vue 3

An independent implementation of the shared Atlas Market functional benchmark. All rendering is Vue 3, the stylesheet is a verbatim copy of the shared stylesheet, and there are no extra UI libraries, assets or artificial loading delays.

## Versions

- Node 24.24.0 / npm 11.21.3 during initial build
- Vue 3.5.49
- Vite 8.4.6
- @vitejs/plugin-vue 6.1.2

## Run

```sh
npm ci
npm run build
```

Serve `dist/` and mount the common backend at same-origin `/api`. Use the shared benchmark harness for production testing. `npm run dev` is also supported; its proxy defaults to `http://127.0.0.1:4500` and can be overridden by setting `API_TARGET` to the common API origin. The production application uses relative fetch URLs and is independent of that dev proxy.

## Implementation

The single Vue SFC uses Composition API `ref`, `computed`, `watch`, lifecycle hooks, keyed `v-for`, declarative `v-if`, `v-model`, and event bindings. The tiny hash-based router uses browser location and the standard hashchange event; additional routing dependencies are unnecessary for the specified five routes. The page contains accessible labeled controls and exact common test IDs.

- Catalog: case-insensitive search, category selection, deterministic sort, 24-item pagination, product detail link and Add button.
- Detail: product description, stock, rating, price, Add and back.
- Cart: localStorage retention, quantities, remove, subtotal, checkout, receipt ID.
- Orders: backend fetch on entry and price formatting.
- Dashboard: computed product count, stock and average price.
- Backend: all catalog/order requests use the shared API; backend owns authoritative price and stock.

There is no framework-specific tuning, custom DOM rendering or server rendering. Production bundle is a standard Vite build. Common browser QA is separate from the implementation and determines final performance and functional comparison.

## Initial evidence

Initial development build passed, Vite output reported 207ms and one 76.65 kB JS bundle (29.43 kB estimated gzip), plus identical common CSS (2.92 kB / 1.11 kB gzip). These timings are not comparable to other simultaneous builds. Source LOC count: 220 App.vue + 5 main.js + 6 vite.config.js + 12 index.html = 243 (excluding CSS, dependencies, lockfile and generated output).

Developer browser smoke check additionally passed against a fresh in-memory shared backend and headless Chromium 158 via Playwright 1.61.1: catalog 24 cards out of 1200; pagination; search/category/sort; detail Add; cart quantity and reload retention; checkout and cleared cart; matching receipt/order ID; dashboard 1200; mobile 390px no horizontal overflow; no browser page errors. Common independent QA still owns final benchmark figures.

To serve manually using the shared backend:
```sh
cd ../shared
PORT=4512 DIST_DIR=../vue/dist node server.mjs
# open http://127.0.0.1:4512
```
