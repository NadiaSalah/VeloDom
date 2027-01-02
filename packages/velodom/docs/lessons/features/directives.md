---
page: features
id: directives
label: "Directives"
order: 3
eyebrow: "03 · templates"
---

## Directives add behavior without replacing HTML.


Preferred `vd-*` syntax is compiled and checked; legacy `data-vd-*` remains compatible.


<!-- code-meta: {"title":"conditions and loops","label":"safe expressions"} -->
```text
<p vd-if="Boolean(user)">Welcome {{ user.name }}</p>
<p vd-else>Please sign in.</p>

<ul>
  <li vd-for="post in posts" vd-key="post.id">
    {{ post.title }}
  </li>
</ul>
```

<!-- code-meta: {"title":"binding and form model","label":"declarative UI"} -->
```text
<input vd-model="draft.title" aria-label="Title">
<a vd-bind:href="post.url" vd-nav>Read post</a>
<div vd-class="{ active: isActive }"></div>
<div vd-style="{ '--BrandColor': accent, color: 'var(--BrandColor)' }"></div>
<button vd-attr="{ 'aria-pressed': isActive }">Toggle</button>
```


ARIA booleans become `"true"` or `"false"`; use `null` to remove an attribute. CSS variables retain their case. [Try the accessible binding example.](/playground#bindings)

URL bindings allow relative/HTTP(S) URLs, mail/phone/SMS links, image data URLs, and media/download blobs in their respective contexts. Unsafe values remove the attribute. `vd-attr` rejects inline event attributes, `srcdoc`, and directive keys; use `vd-on:*` for events. Choose map keys in code and validate allowed URL destinations. This is not an HTML/CSS sanitizer.


<!-- vd-html -->
<div class="callout"><strong>Expression boundary:</strong> VeloDom parses expressions into an AST instead of using <code>eval</code> or <code>new Function</code>. It is not a security sandbox: expressions reach app objects, methods and DOM elements. Only compile developer-authored templates. State merges reject protected keys; validate nested API data.</div>
<!-- /vd-html -->


Use `{{ title }}` inline, `vd-text="title"` for whole-element text, and `vd-nav` with `vd-bind:href` for dynamic app links. `user?.profile.name` stops for a nullish user; `(user?.profile).name` ends that chain. Guard nullable profile separately. Put complex logic in `init()`.
