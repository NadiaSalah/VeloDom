# Adaptive scoped-live independent comparison

Identical authenticated server, shared live controller, UI shell, authorized projection and deterministic mutation traces. Compare three app policy arms; not framework-wide speed or RAM claims.

## Recovery functional acceptance

| Variant | Pass | Fail | Skip |
|---|---:|---:|---:|
| velodom:snapshot | 14 | 0 | 0 |
| velodom:delta | 14 | 0 | 0 |
| velodom:adaptive | 14 | 0 | 0 |
| react:snapshot | 14 | 0 | 0 |
| react:delta | 14 | 0 | 0 |
| react:adaptive | 14 | 0 | 0 |
| vue:snapshot | 14 | 0 | 0 |
| vue:delta | 14 | 0 | 0 |
| vue:adaptive | 14 | 0 | 0 |
| svelte:snapshot | 14 | 0 | 0 |
| svelte:delta | 14 | 0 | 0 |
| svelte:adaptive | 14 | 0 | 0 |
| angular:snapshot | 14 | 0 | 0 |
| angular:delta | 14 | 0 | 0 |
| angular:adaptive | 14 | 0 | 0 |

Recovered raw totals: {"functional":{"pass":210,"fail":0,"skip":0},"primary":{"pass":30,"fail":0},"dynamic":{"pass":15,"fail":0}}

Before workspace loss, independently observed 420/420 (15 arms × desktop/mobile ×14) and 7/7 browser races on the same frozen helper/server/policy. Those raw files vanished during cloud environment replacement; they are not counted again as retained evidence. Mobile functional cases were rerun to requalify recovered source; all primary profiles assert actual keyed content during timing.

## Primary profiles

### fast

| Variant | Passed/planned | Ready ms | FCP/LCP ms | CLS | API initial B | Warm home ms | JS heap initial/after MiB |
|---|---:|---:|---:|---:|---:|---:|---:|
| velodom:snapshot | 1/3 | 258.6 | 140.0/172.0 | 0.000 | 2246 | 208.3 | 1.45/2.37 |
| velodom:delta | 1/3 | 531.3 | 124.0/124.0 | 0.000 | 2246 | 134.0 | 1.45/2.38 |
| velodom:adaptive | 1/3 | 348.5 | 148.0/148.0 | 0.000 | 2246 | 87.9 | 1.47/2.43 |
| react:snapshot | 1/3 | 283.9 | 184.0/204.0 | 0.000 | 2246 | 131.9 | 1.64/2.85 |
| react:delta | 1/3 | 237.7 | 72.0/72.0 | 0.000 | 2246 | 116.6 | 1.64/2.86 |
| react:adaptive | 1/3 | 165.5 | 68.0/68.0 | 0.000 | 2246 | 90.2 | 1.66/2.88 |
| vue:snapshot | 1/3 | 184.9 | 84.0/112.0 | 0.000 | 2246 | 147.1 | 1.32/2.27 |
| vue:delta | 1/3 | 172.9 | 136.0/136.0 | 0.000 | 2246 | 129.7 | 1.32/2.26 |
| vue:adaptive | 1/3 | 140.9 | 72.0/88.0 | 0.000 | 2246 | 153.9 | 1.33/2.32 |
| svelte:snapshot | 1/3 | 148.8 | 60.0/76.0 | 0.000 | 2246 | 135.5 | 1.24/2.25 |
| svelte:delta | 1/3 | 151.6 | 100.0/100.0 | 0.000 | 2246 | 78.6 | 1.24/2.28 |
| svelte:adaptive | 1/3 | 113.9 | 60.0/76.0 | 0.000 | 2246 | 80.3 | 1.26/2.31 |
| angular:snapshot | 1/3 | 184.8 | 68.0/104.0 | 0.000 | 2246 | 168.0 | 1.53/2.53 |
| angular:delta | 1/3 | 230.6 | 108.0/132.0 | 0.000 | 2246 | 90.2 | 1.53/2.57 |
| angular:adaptive | 1/3 | 161.7 | 88.0/88.0 | 0.000 | 2246 | 146.0 | 1.55/2.57 |

### fast mutation medians

| Variant | Trace | Commit→observed ms | Last commit→observed ms | Entity B | SSE frame B | Combined B | Read count | CDP completed API encoded B | Policy tiers/windows |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| velodom:snapshot | sparse | 66.3 | 61.9 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| velodom:snapshot | dense | 85.1 | 82.5 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| velodom:snapshot | burst | 538.2 | 97.0 | 2271 | 840 | 3111 | 1 | 2558 | fixed/none |
| velodom:delta | sparse | 214.7 | 213.6 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| velodom:delta | dense | 160.7 | 157.2 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| velodom:delta | burst | 751.6 | 309.2 | 1616 | 840 | 2456 | 5 | 3046 | fixed/none |
| velodom:adaptive | sparse | 156.9 | 155.9 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| velodom:adaptive | dense | 57.8 | 53.7 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| velodom:adaptive | burst | 481.7 | 41.1 | 2363 | 840 | 3203 | 12 | 5795 | balanced:16ms, fast:0ms |
| react:snapshot | sparse | 87.1 | 85.4 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| react:snapshot | dense | 83.3 | 80.5 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| react:snapshot | burst | 506.5 | 64.9 | 9082 | 840 | 9922 | 4 | 10230 | fixed/none |
| react:delta | sparse | 79.3 | 78.3 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| react:delta | dense | 74.6 | 73.1 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| react:delta | burst | 599.7 | 156.3 | 1595 | 840 | 2435 | 4 | 2739 | fixed/none |
| react:adaptive | sparse | 41.4 | 40.4 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| react:adaptive | dense | 65.3 | 62.5 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| react:adaptive | burst | 790.4 | 343.7 | 1916 | 840 | 2756 | 7 | 3918 | fast:0ms, fast:8ms |
| vue:snapshot | sparse | 78.4 | 77.0 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| vue:snapshot | dense | 92.3 | 90.3 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| vue:snapshot | burst | 700.8 | 257.0 | 11353 | 840 | 12193 | 5 | 12788 | fixed/none |
| vue:delta | sparse | 91.0 | 89.2 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| vue:delta | dense | 77.3 | 74.8 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| vue:delta | burst | 654.9 | 213.1 | 842 | 840 | 1682 | 2 | 1414 | fixed/none |
| vue:adaptive | sparse | 59.1 | 58.1 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| vue:adaptive | dense | 77.2 | 75.7 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| vue:adaptive | burst | 495.8 | 53.7 | 2043 | 840 | 2883 | 9 | 4617 | fast:0ms |
| svelte:snapshot | sparse | 102.1 | 100.0 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| svelte:snapshot | dense | 75.9 | 74.3 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| svelte:snapshot | burst | 696.1 | 254.7 | 9083 | 840 | 9923 | 4 | 10231 | fixed/none |
| svelte:delta | sparse | 81.3 | 80.3 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| svelte:delta | dense | 91.4 | 88.6 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| svelte:delta | burst | 519.4 | 78.4 | 1527 | 840 | 2367 | 5 | 2957 | fixed/none |
| svelte:adaptive | sparse | 56.6 | 50.6 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| svelte:adaptive | dense | 58.2 | 53.2 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| svelte:adaptive | burst | 780.6 | 339.9 | 1627 | 840 | 2467 | 6 | 3343 | fast:0ms |
| angular:snapshot | sparse | 97.6 | 95.3 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| angular:snapshot | dense | 87.8 | 85.3 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| angular:snapshot | burst | 583.6 | 142.9 | 4541 | 840 | 5381 | 2 | 5115 | fixed/none |
| angular:delta | sparse | 121.6 | 119.9 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| angular:delta | dense | 112.4 | 107.3 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| angular:delta | burst | 495.0 | 52.5 | 1521 | 840 | 2361 | 5 | 2951 | fixed/none |
| angular:adaptive | sparse | 100.5 | 98.1 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| angular:adaptive | dense | 72.8 | 68.5 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| angular:adaptive | burst | 601.9 | 160.3 | 1038 | 840 | 1878 | 3 | 1896 | fast:0ms |

### fast adaptive vs strongest fixed per phase

| Framework | Trace | Adaptive vs lowest fixed latency | Adaptive vs lowest fixed combined body bytes |
|---|---|---|---|
| velodom | sparse | 156.9 vs 66.3 ms (136.8%) | 264 vs 264 B (0.0%) |
| velodom | dense | 57.8 vs 85.1 ms (-32.1%) | 2354 vs 2339 B (0.6%) |
| velodom | burst | 481.7 vs 538.2 ms (-10.5%) | 3203 vs 2456 B (30.4%) |
| react | sparse | 41.4 vs 79.3 ms (-47.9%) | 264 vs 264 B (0.0%) |
| react | dense | 65.3 vs 74.6 ms (-12.4%) | 2354 vs 2339 B (0.6%) |
| react | burst | 790.4 vs 506.5 ms (56.1%) | 2756 vs 2435 B (13.2%) |
| vue | sparse | 59.1 vs 78.4 ms (-24.6%) | 264 vs 264 B (0.0%) |
| vue | dense | 77.2 vs 77.3 ms (-0.1%) | 2354 vs 2339 B (0.6%) |
| vue | burst | 495.8 vs 654.9 ms (-24.3%) | 2883 vs 1682 B (71.4%) |
| svelte | sparse | 56.6 vs 81.3 ms (-30.3%) | 264 vs 264 B (0.0%) |
| svelte | dense | 58.2 vs 75.9 ms (-23.3%) | 2354 vs 2339 B (0.6%) |
| svelte | burst | 780.6 vs 519.4 ms (50.3%) | 2467 vs 2367 B (4.2%) |
| angular | sparse | 100.5 vs 97.6 ms (3.0%) | 264 vs 264 B (0.0%) |
| angular | dense | 72.8 vs 87.8 ms (-17.0%) | 2354 vs 2339 B (0.6%) |
| angular | burst | 601.9 vs 495.0 ms (21.6%) | 1878 vs 2361 B (-20.5%) |

### constrained

| Variant | Passed/planned | Ready ms | FCP/LCP ms | CLS | API initial B | Warm home ms | JS heap initial/after MiB |
|---|---:|---:|---:|---:|---:|---:|---:|
| velodom:snapshot | 1/3 | 2751.8 | 584.0/584.0 | 0.000 | 2246 | 870.1 | 1.45/2.38 |
| velodom:delta | 1/3 | 2566.2 | 500.0/500.0 | 0.000 | 2246 | 764.7 | 1.45/2.38 |
| velodom:adaptive | 1/3 | 3021.0 | 552.0/552.0 | 0.000 | 2246 | 630.3 | 1.47/2.40 |
| react:snapshot | 1/3 | 2141.3 | 508.0/508.0 | 0.000 | 2246 | 520.6 | 1.67/2.84 |
| react:delta | 1/3 | 2328.0 | 476.0/476.0 | 0.000 | 2246 | 462.5 | 1.66/2.84 |
| react:adaptive | 1/3 | 2048.9 | 456.0/456.0 | 0.000 | 2246 | 456.5 | 1.69/2.86 |
| vue:snapshot | 1/3 | 1338.1 | 456.0/456.0 | 0.000 | 2246 | 429.3 | 1.33/2.26 |
| vue:delta | 1/3 | 1318.7 | 492.0/492.0 | 0.000 | 2246 | 513.3 | 1.33/2.26 |
| vue:adaptive | 1/3 | 1448.3 | 444.0/444.0 | 0.000 | 2246 | 509.9 | 1.35/2.28 |
| svelte:snapshot | 1/3 | 1171.0 | 480.0/480.0 | 0.000 | 2246 | 512.6 | 1.25/2.24 |
| svelte:delta | 1/3 | 1240.2 | 488.0/488.0 | 0.000 | 2246 | 696.0 | 1.25/2.25 |
| svelte:adaptive | 1/3 | 1432.9 | 496.0/496.0 | 0.000 | 2246 | 502.9 | 1.27/2.27 |
| angular:snapshot | 1/3 | 1636.0 | 524.0/524.0 | 0.000 | 2246 | 494.4 | 1.53/2.54 |
| angular:delta | 1/3 | 1956.7 | 468.0/468.0 | 0.000 | 2246 | 999.3 | 1.54/2.54 |
| angular:adaptive | 1/3 | 2254.5 | 652.0/652.0 | 0.000 | 2246 | 537.7 | 1.55/2.57 |

### constrained mutation medians

| Variant | Trace | Commit→observed ms | Last commit→observed ms | Entity B | SSE frame B | Combined B | Read count | CDP completed API encoded B | Policy tiers/windows |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| velodom:snapshot | sparse | 258.1 | 255.3 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| velodom:snapshot | dense | 282.7 | 280.5 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| velodom:snapshot | burst | 694.2 | 252.3 | 4541 | 840 | 5381 | 2 | 5115 | fixed/none |
| velodom:delta | sparse | 293.4 | 290.7 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| velodom:delta | dense | 275.4 | 264.0 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| velodom:delta | burst | 702.9 | 260.2 | 932 | 840 | 1772 | 2 | 1504 | fixed/none |
| velodom:adaptive | sparse | 260.9 | 259.2 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| velodom:adaptive | dense | 308.4 | 305.3 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| velodom:adaptive | burst | 656.8 | 216.0 | 932 | 840 | 1772 | 2 | 1504 | constrained:25ms |
| react:snapshot | sparse | 275.7 | 273.0 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| react:snapshot | dense | 284.8 | 281.2 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| react:snapshot | burst | 676.2 | 228.1 | 4541 | 840 | 5381 | 2 | 5115 | fixed/none |
| react:delta | sparse | 307.2 | 304.9 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| react:delta | dense | 266.7 | 257.1 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| react:delta | burst | 682.8 | 240.1 | 932 | 840 | 1772 | 2 | 1504 | fixed/none |
| react:adaptive | sparse | 226.0 | 224.8 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| react:adaptive | dense | 234.0 | 231.0 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| react:adaptive | burst | 668.9 | 226.1 | 842 | 840 | 1682 | 2 | 1414 | constrained:25ms |
| vue:snapshot | sparse | 319.2 | 316.3 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| vue:snapshot | dense | 271.4 | 268.6 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| vue:snapshot | burst | 682.8 | 241.9 | 4541 | 840 | 5381 | 2 | 5115 | fixed/none |
| vue:delta | sparse | 288.6 | 286.9 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| vue:delta | dense | 301.1 | 298.5 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| vue:delta | burst | 665.2 | 223.0 | 842 | 840 | 1682 | 2 | 1414 | fixed/none |
| vue:adaptive | sparse | 398.4 | 396.6 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| vue:adaptive | dense | 388.5 | 378.3 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| vue:adaptive | burst | 665.4 | 223.6 | 932 | 840 | 1772 | 2 | 1504 | constrained:25ms |
| svelte:snapshot | sparse | 257.3 | 255.5 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| svelte:snapshot | dense | 259.5 | 257.2 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| svelte:snapshot | burst | 748.5 | 302.3 | 4541 | 840 | 5381 | 2 | 5115 | fixed/none |
| svelte:delta | sparse | 251.2 | 250.0 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| svelte:delta | dense | 259.6 | 251.9 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| svelte:delta | burst | 700.1 | 259.3 | 932 | 840 | 1772 | 2 | 1504 | fixed/none |
| svelte:adaptive | sparse | 272.6 | 270.4 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| svelte:adaptive | dense | 390.7 | 387.9 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| svelte:adaptive | burst | 821.1 | 231.6 | 842 | 840 | 1682 | 2 | 1414 | constrained:25ms |
| angular:snapshot | sparse | 502.9 | 500.3 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| angular:snapshot | dense | 262.8 | 260.1 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| angular:snapshot | burst | 661.4 | 220.1 | 4541 | 840 | 5381 | 2 | 5115 | fixed/none |
| angular:delta | sparse | 260.8 | 258.1 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| angular:delta | dense | 281.3 | 275.1 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| angular:delta | burst | 712.8 | 269.6 | 932 | 840 | 1772 | 2 | 1504 | fixed/none |
| angular:adaptive | sparse | 406.2 | 399.8 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| angular:adaptive | dense | 339.0 | 333.4 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| angular:adaptive | burst | 1137.2 | 696.5 | 932 | 840 | 1772 | 2 | 1504 | constrained:25ms |

### constrained adaptive vs strongest fixed per phase

| Framework | Trace | Adaptive vs lowest fixed latency | Adaptive vs lowest fixed combined body bytes |
|---|---|---|---|
| velodom | sparse | 260.9 vs 258.1 ms (1.1%) | 264 vs 264 B (0.0%) |
| velodom | dense | 308.4 vs 275.4 ms (12.0%) | 2354 vs 2339 B (0.6%) |
| velodom | burst | 656.8 vs 694.2 ms (-5.4%) | 1772 vs 1772 B (0.0%) |
| react | sparse | 226.0 vs 275.7 ms (-18.0%) | 264 vs 264 B (0.0%) |
| react | dense | 234.0 vs 266.7 ms (-12.3%) | 2354 vs 2339 B (0.6%) |
| react | burst | 668.9 vs 676.2 ms (-1.1%) | 1682 vs 1772 B (-5.1%) |
| vue | sparse | 398.4 vs 288.6 ms (38.1%) | 264 vs 264 B (0.0%) |
| vue | dense | 388.5 vs 271.4 ms (43.2%) | 2354 vs 2339 B (0.6%) |
| vue | burst | 665.4 vs 665.2 ms (0.0%) | 1772 vs 1682 B (5.4%) |
| svelte | sparse | 272.6 vs 251.2 ms (8.5%) | 264 vs 264 B (0.0%) |
| svelte | dense | 390.7 vs 259.5 ms (50.6%) | 2354 vs 2339 B (0.6%) |
| svelte | burst | 821.1 vs 700.1 ms (17.3%) | 1682 vs 1772 B (-5.1%) |
| angular | sparse | 406.2 vs 260.8 ms (55.7%) | 264 vs 264 B (0.0%) |
| angular | dense | 339.0 vs 262.8 ms (29.0%) | 2354 vs 2339 B (0.6%) |
| angular | burst | 1137.2 vs 661.4 ms (71.9%) | 1772 vs 1772 B (0.0%) |

## Dynamic actual network + injected hint traces (exploratory)

Mid/missing hint → constrained/lying-fast → mid restore/SaveData. Synthetic hints are not actual device identity. Each phase exact sparse plus continuous trace; labels lab control only. Actual network CDP independently changes. Small n: raw results rather than population estimate.

- velodom:snapshot trial 1 pass: mid/missing sparse 782.3 ms / 2247 B (); burst 1092.3 ms / 6754 B () | constrained/lying-fast sparse 417.1 ms / 2253 B (); burst 722.4 ms / 4506 B () | mid/save-data sparse 124.4 ms / 2253 B (); burst 1025.7 ms / 6759 B ()
- velodom:delta trial 1 pass: mid/missing sparse 144.9 ms / 195 B (); burst 1156.3 ms / 1579 B () | constrained/lying-fast sparse 240.3 ms / 197 B (); burst 717.0 ms / 845 B () | mid/save-data sparse 140.8 ms / 197 B (); burst 1050.5 ms / 1583 B ()
- velodom:adaptive trial 1 pass: mid/missing sparse 153.5 ms / 195 B (balanced:16); burst 1076.4 ms / 1579 B (balanced:16) | constrained/lying-fast sparse 257.4 ms / 197 B (constrained:25); burst 671.3 ms / 845 B (constrained:25) | mid/save-data sparse 137.9 ms / 197 B (constrained:25); burst 1031.4 ms / 1493 B (constrained:25)
- react:snapshot trial 1 pass: mid/missing sparse 128.8 ms / 2247 B (); burst 1080.0 ms / 6753 B () | constrained/lying-fast sparse 282.7 ms / 2253 B (); burst 728.2 ms / 4506 B () | mid/save-data sparse 123.1 ms / 2253 B (); burst 1043.9 ms / 6759 B ()
- react:delta trial 1 pass: mid/missing sparse 153.3 ms / 195 B (); burst 618.0 ms / 932 B () | constrained/lying-fast sparse 302.8 ms / 197 B (); burst 705.7 ms / 845 B () | mid/save-data sparse 130.0 ms / 197 B (); burst 1018.0 ms / 1493 B ()
- react:adaptive trial 1 pass: mid/missing sparse 199.2 ms / 195 B (balanced:16); burst 987.6 ms / 1489 B (balanced:16) | constrained/lying-fast sparse 274.7 ms / 197 B (balanced:16); burst 684.9 ms / 845 B (balanced:16) | mid/save-data sparse 141.3 ms / 197 B (balanced:16); burst 1015.0 ms / 1493 B (balanced:16)
- vue:snapshot trial 1 pass: mid/missing sparse 115.4 ms / 2247 B (); burst 1119.9 ms / 6753 B () | constrained/lying-fast sparse 219.3 ms / 2253 B (); burst 663.1 ms / 4506 B () | mid/save-data sparse 128.8 ms / 2253 B (); burst 1062.4 ms / 6759 B ()
- vue:delta trial 1 pass: mid/missing sparse 122.6 ms / 195 B (); burst 1024.7 ms / 1489 B () | constrained/lying-fast sparse 256.1 ms / 197 B (); burst 722.9 ms / 935 B () | mid/save-data sparse 138.9 ms / 197 B (); burst 1025.0 ms / 1493 B ()
- vue:adaptive trial 1 pass: mid/missing sparse 208.5 ms / 195 B (balanced:16); burst 1032.0 ms / 1489 B (balanced:16) | constrained/lying-fast sparse 308.0 ms / 197 B (balanced:16); burst 691.0 ms / 845 B (balanced:16) | mid/save-data sparse 155.3 ms / 197 B (balanced:16); burst 1002.9 ms / 1493 B (balanced:16)
- svelte:snapshot trial 1 pass: mid/missing sparse 161.8 ms / 2247 B (); burst 1035.6 ms / 6753 B () | constrained/lying-fast sparse 228.3 ms / 2253 B (); burst 707.4 ms / 4506 B () | mid/save-data sparse 125.7 ms / 2253 B (); burst 1020.7 ms / 6759 B ()
- svelte:delta trial 1 pass: mid/missing sparse 118.6 ms / 195 B (); burst 1110.9 ms / 1489 B () | constrained/lying-fast sparse 250.5 ms / 197 B (); burst 707.4 ms / 935 B () | mid/save-data sparse 149.6 ms / 197 B (); burst 1016.8 ms / 1583 B ()
- svelte:adaptive trial 1 pass: mid/missing sparse 111.6 ms / 195 B (balanced:16); burst 1106.4 ms / 1489 B (balanced:16) | constrained/lying-fast sparse 265.3 ms / 197 B (balanced:16); burst 648.0 ms / 845 B (balanced:16) | mid/save-data sparse 147.6 ms / 197 B (balanced:16); burst 1067.2 ms / 1493 B (balanced:16)
- angular:snapshot trial 1 pass: mid/missing sparse 150.5 ms / 2247 B (); burst 1037.9 ms / 6753 B () | constrained/lying-fast sparse 304.2 ms / 2253 B (); burst 742.2 ms / 4506 B () | mid/save-data sparse 158.8 ms / 2253 B (); burst 1071.0 ms / 6759 B ()
- angular:delta trial 1 pass: mid/missing sparse 143.6 ms / 195 B (); burst 1077.1 ms / 1489 B () | constrained/lying-fast sparse 287.0 ms / 197 B (); burst 763.2 ms / 935 B () | mid/save-data sparse 118.9 ms / 197 B (); burst 1009.3 ms / 1493 B ()
- angular:adaptive trial 1 pass: mid/missing sparse 161.5 ms / 195 B (balanced:16); burst 1064.1 ms / 1489 B (balanced:16) | constrained/lying-fast sparse 386.1 ms / 197 B (balanced:16); burst 776.5 ms / 935 B (balanced:16) | mid/save-data sparse 138.3 ms / 197 B (balanced:16); burst 1058.5 ms / 1493 B (balanced:16)

## Interpretation boundaries

- Local emulator/device-network profiles, not actual phones. FCP/LCP/CLS finite window, ready exact authorized 24 rows plus fresh stream. Static no-store; warm scope reentry fresh snapshot, not asset cache.
- API body bytes exact serialized envelope uncompressed; SSE bytes include frame but no heartbeat/header. CDP encoded completion separate overhead observations, not TLS/exact wire accounting.
- Commit-to-observed includes backend transaction, network and browser polling. Continuous burst actual commit trace, last-commit settling and observed revisions retained. All timed updates require same keyed row identity and no unexpected removal/insertion.
- Policy coarse local events; no raw device telemetry sent by app; faster scheduler may issue more reads. Strongest fixed metric-specific. Dense adaptive reset if actual envelope smaller.
- Heap post-GC at ready and after same sequence; browser JS context approximation, instrumentation/JIT/retention confounds. Not process RAM or leak-free proof; longer real-device soak needed. No population p95 from 3 trials; all raw trials retained.
- Real OS-hidden unavailable in headless Chromium; simulated lifecycle only. Security tests synthetic. No universal framework ranking and no no-live control.

Raw adaptive-results.json; adaptive-functional-recovery.log, adaptive-performance*.log, adaptive-dynamic.log; backend/security/race results; exact artifacts and prior PR6 preserved.
