---
page: features
id: directives
label: "Directives"
order: 3
eyebrow: "03 · templates"
---

## Directives add behavior without replacing HTML.


Preferred `vd-*` syntax is compiled and source-checked. Text interpolation is ideal for inline text; use `vd-text` when an element owns the whole value. Legacy `data-vd-*` input remains compatible for older templates.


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


<!-- vd-html -->
<div class="callout"><strong>Expression boundary:</strong> VeloDom parses expressions into an AST instead of using <code>eval</code> or <code>new Function</code>. Keep complex business logic in the page or component script.</div>
<!-- /vd-html -->


Use `{{ title }}` inside a sentence and `vd-text="title"` for an element's whole text. Use `vd-nav` for app navigation and `vd-bind:href` to compute the link attribute; combine them for a dynamic app link. Move arrow functions and multi-step logic into the script's `init()`.
