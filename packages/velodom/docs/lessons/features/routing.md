---
page: features
id: routing
label: "Routing"
order: 5
eyebrow: "05 · navigation"
---

## Folder paths become predictable client routes.

Nested folders map to nested routes and bracket folders map to params. VeloDom also supports route config overrides, guards, query values, route metadata, focus management, scroll restoration, hashes, and opt-in link prefetch.


<!-- code-meta: {"title":"routing by convention","label":"folders first"} -->
```text
src/pages/
├── home/index.html            → /
├── blog/index.html            → /blog
└── blog/posts/[id]/index.html → /blog/posts/:id

<a href="/blog/posts/html-first" vd-nav>Read article</a>
<a href="/features#requests" vd-nav>Jump to requests</a>
```


<!-- code-meta: {"title":"src/pages/account/config.js","label":"page guard"} -->
```js
export default {
  meta: { requiresLogin: true },
  async beforeEnter({ to, from }) {
    const signedIn = await readSession();
    return signedIn ? true : "/login";
  }
};

// true / undefined → continue
// false            → block
// "/login"         → app-relative redirect
```


<!-- vd-html -->
<div class="callout"><strong>Guard order:</strong> global <code>router.beforeEach</code> functions run before the matched page's <code>beforeEnter</code>. Guards require app-relative destinations. Route dictionaries ignore prototype-sensitive keys; private data still needs server authorization.</div>
<!-- /vd-html -->


<!-- vd-html -->
<div class="callout"><strong>Same-page hashes:</strong> the router updates history, scrolls and focuses without remounting, then emits <code>hashchange</code> for route-aware UI.</div>
<!-- /vd-html -->

Initial mounting without a hash preserves your scroll position, even when components finish loading later. Subsequent page changes reset to the top; Back/Forward restores saved positions. An initial hash URL still opens its matching section.
