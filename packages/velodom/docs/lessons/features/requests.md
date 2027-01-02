---
page: features
id: requests
label: "Requests and forms"
order: 6
eyebrow: "06 · data and forms"
---

## Keep common request UX declarative; keep business rules in src/api.

File routes and explicit registries produce named handlers. `vd-request` accepts route names, never URLs or transport overrides in HTML. The handler chooses its HTTP(S) API; use a configured HTTP client and validated/encoded inputs. JSON transport rejects ambiguous URLs and credentials in URLs, preserves native Request inputs, and rejects redirects by default. Routes, auth, middleware and hooks belong to the app. Retry/cache/validation are opt-in.


<!-- code-meta: {"title":"list request","label":"loading + error + empty + success","recipe":"request-list"} -->
```text
<button
  type="button"
  vd-request="catalog.list"
  vd-target="productsResult"
  vd-auto-state
>Load products</button>

<p vd-show="productsLoading" aria-live="polite">Loading products…</p>
<p vd-if="productsError !== ''" role="alert">{{ productsError }}</p>
<p vd-if="!productsLoading && productsError === '' && productsResult?.items?.length === 0">No products found.</p>
<ul vd-if="!productsLoading && productsError === '' && Boolean(productsResult?.items?.length)">
  <li vd-for="product in (productsResult?.items || [])" vd-key="product.id">
    {{ product.name }}
  </li>
</ul>
```


[Run the local request example →](/playground#request)

### Progressive forms keep native HTML as the baseline.


<!-- code-meta: {"title":"native form + opt-in enhancement","label":"server owns policy","recipe":"progressive-form"} -->
```text
<form action="/contact" method="post" vd-form vd-validate>
  <label>
    Email
    <input name="email" type="email" aria-describedby="email-error" required>
  </label>
  <small id="email-error" vd-form-error="email"></small>
  <button type="submit">Send</button>
  <p vd-form-status aria-live="polite"></p>
</form>
```


Use `vd-form` for action/FormData or `vd-request` for a named route, not both. Enhanced forms honor submitter overrides, block GET passwords, and allow only same-origin HTTP(S) actions/redirects unless developer code specifies exact `allowedActionOrigins` or `allowedRedirectOrigins`. Prefer JSON redirects; `followHttpRedirects` is an explicit trusted-backend opt-in. Native fallback and server authorization/CSRF still need application policy. Multipart files and accessible server errors are supported; abort cannot undo a server write. A pending enhanced form cancels duplicate native submit events; backend idempotency is still required where appropriate.

### Editing shared records needs an explicit revision.


<!-- code-meta: {"title":"recoverable update","label":"draft survives failure"} -->
```text
<form vd-validate vd-request="admin.updateProduct" vd-target="saveResult" vd-auto-state>
  <input name="name" vd-model="draft.name" required minlength="3">
  <input type="hidden" name="expectedRevision" vd-value="draft.revision">
  <button type="submit" vd-bind:disabled="saveLoading || !dirty">Save</button>
  <p vd-if="saveError !== ''" role="alert" tabindex="-1">{{ saveError }}</p>
</form>
```


Failed writes preserve drafts. The [Store admin source](https://github.com/NadiaSalah/VeloDom/tree/main/examples/velodom-store/src/pages/admin) shows reload, focus restoration, validation, dirty-draft guards and bulk confirmation.


[Try the optional multi-step and repeatable-field lesson →](/forms)


### CRUD: authorize each operation on the backend.

Keep drafts separate. After a confirmed write, invalidate affected data and explicitly refetch. Report refresh failure separately; retry the read, not the write. Retrying mutations requires server idempotency or status recovery.
