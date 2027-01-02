# Independent adaptive-delivery decision

**Recovered retained evidence:** 210/210 mobile functional cases, 7/7 actual browser races, 4/4 independent backend assertions, 90/90 primary trials (5 frameworks ×3 arms ×2 real CDP profiles ×3 rotations), 15/15 exploratory same-document dynamic traces. Prior 420/420 observed desktop/mobile and previous 7/7 race checks were lost in workspace replacement; not double-counted as retained evidence. Recovery source hashes match frozen server/helper/policy. Previous PR6 reports remain unchanged. All final study variants passed exact projection/DOM/active scope gates. 

## Measured tradeoffs

One changed row: scoped snapshot 2247B entity versus typed delta/adaptive 195B (~91.3% fewer JSON entity bytes). Atomic 24 changed rows: fixed snapshot 2270B, fixed delta2308B, adaptive reset 2285B (23B less than delta; 15B more than direct snapshot due reset envelope). This is exact serialized choice, not guessed by count. SSE event frame for atomic sparse/dense 69B; continuous twelve committed updates SSE frames 840B. Browser-reported completed HTTP encoded response sizes show additional per-read overhead (~286–287 B in this fixture); exact HTTP request headers/TLS/wire compression not measured; do not conflate body with wire.

Against strongest fixed **per profile/framework/phase metric** (15 cells per profile; medians of three raw trials; not significance test):
- Fast: adaptive latency better 11, worse 4; combined JSON entity+SSE body better 1, tie 6, worse 8; read count tie 11, worse 4.
- Constrained: adaptive latency better 3, worse 12; combined body better 1, tie 7, worse 7; read count tie 15.

Thus no blanket faster/lower-network claim. Snapshot optimized direct dense reset; delta optimized sparse body; combined server adaptive choice never expands the two representations available to that delta endpoint, but scheduling may increase whole-workload reads/traffic. Consider server selection independently guarded from scheduler, and evaluate burst backpressure/coalescing while preserving critical freshness. Fast adaptive observed 68 fast decisions, 46 balanced, 0 constrained; constrained observed 0 fast,30 balanced,15 constrained (decision count varies with request timing, not one count per mutation). All critical decisions ≤25ms.

## VeloDom exact primary median table

| Actual emulator profile / arm | Ready ms | Sparse observed ms | Dense observed ms | Burst observed ms | Burst JSON B | Burst reads | Initial / after post-GC JS heap B |
|---|---:|---:|---:|---:|---:|---:|---:|
| Fast snapshot | 256.957 | 71.516 | 72.053 | 538.182 | 4541 | 2 | 1,516,124 / 2,483,336 |
| Fast delta | 258.253 | 82.647 | 91.933 | 751.574 | 1510 | 4 | 1,516,084 / 2,506,136 |
| Fast adaptive | 218.825 | 64.485 | 57.813 | 531.122 | 1621 | 5 | 1,534,292 / 2,534,208 |
| Constrained snapshot | 2481.912 | 285.657 | 262.895 | 694.222 | 4541 | 2 | 1,523,676 / 2,492,088 |
| Constrained delta | 2566.205 | 308.988 | 275.398 | 702.932 | 932 | 2 | 1,523,436 / 2,492,044 |
| Constrained adaptive | 2414.365 | 260.948 | 264.093 | 720.808 | 932 | 2 | 1,541,772 / 2,516,556 |

All medians CLS0. Fast FCP/LCP snapshot 96ms, delta88ms, adaptive60ms; constrained584,500,516ms. These measure fixture behavior under synthetic CDP throttle, not a real phone/device or production deployment. Cold initial app data identical; differences in cold timings not causal proof about event policy. Velo fast adaptive's lower median last-update latency than fixed snapshot is small (~7ms) while more requests can cost radio/network. It beats fixed delta latency in this fixture but increases burst bytes/read count. Constrained adaptive burst slightly slower than fixed controls; identical delta/adaptive burst body.

Browser-reported completed API encoded response + exact server event frame **proxy**, per VeloDom median: sparse snapshot2603 vs fixed delta550 vs adaptive550 B; atomic dense2626/2664/2641 B; fast burst5955/3494/3891 B; constrained burst5955/2344/2344 B. This accounts for CDP encoded response overhead and SSE emitted frames separately, not total network wire/headers/TLS, and illustrates why actual request count matters. CDP streaming chunk events can lag across phases; exact application SSE frame count from server is used instead of claiming per-phase wire bytes.

## Same-document dynamic trace

All 15 exploratory traces passed with actual CDP mid → constrained → mid and synthetic hints missing → falsely optimistic → Save-Data. Velo adaptive balanced→constrained→constrained; React/Vue/Svelte/Angular adaptive stayed balanced through their short sequence. That is expected advisory+hysteresis behavior, not proof of universal instantaneous adaptation. All exact final states/keys, private hide clear/resnapshot and ≤25ms critical delay. Offline audit of 164 actual dynamic phase requests found zero unexpected policy/hint query keys or custom hint headers. Browser standard request headers are not app-added device telemetry. Real OS hidden visibility cannot be induced in this headless browser; hidden event simulated explicitly.

## Recommendation

Keep server-side smaller-authorized-envelope selection as opt-in candidate with measured sparse/dense advantage against fixed delta, exact scope/validation/reset and no authority changes. Keep adaptive client scheduler separate/experimental: no consistent stronger fixed victory on slow profile, more fast-burst reads in some cases, no demonstrated RAM reduction, local hints only. Current controller never changes critical priority or UI projection based on device/network. Investigate request-overhead-aware coalescing with freshness cap, sustained changes and representative low-memory devices before any default/core proposal.

No no-live/static comparison, no production security certification, no real mobile hardware/RAM pressure, no population p95 from n=3, no 1200 individual commits per new primary sample (atomic dense24 + timed12 burst). Prior PR6 1200-commit stress is independent prior evidence. Longer instrumentation-free heap plateau and process/native/DOM/device memory measurements needed. Exact previous metrics retained in PR6 evidence, not compared as same-cohort adaptive effect.

## Extended adaptive VeloDom stress (non-timed)

5/5 passed on the exact frozen adaptive VeloDom deployed artifact: 50 real route leave/return cycles with zero inactive connections; 50 scope switches single authorized stream; 20 reconnect cycles with explicit owner reset between sets to honor six-failure cap; 60 seconds idle and 100 committed mutations while visibility simulated hidden produced zero client requests; visible authorized snapshot recovered correct final state; no uncaught runtime errors. After final context close active connections=0, opened connections126, emitted frames126 totaling8776B, observed client requests252 (snapshot+stream lifecycle); adaptive delta decisions 0 as expected because scope entry/reconnect/private resume require full authorized snapshot, not retained cursor. This one-arm stress is additional to prior PR6 fixed arm extended evidence, not a fresh fixed-vs-adaptive stress timing comparison.

In-page QA MutationObserver/decision/revision history disabled for this stress. Post-GC CDP JS context usedSize still rose 1,499,216→2,996,420 bytes (totalSize1,835,008→3,461,120; embedder heap1,083,432→1,373,760; backing storage162,123→163,353). This is an observed increase, not proof of leak nor absence of leak. Active streams and client requests quiesced as intended; memory plateau and real device RAM remain unresolved. Repeat longer soak with stable repeated post-GC checkpoints, native/DOM/process memory, representative actual low-memory devices, and isolate framework/runtime/JIT/history retention before proposing default or claiming RAM reduction.
