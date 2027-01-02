---
page: features
id: api
label: "API and middleware"
order: 7
eyebrow: "07 · application API"
---

## Keep handlers and business rules in visible application files.


VeloDom discovers a nested default export in `src/api` as a named route. Root API modules remain helpers; `routes.js` declares middleware, roles and custom names.


<!-- code-meta: {"title":"src/api/posts/get-one.js","label":"simple file route"} -->
```js
import { createHttpClient } from "velodom";

const api = createHttpClient({ baseUrl: "/api" });

export default function getOne({ id }, { signal } = {}) {
  return api.request(`posts/${encodeURIComponent(String(id))}`, { signal });
}

// The file path becomes: posts.get-one
```

<!-- code-meta: {"title":"src/api/routes.js","label":"explicit policy"} -->
```js
import { createPost } from "./posts.js";

export default {
  "posts.create": {
    handler: createPost,
    middleware: ["trimStrings"],
    auth: true,
    roles: ["editor", "admin"]
  }
};
```


<!-- vd-html -->
<div class="callout"><strong>Ownership:</strong> <code>src/api</code> is browser code. Keep database credentials, payment secrets, permission decisions, and authoritative business totals on a separately deployed backend. This folder organizes the calls to that backend.</div>
<!-- /vd-html -->


Nested discovery is eager. For many rare handlers, use a static registry with dynamic imports outside nested `src/api` and recheck abort after import. [Optional lazy API recipe](https://github.com/NadiaSalah/VeloDom/tree/main/examples/lazy-api-delivery): smaller startup, first-call loading cost; public code, not server authorization.

Use `vd-request` for named routes and `createHttpClient` for a fixed backend base. Validate and encode route inputs; the client rejects traversal and encoded separators, and does not follow HTTP redirects. `requestJson` accepts explicit HTTP(S) or safe relative URLs, not credential-bearing or ambiguous targets. Handle 401/403 and 422 separately; cancellation cannot undo a server write.


For any HTTP backend, optionally configure one client in the application. Set the public `VITE_API_BASE_URL` in your environment; never put secrets in Vite variables. A generated development proxy can forward `/api` using `VELODOM_API_PROXY_TARGET`. Production proxy/CORS and CSRF enforcement belong to your server.


<!-- code-meta: {"title":"src/api/client.js","label":"independent backend"} -->
```js
import { createHttpClient } from "velodom";

export const api = createHttpClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL || "/api"
});

// In a handler: return api.request("posts", { signal });
```
