# Public data cache lab (application-owned)

A local, deterministic HTTP fixture exercises **the installed packed VeloDom**
through public APIs `createRequestCache`, `requestJson`, and `createApp`.
Chromium separately proves ordinary HTTP cache revalidation. No VeloDom
runtime/compiler source is altered. The server is a test fixture, not a
production backend: its simulated mutation endpoint is intentionally local,
unauthenticated, and has no real data or privileges.

## Run

From this folder, run:

```sh
./test.sh ../artifacts/base/velodom-1.0.1.tgz
```

Or pass a full path to any build tarball whose APIs are compatible. The
existing workspace dependencies are used: Node 24, happy-dom in `../repo`,
Playwright and Chromium in `../../velodom-benchmark/shared`. The script only
extracts the supplied package into local node_modules, uses an ephemeral
loopback port, runs assertions, and generates results.json with the exact
tarball SHA-256 in package-fingerprint.txt. No npm publish/install or remote
calls. Browser tests exercise the bundled public JSON helper itself, not a
mock. The test runner's fake application clock advances memory TTLs
deterministically without modifying real server/browser cache time.

## Design and ownership

| Mechanism | Owner | Policy |
|---|---|---|
| `createRequestCache({ttlMs: 1000, maxEntries: 16})` | Explicit VeloDom API | In-memory GET reuse and concurrent coalescing. Anonymous public catalog only, `credentials: "omit"`. Time-limited. |
| `cache.clear("GET " + url)` | Application | Called only after confirmed successful mutation; then UI explicitly refetches. Clear is not automatic write detection. |
| Page module `cache: {maxAgeMs: 1000}` | Explicit VeloDom API | Page-local public loader cache, navigation reuse. Not coupled to HTTP response headers; don't apply to private data. |
| `app.invalidatePageData("home"); await app.refetchPageData()` | VeloDom + app | Invalidation itself does not fetch. Explicit refresh coalesces and updates data without remounting or losing local draft. |
| `requestJson("/validated", {credentials:"omit", cache:"no-cache"})` | Browser + backend | Browser's HTTP cache stores a public validator, revalidates on every request. Server supplies stable ETag calculated from representation and `Cache-Control: public, max-age=0, must-revalidate`. Matching validator yields 304 without body; browser supplies original representation to Fetch. Changed validator returns full 200 body. |

`requestJson` treats a raw 304 as non-successful. Do not hand-write
`If-None-Match` in the generic JSON helper and expect it to reconstruct
payloads. In Node's built-in fetch, no browser HTTP cache exists. This lab
demonstrates the browser-managed alternative with actual HTTP requests,
without adding custom validator state or changing generic behavior. The
native request cache respects no-store/no-cache and explicit transport
policies; it does not retain a validator or special-case 304.

## What to adopt

For safely stale public reference data (editorial text, categories, static
catalog descriptions), choose *one* in-memory freshness layer per use case.
If stacking page and request caches, coordinate TTL and both invalidations;
a page cache can otherwise hide expired request data, and a refetch can hit
a still-fresh lower-level cache. Every write flow needs explicit app-owned
invalidation on confirmed success, then refresh; don't claim the app detects
arbitrary remote changes without a network check. Use HTTP ETag for public
content that needs server confirmation each visit: fewer transferred body
bytes, not fewer HTTP requests. A server push/invalidation scheme is a
separate application protocol.

Never cache authentication, sessions, orders, cart, prices, personalized
stock/availability, checkout or credential-bearing reads by default.
For these, use direct requests with `cache: "no-store"`, server
`Cache-Control: no-store`, and normal backend authorization. Keep application
caches anonymous with omitted cookies and no Authorization. The page loader
cache is an explicit app promise of public cacheability; it cannot infer
the HTTP policy of arbitrary return data. Browser HTTP cache policy and
service-worker caches are separate layers; do not override privacy headers.

A confirmed mutation doesn't necessarily mean a delayed earlier read should
update UI: VeloDom's cache fences invalidated completion writes but may
return old results to the original awaiting caller. Use ownership/cancellation
and route/account/version checks for displayed state. Failed reads are not
cached, and failed mutation should not clear existing public entries merely
because an attempt was made. Do not persist stale data or serve it on error
unless explicitly designed and safe for this public content.

## Measurements

The JSON records server-observed requests, status, ETag request header and
uncompressed response **body bytes only** (not request headers, HTTP response
headers, gzip, TCP/TLS, or full transferred bytes). A 304 is not a zero-byte
network operation. The local fixture is a correctness and mechanism check,
not a general latency/throughput benchmark or comparative framework ranking.
No service worker, browser extension, remote third party, or database.
