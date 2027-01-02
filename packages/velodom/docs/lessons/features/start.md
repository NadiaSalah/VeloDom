---
page: features
id: start
label: "Start here"
order: 1
eyebrow: "01 · begin"
---

## Start with one normal Vite entry point.

VeloDom builds web applications with HTML, small `vd-*` directives and optional
JavaScript or TypeScript behavior. Start with a page and add routing, requests or
shared layouts as your app grows; no backend language or AI service is required.


New to the framework? Choose Minimal, JavaScript, and ordinary CSS first. Keep the generated bootstrap and layout, then follow the [two-file homepage walkthrough](/#first-feature). Both setup modes offer Vanilla JavaScript or TypeScript. Use `--agent-docs` to copy offline AI references, or skip them (default). After upgrades, run `npx vd docs agent-status` and `npx vd docs agent-sync`; sync refuses edited or unowned files and never changes your application. The full site you are reading lives in `examples/velodom-blog`; the generated Blog starter is a smaller editable application.


The recommended application bootstrap discovers pages, components, layouts, file API routes, and middleware conventions. Advanced apps can still use `createViteApp()` or `createApp()` explicitly.


<!-- code-meta: {"title":"src/main.js","label":"JavaScript or TypeScript"} -->
```js
import { mountVeloDom } from "velodom/vite";

await mountVeloDom();
```


<!-- vd-html -->
<div class="callout"><strong>Mental model:</strong> Folder = feature. HTML = template. A nearby script owns behavior, a config owns route policy and SEO, and the compiler assembles the resource map.</div>
<!-- /vd-html -->
