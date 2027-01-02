# Scoped live updates: fail-closed security design (proposed)

Status: AI security specialist design review of PR5 baseline, commit
`0b3540a`. No production claims, framework changes, or remote writes.

## Boundary and default

- Recommend a developer-opt-in, lifecycle-owned pull snapshot + push invalidation
  transport. Do not auto-subscribe from HTML/URLs or expose arbitrary remote
  patches. Same-origin fetch streaming SSE is preferred over native EventSource:
  EventSource follows HTTP redirects and manages reconnects/cursor automatically;
  fetch lets the application enforce redirect errors, credentials, response
  status/MIME, byte limits, cancellation and applied-revision semantics.
- A typed, whole-record upsert/removal optimization may be tested separately
  against the identical authorized dataset and full-refetch oracle, never implied
  safe for arbitrary app state. No unrestricted RFC 6902 JSON Patch, remote
  JavaScript, expression evaluation, HTML, CSS, navigation or network destinations.
- Client authorizations are UX only. The server is the reference authority for
  principal, tenant, resource, row/field projection, role and session expiration.
  A scope/resource/projection key in a request is merely a validated selector,
  never permission. Unauthorized users must receive neither data nor metadata
  about other accounts, including version, ID, activity timing or error details.
- An established same-origin session, not a user-provided principal/header/token
  or client-computed ID, determines scope. Use HTTPS in production (loopback
  HTTP only in the local test). Use secure, HttpOnly, appropriately SameSite
  session cookies; never serialize bearer tokens or credentials into live URLs,
  history, logs or storage.

## Existing PR5 compatibility

- `packages/velodom/src/requests/http-client.ts`: `requestJsonWithResponse`
  validates URL and defaults redirect errors; it consumes the full response as
  JSON and is **not** a streaming transport. Do not relax or overload it.
- `requests/http-client-configured.ts`: configured API base validates segments,
  blocks encoded separator/traversal/double-encoding/credentials, and forces
  `redirect: "error"`; CSRF token reader applies to unsafe methods.
- `requests/auth.ts`: server-session helper uses `cache: "no-store"`,
  `redirect: "error"`, credentials and abort signal. Existing localStorage auth
  provider is explicitly demo-only, not a tenant security boundary.
- `shared/path.ts`: `requireRequestUrl` blocks relative URLs resolving to
  external document base but intentionally permits explicit HTTP(S) absolute URL.
  A live endpoint needs stricter policy: statically registered root-relative
  canonical path, resolved against location.origin (not document.baseURI);
  exact origin check and HTTP(S) scheme; pass the validated absolute URL to fetch.
- `shared/object.ts`: isPlainObject checks prototype, not recursive schema.
  request-router checks prototype-sensitive params at top level; stream payload
  must use dedicated exact field/schema validation, not generic spread/merge.
- `page-data-runtime.ts`: existing owner-specific invalidation/refetch avoids
  remounts. Integrate by active owner, not global invalidate or private cache.

## Transport

Only a trusted application registration chooses the endpoint, dataset and
snapshot function. No user input or event field controls a URL. Require single
leading slash, nonempty canonical ASCII path segments, reject dot segments,
encoded slashes/backslashes/percent/control, ambiguous encoding, username/
password, fragments and URL query credentials. If future query selectors are
required, construct from validated bounded allowlisted values in developer code.
Use `fetch(canonicalUrl, { method:"GET", mode:"same-origin", credentials:"same-origin",
cache:"no-store", redirect:"error", signal, headers: { Accept:"text/event-stream" }})`;
a fixed application-specific request marker can strengthen cross-origin defense.
No caller may override redirect/mode/credentials from event or template data.

Accept exactly HTTP 200 and media type text/event-stream (case-insensitive,
allow standard charset parameter). Reject body absence/redirected response or
unexpected final URL even if transport ignored settings. Do not read arbitrary
error bodies into logs/UI. `401/403` is terminal for that owner, abort and clear
private displayed/pending data, not retry. `204` explicit stop; `429`/network/
eligible 5xx transient errors use bounded jittered backoff and capped attempts.
Other protocol/schema failures close/fail closed; resync at most by explicit
controlled snapshot, not an infinite retry loop.

SSE GET is read-only and must not mutate session or application records.
Same-origin-only server: no ACAO wildcard, no reflected CORS or credentialed CORS.
Reject supplied foreign/null Origin; reject `Sec-Fetch-Site: cross-site` and
`same-site` for this same-origin-only feature. Ordinary same-origin GET may omit
Origin; when Fetch Metadata absent, require fixed application request marker and
server-side authentication. Header spoofing by nonbrowser clients is not auth.
Unsafe mutation endpoints remain independently protected by server-side CSRF
token and Origin verification; CORS and SameSite are defense in depth, not auth.

Server response for stream and authenticated snapshots:
`Cache-Control: private, no-store`, exact `Content-Type: text/event-stream; charset=utf-8`
(stream), `X-Content-Type-Options: nosniff`, no compression/proxy buffering for
streams, disconnect handling and appropriate heartbeat. No service-worker
cache or shared memory/storage for private data. Avoid logging raw events,
scope IDs, cursors, cookies, URLs with sensitive parameters, and auth details.

## Parser and resource bounds

Bound per read/line/event/frame bytes (e.g. max 16 KiB frame, 4 KiB line if
compatible with record schema), total parser scratch buffer, max list/ops/field
length, nesting depth, ID length, event rate and heartbeat/read deadlines.
Never accumulate an entire stream. Standard UTF-8 streaming decode, CR/LF/CRLF
split across chunks, optional BOM only at beginning; discard unterminated event
on disconnect. Malformed UTF-8/JSON, unexpected event types, oversized fields,
unknown envelope properties or invalid IDs/versions cannot mutate state.
Do not follow server-supplied retry delays unboundedly; own min/max jittered
retry. On parser failure close/cancel reader and drop scratch. On application
backpressure coalesce invalidations to bounded high-water mark; if delta queue
would overflow discard it and schedule fresh authorized snapshot, not memory
growth. Cap active streams per app/owner and server per session/principal/IP,
plus global subscriber count, stream lifetime, frame/rate, pending bytes and
slow-client write backpressure. Heartbeat lease checks must terminate revoked
or expired sessions even when no business event occurs.

## Scope, versions, reconnect, and lifecycle

- Server per-authorized dataset scope version/epoch; do not use global order,
  database sequence or cross-tenant cursor. Snapshot reads rows and revision
  atomically; commit updates plus revision/outbox atomically, then publish.
  Public dataset revision increments only for public change and cannot be
  influenced by private-version increments. Opaque scope epoch identifies
  dataset reset/server restart, not user credentials.
- No replay in initial design: reconnect reauthenticates and obtains full
  authorized current snapshot. Establish stream and receive a version/epoch
  handshake; ensure a snapshot taken before the stream opened cannot invisibly
  miss a change. With stream active, track bounded highest dirty revision during
  snapshot; if snapshot < dirty, schedule one controlled followup refetch.
  At most one snapshot in-flight per owner plus one dirty high-water mark;
  no infinite immediate refetch without a rate cap.
- Duplicate/decreasing revision for same active auth epoch is ignored or
  treated as protocol error according to explicit contract. Gaps, epoch reset,
  missing base, reconnect, uncertainty or overflow trigger full authorized
  snapshot, never blind partial apply. Snapshot must not regress observed
  applied revision or old auth epoch. If a later event arrives during a
  snapshot, do not clear the dirty mark until snapshot revision covers it.
- Any future replay token must be opaque/bounded and scoped cryptographically
  or server-side to principal+tenant+projection+auth epoch, never used across
  users or in URL. Reauthenticate/reauthorize before replay, filter to current
  projection and cap replay; expired/unrecognized/gap cursor => reset. Never
  trust client Last-Event-ID as a permission grant.
- Stream owner has immutable subscription identity, route owner AbortSignal,
  session/auth generation, and monotonically incremented local attempt token.
  On navigation, route disposal, logout, tenant switch, membership/role
  revocation or app destruction, synchronously invalidate generation, abort
  stream and snapshot, cancel pending retry/timer, discard queue and private
  dataset/version. Check owner + generation + attempt again immediately before
  every publication/state commit, even if fetch/reader ignored cancellation.
  Re-read authorized snapshot for the new owner; do not persist old scope.
- On temporary network interruption within same valid identity, visibly mark
  stale and disable actions needing current server data until refreshed; never
  retain old identity's private rows. Preserve unrelated draft state; disable
  edits as needed, never overwrite unsaved drafts by global page replacement.
- Server checks current session/membership on connection, reconnection,
  before each publish/replay, and periodically while idle. Terminate subscriptions
  on revocation; do not continue a connection based solely on handshake auth.
  Snapshot GET separately rechecks row/field authorization. Log only safe
  aggregate diagnostic counts, not other scope event activity.

## Typed delta experiment (strictly optional)

A developer-registered dataset-specific codec validates an entire bounded
frame before commit: exact envelope keys, expected active scope/epoch,
safe nonnegative integer version/base, contiguous base+next, base matches
applied snapshot; arrays of bounded unique canonical IDs, disjoint removals
and upserts, exact safe row schema and known types/ranges. Copy explicitly
from allowlisted fields (including nested fields if any), not arbitrary
assignment/spread/prototype merges; reject unknown/protected keys and untrusted
paths. Strings are data, rendered via escaped text; no raw HTML/URLs or template
expressions. No unauthorized field even if hidden by client; server projects
authorized fields only.

Create candidate state in isolation, validate aggregate invariants and
projection membership/order/count, then commit once iff current owner/auth/
generation remains valid. Never apply half a failing frame. Compare resulting
canonical dataset against the unchanged full-snapshot oracle. If application
state cannot be derived from exactly that projection and revision, invalidate.
Default request/checkout and authoritative writes remain server-validated;
live client state is advisory only.

## Sources

- WHATWG HTML SSE: https://html.spec.whatwg.org/multipage/server-sent-events.html
  (EventSource redirect/reconnect semantics, event format, Last-Event-ID and
  final URL origin).
- WHATWG Fetch: https://fetch.spec.whatwg.org/ (cache, redirect, mode,
  credentials, origin and CORS constraints).
- OWASP HTML5 Security: https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html
  (SSE origin validation, URL validation, treating messages as data).
- OWASP CSRF Prevention: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
  (origin/Fetch Metadata and independent CSRF controls).

### Framework patterns (design inspiration, not security guarantees)
- React synchronizes an external connection via an effect, cleaning up old
  dependencies first; abort or ignore stale fetch results:
  https://react.dev/reference/react/useEffect and
  https://react.dev/learn/synchronizing-with-effects .
- Vue watchers provide cleanup for invalidated pending requests, registered
  synchronously before async work: https://vuejs.org/guide/essentials/watchers .
- Svelte lifecycle cleanup can be returned from synchronous onMount or attached
  to effect/owner disposal: https://svelte.dev/docs/svelte/lifecycle-hooks .
- TanStack Query favors targeted invalidation, background refetch for active
  observers and atomic updates over guessed normalized cache mutation:
  https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation .
  These patterns inform VeloDom owner-aware lifetimes but none replace backend
  session/tenant/field checks.

## Implemented fixture deviations and verification

The implemented fixture uses the four allowlisted projection names as bounded
query selectors (`catalog`, `catalog-home`, `catalog-office`, `detail-1`)
plus numeric `after` on delta/stream. They carry no identity or credential and
are authorized by server session and projection. Snapshot/delta total means full
matching count; visible row count is exactly min(total,24), or one for detail.
The server's retained materialized snapshots permit a typed delta spanning
several revisions from the exact applied base, not arbitrary version jumps.
The client verifies that base, entire schema and projection membership before
publication. A delta does not need to enumerate intermediate revisions if the
server proves its retained before/after comparison in the same authorized scope.
The actual local protocol strictly supports LF/CRLF and event/id/data/comment
frames rather than the complete generic SSE grammar.

See README.md and security-results.log for executable evidence and production
limitations. All fixture projections are tenant-private, including catalog;
hidden/disconnect clear and require reauthorization/resnapshot. Numeric cursor
and static session cookies are fixture mechanisms, not production credentials.
