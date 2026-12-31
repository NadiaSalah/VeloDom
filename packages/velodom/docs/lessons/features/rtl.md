---
page: features
id: rtl
label: "RTL and direction"
order: 10
eyebrow: "10 · RTL and direction"
---

## Direction is opt-in, while logical CSS keeps layouts naturally multilingual.


The optional direction plugin manages the document’s `lang` and `dir` attributes. It is separate from translation dictionaries, so an application can use its preferred localization source without carrying a mandatory i18n runtime.


<!-- code-meta: {"title":"src/main.js","label":"direction plugin"} -->
```js
import { createDirectionPlugin } from "velodom";
import { mountVeloDom } from "velodom/vite";

await mountVeloDom({
  plugins: [
    createDirectionPlugin({
      defaultLocale: "en",
      locales: {
        en: { lang: "en", direction: "ltr" },
        ar: { lang: "ar", direction: "rtl" }
      }
    })
  ]
});
```

<!-- code-meta: {"title":"logical CSS + explicit icon","label":"RTL safe"} -->
```text
.card {
  margin-inline-start: 1rem;
  padding-inline-end: 1rem;
  border-inline-start: 4px solid currentColor;
  text-align: start;
}

<svg vd-rtl-flip aria-hidden="true"></svg>
<p vd-text="$direction.direction"></p>
```


<!-- vd-html -->
<div class="callout"><strong>No blind mirroring:</strong> VeloDom never flips every icon automatically. Mark only directional icons with <code>vd-rtl-flip</code>; logos, media controls, and clocks often should remain unchanged. With the plugin installed, both page and component hooks receive the same optional <code>ctx.direction</code> controller.</div>
<!-- /vd-html -->
