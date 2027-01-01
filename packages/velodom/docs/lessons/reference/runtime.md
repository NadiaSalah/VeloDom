---
page: reference
id: runtime
label: "Runtime"
order: 2
eyebrow: "02 · runtime and authoring"
---

## Small defaults, explicit advanced composition.


`mountVeloDom()` is the beginner path. The main package exposes lower-level application, reactive, authoring, direction, shared-state, validation, progressive-form, plugin, cache, retry, and devtools helpers when a project needs them. The returned app and page/component context also support `invalidatePageData(page?)` and `refetchPageData()` for explicit confirmed-write freshness; these are methods, not standalone package exports.


<!-- code-meta: {"title":"runtime values","label":"velodom"} -->
```text
import {
  computed, createApp, createDirectionPlugin, createPluginManager,
  createProgressiveFormsPlugin, createRequestCache, createSharedState,
  createValidationPlugin, definePageConfig, definePlugin, effect,
  watch, withRequestRetry
} from "velodom";

const total = computed(() => state.price * state.quantity);
const stop = watch(() => state.query, search);

const ui = createSharedState({ theme: "system" }, { name: "ui" });

const forms = createProgressiveFormsPlugin({
  allowedActionOrigins: ["https://api.example.test"],
  allowedRedirectOrigins: ["https://checkout.example.test"]
});

createApp({ adapter, plugins: [ui.plugin, forms] });
ui.state.theme = "dark";
```


The form allowlists are optional, independent, and exact origins; omit both for same-origin defaults. Use JSON redirects rather than automatically following HTTP redirects. See [Requests and forms](/features#requests).

Also public for conformance and integrations: `defineResourceAdapter`, `assertResourceAdapterConformance`, `inspectPluginConformance`, `assertPluginConformance`, `createRtlFlipStyles`, and `createDevtoolsPlugin`. Plugin inspection validates optional compatibility, browser/build/Node capabilities, duplicates, and conflicts without executing setup code. Use these APIs only when authoring infrastructure rather than an ordinary page.
