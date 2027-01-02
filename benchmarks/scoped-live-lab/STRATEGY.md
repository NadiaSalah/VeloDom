# VeloDom scoped live data delivery: experimental architecture

Base: NadiaSalah/VeloDom commit `0b3540ac578723ffda61b586f30c54ac372060ef` (draft PR #5, CI run 53218816079 passed). This is an **application/backend experiment**. It adds no automatic VeloDom core socket, polling, service worker, cache, or dependency. It is not a claim of production readiness or of winning a framework benchmark.

## Design review consensus

Six engineering perspectives reviewed this strategy: transactional server/database, security, cache/memory, frontend lifecycle, comparative performance, independent QA. They agreed simple scoped invalidation + snapshot is the conservative control; a typed delta endpoint is a separately gated experiment to meet the user's goal of sending only changed records. Neither transport nor cache may override server authority.

1. Stable static layout, reserved placeholders of matching dimensions, critical data first, deferred detail on explicit view; prioritize by impact on interface rather than byte size alone. Keep shell and drafts through refresh, avoid full page remounts.
2. A visible, current, authorized projection owns a single read-only, same-origin SSE connection. No global broadcast, background hidden-page polling, or cross-page prefetch. Abort pending work, close stream, discard inactive records upon exit or owner/auth change. A hidden document closes/aborts; resumable public mounted content is visibly stale until validated. Sensitive views clear instead; no persistent private cache.
3. Server writes data and scoped change revision in the same database transaction, emits after commit. Snapshot consists of coherent data plus revision; SSE carries scoped revision only. It is a hint, not the data or authority. Scope is allowlisted and bound to authorization server-side; do not assume client route proves permission.
4. Current projection delta consists of typed allowlisted upserts and removal IDs, revision/base revision and total. Deterministic numeric ID order in this fixture; arbitrary user sorts/filters need authoritative ordering/membership. Validate complete result before any mutation, no arbitrary JSON patches/URLs/HTML. Missing cursor, gap, inconsistency or expired retention falls back to scoped snapshot. No cursor advanced on receipt alone; the applied revision advances on successful commit only.
5. One active latest-wins read, bounded work queue, finite retention/backoff, stale/reconnect indicators. No localStorage/indexedDB or cache persistence in the experiment. HTTP revalidation for optional public resources (prior ETag 304 experiment) remains distinct; private reads no-store, and mutations always authorized by server with current values.
6. Server validates sessions/scope at connection/read and before emission; use server-issued opaque scope/cursor binding in production. Protect against redirects, malformed SSE/bounded parser abuse, leaked tenant metadata, stale auth, prototype pollution, unsafe render, connection flooding and slow clients. Fixture test cookies do not substitute for production authentication, origin/CSRF protection, authorization/observability or distributed event delivery.

## Learned patterns, not copied implementations

- React lifecycle synchronization with cleanup and stable keys: https://react.dev/reference/react/useEffect and https://react.dev/learn/preserving-and-resetting-state
- Vue composables and owner-bound watcher cleanup: https://vuejs.org/guide/reusability/composables and https://vuejs.org/guide/essentials/watchers
- Svelte fine-grained effect lifecycle: https://svelte.dev/docs/svelte/lifecycle-hooks and https://svelte.dev/docs/svelte/$effect
- Angular component destruction and dependency-tracked signals: https://angular.dev/guide/components/lifecycle and https://angular.dev/guide/signals
- TanStack Query separates freshness and retention, supports targeted invalidation and cancellation: https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults and https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation
- SSE protocol and security: https://html.spec.whatwg.org/multipage/server-sent-events.html ; https://fetch.spec.whatwg.org/ ; https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html
- Transactional notification and listener startup: https://www.postgresql.org/docs/current/sql-notify.html and https://www.postgresql.org/docs/current/sql-listen.html ; SQLite WAL snapshots: https://www.sqlite.org/wal.html

## VeloDom-specific lifecycle

Exact PR5 source uses shallow reactive state and synchronous subscribers. Keyed loops reuse row DOM only with stable key **and item identity**. Validate before mutation, maintain row identity for changed/unchanged IDs, publish a new top-level array once for a batch, keep draft state separate. Use page owner signal and cleanup and explicitly pause hidden/hash-inactive routes (`vd-if` hides without unmount). Do not use `refetchPageData` for a live delta since it commits automatically before an app-level revision check; use fenced app-owned fetches. No core change until an actual reusable gap is proven and size/security/regression gates pass.

## Acceptance

Compare five production builds, same data trace, CSS shell, endpoints/transport, authorized scope, visible projection and active lifecycle. Compare snapshot-control with delta, not a strawman full-database refetch. Verify exact server state, visible-only changes, deletion/membership, races, out-of-order revisions, reconnect, auth revocation, and disposal; preserve input identity, draft and scroll; record bytes including stream framing, requests, cold/mobile and warm readiness, mutation delay, CLS, heap/connection growth and actual failures. Absolute zero RAM or network is not possible; bounded memory and no inactive work are the goal. A larger initial bundle or weaker freshness is unacceptable without quantified justification. Results are specific to this fixture and environment.
