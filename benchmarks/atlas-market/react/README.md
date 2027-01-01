# Atlas Market · React

A React implementation of the common Atlas Market benchmark. This is a client-rendered storefront with a real shared Node.js/SQLite backend, not a mock or a React wrapper around another rendering system. React renders the catalog, details, cart, orders, and dashboard directly.

## Run
Node.js 24 and npm are required. Keep this folder beside the benchmark's `shared` directory.

```sh
# From the benchmark root
cd react
npm ci
npm run build
cd ../shared
PORT=4511 DIST_DIR=../react/dist node server.mjs
```

Open http://127.0.0.1:4511. The shared server serves the production app and API from the same origin. It seeds a fresh in-memory SQLite database with exactly 1,200 products by default. Supply a separate `DB_PATH=./react-review.sqlite` for persistent orders. Checkout is simulated; no payment is processed.

## Developer smoke test
From the benchmark root:
```sh
cd shared
npm ci
cd ../react
npm ci
npm run build
npm run test:smoke
```
The smoke script starts an isolated shared backend on an ephemeral port, launches Chromium via the shared Playwright dependencies, and verifies the production bundle. It is not the independent comparative benchmark and should not be used for comparative timing.

## Features and review flow
- Catalog uses stable product IDs as React keys. Search by product name; filter category, sort by prices or ID, page 24 products at a time.
- Click a product name to open its hash route. Add to cart, edit quantities and remove items. The cart count displays total quantity; cart survives reload via localStorage.
- Checkout posts only product IDs and quantities; the backend owns prices, stock and order creation. Receipt displays the returned order ID. Orders displays ID, total and date; dashboard derives all metrics from the same product array.
- Common test IDs and exactly the common CSS are included. The source uses React state, memoized derived data, effects for network/local storage/hash subscriptions, and JSX; no router or extra UI library.

## Versions and source
- React / React DOM **19.3.1**
- Vite **8.4.6**
- Node.js **24.24.0**, npm **11.21.3**
- App source: `src/main.jsx` (155 physical lines), `index.html` (3 lines), total 158; no shared CSS, test code, deps, or build output counted.
- Local noncomparative build: 224 ms, 15 modules transformed, JS 227.15 kB / gzip 71.19 kB, CSS 2.92 kB / gzip 1.11 kB. Independent harness will measure fair comparable builds.
- Production output `dist/`; exact package-lock included.

## Actual verification
`npm run build` passed. `npm run test:smoke` passed against the provided shared backend: 24 visible cards, 1,200 initial count, next/previous pages, search and category 200 results, price sort, zero-result page, product detail, add, quantity, subtotal, localStorage reload, remove, checkout HTTP 201, order receipt and order listing, dashboard count, and no uncaught page errors. Width checks at 1440 px and 390 px showed no horizontal overflow. The independent benchmark agent will verify every framework under identical conditions.

## Qualitative assessment
React's built-in hooks and JSX supported the full specification without a framework-specific workaround; list computations and state ownership are easy to trace. JSX keeps template and behavior together but requires explicit event handlers and lifecycle code for hash routing and persistence. The React runtime is shipped with the application. No external routing, state management, SSR, auth, payment or backend implementation was added; the benchmark intentionally shares the API/database and CSS. This is a small AI-authored example, not general proof of framework performance or team productivity.
