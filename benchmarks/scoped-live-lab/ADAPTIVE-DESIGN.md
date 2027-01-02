# Adaptive Delivery: experimental contract

Base: PR #6 frozen commit `0869ae1df1c836698475231d37b65992734252b8`. Exact VeloDom package bf42ab098c6725fd73163d6d02b516bf0586e0437b7d7a383e61afd2fe5ec789. Separate opt-in lab experiment, not a core framework API.

The team reviewed server/DB consistency, client scheduling, stable UI, security/privacy, comparative performance and independent QA. The user wants the same reliable task to adapt to the device, network and actual changes. Critical inventory values and authorization are never optional. Do not reduce visible rows, omit updates or relax freshness just because a device is constrained.

## Separate the decisions

1. **Initial page:** exact same boot shell and reserved geometry as PR #6, first coherent authorized 24-row projection; details only on explicit route. No speculative network probe, prefetch, page hidden work or device-specific reduction of visible content.
2. **Server envelope:** after invalidation, adaptive requests `/api/live/delta?scope=...&after=...&delivery=adaptive`. Within one authorized consistent read, choose the actual smallest UTF-8 serialized typed delta or full reset envelope (including metadata). An untrusted hint is never needed by the server. Old/gap/future cursor always resets with authoritative projection, same tenant-scoped revisions and parser as prior. Fixed snapshot/delta endpoints remain behaviorally unchanged. JSON size test does not prove compressed wire savings; measure actual encoding before production. Do not coalesce server notifications in this arm.
3. **Local adaptive scheduling:** optional coarse device, save-data and network hints, plus observed actual request/read/commit durations and burst cadence. Start conservatively when information unavailable; smooth and stabilize noisy observations (hysteresis), never persist/device fingerprint/raw timing telemetry, never send hints to backend, do not change auth or allowed data. All active inventory updates critical, so adaptive batching is capped at the existing fixed 25ms; first/reconnect/manual/auth/visibility paths never incur extra adaptation wait. One active owner/read/stream, abort and clear exactly as earlier. Diagnose coarse local decisions only in the lab.
4. **Render:** validate before atomic commit, reuse keyed DOM and same-ID row references where required by VeloDom; no partial stale state. Do not reset forms, focus or scroll on normal update. Explicitly hidden/inactive owner has no background connection or retained private projection.
5. **Network change:** adapt without page reload, but no frantic switching between modes. An absent, false, unsupported or malicious hint must not affect correctness, security or cause runaway work. Prefer actual observed request/commit behavior over static device class. Offline/authorization loss immediately follows conservative private clearing/resync.

## Research

- Adaptive loading pattern, progressive enhancements and capability-based decisions: https://web.dev/articles/adaptive-loading-cds-2019
- Network Information has limited browser support; use optional hints and safe fallback: https://developer.mozilla.org/en-US/docs/Web/API/NetworkInformation
- Device Memory is approximate/coarsened and limited support (avoid fingerprinting): https://developer.mozilla.org/en-US/docs/Web/API/Navigator/deviceMemory
- Logical concurrency is not absolute physical CPU: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/hardwareConcurrency
- Prior scoped-live architecture, lifecycle patterns, and security proof remain in STRATEGY.md and REPORT-AR.md.

## Preregistered comparisons

Use the same production build per framework (React, Vue, Svelte, Angular, VeloDom), query mode snapshot/delta/adaptive, same DB seed, authorized scope, 24 rows, markup/styles. Retain controls and independent prior evidence. Emulated fast desktop and constrained mobile, repeat 3 rotated serial samples per arm/profile if feasible; medium→slow→fast same-document transition trace separately. Workloads sparse, dense, continuous burst, out-of-scope, lifecycle; actual body + frame bytes, request counts, data readiness, time until exact current projection, CLS and preserved identity/draft, CDP post-GC JS heap (not device RAM), coarse decision changes. Compare adaptive against the strongest fixed arm with same task/profile, not just weaker snapshot. Treat small samples as exploratory, not population percentile or ranking.

Acceptance: no weaker security or functional behavior, no private retention, bounded retries/queue, no extra critical delay over fixed, no claimed speed win without measured evidence, report any total-work/latency/memory regressions and missing native device behavior. Prior PR6 memory increase remains unresolved; repeat representative long soak without accumulating measurement arrays before any promotion.
