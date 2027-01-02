# Adaptive delivery: focused security and privacy review

Baseline PR6 commit 0869ae1; inherited scoped live threat model and adversarial
suites remain mandatory. This is a separate opt-in application lab, not a
VeloDom core feature or production authentication system.

## Data minimization

- Only the fixed `delivery=adaptive` protocol selector is sent to the existing
  developer-owned same-origin delta endpoint. No browser device/network hint,
  measured timing, raw RTT, downlink, memory, CPU, timestamp, user agent,
  unique capability tuple, identifier or inference is sent. Existing browser
  network metadata is not an application telemetry feature.
- Optional capability hints are local, coarse and fallible: unavailable,
  manipulated, contradictory or unsupported hints must map to bounded neutral
  defaults, never block access. Do not request new browser permissions, high
  entropy Client Hints or inspect hardware/graphics/font signatures. Avoid
  persistent storage, logs, analytics, beacons, cross-tab messaging, global
  performance marks or telemetry records. Raw timing may be sampled only from
  the owner’s legitimate read/commit; discard raw input immediately after
  coarse bucketing; keep no histories or exact durations. An application-owned
  synthetic benchmark can separately record controlled fixture metrics, not
  enable production telemetry. Coarsened local policy may indirectly affect
  observable request scheduling, so it is not a guarantee of zero timing
  leakage; no claim of anonymous/fingerprint-proof operation.
- All policy state belongs to one active owner/scope/session epoch. Dispose on
  pause, failure, auth change, owner exit; fresh state for new epoch. No hints
  or timing are authoritative for access control, cache keys, replay scope,
  dataset selection, pricing, stock validation, priority authorization, or
  server resource limits.

## Transport and server decisions

Only the current authorized projection may be returned. `delivery=adaptive`
is an exact optional single delta selector; reject other values, duplicate
selectors, new hint fields, arbitrary URLs/paths and delivery on snapshot/SSE.
Authorize principal, tenant and scope before exposing selector-specific errors.
Preserve PR6 same-origin/redirect:error/no-store/credentials and strict parser,
session recheck, stream cap, lease, transaction, protected keys, owner abort
and private clear. No arbitrary server patch or remote rendering.

The server compares actual serialized UTF-8 bytes of the existing authorized
typed delta and reset envelopes under the same coherent database transaction.
If base is absent, future, expired or outside the authorized retained history,
return only the same authorized current reset. Otherwise adaptive may choose
the strictly cheaper bounded representation, while fixed-delta and fixed-
snapshot controls keep their original semantics. Do not send raw cost estimates,
device classifications, cursor metadata or unrelated global revision/activity.
The response revision, membership and field projection must match the same
authorized snapshot under both modes; hint/delivery changes encoding only.
A response's size and timing are observable for the authorized projection,
not permission to inspect other scopes. No public mutation/control endpoints.

## Scheduling boundaries

One active read + bounded high-water invalidation per owner; no queue of raw
events/records. Keep finite lower/upper scheduling delay and deadline caps;
continuous bursts cannot indefinitely defer a refresh. Price/stock and any
safety-sensitive or unclassified state use conservative urgent treatment;
adaptive scheduling may reduce coalescing latency but never attach an extra
delay to urgent data. No dropped events/revisions merely because a device is
slow; reconcile against current authorized snapshot. Bound and sanitize
samples (NaN, infinity, negative, arbitrary object, throwing getters,
oversized values) and avoid arbitrary coercion or retained user objects.
Owner disposal, hidden document, logout and stream failure clear all private
fixture catalog/detail rows and abort work. No hidden background polling or
stream/retry. Revocation clear remains independent of adaptation. A new
authorized identity must never inherit prior row values, revision or timing.

## Acceptance / adversarial checks

1. Verify same authorized data and revision for fixed versus adaptive delta,
   both delta and reset chosen by exact UTF-8 encoded bytes; stale/future/
   invalid cursor and retained-history reset.
2. Reject raw device/timing hints, duplicate delivery, unknown mode and
   disallowed endpoint; unauthorized actor/tenant cannot gain a differently
   scoped response or observe private activity. Preserve no-store/no CORS.
3. Validate policy with absent/malformed/forged/extreme hint/sample values,
   throwing accessors, repeated updates, bounded delay and urgent override.
   New policy instance has no prior state. Do not observe new global APIs
   or serialize raw values into URL/header/body/storage.
4. Exercise actual adaptive integration: one same-origin transport; only
   scope/after/delivery selectors; no hint, duration, identifier or telemetry
   destinations; hidden pause and revoked private state clear; foreign
   projection activity cannot advance scope revision or trigger fetch.
5. Keep all inherited adversarial tests and production caveats.

References: W3C [Privacy Principles](https://www.w3.org/TR/privacy-principles/)
(data minimization and recognizing fingerprinting risk); W3C
[High Resolution Time](https://www.w3.org/TR/hr-time/) (timing information can
enable statistical fingerprinting and side channels); WHATWG
[Fetch](https://fetch.spec.whatwg.org/) and
[SSE](https://html.spec.whatwg.org/multipage/server-sent-events.html).

## Verified implementation notes

The local browser policy reads only already-exposed optional saveData,
effectiveType, deviceMemory, RTT and downlink and collapses them immediately
into one coarse hint category. No platform or user-agent detection, no network
probe, no persistent identifier, no additional request. Measured read time is
quantized to 10 ms and synchronous commit to 1 ms, then bounded moving averages
are retained temporarily inside the local owner policy (not raw sample history).
The critical inventory ceiling is 25 ms. Coarse decisions may be made available
to the explicit synthetic test harness only; do not attach a production
analytics listener. Server adaptive counters exist only in direct test-harness
diagnostics, never public response bodies. All authorization/cancellation
invariants continue to apply.

Recorded local verification: 50 tests passed, zero failed/skipped (46 inherited,
four adaptive groups). Execute:

```sh
node --test security/backend.test.mjs security/helper.test.mjs \
  security/integration.test.mjs security/adaptive.test.mjs
```

The tests include exact UTF-8 wire-size comparison, projection equivalence,
malicious selectors and hint values, private owner lifecycle and a real HTTP
adaptive transport capture. See `adaptive-security-results.log` for output
(local generated log). This is not a production penetration test; static
fixture sessions, local HTTP, production auth change notifications, safe proxy
origin configuration, real mutation CSRF, distributed synchronization,
CSP/rate controls and real-user performance remain separate obligations.
