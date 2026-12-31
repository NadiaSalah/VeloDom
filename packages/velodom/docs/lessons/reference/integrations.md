---
page: reference
id: integrations
label: "Integrations"
order: 9
eyebrow: "09 · explicit integrations"
---

## Vite is convenient; Node, devtools, and testing remain optional.


<!-- code-meta: {"title":"application bootstrap","label":"velodom/vite"} -->
```text
import {
  createViteAdapter, createViteApp, mountVeloDom
} from "velodom/vite";

await mountVeloDom(); // recommended

// Advanced projects may create the adapter/app explicitly.
```

<!-- code-meta: {"title":"vite.config.js","label":"velodom/vite-plugin"} -->
```js
import { createTemplateModule, velodom } from "velodom/vite-plugin";

const preview = createTemplateModule("<h1>{{ title }}</h1>", {
  filename: "preview.html"
});

export default {
  plugins: [velodom({ emitManifest: true })]
};
```


<!-- code-meta: {"title":"tests and boundaries","label":"public optional subpaths"} -->
```text
import { createNodeRequestAdapter } from "velodom/node";
import {
  groupVeloDomErrorReports, mountDevtoolsInspector,
  mountVeloDomErrorOverlay, mountVeloDomLab,
  VELODOM_DEVTOOLS_PROTOCOL_VERSION
} from "velodom/devtools";
import {
  createRequestMock, inspectAccessibilitySmoke,
  mountTestComponent, mountTestPage, resolveTestRoute
} from "velodom/testing";

const pageResource = '<h1 vd-text="title"></h1>';
const mounted = await mountTestPage(pageResource, { state: { title: "Test" } });
const route = resolveTestRoute("/posts/42", ["posts/[id]"]);
const request = createRequestMock({ ok: true });
await request.handler(route.params);
const a11y = inspectAccessibilitySmoke(pageResource);
await mounted.cleanup();
```


The Node adapter converts Node HTTP to Fetch request/response semantics; it is not automatic SSR. The devtools inspector, Lab, and structured-error overlay are explicit development tools. The overlay only groups bounded reports; application error boundaries still own recovery. Test mounts use browser-like DOM environments and preserve normal lifecycle cleanup. Use `compileTestFixture` to compile a template in a test and `dispatchTestEvent` to exercise DOM event bindings.
