---
page: reference
id: requests
label: "Requests and auth"
order: 3
eyebrow: "03 · data boundary"
---

## Requests, middleware, and auth share one policy engine.


<!-- code-meta: {"title":"advanced request API","label":"velodom"} -->
```text
import {
  ApiError, VD_AUTH, VD_MIDDLEWARE, VD_REQUEST,
  createAuthRuntime, createServerSessionAuthProvider,
  defineRequestMiddleware, defineRequestRoute,
  normalizeAuthSession, requestJson, createHttpClient
} from "velodom";

export const audit = defineRequestMiddleware(async (context, next) => {
  const startedAt = performance.now();
  const result = await next();
  console.info(context.route, performance.now() - startedAt);
  return result;
});

const post = await requestJson("/api/posts/1");
```


Prefer the HTTP(S), no-store server-session provider over demo-only `createLocalStorageAuthProvider`. Named routes own transport; `requestJson` rejects unsafe URLs and automatic redirects by default, and `createHttpClient` restricts endpoints to a configured base. See [API and middleware](/features#api) for validated inputs.
