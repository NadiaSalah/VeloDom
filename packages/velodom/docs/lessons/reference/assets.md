---
page: reference
id: assets
label: "Assets"
order: 7
eyebrow: "07 · asset quality"
---

## Inspect images at build time; use native browser behavior at runtime.


<!-- code-meta: {"title":"asset audit","label":"velodom/assets"} -->
```text
import {
  createResponsiveImageAttributes, inspectImageAsset, inspectImageDirectory
} from "velodom/assets";

const report = await inspectImageDirectory({
  root: "src/assets", maxBytes: 300_000
});

const image = createResponsiveImageAttributes({
  src: "/hero-960.webp",
  variants: [
    { src: "/hero-480.webp", width: 480 },
    { src: "/hero-960.webp", width: 960 }
  ],
  sizes: "(max-width: 640px) 100vw, 960px"
});

// Whole-project advisory reports:
// vd inspect css
// vd inspect assets --json
```


`inspectImageAsset` reads one file; directory inspection reports oversized assets. `vd inspect css|assets` adds route ownership, duplicate hashes/rules, static usage, intrinsic dimensions, responsive markup, logical-property, and possible LCP advice. VeloDom generates standard attributes and evidence, while the application's chosen image pipeline owns resizing and compression.
