# Independent live-data comparison results

Frozen fixture: five frameworks, each snapshot-control and typed projection-delta arms. Same local authenticated SQLite backend, SSE invalidation protocol, exact authorized 24-row projection, shared controller and UI design. All timings are lab-specific, not framework-wide rankings.

## Functional acceptance

| Variant | Pass | Fail | Skip | Eligibility/status |
|---|---:|---:|---:|---|
| velodom:snapshot | 26 | 0 | 0 | complete |
| velodom:delta | 26 | 0 | 0 | complete |
| react:snapshot | 26 | 0 | 0 | complete |
| react:delta | 26 | 0 | 0 | complete |
| vue:snapshot | 26 | 0 | 0 | complete |
| vue:delta | 26 | 0 | 0 | complete |
| svelte:snapshot | 26 | 0 | 0 | complete |
| svelte:delta | 26 | 0 | 0 | complete |
| angular:snapshot | 26 | 0 | 0 | complete |
| angular:delta | 26 | 0 | 0 | complete |

Totals: {"functional":{"pass":260,"fail":0,"skip":0},"performance":{"pass":30,"fail":0},"stress":{"pass":10,"fail":0,"skip":0}}

All functional tests use actual Chromium. Hidden lifecycle is a **simulated visibility event** because this headless engine did not produce real hidden tab state; native OS-background visibility is an explicitly unverified case. First-run incorrect terminal-denial wait and wrong-scope fallback oracle are retained separately; corrected tests wait terminal HTTP denial and require wrong-scope error/clear. No frozen application/runtime was changed.

## Cold mobile and warm scope-return medians (3 trials when complete)

| Variant | Valid samples | Initial fresh ready ms | FCP ms | LCP ms | CLS | Initial API entity bytes | Static response body bytes | Office ready ms | Home return ready ms | Heap ready/postsequence KiB (CDP post-GC) | Built JS / gzip bytes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| velodom:snapshot | 3/3 | 2337.2 | 468.0 | 468.0 | 0.000 | 2246 | 158040 | 774.4 | 731.9 | 1485.2 / 2433.8 | 156709 / 55399 |
| velodom:delta | 3/3 | 2392.8 | 468.0 | 468.0 | 0.000 | 2246 | 158040 | 849.2 | 581.2 | 1485.3 / 2430.6 | 156709 / 55399 |
| react:snapshot | 3/3 | 2226.6 | 516.0 | 516.0 | 0.000 | 2246 | 237804 | 695.8 | 491.4 | 1707.5 / 2902.1 | 235567 / 73452 |
| react:delta | 3/3 | 2220.3 | 456.0 | 456.0 | 0.000 | 2246 | 237804 | 714.1 | 548.2 | 1699.7 / 2903.2 | 235567 / 73452 |
| vue:snapshot | 3/3 | 1349.0 | 500.0 | 500.0 | 0.000 | 2246 | 84181 | 655.1 | 493.4 | 1358.6 / 2306.0 | 81944 / 30806 |
| vue:delta | 3/3 | 1396.8 | 484.0 | 484.0 | 0.000 | 2246 | 84181 | 750.9 | 485.4 | 1356.0 / 2304.9 | 81944 / 30806 |
| svelte:snapshot | 3/3 | 1226.6 | 456.0 | 456.0 | 0.000 | 2246 | 59177 | 616.3 | 502.4 | 1278.1 / 2298.2 | 56940 / 21383 |
| svelte:delta | 3/3 | 1232.8 | 460.0 | 460.0 | 0.000 | 2246 | 59177 | 636.8 | 519.5 | 1275.1 / 2298.1 | 56940 / 21383 |
| angular:snapshot | 3/3 | 1653.7 | 512.0 | 512.0 | 0.000 | 2246 | 127886 | 710.7 | 560.5 | 1569.1 / 2592.4 | 125666 / 42334 |
| angular:delta | 3/3 | 1679.5 | 432.0 | 432.0 | 0.000 | 2246 | 127886 | 768.4 | 529.2 | 1570.5 / 2594.3 | 125666 / 42334 |

Static server is no-store: warm scope means an already loaded document/controller, not HTTP asset cache. Mobile CPU 4×, latency 150 ms, down 200kB/s, up 93.75kB/s, actual Chromium. Ready includes authoritative rendered projection AND live subscription freshness; FCP/LCP are finite interval observations. CDP heap after GC is per-browser measurement, approximate and descriptive, not absolute framework heap or leak proof. Missing fields are explicitly unavailable.

## Live mutation comparisons

| Variant | Batch | Commit→observed ms | HTTP snapshot/delta body bytes | SSE event frame bytes | Request count | MutationObserver records |
|---|---:|---:|---:|---:|---:|---:|
| velodom:snapshot | 1 | 334.5 | 2247 | 69 | 1 | 4 |
| velodom:snapshot | 24 | 334.6 | 2271 | 1690 | 1 | 27 |
| velodom:snapshot | 1200 | 1968.4 | 2295 | 1704 | 1 | 27 |
| velodom:delta | 1 | 314.0 | 195 | 69 | 1 | 4 |
| velodom:delta | 24 | 430.9 | 2309 | 1690 | 1 | 27 |
| velodom:delta | 1200 | 1704.8 | 2334 | 1704 | 1 | 27 |
| react:snapshot | 1 | 349.8 | 2247 | 69 | 1 | 10 |
| react:snapshot | 24 | 338.3 | 2271 | 1690 | 1 | 79 |
| react:snapshot | 1200 | 1918.1 | 2295 | 1704 | 1 | 79 |
| react:delta | 1 | 284.1 | 195 | 69 | 1 | 10 |
| react:delta | 24 | 413.2 | 2309 | 1690 | 1 | 79 |
| react:delta | 1200 | 1690.6 | 2334 | 1704 | 1 | 79 |
| vue:snapshot | 1 | 288.5 | 2247 | 69 | 1 | 54 |
| vue:snapshot | 24 | 355.2 | 2271 | 1690 | 1 | 77 |
| vue:snapshot | 1200 | 1742.2 | 2295 | 1704 | 1 | 77 |
| vue:delta | 1 | 312.5 | 195 | 69 | 1 | 54 |
| vue:delta | 24 | 423.6 | 2309 | 1690 | 1 | 77 |
| vue:delta | 1200 | 1778.8 | 2334 | 1704 | 1 | 77 |
| svelte:snapshot | 1 | 303.9 | 2247 | 69 | 1 | 4 |
| svelte:snapshot | 24 | 337.8 | 2271 | 1690 | 1 | 27 |
| svelte:snapshot | 1200 | 1641.5 | 2295 | 1704 | 1 | 27 |
| svelte:delta | 1 | 286.5 | 195 | 69 | 1 | 4 |
| svelte:delta | 24 | 313.8 | 2309 | 1690 | 1 | 27 |
| svelte:delta | 1200 | 1492.6 | 2334 | 1704 | 1 | 27 |
| angular:snapshot | 1 | 280.5 | 2247 | 69 | 1 | 4 |
| angular:snapshot | 24 | 340.8 | 2271 | 1690 | 1 | 27 |
| angular:snapshot | 1200 | 1679.0 | 2295 | 1704 | 1 | 27 |
| angular:delta | 1 | 309.7 | 195 | 69 | 1 | 4 |
| angular:delta | 24 | 330.6 | 2309 | 1690 | 1 | 27 |
| angular:delta | 1200 | 1847.7 | 2334 | 1704 | 1 | 27 |

SSE frame bytes are server emitted invalidate/reset frames with framing, excluding heartbeat/comments and HTTP headers. Entity bytes are actual uncompressed Content-Length. Commit-to-observed includes synchronous DB work, throttled network and automation polling; raw records separate batchCommitMs/postCommitToObservedMs. 1200 commits may affect only visible 24 records; a delta for the entire visible projection can approach/exceed snapshot size. No p95 estimate from three trials. Changed and unchanged same-ID rows must retain DOM identity in every timed batch; failures stay visible.

## Raw observations

- velodom:snapshot: 2772.4ms; 1:319.6ms/2247B, 24:443.5ms/2271B, 1200:1968.4ms/2295B / 2337.2ms; 1:354.8ms/2247B, 24:282.9ms/2271B, 1200:1902.2ms/2295B / 2319.6ms; 1:334.5ms/2247B, 24:334.6ms/2271B, 1200:1978.5ms/2295B
- velodom:delta: 2392.8ms; 1:518.6ms/195B, 24:466.3ms/2309B, 1200:1762.1ms/2334B / 2471.0ms; 1:314.0ms/195B, 24:430.9ms/2309B, 1200:1704.8ms/2334B / 2271.9ms; 1:272.7ms/195B, 24:396.5ms/2309B, 1200:1513.8ms/2334B
- react:snapshot: 2226.6ms; 1:438.7ms/2247B, 24:338.3ms/2271B, 1200:1583.6ms/2295B / 2264.1ms; 1:333.6ms/2247B, 24:316.0ms/2271B, 1200:2245.8ms/2295B / 2218.3ms; 1:349.8ms/2247B, 24:419.1ms/2271B, 1200:1918.1ms/2295B
- react:delta: 2251.4ms; 1:261.6ms/195B, 24:413.2ms/2309B, 1200:1690.6ms/2334B / 2220.3ms; 1:284.1ms/195B, 24:340.1ms/2309B, 1200:1913.1ms/2334B / 2112.8ms; 1:407.1ms/195B, 24:432.2ms/2309B, 1200:1399.6ms/2334B
- vue:snapshot: 1540.7ms; 1:297.1ms/2247B, 24:355.2ms/2271B, 1200:1990.1ms/2295B / 1349.0ms; 1:241.7ms/2247B, 24:287.9ms/2271B, 1200:1300.1ms/2295B / 1302.9ms; 1:288.5ms/2247B, 24:384.4ms/2271B, 1200:1742.2ms/2295B
- vue:delta: 1490.7ms; 1:312.5ms/195B, 24:467.8ms/2309B, 1200:1778.8ms/2334B / 1246.8ms; 1:233.3ms/195B, 24:253.3ms/2309B, 1200:1057.5ms/2334B / 1396.8ms; 1:387.1ms/195B, 24:423.6ms/2309B, 1200:2394.1ms/2334B
- svelte:snapshot: 1246.9ms; 1:350.3ms/2247B, 24:430.7ms/2271B, 1200:1752.4ms/2295B / 1226.6ms; 1:303.9ms/2247B, 24:337.8ms/2271B, 1200:1641.5ms/2295B / 1101.2ms; 1:246.1ms/2247B, 24:336.9ms/2271B, 1200:1517.8ms/2295B
- svelte:delta: 1174.7ms; 1:281.5ms/195B, 24:313.8ms/2309B, 1200:1550.0ms/2334B / 1330.6ms; 1:286.5ms/195B, 24:322.4ms/2309B, 1200:1492.6ms/2334B / 1232.8ms; 1:329.8ms/195B, 24:311.2ms/2309B, 1200:1313.2ms/2334B
- angular:snapshot: 1647.8ms; 1:328.8ms/2247B, 24:335.4ms/2271B, 1200:1459.1ms/2295B / 1653.7ms; 1:280.5ms/2247B, 24:386.8ms/2271B, 1200:1679.0ms/2295B / 1673.2ms; 1:255.3ms/2247B, 24:340.8ms/2271B, 1200:1970.8ms/2295B
- angular:delta: 1729.8ms; 1:309.7ms/195B, 24:330.6ms/2309B, 1200:2408.0ms/2334B / 1647.2ms; 1:223.9ms/195B, 24:360.7ms/2309B, 1200:1803.4ms/2334B / 1679.5ms; 1:356.5ms/195B, 24:295.9ms/2309B, 1200:1847.7ms/2334B

## Extended churn

- velodom:snapshot: [{"name":"RES01 fifty actual route leave/return cycles, zero inactive streams","status":"pass"},{"name":"RES02 fifty scope switches, single authorized active stream","status":"pass"},{"name":"RES03 twenty disconnect/reconnect cycles restore latest snapshot","status":"pass"},{"name":"RES04 sixty second idle and simulated hidden 100 commits no traffic","status":"pass"},{"name":"RES05 no uncaught runtime error","status":"pass"}]; heap {"before":{"usedSize":1511668,"totalSize":2097152,"embedderHeapUsedSize":1084712,"backingStorageSize":159610},"after":{"usedSize":3024360,"totalSize":3461120,"embedderHeapUsedSize":1377040,"backingStorageSize":160906}}; final {"activeConnections":0,"totalConnections":126,"totalEvents":126,"totalEventBytes":8776,"connections":[]}
- velodom:delta: [{"name":"RES01 fifty actual route leave/return cycles, zero inactive streams","status":"pass"},{"name":"RES02 fifty scope switches, single authorized active stream","status":"pass"},{"name":"RES03 twenty disconnect/reconnect cycles restore latest snapshot","status":"pass"},{"name":"RES04 sixty second idle and simulated hidden 100 commits no traffic","status":"pass"},{"name":"RES05 no uncaught runtime error","status":"pass"}]; heap {"before":{"usedSize":1511612,"totalSize":2097152,"embedderHeapUsedSize":1086544,"backingStorageSize":159592},"after":{"usedSize":3027676,"totalSize":3461120,"embedderHeapUsedSize":1410768,"backingStorageSize":160885}}; final {"activeConnections":0,"totalConnections":126,"totalEvents":126,"totalEventBytes":8776,"connections":[]}

Full churn limited to the declared VeloDom arms; peers have ten active/inactive cycles per viewport, not full 50/50/20 stress. Native hidden-tab OS behavior, production-scale transport, cross-tab auth-epoch notifications and distributed event routing remain outside this fixture. Independent backend tests and browser races supplement common helper/security tests. No claim of automatic framework security, zero RAM, or arbitrary patching.

Detailed evidence: results.json, functional.log, performance.log, backend-independent-results.json, browser-races-results.json, initial oracle failures retained, exact dist hash manifests and screenshots. See preregistration and strategy.

## Decision and limits

**Adaptive payload selection:** independent actual backend envelope audit: one changed row typed delta 195B / full scoped snapshot 2247B / authorized reset envelope 2262B; 24 rows 2309/2271/2286; 1200 commits affecting current 24-row projection 2334/2295/2310. Exact reconstructed projection matched authoritative snapshot. Choose typed delta only when its actual serialized authorized envelope is smaller than reset, and preserve all validation; this selection is a recommendation, not an implemented/timed candidate. Including emitted SSE frames, sparse 1-row update totals 264 vs 2316 bytes (~88.6% saved); dense 24 totals 3999 vs 3961; 1200 totals 4038 vs 3999. No universal delta benefit. Initial snapshot same 2246 API bytes across both arms and frameworks.

VeloDom met functional parity and stable DOM (including changed-row object/key), one active authorized stream, no nonvisible/foreign updates, exact membership and final revision, correct clear-on-hide/disconnect and authorized snapshot recovery. It was not fastest in this fixture's cold ready median; Svelte and Vue smaller/faster in this controlled app. VeloDom bundle and measured initial CDP JS heap fall between peers. Differences reflect app integration, compiler/bundler and shared protocol, not intrinsic framework performance. No no-live/static polling performance control was run; don't infer a numerical improvement versus an app without live sync. Initial CLS median zero across all 10 variants demonstrates the shared shell strategy for these runs, not a field-CWV guarantee.

**RAM caution:** Extended concurrent non-timed churn passed all 10 cases across VeloDom's two arms, 50 real route leaves/returns, 50 scope switches, 20 reconnects with deliberate owner reset every four (helper's rapid EOF cap is separately tested), 60s idle, 100 hidden-simulated committed mutations with zero client requests, final active connection count zero. Post-GC CDP usedSize increased snapshot 1,511,668→3,024,360 B and delta 1,511,612→3,027,676 B. This is an observed increase, **not proof of leak-free behavior or exact production/device RAM**. Instrumentation (__qa.revisionEvents), browser/runtime/JIT and retained state may contribute, but no causal attribution is justified without isolated measurement. Recommend longer repeated baseline/plateau soak after warmup with instrumentation disabled or bounded, separate app/browser-process metrics including native/DOM memory, repeated GC/idle checkpoints and representative low-memory real devices. Require non-growing retained resources/heap plateaus and no dropped updates before stronger memory claims.

**Unverified or bounded claims:** actual OS hidden-tab visibility was unavailable in this headless Chromium (explicit simulated visibility events tested); real production auth/CSRF/deployment or distributed event routing are beyond synthetic fixture; no explicit same-document tenant/auth epoch UI switch (tested active revoke+fresh Bob context, and helper race guards), no broader arbitrary sort/filter/query program beyond allowlisted projections, no generic JSON patch, no full 50/50/20 stress for peers, no accessibility certification/focused-row-removal fallback certification, no actual network wire-header compression measurement, no statistically meaningful p95 on n=3. Original transport interruption preserved 9 finalized samples and resumed 21 only; both logs and checkpoint retained, environmental noise acknowledged. Frozen package/helper/server unchanged throughout measurements.
