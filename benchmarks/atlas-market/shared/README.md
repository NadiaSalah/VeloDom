# Atlas Market common backend and independent benchmark

This is the common control environment for five separately authored SPA implementations. It is an AI-operated local comparison, not a human usability study, production load test, or a framework-wide ranking.

## Reproduce

Node 24 supplies HTTP and built-in SQLite. Each app directory must contain its own pinned installation and production build script. Install browser dependencies: `npm ci --no-audit` here. For only local API and optional static content, no third-party dependencies are necessary.

- `npm test`: API integration, durability, rollback and concurrent oversell tests.
- `PORT=4500 DIST_DIR=../vue/dist node server.mjs`: common same-origin backend plus production static server (default in-memory database). Set `DB_PATH=/path/to/db.sqlite` only when persistent data is wanted. Server defaults to loopback.
- `BENCH_SAMPLES=3 node benchmark.mjs`: sequential app builds, desktop/mobile functional checks, then rotated/interleaved cold browser runs. Select app names as arguments for a subset. Set `BENCH_SKIP_BUILD=1` only when already-built outputs should be used; such a run is explicitly marked.
- `node resource-audit.mjs`: independent real HTTP body byte counts and source-size audit, including each implementation's authored HTML entry shell; exact resolved npm package versions.

Browsers: Playwright and local Chromium from @sparticuz/chromium, no external endpoints or resources. The runner creates a separate SQLite database in memory and a new browser context for each workflow or measured navigation. Host and port are allocated on localhost. Disable cache. Device dimensions 1440×900 and 390×844. Throttled mobile: CDP 4× CPU slowdown, 150 ms network latency, 200,000 bytes/s download (~1.6 Mbps), 93,750 bytes/s upload (~0.75 Mbps). Desktop no artificial CPU/network throttle.

## What is asserted or measured

- **8 functional cases per viewport** (80 total when all five pass): exact 24 product IDs and 1200 count, viewport overflow, name search/category/price sorts, pagination, detail add, cart quantity/subtotal/localStorage/reload/remove, real checkout server amount/inventory/order history, dashboard and navigation, no observed runtime errors.
- **Backend**: seed reproducibility, strict request-shape checks, operationally atomic checkout/inventory rollback, server-owned price, durable SQLite restart, oversell under 40 concurrent checkout requests. Separately 100 GET requests in five waves of 20 against localhost: latency/throughput measured on shared infrastructure (not isolated production capacity).
- **Timing**: three cold navigations per scenario per app. App order rotates by repetition and desktop/throttled order alternates. FCP and LCP from browser performance entries; CLS sums observed initial layout shifts without recent input until 750 ms after initial catalog ready. Actual catalog-ready time from browser navigation timestamp until Playwright sees precisely the first 24 data IDs (not merely shell or SEO content). Search timing includes automation and polling overhead; three rapid searches per navigation, not direct CPU-only event-handler duration. The measurement is finite-window, not full field Core Web Vitals.
- **Size**: production JS total as built, plus computed per-file gzip and Brotli sums (not actual compressed transfers; static server serves uncompressed content); CSS size, total build bytes excluding source maps. The supplemental resource audit records uncompressed initial body bytes directly from HTTP Content-Length and actual initial requests.
- **Source**: physical/nonblank lines and bytes, including JS/TS, UI templates and nonshared CSS, excluding tests/dependencies/dist and exact common stylesheet. Source lines depend strongly on formatting; source bytes also depend on naming/format choices. The supplemental audit includes HTML entry shell consistently; use its source figures for comparison.
- The headless browser's Resource Timing data reported zero JS/API network bytes for nonempty real responses, and performance.memory repeatedly reported a quantized 10 MB. These raw fields are retained for transparency but **not suitable for comparison**. Use resource-audit.json body counts and measured build asset sizes instead. No reliable per-app heap comparison was established.

All builds ran sequentially in one harness but the shared machine may have had other work during build/functional phases. Performance phase followed all builds and the coordinator's framework regression suite. Three cold samples per scenario are small-sample lab observations; shared machine and automation noise remain. Framework-specific production compilation and chunking choices are preserved, and app-specific UI/layout implementation can affect performance or CLS independent of framework internals.

No real payment, external service, customer information, or production deployment.
