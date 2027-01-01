---
page: features
id: auth
label: "Authentication"
order: 8
eyebrow: "08 · authentication"
---

## Authentication is an optional provider, never a substitute for backend authorization.

Register providers at bootstrap, then declare route policy. The built-in server-session provider validates its HTTP(S) URL, uses no-store and rejects HTTP redirects. The localStorage provider is for demos only.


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
<div class="callout"><strong>Security boundary:</strong> auth redirects must be app-relative, and session destinations belong in trusted app configuration. The server still verifies session, role, CSRF and resource ownership.</div>
<!-- /vd-html -->


The repository's `examples/velodom-store` runs a separate local HTTP fixture for sessions, catalog quotations, administration, and mock order status. It demonstrates tenant/owner denial, session expiry, CSRF checks, authoritative currency/price/stock/tax, and duplicate-write protection. Run `npm run dev:store` from the source checkout and open `/sign-in`. Mock orders never charge money. Production credentials and provider event verification belong to your backend.
