---
page: features
id: auth
label: "Authentication"
order: 8
eyebrow: "08 · authentication"
---

## Authentication is an optional provider, never a substitute for backend authorization.

Register one or more providers at bootstrap, then declare route policy where it is needed. A server-session provider is the recommended production boundary; the localStorage provider is intentionally for demos and prototypes only.


<!-- code-meta: {"title":"src/main.js","label":"server session provider"} -->
```js
import { createServerSessionAuthProvider } from "velodom";
import { mountVeloDom } from "velodom/vite";

await mountVeloDom({
  auth: {
    defaultProvider: "server",
    providers: {
      server: createServerSessionAuthProvider({
        sessionUrl: "/api/auth/session",
        credentials: "include"
      })
    }
  }
});
```


<!-- code-meta: {"title":"src/api/routes.js","label":"route policy"} -->
```js
export default {
  "profile.read": {
    handler: readProfile,
    auth: true,
    authRedirect: "/login"
  },
  "posts.update": {
    handler: updatePost,
    auth: "server",
    roles: ["editor", "admin"]
  }
};
```


<!-- vd-html -->
<div class="callout"><strong>Security boundary:</strong> the provider improves client UX and request coordination. The server must still verify the session, role, CSRF policy, and resource ownership.</div>
<!-- /vd-html -->


The repository's `examples/velodom-store` runs a separate local HTTP fixture for sessions, catalog quotations, administration, and mock order status. It demonstrates tenant/owner denial, session expiry, CSRF checks, authoritative currency/price/stock/tax, and duplicate-write protection. Run `npm run dev:store` from the source checkout and open `/sign-in`. Mock orders never charge money. Production credentials and provider event verification belong to your backend.
