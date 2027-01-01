---
page: features
id: pages
label: "Pages and state"
order: 2
eyebrow: "02 · authoring"
---

## Pages stay visible and close to their policy.


Folder mode is the default for a growing feature. The optional `.vd` format co-locates template, script, style, and config without replacing folders. Both use the same compiler and runtime contracts.


<!-- code-meta: {"title":"folder mode","label":"route feature"} -->
```text
src/pages/about/
├── index.html   # template
├── script.js    # state + lifecycle
├── style.css    # scoped presentation
├── data.js      # optional page data
└── config.js    # path, layout, guards, SEO
```

### Shallow state is the shortest path to interaction.


Export plain defaults for simple behavior. Move multi-step work, async logic, event subscriptions, and cleanup into `init()`. Page hooks read route parameters and query values through `ctx.params` and `ctx.query`, not top-level hook arguments.


<!-- code-meta: {"title":"src/pages/counter/","label":"state + event"} -->
```text
<!-- index.html -->
<h1>{{ title }}</h1>
<button vd-on:click="count++">Count: {{ count }}</button>

// script.js
export const state = {
  title: "Hello VeloDom",
  count: 0
};
```


[Try reactive state in the playground →](/playground#state)
