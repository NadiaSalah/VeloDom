# Local live-data backend contract

`server.mjs` is a deterministic Node 24 `node:sqlite` fixture, not production authentication or distributed CDC. It seeds two isolated tenants, 1,200 Atlas-style products each. Fixture cookie `live_session=alice` selects tenant A; `bob` selects B; `limited` selects A with access only to catalog-home. Real applications replace fixture session mapping with their existing authentication and authorization. No browser-accessible mutation/test-control endpoints.

```js
import {createLiveServer} from './server.mjs';
const backend = createLiveServer({dist: './dist', dbPath: ':memory:'});
await new Promise(ok=>backend.server.listen(0,'127.0.0.1',ok));
backend.commitMutation({tenant:'A',kind:'update',id:1,changes:{stock:7}}); // direct harness only
await backend.close();
```

Scopes `catalog-home` (default), `catalog-office`, `catalog` (all), `detail-1`. Catalog projections are top 24 ID-sorted authorized rows and authorized matching count; detail is ID 1 with description. The revision begins at 1 and increases only when that exact tenant/projection changes. Four fixed bounded projections, not arbitrary unbounded custom queries.

- `GET /api/live/snapshot?scope=catalog-home`: `{scope,revision,data:{items:[{id,name,category,price,stock,rating}],total}}`; detail also `description`.
- `GET /api/live/delta?scope=catalog-home&after=1`: `{kind:'delta',scope,baseRevision,revision,upserts:[rows],removed:[ids],total}`. Exact projected-row diff from retained base to current snapshot; filter membership and pagination-boundary shifts accounted for. If cursor stale/expired/missing/future: `{kind:'reset',scope,revision,data:{items,total}}`, authoritative snapshot. Verify base and scope before applying; no arbitrary client patch paths.
- `GET /api/live/events?scope=catalog-home&after=1`: same-origin fetch SSE, immediate `event: invalidate` even equal revision or `event: reset` if history unavailable. `id: <revision>` and `data: {"scope":"catalog-home","revision":2}`. Subsequent invalidations only exact authorized projection changes, no row payload. The client reconnects using last applied revision. Latest invalidation covers intermediate changes because delta compares retained base to current; unavailable base resets. Comments heartbeat default 15s, bounded 5-minute lease.

Mutation + projection revision/history commit in one DB transaction; notifications only after COMMIT. Snapshot is one persisted coherent row, delta base/current read transaction. Rollback emits nothing. History max 128 entries per tenant/projection, 10 minutes eligibility; prune on change, expired entries not used. One-process notification is not distributed CDC. Multi-process deployments require a proper transactional outbox dispatcher or change feed.

Auth verified on every GET/stream setup and before each SSE event/heartbeat. Revocation closes the stream. Unknown/unauthorized scope, extra/duplicate query fields and tenant input yield generic 404; missing/invalid cookie401; bad cursor422; foreign Origin/fetch-site403. No CORS, no-store, same-origin resource policy. Max 64 total and 4 streams/session; close on slow-consumer backpressure. Fixture auth/origin checks not production CSRF/security guarantees.

Test harness: `commitMutation({tenant,kind:'update',id,changes})`, insert full `product`, delete id, `rollback:true` forces rollback; `disconnect({tenant,scope,token})`, `revokeSession(token)`, `restoreSession(token)`, `diagnostics()`. Direct diagnostics includes activeConnections,totalConnections,totalEvents,totalEventBytes (event frames only, excludes comments/HTTP headers), active connections. Runtime bounds configurable via `createLiveServer({historyLimit,historyTtlMs,heartbeatMs,leaseMs,maxConnections,maxPerSession})`; not public query parameters.

`node --test test/backend.test.mjs`: five real HTTP/SQLite/SSE test groups, see actual `backend-tests.log`. Tests cover auth and tenant isolation, membership/projection deltas, exact merge equality, rollback, persisted revision after restart, bounded resets, snapshot-to-subscribe race, connection cap, scoped event and revoke, malformed cursor/control routes.

Design references: [WHATWG SSE](https://html.spec.whatwg.org/multipage/server-sent-events.html), [SQLite WAL snapshots](https://www.sqlite.org/wal.html), [PostgreSQL LISTEN setup race](https://www.postgresql.org/docs/current/sql-listen.html), [NOTIFY commit delivery](https://www.postgresql.org/docs/current/sql-notify.html), [TanStack targeted invalidation](https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation). Not claims of integrations with these projects.
