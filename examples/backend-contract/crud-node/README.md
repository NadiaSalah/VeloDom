# Real local CRUD contract fixture (Node 24)

A separate localhost HTTP + SQLite test backend for VeloDom request and form integration. This is **not** shipped in the VeloDom npm package, is not a production service, and is not part of the default Node 20-compatible suite. Requires Node 24 (`node:sqlite`). No external service or real credentials.

```sh
node --test examples/backend-contract/crud-node/backend.test.mjs
DB_PATH=./crud.sqlite DIST_DIR=/path/to/built/frontend PORT=4500 \
  node examples/backend-contract/crud-node/server.mjs
```

A test harness can create an isolated server with an ephemeral port and in-memory DB, serve a packed-package VeloDom frontend from `dist`, and close it afterward:

```js
import {createCrudServer} from './server.mjs';
const backend = createCrudServer({dist, dbPath: ':memory:'});
await new Promise(ok => backend.server.listen(0, '127.0.0.1', ok));
// backend.server.address().port
await backend.close();
```

## Wire contract

Synthetic fixture cookies: `crud_session=alice` = tenant A editor; `bob` = tenant B editor; `viewer` = tenant A read-only. Test harness supplies the cookie; no public test-sign-in endpoint. A real app must replace these fixture identities/CSRF values with its production session and token policy.

- `GET /api/session` → `{user,role,csrf}` for the current authorized fixture session. Session-specific CSRF token, e.g. `alice-csrf-fixture`, never a production secret.
- `GET /api/items` → `{items:[{id,name,quantity,revision}]}`; optional `q` literal case-insensitive substring search (max 80 chars). A starts with Notebook ID 1 and Pencil ID 2, B with private folder ID 3.
- `GET /api/items/:id` → `{item}`; a missing or other-tenant item returns the same 404.
- `POST /api/items` JSON `{name,quantity}` → 201 `{item}`. Optional `X-Idempotency-Key` of 8–128 letters/digits/underscore/hyphen; scope is tenant + user + key. Same normalized inputs replay original item with status 200 and `Idempotency-Replayed: true`; changed inputs with same key return 409. After replay, read the current resource if needed; the original accepted response may have since become stale.
- `PATCH /api/items/:id` JSON `{name,quantity,expectedRevision}` → 200 `{item}` with incremented revision. `DELETE /api/items/:id` JSON `{expectedRevision}` → 200 `{id,deleted:true}`. Stale revision is 409 `{message,errors:{expectedRevision},item:<current authorized item>}` and performs no write.
- JSON writes require `X-CSRF-Token` matching current session, editor role, same-origin request, and `application/json`. Name is trimmed, 2–80 printable chars; quantity integer 0–999, no coercion of JSON strings. Unknown, protected and prototype-sensitive fields rejected. Body limit 16 KiB. Validation 422 `{message,errors}`, malformed JSON 400, unsupported content type 415, body too large 413, missing session 401, wrong role/token/origin 403. All API responses private no-store and no foreign CORS. Auth is rechecked after asynchronous body intake before mutation.

The separate native/progressive form endpoint `POST /forms/items` accepts URLencoded `{name,quantity,csrf,idempotencyKey?}`. Valid quantity strings are converted to integers; duplicate/unknown fields rejected. Enhanced fetch gets JSON `{message,item}`, 201/200 or safe field errors 422. Native document navigation (or HTML Accept) gets same-origin 303 `/` on success or escaped error HTML. It shares the same transactional create/idempotency/auth/CSRF policy. Use `vd-form` with the optional progressive plugin, or a separate named `vd-request` form for JSON routes; **do not combine both** on one form. The fixture intentionally does not implement multipart uploads.

## Race controls and evidence

`holdNextResponse({method,path})` is a direct test-harness method, not a browser API. It holds the response **after** the GET snapshot is captured or mutation commits; returns `{reached,release}`. A test can trigger a newer read, release an old one, or abort an HTTP write after the commit to verify that cancellation is not rollback. The test then reads the authoritative item or retries with the same idempotency key. `diagnostics().acceptedWrites` counts commits in this server instance; direct `revokeSession` and `restoreSession` support auth tests. All controls are unreachable through HTTP.

Backend test runner executes seven groups against real HTTP and temporary SQLite files: CRUD and restart persistence, auth/role/tenant/CSRF/origin denials, strict validation/content-type/body limits, persisted idempotency/replay, concurrent revision conflicts, URLencoded forms/native fallback, held stale response and post-commit accepted abort. Independent browser fixture uses this backend to test actual request/form bindings, not mocks. The backend tests alone do not establish that the browser compiler/runtime bindings pass; that evidence belongs to the packed-consumer browser test.
