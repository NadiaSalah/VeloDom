---
page: features
id: requests
label: "Requests and forms"
order: 6
eyebrow: "06 · data and forms"
---

## Keep common request UX declarative; keep business rules in src/api.

File route discovery and explicit registries both produce named request handlers. The browser can bind a request to a result destination and derive loading/error state. Middleware, auth providers, retry, cache, debounce, throttle, hooks, and validation remain opt-in.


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


The same list markup covers all four common states without manual loading/error assignments. The form remains usable HTML; the optional plugin adds native validation, status text, and accessible server field errors. Use `vd-form` for native action/FormData or `vd-request` for an application API route, not both on one form. A multipart file form keeps its native `enctype` and needs a real server; upload progress and resume are not built in. Pending enhanced forms abort when removed, but an accepted server write cannot be undone. The server still owns authentication, CSRF, validation, redirects, and authorization.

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


<!-- vd-html -->
<p class="mt-3">
        A failed request changes status, not <code class="inline-code">draft</code>.
        The VeloDom Store administration example adds an explicit reload action,
        focus restoration, server-style validation, an application-owned dirty
        draft guard for links and Back, a Save button enabled only after the
        application-owned <code class="inline-code">dirty</code> state changes,
        and a confirmed bulk action
        over the same catalog data used by the public pages.
        <a href="https://github.com/NadiaSalah/VeloDom/tree/main/examples/velodom-store/src/pages/admin" target="_blank" rel="noopener noreferrer" class="font-bold text-indigo-700">Read the complete admin source ↗</a>
      </p>
<!-- /vd-html -->


[Try the optional multi-step and repeatable-field lesson →](/forms)
