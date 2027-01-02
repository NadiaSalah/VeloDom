---
page: features
id: routing
label: "Routing"
order: 5
eyebrow: "05 · navigation"
---

## Folder paths become predictable client routes.

Nested/bracket folders define routes/params. Configure paths, guards, query, metadata, focus, scroll, hashes and opt-in prefetch.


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
<div class="callout"><strong>Guard order:</strong> global <code>router.beforeEach</code> precedes page <code>beforeEnter</code>. Use local paths; page overrides keep guards. Route dictionaries reject prototype keys; authorize data server-side.</div>
<!-- /vd-html -->


<!-- vd-html -->
<div class="callout"><strong>Same-page hashes:</strong> native or router-driven fragment-only history changes (including clearing) retain the page and data. Router-driven changes dispatch <code>hashchange</code>; native events are not duplicated. Path/query changes still run guards.</div>
<!-- /vd-html -->

Initial mounting without a hash keeps scroll; page changes reset to top. Back/Forward restores non-zero saved positions when no matching anchor takes priority; top needs no cache entry. Initial hash opens its section.
