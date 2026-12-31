---
page: features
id: components
label: "Components"
order: 4
eyebrow: "04 · composition"
---

## Components and layouts are application-owned HTML.


Components are discovered from `src/components`. Use props for input, slots for markup composition, refs for deliberate parent-to-child commands, and `expose` for the child API. Layouts let groups of pages share navigation and footer shells without adding them to Core.


<!-- code-meta: {"title":"component use","label":"props + slots + ref"} -->
```text
<vd-component
  name="blog/post-card"
  vd-props="{ post: featuredPost }"
  vd-ref="featuredCard"
>
  <vd-child name="footer">Saved by the editor</vd-child>
</vd-component>

// parent script.js
state.openFeatured = () => {
  state.components.featuredCard?.open?.();
};
```


<!-- code-meta: {"title":"src/layouts/default.vd","label":"shared shell"} -->
```text
<template>
  <vd-component name="nav"></vd-component>
  <vd-page></vd-page>
  <vd-component name="footer"></vd-component>
</template>
```


[Try props, slots, refs, and expose →](/playground#component)
