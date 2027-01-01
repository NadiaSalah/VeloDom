# Independent comparative measurements

Experimental build cohorts are separate. Figures are medians of successful samples only; inspect raw trials for all failures and variability. A median is not evidence for a variant with incomplete planned repetitions.

Functional totals: {"pass":176,"fail":0,"skip":0}. Timing completed samples: {"pass":66,"fail":0}.

## Per-cohort medians

### unchanged-atlas

Identical Atlas source; independently installed baseline/candidate package and explicitly enabled experiment setting only.

| Variant | Functional pass/fail/skip | Desktop samples | Desktop catalog ready ms | Desktop FCP/LCP ms | Desktop CLS | Mobile samples | Mobile catalog ready ms | Mobile API network start ms | Mobile FCP/LCP ms | Mobile CLS | Mobile scripts | Initial JS body bytes | Mobile warm detail/catalog loop 2 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| velodom-base | 16/0/0 | 3/3 | 120.8 | 112.0 / 112.0 | 0.731 | 3/3 | 3668.6 | 2192.7 | 2276.0 / 2276.0 | 0.817 | 14.0 | 152183.0 | 1600.2 / 1775.7 |
| velodom-preload | 16/0/0 | 3/3 | 186.5 | 168.0 / 168.0 | 0.731 | 3/3 | 3150.1 | 1612.9 | 1808.0 / 1808.0 | 0.817 | 14.0 | 152183.0 | 1490.2 / 1808.1 |
| velodom-single | 16/0/0 | 3/3 | 193.7 | 180.0 / 180.0 | 0.731 | 3/3 | 3517.9 | 1740.7 | 2324.0 / 2324.0 | 0.817 | 1.0 | 153265.0 | 1650.8 / 1599.5 |
| velodom-group | skip: Atlas contains no multi-style route, grouping tested only in multipage fixture | — | — | — | — | — | — | — | — | — | — | — | — |
| velodom-data | skip: Atlas has no page data loader; data-hook candidate paired fixture is separate | — | — | — | — | — | — | — | — | — | — | — | — |
| velodom-combined | skip: Only shell + preload combination was produced, in equal-shell cohort | — | — | — | — | — | — | — | — | — | — | — | — |

#### Raw mobile ready observations and network behavior

- velodom-base: 3668.6, 3247.7, 4341.9 ms; requests per trial [{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0}]
- velodom-preload: 3150.1, 3020.4, 3716.8 ms; requests per trial [{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0}]
- velodom-single: 3672.2, 2921.7, 3517.9 ms; requests per trial [{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0}]

### equal-shell

All five frameworks use matching stable shell/layout and backend; do not combine with unchanged Atlas cohort.

| Variant | Functional pass/fail/skip | Desktop samples | Desktop catalog ready ms | Desktop FCP/LCP ms | Desktop CLS | Mobile samples | Mobile catalog ready ms | Mobile API network start ms | Mobile FCP/LCP ms | Mobile CLS | Mobile scripts | Initial JS body bytes | Mobile warm detail/catalog loop 2 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| velodom | 16/0/0 | 3/3 | 210.8 | 100.0 / 116.0 | 0.001 | 3/3 | 3621.9 | 2012.9 | 708.0 / 708.0 | 0.002 | 15.0 | 153224.0 | 1819.2 / 1680.4 |
| react | 16/0/0 | 3/3 | 176.7 | 104.0 / 140.0 | 0.001 | 3/3 | 3464.8 | 2066.9 | 528.0 / 528.0 | 0.002 | 2.0 | 228191.0 | 233.4 / 271.0 |
| vue | 16/0/0 | 3/3 | 131.5 | 108.0 / 108.0 | 0.000 | 3/3 | 2377.6 | 909.9 | 500.0 / 500.0 | 0.000 | 2.0 | 77656.0 | 274.0 / 326.3 |
| svelte | 16/0/0 | 3/3 | 158.0 | 120.0 / 120.0 | 0.000 | 3/3 | 2532.9 | 830.7 | 528.0 / 528.0 | 0.000 | 2.0 | 54667.0 | 142.5 / 205.4 |
| angular | 16/0/0 | 3/3 | 151.0 | 84.0 / 148.0 | 0.000 | 3/3 | 2624.7 | 1292.3 | 492.0 / 492.0 | 0.000 | 2.0 | 126214.0 | 110.7 / 195.5 |
| velodom-combined | 16/0/0 | 3/3 | 188.3 | 124.0 / 164.0 | 0.001 | 3/3 | 3025.9 | 1513.6 | 540.0 / 540.0 | 0.002 | 15.0 | 153224.0 | 1503.8 / 1837.3 |

#### Raw mobile ready observations and network behavior

- velodom: 3621.9, 3944.2, 3462.7 ms; requests per trial [{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0}]
- react: 3464.8, 3679.7, 3076.0 ms; requests per trial [{"coldApi":1,"warmApi":0,"warmApiBodyBytes":0,"warmScripts":0},{"coldApi":1,"warmApi":0,"warmApiBodyBytes":0,"warmScripts":0},{"coldApi":1,"warmApi":0,"warmApiBodyBytes":0,"warmScripts":0}]
- vue: 2725.6, 2297.0, 2377.6 ms; requests per trial [{"coldApi":1,"warmApi":0,"warmApiBodyBytes":0,"warmScripts":0},{"coldApi":1,"warmApi":0,"warmApiBodyBytes":0,"warmScripts":0},{"coldApi":1,"warmApi":0,"warmApiBodyBytes":0,"warmScripts":0}]
- svelte: 2532.9, 2685.2, 2277.4 ms; requests per trial [{"coldApi":1,"warmApi":0,"warmApiBodyBytes":0,"warmScripts":0},{"coldApi":1,"warmApi":0,"warmApiBodyBytes":0,"warmScripts":0},{"coldApi":1,"warmApi":0,"warmApiBodyBytes":0,"warmScripts":0}]
- angular: 2624.7, 2558.8, 2867.3 ms; requests per trial [{"coldApi":1,"warmApi":0,"warmApiBodyBytes":0,"warmScripts":0},{"coldApi":1,"warmApi":0,"warmApiBodyBytes":0,"warmScripts":0},{"coldApi":1,"warmApi":0,"warmApiBodyBytes":0,"warmScripts":0}]
- velodom-combined: 3032.9, 2813.7, 3025.9 ms; requests per trial [{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":869484,"warmScripts":0}]

### data-hook-pair

Identical migrated Atlas public page-data loader, comparing serial/default baseline to explicit parallel-public option; app differs from unchanged cohort

| Variant | Functional pass/fail/skip | Desktop samples | Desktop catalog ready ms | Desktop FCP/LCP ms | Desktop CLS | Mobile samples | Mobile catalog ready ms | Mobile API network start ms | Mobile FCP/LCP ms | Mobile CLS | Mobile scripts | Initial JS body bytes | Mobile warm detail/catalog loop 2 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| data-serial | 16/0/0 | 3/3 | 264.8 | 336.0 / 336.0 | 0.000 | 3/3 | 3432.2 | 1759.7 | 3576.0 / 3576.0 | 0.000 | 16.0 | 153215.0 | 359.2 / 369.0 |
| data-parallel | 16/0/0 | 3/3 | 174.7 | 248.0 / 248.0 | 0.000 | 3/3 | 3681.8 | 1760.9 | 3848.0 / 3848.0 | 0.000 | 16.0 | 153245.0 | 183.5 / 269.9 |

#### Raw mobile ready observations and network behavior

- data-serial: 4395.0, 3432.2, 3407.1 ms; requests per trial [{"coldApi":1,"warmApi":4,"warmApiBodyBytes":0,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":0,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":0,"warmScripts":0}]
- data-parallel: 3436.2, 3681.8, 3710.1 ms; requests per trial [{"coldApi":1,"warmApi":4,"warmApiBodyBytes":0,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":0,"warmScripts":0},{"coldApi":1,"warmApi":4,"warmApiBodyBytes":0,"warmScripts":0}]

## Boundaries

- Browser MutationObserver ready is actual keyed catalogue DOM completion, not necessarily painted; FCP/LCP are finite-window browser paint entries. CLS covers the observed initial window only. No field-CWV or universal framework ranking.
- API network start/end are CDP monotonic timestamps relative to first main-document network request; fetch/body/ready use browser performance.now() relative to document start. Only subtract values sharing the same clock. Body length is actual HTTP Content-Length for uncompressed local server responses.
- Warm route actions are same-document clicks and include automation/action polling, not warm HTTP caches. Exact requests are recorded per transition. An app that refetches full catalog on hash transitions can dominate route latency.
- Candidate A is explicit mapped static preload; guarded mapped own static bytes may be fetched pre-guard. Candidate B narrow style aggregate evidence is separate multipage fixture. C paired public loader compares migrated app only; combined framework package budget failure (coordinator verification) prevents merge/default recommendation regardless of runtime speed. Shell+preload variant is only these two changes, not all candidate options.
- Same browser, localhost server and fresh DB/context each trial; unchanged stable shell cohort separately compared. App implementation differences, shared environment and small sample size remain limitations. No CPU-heavy builds/tests intentionally ran during measurement.
- See SAFETY-RESULTS.md and PROTOCOL.md for exact independent assertions and failed counterexamples. The repository results-index.json and raw/*.json retain all requests, shifts, telemetry, trial outcomes and artifact manifests (the complete results.json is also in the delivered archive).

## Independent decision summary

- **A, route preload**: controlled mobile unchanged Atlas catalog median 3668.6 → 3150.1 ms (~14.1% better), API start 2192.709 → 1612.871 ms (~26.4% earlier) with same script count and assets. Desktop median went 120.8 → 186.5 ms (no desktop benefit in this small run, large spread). The equal-shell controlled comparison also showed 3621.9 → 3025.9 ms (~16.5% faster mobile) while CLS stayed ~0.002. Favor scoped opt-in only, route-specific static documents and public route assets; explicitly avoid guarded/private route preloads; no global auto-enable or desktop speed claim.
- **B, route grouping**: broad grouping counterexamples fail strict multi-page laziness/ordering; the narrow inline-style aggregate passed 7/7 and saved one initial request (10 → 9) for the fixture; no measured latency benefit from this evidence, no effect expected in Atlas without multiple style resources. Keep experimental/narrow pending separate budget/evaluation.
- **C, parallel public data**: desktop ready median 264.8 → 174.7 ms, API start 203.891 → 101.637 ms; however mobile catalog median 3432.2 → 3681.8 ms (~7.3% slower), mobile API start effectively unchanged (1759.662 vs 1760.941 ms). All 12 samples passed but no robust mobile benefit in this paired case. The coordinator's combined package size budgets failed independently; do not merge as default or represent this as an approved optimization. Preserve isolated evidence and investigate only with more representative public-data workloads.
- **D, article/catalog shell strategy**: equal-shell cohort shows initial observed CLS 0–0.002 across all peers. This is an app-level presentation improvement, not a runtime-only claim. Compare shell variants only against other shell variants; user can see honest prepared content even if JS fails, not actual products before data. Avoid misleading stored-cart preview count.
- **Global single bundle control**: mobile 3517.9 ms vs 3668.6 ms baseline (~4.1% better), only one initial script but eager unrelated route bytes in real multi-page fixture. Desktop median was slower. Do not adopt globally.
- **New priority, hash navigation**: in all six samples each, stable-shell VeloDom and shell+preload VeloDom fetched the entire 217,371-byte API response four extra times per two detail/catalog cycles (869,484 body bytes), while React, Vue, Svelte and Angular each fetched zero. This is a concrete app/router integration finding linked to native hash navigation, not intrinsic DOM rendering cost. Diagnose native anchor hash/popstate and back/forward lifecycle consistency in dedicated regression work; no patch was applied during frozen measurements. Correcting duplicate route data loads may offer greater practical warm-navigation savings than bundle tweaks.

The three explicit unchanged-Atlas manifest skips are not counted as functional or timing passes: group has no applicable style resources, data is tested only in paired page-data cohort, and combination is produced only in equal-shell cohort.
