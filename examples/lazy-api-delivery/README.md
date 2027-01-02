# Optional application-owned lazy API handlers

Use the existing explicit registry when a large application has many rarely
used client-side handlers. Keep eager file discovery as the default. No new
VeloDom runtime API or production dependency is required.

Place the handler and its imports outside automatically registered nested
`src/api/` paths; for example `src/handlers/private-report.js`. Otherwise the
eager convention glob can already import the module even with an explicit
registry. Root-level `src/api/*.js` helpers are excluded from the convention,
except reserved `routes.js|ts` and `middleware.js|ts`. Copy `lazy-handler.js`
into your application (for example `src/lazy-handler.js`).

```js
// src/api/routes.js
import { lazyHandler } from "../lazy-handler.js";

export default {
  "reports.read": {
    roles: ["admin"],
    middleware: ["audit"],
    handler: lazyHandler(() => import("../handlers/private-report.js"))
  }
};
```

Configure the named middleware and auth provider as usual. Route names/import
specifiers stay static and developer-authored, never calculated from data or
HTML. The existing router checks auth, middleware and lifecycle before invoking
the wrapper; recheck the signal after loading code and before the handler call.
An already-started module evaluation cannot be undone. An abort stops the
handler invocation, not the browser's in-flight module fetch/evaluation.
Client authorization is not a confidentiality boundary: keep secrets and
authoritative permissions on your server, and no top-level network writes in
handler modules. The server independently authorizes requests.

The cached Promise represents only the module's function and is coalesced across
calls; each request still receives its own params, session, signal and result.
A failed import clears the wrapper's cached Promise, allowing another attempt;
native ESM/Vite may cache a failed module evaluation or an old missing chunk,
so retry is not guaranteed without a fresh deployment/reload. Handler failures
do not discard a successfully loaded function. This is not a policy for
replaying non-idempotent writes.

Run the isolated benchmark (after `npm run package:build`):

```sh
node tools/qa/lazy-api-registry/run.mjs
# Or use the exact tarball built for your release:
VELODOM_TEST_TARBALL=/path/to/velodom.tgz node tools/qa/lazy-api-registry/run.mjs
```

The benchmark uses two equivalent 64-handler fixtures; eager loads the named
file convention, lazy uses the explicit route registry with static imports.
The extra download/chunk lookup on the first cold request may outweigh savings
when most handlers are used immediately. Measure initial + deferred bytes,
first-request delay and real network patterns on your application.
