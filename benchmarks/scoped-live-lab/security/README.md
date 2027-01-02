# Adversarial security checks

Run with Node 24+ from the lab:

```sh
node --test security/backend.test.mjs security/helper.test.mjs security/integration.test.mjs
```

All three suites use the actual common backend or actual common helper;
helper transport adversarial cases supply crafted responses using real Node
Response/ReadableStream implementations. The integrated test uses the real
HTTP server, two distinct fixture session cookies, and both delta and snapshot
owners. No test accesses external websites, account data, or deploys code.

## Verified result

46 tests passed, 0 failed/cancelled/skipped. See `security-results.log`.
Tests cover:

- Backend: missing/unknown/duplicate cookie, restricted role, forged tenant and
  malformed/duplicate selector, foreign/null/same-site origin, no CORS, no public
  writes, no-store, strict cursor, per-tenant and projection revision isolation,
  rollback, connection caps, revocation, retention reset and lease expiration.
- Helper: UTF-8 and fragmented CRLF parser, wrong scope, malicious/unknown
  fields, URL injection, prototype key, unsupported event and retry override,
  duplicate SSE field, invalid JSON, safe integer revision, oversized/truncated/
  invalid UTF-8 input, abort between callbacks in a single chunk, bounded row
  payload/count/order, invalid stock/foreign category/duplicate ID, whole-delta
  rejection with authorized snapshot recovery, old-owner ignored abort, private
  hidden/disconnect clear, 401 terminal, same-origin/no-store/no-redirect,
  external document base ignored, wrong final destination, exact status and MIME.
- Integration: both tenant scopes initially render authorized rows, tenant A's
  mutation leaves B's payload/revision/request count unchanged, Alice revocation
  clears current rows, Bob hidden pause drops rows and does no requests on
  mutation, authorized resume reads current state, zero remaining connections.

## Limits and production gates

This is an application-owned local lab. The server uses static fixture cookies,
HTTP loopback and a single-process SQLite store; it is not a full production
session, CORS deployment, CSRF mutation facility, distributed outbox, audit or
penetration-test system. There are **no public mutation endpoints**; direct
fixture mutations do not prove a production CSRF implementation. Both catalog
and detail rows are tenant-private and clear on hidden pause/disconnect by
default. Production needs server-side auth/role change notifications, current
scope projection checks on every request and publish, trusted configured
application origin (not untrusted proxy/Host), secure cookies/TLS, independent
rate controls, bounded queues/backoff with jitter and real lifecycle/browser
validation. A malicious same-origin script/XSS already has application
authority; use CSP and strict text rendering and prevent injection.

The wire protocol deliberately restricts SSE fields to `event/id/data` and
comments with LF/CRLF rather than implementing the entire general-purpose
EventSource grammar. Cursor is a bounded numeric per-projection revision in the
fixture; production reconnect tokens should be scope/epoch-bound and opaque if
exposed beyond the authenticated route. The delta response can coalesce
multiple retained versions provided its base matches the applied projection and
the server computes the exact authorized before/after difference; otherwise an
authoritative snapshot/reset is required. No arbitrary patch support.
