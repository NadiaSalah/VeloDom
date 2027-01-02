# Scoped live delivery: application-owned example

This runnable **local fixture** demonstrates server-selected response envelopes
and fixed 25 ms batching, independent of VeloDom's core request, form, CRUD,
cache and page-data APIs. It is based on the scoped-live/adaptive lab, but it
does not include the device-adaptive scheduler: comparative measurements did
not establish a consistent benefit from that scheduler.

**Not production authentication or deployment infrastructure.** The sample
uses static fake identities and synthetic records, one process and SQLite.
It exposes read-only HTTP endpoints on an ephemeral loopback port during the
demo/tests; mutations and session revocation are direct test-harness calls,
not HTTP endpoints. No production credentials, private user records, public
server, analytics, persistent browser cache, or device probing.

## Run

Use Node 24 or a compatible Node release with built-in `node:sqlite`.

```sh
node examples/scoped-live-delivery/demo.mjs
node --test examples/scoped-live-delivery/test/*.test.mjs
```

No external installation required. The demo verifies identical final
projections for the fixed delta control and fixed-batch envelope candidate.
It prints actual uncompressed JSON body bytes; no latency comparison or
general framework performance claim. A 12-update synchronous burst is one
coalesced read in both arms.

| Scenario | Fixed delta | Fixed envelope |
|---|---:|---:|
| Sparse one-row change | 195 B | 195 B |
| Dense 24-row transaction | 2,308 B | 2,285 B |
| Burst (one coalesced read) | 196 B | 196 B |

These are response bodies in this exact fixture, excluding SSE, headers and
transport costs. Selection compares the actual serialized delta and reset
response **at the same endpoint**, not arbitrary URLs or compressed size.
Compression and server CPU may change the production tradeoff; the small
dense improvement is not a universal performance claim.

## Pattern

1. Authorize the session and scope **before** reading a projection, accepting
   a cursor or selecting a response. Scope, tenant and projection limits are
   server-owned; a client never selects another tenant. Read the coherent
   projection and revision from the same transaction.
2. Commit authoritative writes and revision changes atomically. Publish
   minimal invalidation notices only after commit. Use a bounded history;
   missing or expired revision history yields a reset snapshot.
3. The active owner initially reads a bounded snapshot, opens a same-origin
   SSE stream after the last **applied** revision, and coalesces notifications
   for a fixed 25 ms (non-sliding) window. There is at most one active read.
   With `mode: 'envelope'`, the delta endpoint receives
   `delivery=adaptive`; the server sends the smaller valid UTF-8 JSON delta
   or reset envelope. Use `mode: 'delta'` to disable envelope selection.
4. Validate exact response schema, scope, revision, membership and limits
   before applying. An old result cannot commit after a newer revision or a
   disposed owner. A failed delta may recover through an authorized snapshot.
5. Pause on hidden, stop on unmount/logout/account change, and reauthorize
   on reconnect. Private rows and cursor clear on pause/disconnect; terminal
   auth/scope failures clear sensitive drafts too. Do not retain private
   records in a page cache, service worker, localStorage or global cache.

The generic helper owns only IDs/revision and transport coordination, not
application row objects. In a VeloDom page, create it from the active mounted
scope using `ctx.signal` and `ctx.onCleanup(() => owner.stop())`. Integrate
`onCommit` with your own reactive state and keyed records; perform a single
validated synchronous commit, then return. Return `false` if your view
became hidden before commit so the cursor does not advance. Add a
`visibilitychange` listener that pauses while hidden, resumes on visible,
and remove it in cleanup. On auth/account change immediately stop and clear
the old view and all sensitive drafts; create a new owner with the new
identity generation. `isCurrent` should compare captured route/auth owner,
not read a shared globally mutable session. The helper must not be used to
replace backend authorization.

## Requests, forms and CRUD remain separate

Keep existing registered HTML requests, form submissions and CRUD handlers.
Do not send mutations through the live read endpoint. Perform actual server
authorization, CSRF protection for cookie-authenticated writes, validation,
transactional writes and idempotency where appropriate. A client abort or
refresh failure does **not** prove the server rolled back a write. Resolve
ambiguous outcomes with an authoritative read or an idempotency contract
rather than blindly retrying POST/DELETE.

After a **confirmed successful mutation**, invalidate any separate *public*
request-cache key with `cache.clear("GET /api/public-catalog")` and, if you
also use page data caching, `ctx.invalidatePageData("catalog")` followed by an
explicit owner refresh. Never confuse route names with URLs. If the write
succeeded but rendering or refetch failed, report those distinct outcomes.
Default request retries are zero; don't opt non-idempotent writes into
automatic retries without server idempotency guarantees. For private values,
use direct requests and backend `Cache-Control: no-store` instead. Do not
stack two caches unless both expiry/invalidation policies are coordinated.

A separate public reference-data cache can deliberately use
`createRequestCache({ ttlMs: 5000, maxEntries: 40 })` and
`credentials: "omit"` with server-declared cacheable public responses. That
is not this private live fixture. Browser-managed HTTP ETag revalidation is
also separate from this protocol.

## Production review checklist

Replace the fixture identities with actual session/principal and tenant
authorization, strict HTTPS/CORS/CSRF and revocation, server-issued scoped
identity/epoch if account switches are possible, distributed transactional
outbox and rate/backpressure policies. Use deployment-appropriate proxy
timeouts, resource limits, security monitoring, and retry jitter. Test
revocation, denied scope, stale/duplicate events, dropped connections,
failed mutations, abort races and bounded memory on your own deployment.
The sample's fixed read batch is not a universal latency guarantee; network,
server, browser scheduling and retries are separate.
