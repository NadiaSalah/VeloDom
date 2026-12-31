---
page: features
id: assets
label: "Assets and lazy loading"
order: 11
eyebrow: "11 · assets and lazy loading"
---

## Prefer browser-native lazy loading and build-time image information.


There is no heavyweight `vd-lazy` directive. Images use standard HTML loading and decoding hints, while responsive variants are explicit application assets. The compiler also emits a feature manifest so unused directive runtime modules are not activated for a page that does not need them.


<!-- code-meta: {"title":"normal responsive image","label":"native browser behavior"} -->
```text
<img
  src="/images/post-960.webp"
  srcset="/images/post-480.webp 480w, /images/post-960.webp 960w"
  sizes="(max-width: 640px) 100vw, 640px"
  width="960"
  height="540"
  loading="lazy"
  decoding="async"
  alt="VeloDom page folders"
>
```

<!-- code-meta: {"title":"build script","label":"explicit variants"} -->
```text
import { createResponsiveImageAttributes } from "velodom/assets";

const attributes = createResponsiveImageAttributes({
  src: "/images/post-960.webp",
  width: 960,
  height: 540,
  variants: [
    { src: "/images/post-480.webp", width: 480 },
    { src: "/images/post-960.webp", width: 960 }
  ],
  sizes: "(max-width: 640px) 100vw, 640px"
});
```


<!-- code-meta: {"title":"terminal","label":"read-only build intelligence"} -->
```bash
vd inspect css      # route ownership, duplicates, unused selectors, RTL advice
vd inspect assets   # hashes, usage, dimensions, variants, possible LCP hints
```


<!-- vd-html -->
<div class="callout"><strong>Performance boundary:</strong> the asset helpers inspect existing files and create standard attributes; they never silently resize images or add a browser image runtime.</div>
<!-- /vd-html -->
