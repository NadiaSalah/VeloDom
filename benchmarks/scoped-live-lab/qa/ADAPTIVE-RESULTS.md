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

Recovered raw totals: {"functional":{"pass":210,"fail":0,"skip":0},"primary":{"pass":90,"fail":0},"dynamic":{"pass":15,"fail":0}}

Before workspace loss, independently observed 420/420 (15 arms × desktop/mobile ×14) and 7/7 browser races on the same frozen helper/server/policy. Those raw files vanished during cloud environment replacement; they are not counted again as retained evidence. Mobile functional cases were rerun to requalify recovered source; all primary profiles assert actual keyed content during timing.

## Primary profiles

### fast

| Variant | Passed/planned | Ready ms | FCP/LCP ms | CLS | API initial B | Warm home ms | JS heap initial/after MiB |
|---|---:|---:|---:|---:|---:|---:|---:|
| velodom:snapshot | 3/3 | 257.0 | 96.0/96.0 | 0.000 | 2246 | 134.6 | 1.45/2.37 |
| velodom:delta | 3/3 | 258.3 | 88.0/88.0 | 0.000 | 2246 | 134.0 | 1.45/2.39 |
| velodom:adaptive | 3/3 | 218.8 | 60.0/60.0 | 0.000 | 2246 | 125.9 | 1.46/2.42 |
| react:snapshot | 3/3 | 283.9 | 156.0/192.0 | 0.000 | 2246 | 102.2 | 1.66/2.85 |
| react:delta | 3/3 | 237.7 | 76.0/76.0 | 0.000 | 2246 | 116.6 | 1.64/2.85 |
| react:adaptive | 3/3 | 184.7 | 68.0/68.0 | 0.000 | 2246 | 92.5 | 1.66/2.87 |
| vue:snapshot | 3/3 | 184.9 | 84.0/112.0 | 0.000 | 2246 | 118.2 | 1.32/2.27 |
| vue:delta | 3/3 | 172.9 | 136.0/136.0 | 0.000 | 2246 | 129.7 | 1.32/2.27 |
| vue:adaptive | 3/3 | 147.3 | 72.0/88.0 | 0.000 | 2246 | 153.9 | 1.33/2.32 |
| svelte:snapshot | 3/3 | 208.7 | 84.0/112.0 | 0.000 | 2246 | 149.6 | 1.24/2.25 |
| svelte:delta | 3/3 | 172.3 | 84.0/100.0 | 0.000 | 2246 | 142.1 | 1.24/2.26 |
| svelte:adaptive | 3/3 | 113.9 | 60.0/76.0 | 0.000 | 2246 | 106.3 | 1.26/2.30 |
| angular:snapshot | 3/3 | 184.9 | 72.0/144.0 | 0.000 | 2246 | 124.7 | 1.53/2.54 |
| angular:delta | 3/3 | 154.8 | 84.0/108.0 | 0.000 | 2246 | 96.5 | 1.53/2.55 |
| angular:adaptive | 3/3 | 156.2 | 68.0/88.0 | 0.000 | 2246 | 146.0 | 1.55/2.58 |

### fast mutation medians

| Variant | Trace | Commit→observed ms | Last commit→observed ms | Entity B | SSE frame B | Combined B | Read count | CDP completed API encoded B | Policy tiers/windows |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| velodom:snapshot | sparse | 71.5 | 70.5 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| velodom:snapshot | dense | 72.1 | 69.1 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| velodom:snapshot | burst | 538.2 | 97.0 | 4541 | 840 | 5381 | 2 | 5115 | fixed/none |
| velodom:delta | sparse | 82.6 | 81.7 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| velodom:delta | dense | 91.9 | 89.8 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| velodom:delta | burst | 751.6 | 309.2 | 1510 | 840 | 2350 | 4 | 2654 | fixed/none |
| velodom:adaptive | sparse | 64.5 | 59.8 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| velodom:adaptive | dense | 57.8 | 53.7 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| velodom:adaptive | burst | 531.1 | 83.5 | 1621 | 840 | 2461 | 5 | 3051 | balanced:16ms, fast:0ms |
| react:snapshot | sparse | 76.6 | 75.0 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| react:snapshot | dense | 83.3 | 80.5 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| react:snapshot | burst | 536.0 | 69.5 | 9083 | 840 | 9923 | 4 | 10231 | fixed/none |
| react:delta | sparse | 79.3 | 78.3 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| react:delta | dense | 96.2 | 94.8 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| react:delta | burst | 656.9 | 216.8 | 1510 | 840 | 2350 | 4 | 2654 | fixed/none |
| react:adaptive | sparse | 54.7 | 52.9 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| react:adaptive | dense | 65.3 | 62.5 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| react:adaptive | burst | 644.4 | 202.8 | 1510 | 840 | 2350 | 4 | 2654 | fast:0ms, fast:8ms, balanced:16ms |
| vue:snapshot | sparse | 78.4 | 77.0 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| vue:snapshot | dense | 92.3 | 90.3 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| vue:snapshot | burst | 700.8 | 257.0 | 9083 | 840 | 9923 | 4 | 10231 | fixed/none |
| vue:delta | sparse | 91.0 | 89.2 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| vue:delta | dense | 88.1 | 85.4 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| vue:delta | burst | 654.9 | 213.1 | 1510 | 840 | 2350 | 4 | 2654 | fixed/none |
| vue:adaptive | sparse | 71.0 | 69.7 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| vue:adaptive | dense | 60.3 | 57.8 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| vue:adaptive | burst | 495.8 | 53.7 | 2043 | 840 | 2883 | 9 | 4617 | fast:0ms |
| svelte:snapshot | sparse | 102.1 | 100.0 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| svelte:snapshot | dense | 105.9 | 104.2 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| svelte:snapshot | burst | 696.1 | 254.7 | 9083 | 840 | 9923 | 4 | 10231 | fixed/none |
| svelte:delta | sparse | 81.3 | 80.3 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| svelte:delta | dense | 91.4 | 88.6 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| svelte:delta | burst | 672.3 | 230.6 | 1527 | 840 | 2367 | 5 | 2957 | fixed/none |
| svelte:adaptive | sparse | 57.9 | 56.4 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| svelte:adaptive | dense | 60.4 | 58.8 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| svelte:adaptive | burst | 688.1 | 244.9 | 1627 | 840 | 2467 | 6 | 3343 | fast:0ms |
| angular:snapshot | sparse | 88.2 | 85.1 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| angular:snapshot | dense | 86.2 | 84.8 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| angular:snapshot | burst | 653.0 | 211.6 | 6812 | 840 | 7652 | 3 | 7673 | fixed/none |
| angular:delta | sparse | 73.5 | 72.1 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| angular:delta | dense | 85.2 | 82.8 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| angular:delta | burst | 528.3 | 86.5 | 1237 | 840 | 2077 | 4 | 2381 | fixed/none |
| angular:adaptive | sparse | 91.5 | 82.4 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| angular:adaptive | dense | 53.2 | 51.0 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| angular:adaptive | burst | 601.9 | 160.3 | 1235 | 840 | 2075 | 4 | 2379 | fast:0ms |

### fast adaptive vs strongest fixed per phase

| Framework | Trace | Adaptive vs lowest fixed latency | Adaptive vs lowest fixed combined body bytes |
|---|---|---|---|
| velodom | sparse | 64.5 vs 71.5 ms (-9.8%) | 264 vs 264 B (0.0%) |
| velodom | dense | 57.8 vs 72.1 ms (-19.8%) | 2354 vs 2339 B (0.6%) |
| velodom | burst | 531.1 vs 538.2 ms (-1.3%) | 2461 vs 2350 B (4.7%) |
| react | sparse | 54.7 vs 76.6 ms (-28.6%) | 264 vs 264 B (0.0%) |
| react | dense | 65.3 vs 83.3 ms (-21.5%) | 2354 vs 2339 B (0.6%) |
| react | burst | 644.4 vs 536.0 ms (20.2%) | 2350 vs 2350 B (0.0%) |
| vue | sparse | 71.0 vs 78.4 ms (-9.5%) | 264 vs 264 B (0.0%) |
| vue | dense | 60.3 vs 88.1 ms (-31.6%) | 2354 vs 2339 B (0.6%) |
| vue | burst | 495.8 vs 654.9 ms (-24.3%) | 2883 vs 2350 B (22.7%) |
| svelte | sparse | 57.9 vs 81.3 ms (-28.8%) | 264 vs 264 B (0.0%) |
| svelte | dense | 60.4 vs 91.4 ms (-33.9%) | 2354 vs 2339 B (0.6%) |
| svelte | burst | 688.1 vs 672.3 ms (2.3%) | 2467 vs 2367 B (4.2%) |
| angular | sparse | 91.5 vs 73.5 ms (24.4%) | 264 vs 264 B (0.0%) |
| angular | dense | 53.2 vs 85.2 ms (-37.6%) | 2354 vs 2339 B (0.6%) |
| angular | burst | 601.9 vs 528.3 ms (13.9%) | 2075 vs 2077 B (-0.1%) |

### constrained

| Variant | Passed/planned | Ready ms | FCP/LCP ms | CLS | API initial B | Warm home ms | JS heap initial/after MiB |
|---|---:|---:|---:|---:|---:|---:|---:|
| velodom:snapshot | 3/3 | 2481.9 | 584.0/584.0 | 0.000 | 2246 | 592.8 | 1.45/2.38 |
| velodom:delta | 3/3 | 2566.2 | 500.0/500.0 | 0.000 | 2246 | 764.7 | 1.45/2.38 |
| velodom:adaptive | 3/3 | 2414.4 | 516.0/516.0 | 0.000 | 2246 | 630.1 | 1.47/2.40 |
| react:snapshot | 3/3 | 2151.1 | 508.0/508.0 | 0.000 | 2246 | 520.6 | 1.66/2.83 |
| react:delta | 3/3 | 2303.5 | 476.0/476.0 | 0.000 | 2246 | 519.2 | 1.67/2.84 |
| react:adaptive | 3/3 | 2461.1 | 456.0/456.0 | 0.000 | 2246 | 456.5 | 1.68/2.86 |
| vue:snapshot | 3/3 | 1357.3 | 456.0/456.0 | 0.000 | 2246 | 499.8 | 1.33/2.26 |
| vue:delta | 3/3 | 1475.8 | 492.0/492.0 | 0.000 | 2246 | 491.1 | 1.33/2.26 |
| vue:adaptive | 3/3 | 1312.0 | 444.0/444.0 | 0.000 | 2246 | 509.9 | 1.35/2.28 |
| svelte:snapshot | 3/3 | 1252.0 | 480.0/480.0 | 0.000 | 2246 | 512.6 | 1.25/2.25 |
| svelte:delta | 3/3 | 1278.2 | 488.0/488.0 | 0.000 | 2246 | 531.2 | 1.25/2.25 |
| svelte:adaptive | 3/3 | 1232.8 | 472.0/472.0 | 0.000 | 2246 | 502.9 | 1.27/2.27 |
| angular:snapshot | 3/3 | 1738.9 | 464.0/464.0 | 0.000 | 2246 | 494.4 | 1.53/2.54 |
| angular:delta | 3/3 | 1609.9 | 440.0/440.0 | 0.000 | 2246 | 591.2 | 1.54/2.54 |
| angular:adaptive | 3/3 | 1759.6 | 444.0/444.0 | 0.000 | 2246 | 527.6 | 1.55/2.56 |

### constrained mutation medians

| Variant | Trace | Commit→observed ms | Last commit→observed ms | Entity B | SSE frame B | Combined B | Read count | CDP completed API encoded B | Policy tiers/windows |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| velodom:snapshot | sparse | 285.7 | 284.3 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| velodom:snapshot | dense | 262.9 | 259.4 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| velodom:snapshot | burst | 694.2 | 252.3 | 4541 | 840 | 5381 | 2 | 5115 | fixed/none |
| velodom:delta | sparse | 309.0 | 300.6 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| velodom:delta | dense | 275.4 | 264.0 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| velodom:delta | burst | 702.9 | 260.2 | 932 | 840 | 1772 | 2 | 1504 | fixed/none |
| velodom:adaptive | sparse | 260.9 | 259.2 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| velodom:adaptive | dense | 264.1 | 258.1 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| velodom:adaptive | burst | 720.8 | 278.3 | 932 | 840 | 1772 | 2 | 1504 | constrained:25ms |
| react:snapshot | sparse | 275.7 | 273.0 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| react:snapshot | dense | 306.5 | 303.3 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| react:snapshot | burst | 697.0 | 255.2 | 4541 | 840 | 5381 | 2 | 5115 | fixed/none |
| react:delta | sparse | 307.2 | 304.9 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| react:delta | dense | 266.7 | 257.1 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| react:delta | burst | 699.0 | 258.8 | 932 | 840 | 1772 | 2 | 1504 | fixed/none |
| react:adaptive | sparse | 241.2 | 238.1 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| react:adaptive | dense | 285.5 | 281.9 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| react:adaptive | burst | 768.1 | 327.4 | 932 | 840 | 1772 | 2 | 1504 | constrained:25ms |
| vue:snapshot | sparse | 313.0 | 311.9 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| vue:snapshot | dense | 271.4 | 268.6 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| vue:snapshot | burst | 687.3 | 245.5 | 4541 | 840 | 5381 | 2 | 5115 | fixed/none |
| vue:delta | sparse | 263.6 | 260.9 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| vue:delta | dense | 301.1 | 298.5 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| vue:delta | burst | 700.0 | 257.6 | 842 | 840 | 1682 | 2 | 1414 | fixed/none |
| vue:adaptive | sparse | 310.4 | 306.5 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| vue:adaptive | dense | 323.8 | 319.9 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| vue:adaptive | burst | 665.4 | 223.6 | 932 | 840 | 1772 | 2 | 1504 | constrained:25ms |
| svelte:snapshot | sparse | 259.1 | 255.9 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| svelte:snapshot | dense | 271.5 | 269.4 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| svelte:snapshot | burst | 748.5 | 302.3 | 4541 | 840 | 5381 | 2 | 5115 | fixed/none |
| svelte:delta | sparse | 251.8 | 250.0 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| svelte:delta | dense | 264.4 | 256.5 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| svelte:delta | burst | 702.8 | 259.3 | 932 | 840 | 1772 | 2 | 1504 | fixed/none |
| svelte:adaptive | sparse | 272.6 | 270.4 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| svelte:adaptive | dense | 315.6 | 311.4 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| svelte:adaptive | burst | 729.5 | 262.8 | 842 | 840 | 1682 | 2 | 1414 | constrained:25ms |
| angular:snapshot | sparse | 502.9 | 500.3 | 2247 | 69 | 2316 | 1 | 2534 | fixed/none |
| angular:snapshot | dense | 262.8 | 260.1 | 2270 | 69 | 2339 | 1 | 2557 | fixed/none |
| angular:snapshot | burst | 670.9 | 229.9 | 4541 | 840 | 5381 | 2 | 5115 | fixed/none |
| angular:delta | sparse | 259.1 | 256.9 | 195 | 69 | 264 | 1 | 481 | fixed/none |
| angular:delta | dense | 281.3 | 275.1 | 2308 | 69 | 2377 | 1 | 2595 | fixed/none |
| angular:delta | burst | 712.8 | 269.6 | 842 | 840 | 1682 | 2 | 1414 | fixed/none |
| angular:adaptive | sparse | 324.4 | 322.5 | 195 | 69 | 264 | 1 | 481 | balanced:16ms |
| angular:adaptive | dense | 339.0 | 333.4 | 2285 | 69 | 2354 | 1 | 2572 | balanced:16ms |
| angular:adaptive | burst | 743.0 | 298.2 | 932 | 840 | 1772 | 2 | 1504 | constrained:25ms |

### constrained adaptive vs strongest fixed per phase

| Framework | Trace | Adaptive vs lowest fixed latency | Adaptive vs lowest fixed combined body bytes |
|---|---|---|---|
| velodom | sparse | 260.9 vs 285.7 ms (-8.6%) | 264 vs 264 B (0.0%) |
| velodom | dense | 264.1 vs 262.9 ms (0.5%) | 2354 vs 2339 B (0.6%) |
| velodom | burst | 720.8 vs 694.2 ms (3.8%) | 1772 vs 1772 B (0.0%) |
| react | sparse | 241.2 vs 275.7 ms (-12.5%) | 264 vs 264 B (0.0%) |
| react | dense | 285.5 vs 266.7 ms (7.1%) | 2354 vs 2339 B (0.6%) |
| react | burst | 768.1 vs 697.0 ms (10.2%) | 1772 vs 1772 B (0.0%) |
| vue | sparse | 310.4 vs 263.6 ms (17.8%) | 264 vs 264 B (0.0%) |
| vue | dense | 323.8 vs 271.4 ms (19.3%) | 2354 vs 2339 B (0.6%) |
| vue | burst | 665.4 vs 687.3 ms (-3.2%) | 1772 vs 1682 B (5.4%) |
| svelte | sparse | 272.6 vs 251.8 ms (8.2%) | 264 vs 264 B (0.0%) |
| svelte | dense | 315.6 vs 264.4 ms (19.4%) | 2354 vs 2339 B (0.6%) |
| svelte | burst | 729.5 vs 702.8 ms (3.8%) | 1682 vs 1772 B (-5.1%) |
| angular | sparse | 324.4 vs 259.1 ms (25.2%) | 264 vs 264 B (0.0%) |
| angular | dense | 339.0 vs 262.8 ms (29.0%) | 2354 vs 2339 B (0.6%) |
| angular | burst | 743.0 vs 670.9 ms (10.7%) | 1772 vs 1682 B (5.4%) |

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
