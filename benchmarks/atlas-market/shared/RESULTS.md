# Independent Atlas Market benchmark results

All five independent production applications passed all common browser functional tests: **80/80 pass, 0 fail, 0 skipped** (16 per framework, desktop and mobile). All sequential production builds passed. **30/30 measured navigations** succeeded. Three shared API integration tests passed, including rollback, persistence, strict input and concurrent overselling. An independent five-app HTTP resource audit also passed.

| Framework | Build wall-time (ms) | authored nonblank LOC | authored bytes | built JS bytes | built JS gzip bytes | initially loaded JS body bytes |
|---|---:|---:|---:|---:|---:|---:|
| VeloDom | 609.97 | 129 | 10,970 | 153,552 | 54,539 | 152,058 |
| React | 546.77 | 157 | 10,870 | 227,158 | 70,419 | 227,158 |
| Vue | 535.47 | 231 | 10,947 | 76,658 | 29,104 | 76,658 |
| Svelte | 1,708.30 | 237 | 10,467 | 52,944 | 20,185 | 52,944 |
| Angular | 3,046.21 | 341 | 14,118 | 120,771 | 40,320 | 120,771 |

LOC/bytes use the supplemental resource audit's source definition (including entry HTML shell), excluding tests and the exact shared CSS. Do not confuse LOC with effort or readability: the first four authored byte counts are similar despite different formatting. All initial API body byte counts were exactly 217,371. Initial JS reflects actual cold requests; built JS includes asynchronous assets. Gzip sizes are computed independently per built JS file; shared server itself sends uncompressed HTTP bodies.

## Chromium lab medians (3 runs per cell)

| Framework | Desktop catalog ready (ms) | Desktop FCP/LCP (ms) | Desktop CLS | Throttled mobile catalog ready (ms) | Mobile FCP/LCP (ms) | Mobile CLS | Mobile search (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| VeloDom | 120.5 | 80 / 80 | 0.90 | 3,271.3 | 1,708 / 1,708 | 0.98 | 85.03 |
| React | 78.8 | 52 / 52 | 0.73 | 3,032.5 | 1,664 / 1,664 | 0.82 | 67.74 |
| Vue | 70.2 | 44 / 44 | 0.12 | 2,186.0 | 832 / 832 | 0.43 | 62.54 |
| Svelte | 73.3 | 44 / 44 | 0.11 | 2,095.4 | 728 / 728 | 0.12 | 62.24 |
| Angular | 103.2 | 76 / 76 | 0.12 | 2,477.6 | 1,148 / 1,148 | 0.12 | 54.08 |

Desktop was unthrottled; throttled mobile applied 4× CPU and 150 ms latency, 1.6 Mbit/s down and 0.75 Mbit/s up. Catalog ready means the actual 24 correct product IDs appeared (not shell paint). FCP/LCP matched within the observed finite interval; no full-session field Core Web Vitals claim. CLS is an implementation/loading-layout observation and not intrinsic proof about any framework. The VeloDom and React implementations had notably large initial layout shifts; the other three differed, suggesting loading placeholder/layout stabilization is worth improving. Search timing includes automation overhead.

## Shared backend

The 40-request concurrent checkout test validated only 10 stock units sell and 30 requests return insufficient-stock (HTTP 409). The 100-request shared local catalogue load (concurrency 20) completed all 100 requests, observed **154.64 requests/s**, p50 **86.69 ms**, p95 **161.74 ms**. No production-capacity claim: this is one local server on the shared evaluation environment.

## Interpretation

VeloDom delivered functional parity in this experiment, with the fewest physical nonblank source lines, second-largest built JS bundle, and slowest measured initial catalog-ready time in both scenarios. React had the largest JS bundle, Svelte the smallest. Angular's production build took longest in this observed run. VeloDom's source byte count was close to React/Vue/Svelte, so the line count is not sufficient evidence of code productivity. Build wall-time is one observed sequential run and may include machine scheduling noise. These results test these implementations and exact pinned versions, not all applications or universal framework performance.

The headless browser's Resource Timing transfer-size and quantized memory readings were not reliable; no memory or wire-byte ranking is claimed. Separate real HTTP response-body measurement fills the initial resource-size gap. All raw measurements, failed/skipped fields (none in the final benchmark cases), exact package versions, screenshots, and methodology are supplied in `benchmark-results.json`, `resource-audit.json`, `benchmark-run.log`, `backend-tests.log`, `screenshots/`, and `README.md`. No app source was modified by QA.
