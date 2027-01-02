# Adaptive scoped-live study — preregistered evaluation plan

Exact PR6 native baseline retained in previous qa/evidence files; do not overwrite earlier results. New experiment is application-owned shared helper/server only, no automatic framework core. All 1200 inventory seed records, authorized scope/total/24 visible projection, stable shell and selectors identical. All inventory (price/stock/auth) is critical: no additional adaptive delay beyond fixed baseline 25ms, no reduction of visible data, no extra telemetry, no weak cache/auth.

## Arms

1. `?mode=snapshot`: fixed 25ms invalidation scheduling, full scoped snapshot.
2. `?mode=delta`: fixed 25ms and existing typed delta.
3. `?mode=adaptive`: client local ephemeral scheduling 0/8,16,25ms bounded critical window, coarse browser hints + capped observed fetch/read/validation/sync callback and invalidation burst, hysteresis; same initial/reconnect/manual/auth behavior. Delta GET alone adds `delivery=adaptive`; server compares exact authorized serialized UTF-8 delta vs reset envelope in same consistent transaction, smaller wins (tie reset), invalid/gap/future/expired resets. No device/network hint sent to server by policy; same browser transport can have standard browser headers, distinguish those from app-added telemetry.

All arms share same scope/tenant, private clear on hide/disconnect/terminal denial, no persistence, authoritative snapshots and exact final oracle. Decision event `atlas-live-decision` only in adaptive, detail {tier,delayMs,urgent,reason}; runner bounds local instrumentation. No application telemetry/storage.

## Profiles and sample schedule

- Fast actual CDP desktop 1440×900: CPU1, 10ms latency, 6,250,000 B/s down and up (~50 Mbps).
- Constrained actual CDP mobile 390×844: CPU4, 150ms latency, 200,000 B/s down, 93,750 B/s up.
- Mid dynamic **separate** same-document profile (mobile, CPU2/60ms/1,000,000 B/s down+up); change actual CDP to constrained and restore mid while live. Injected hints separately: missing device/network APIs at mid, falsely optimistic (4g, high hardware/downlink/low RTT) at constrained, Save-Data true while restoring mid. These are explicit adversarial synthetic hints, not real measured hardware; actual CDP profiles drive transport. Fixed arms receive exact same network/hint perturbations for fairness. Record no app-added hint headers/query/body and policy decisions where observable. Headless platform APIs may round/miss network/device values; no device fingerprint collected.

Primary: 5 frameworks ×3 arms ×2 profiles ×3 cold serial rotated repetitions =90 samples. Dynamic: 15 traces (1 per arm/framework), extend VeloDom to three if reasonable; explicitly exploratory if sample count small. No concurrent heavy builds/tests in timed phase. Actual local Chromium 158, same static/backend server, fresh DB/context per trial; no HTTP cache claim, static no-store. Rotate variant order by repetition and alternate profile order; raw run sequence retained, no discard/fabricated failure. Interrupted partial samples checkpointed, restart missing only with explanation.

## Real traces

Each functional variant runs previous 13 strict cases at desktop/mobile (exact rows, stable changed/unchanged keyed DOM, drafts/focus/selection, membership/delete/insert, active scopes/detail/all, simulated hidden clear and authorized resume, disconnect clear/reconnect, guarded real route, 10 inactive cycles, auth revoke and no retry/B isolation, uncaught errors). Adaptive additionally asserts only allowed `delivery=adaptive` request and decision event keys/max25ms. Headless native OS hidden remains unverified; label synthetic visibility event. Existing server/helper/security suite and independent actual backend serialized-envelope checks supplement, not duplicate. Hard gate no stale/foreign commit/retry leak/DOM remount; failed variant remains blocked from comparable timing until fixed and requalified.

Timed primary same workload every arm:
1. Cold exact fresh 24 rows, 200 authorized total, one active stream; FCP/LCP/CLS in finite window, assets/entity/SSE bytes; optional heap post-GC before mutations (outside timing).
2. Sparse update one visible row. 
3. Atomic dense24 update using server test-only `commitBatch`; if absent, stop or clearly label different trace (each sample same).
4. Continuous 12 visible-row updates every 40ms via real committed mutations, exact final highest revision; no unsafe stale claim. Record actual elapsed injection interval and final commit→observed settling; request count, payload, SSE event frames, intermediate revision observations where available (coalescing can skip intermediate display but no incorrect final state).
5. Warm same-document Office→Home scope return (fresh private snapshot, not warm HTTP cache); exact projection and active stream, bytes/readiness. 
6. CDP heap after same sequence+GC outside timings, actual JS heap not process RAM. No long stress claim from this; previous PR6 full stress retained separately. Optional 1200 atomic batch separately, not expensive 1200 individual commits per trial.

Mid dynamic same-document trace: three phases (mid/missing, constrained/lying-fast, restore-mid/SaveData) after initial active ready; same sparse and continuous short trace in each, hard exact convergence/no identity loss/one active stream and decision max25. Additionally hide/clear/resume and no hidden requests from all arms, actual OS hidden never claimed. No raw device fingerprint or app transmission. 

Measurements: median and raw range of valid n=3 (no population p95); actual HTTP response-body Content-Length, SSE event frame bytes excluding heartbeat/header/transport, count snapshot/delta/stream, diagnostics adaptive decision deltas, FCP/LCP/CLS, actual commit→observed incl harness polling and DB commits, post-last-commit settling, browser DOM mutation counts and key identity, local decision detail/tier/window, warm scope, heap. Adverse outcomes (e.g. extra reads, faster/larger, slower under hints) reported. Adaptive evaluated against both fixed per cell; not assume faster or less RAM. Exact serialized bytes (uncompressed fixture) may differ under gzip. No universal framework ranking or security/production guarantees.
