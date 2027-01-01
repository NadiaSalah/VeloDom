# Atlas Market: critical-first public catalog loading

## What this compares

Two Atlas Market apps consuming the same packed VeloDom 1.0.1, Vite 8.4.6, same CSS, same test IDs and observable store functionality, same initial SQLite seed (1,200 products), same server transaction and inventory/order contracts. The baseline is the earlier Atlas full-catalog client; the paged variant changes the **application and API architecture**, not VeloDom internals. Do not attribute its gains to framework-only optimization.

- Baseline fetches all 1,200 full products, including descriptions, before catalog display, then filters and pages locally; dashboard is computed on client.
- Critical-first starts independent small public `GET /api/catalog/meta` and `GET /api/catalog?...` reads concurrently. Metadata is categories and total count. Page endpoint returns only 24 summary rows (ID, name, category, price, stock, rating), matched count and pagination. Server does case-insensitive literal substring search, exact category, deterministic ID / price ascending or descending ordering and bounded pagination. No product descriptions accompany summaries. Initial list can render from page response without waiting for metadata; metadata populates controls. No hidden background full-data request.
- User actions retrieve detail `/api/products/:id`, only cart IDs `/api/products/by-ids?ids=...` (100 per request, at most seeded IDs; client splits cart batches), and aggregate dashboard `/api/catalog/metrics`. Order history still loads only on its route. Because the DB calculates aggregates, dashboard does not require the full catalog. Confirmed checkout remains a transaction with database prices/stock. Cart localStorage contains only product IDs/quantities; cart metadata is retained only for cart rows, not an unbounded catalog cache. The checkout request is not cancelled just because the hash tab changes, since a write can have been accepted server-side.
- Every page/filter change aborts the old read and fences late response ownership. Hash navigation also cancels old reads. Client receives no authorization from this pattern; all API input/price/stock validation remains on server. A server can still have completed cancelled read work; cancellation prevents stale UI, not guaranteed backend resource reclamation.

## Results

Initial actual **uncompressed JSON** body bytes observed in Chromium: baseline 217,371; critical-first two independent responses totaling 2,337 (2,256 page + 81 metadata), approximately **98.9% less initial JSON**. Hypothetical gzip sizes (not transmitted by the server): 22,290 vs 671 bytes. Detail is 181 B, two-item cart summaries 192 B, dashboard aggregate 46 B, empty orders 13 B. See `payload-sizes.json` and actual browser traffic in `browser-results.json`. Each later search/page change makes a network request, unlike baseline local filtering; with slow networks this can trade initial savings for interaction delay. A fair timing result requires independent common QA, not simultaneous developer builds.

Backend tests: five real HTTP/SQLite integration groups passed. Browser regression passed both variants against isolated same-seed instances: catalog count, pagination/filter/sort/search, details, cart quantity and reload persistence, removal, checkout HTTP 201, receipt, order history, dashboard, responsive width and no uncaught errors. Paged race: delayed Amber request was aborted after Birch request; final 120 Birch results persisted and stale Amber never overwrote them. Browser traffic confirms no `GET /api/products` full-catalog request in paged journey.

## Exact build and commands

Node 24.24.0, npm 11.21.3, Vite 8.4.6, shared base `../artifacts/base/velodom-1.0.1.tgz` SHA-256 `67034f33ae081b0838bada7be89eab340d3840cf079e02109b4c00c713607a9c`. Both variants lock relative local packed dependency, independent installs. From `priority-lab`:

```sh
(cd baseline && npm_config_cache=/tmp/vd-data-cache npm ci && npm run build)
(cd paged && npm_config_cache=/tmp/vd-data-cache npm ci && npm run build)
node --test test/backend.test.mjs
node test/payload.mjs
node test/browser.mjs
# Browser uses shared Playwright/Chromium installation from prior Atlas benchmark.
DIST_DIR="$PWD/paged/dist" PORT=4500 DB_PATH=./data.sqlite node server.mjs
```

Server export `createAtlasServer({dist,dbPath=':memory:'}) -> {server,db,close}`. Dist paths are `baseline/dist` and `paged/dist`; share one server implementation but use fresh separate DB for comparisons. No deployment, real payments, framework code edits, or remote writes. The demo server is local public sample data and is not a production commerce security design.

### Validation contract

- `GET /api/catalog`: optional `page` positive integer ≤100,000; `limit` positive integer ≤24; `search` ≤200 chars; `category` all or known exact category; `sort` id / price-asc / price-desc. Unknown/duplicate query fields reject 422. Invalid IDs reject 422; valid missing detail ID 404. `GET /api/products/by-ids` accepts 1–100 unique positive IDs. SQL values bound; sort SQL from fixed allowlist.
- `POST /api/orders` accepts nonempty `items` with unique IDs and positive integer quantities, rejects prices/tampering; all-or-nothing stock decrement, sufficient inventory and authoritative price, persisted on restart. Same transaction logic as prior Atlas backend.
