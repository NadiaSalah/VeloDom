---
page: features
id: api
label: "API and middleware"
order: 7
eyebrow: "07 · application API"
---

## Keep handlers and business rules in visible application files.


VeloDom discovers a nested default export in `src/api` as a named route. Root API modules remain ordinary helpers, while an explicit `routes.js` registry is the escape hatch for policies such as middleware, roles, and custom names.


<!-- code-meta: {"title":"src/api/posts/get-one.js","label":"simple file route"} -->
```js
import { requestJson } from "velodom";

export default function getOne({ id }, { signal } = {}) {
  return requestJson(`/api/posts/${id}`, { signal });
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


Choose `vd-request` for a named browser route and automatic loading/error state. Use `requestJson` in a script for explicit sequencing, or `createHttpClient` to share a backend base URL. Network failures have status 0; handle 401/403 and 422 separately. Cancellation does not undo a write already accepted by the server.


For any HTTP backend, optionally configure one client in the application. Set the public `VITE_API_BASE_URL` in your environment; never put secrets in Vite variables. A generated development proxy can forward `/api` using `VELODOM_API_PROXY_TARGET`. Production proxy/CORS and CSRF enforcement belong to your server.


<!-- code-meta: {"title":"src/api/client.js","label":"independent backend"} -->
```js
import { createHttpClient } from "velodom";

export const api = createHttpClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL || "/api"
});

// In a handler: return api.request("posts", { signal });
```
