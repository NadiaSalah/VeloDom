---
page: reference
id: pwa
label: "PWA"
order: 8
eyebrow: "08 · optional PWA build"
---

## Offline behavior is explicit build policy, never a runtime surprise.


`inspectPwaManifest` returns diagnostics. The lower-level `createPwaServiceWorker` and `createPwaRegistrationScript` generate assets for custom build pipelines; prefer `velodomPwa` for the Vite integration.


<!-- code-meta: {"title":"vite.config.js","label":"velodom/pwa"} -->
```js
import { defineConfig } from "vite";
import { velodomPwa } from "velodom/pwa";
import { pwaManifest, pwaServiceWorker } from "./src/pwa.js";

export default defineConfig({
  plugins: [velodomPwa({
    manifest: pwaManifest,
    serviceWorker: pwaServiceWorker
  })]
});
```


`definePwaManifest` validates installability fields. `definePwaCacheStrategies` accepts only bounded same-origin matchers and known cache algorithms. Supplying only a manifest emits no service worker or registration script; use `--pwa` or `vd add pwa` to create a complete reviewable application-owned policy.


<!-- vd-html -->
<div class="callout"><strong>Security default:</strong> navigation is network-only; cookie-capable requests require an explicitly public response, auth headers and no-store/private/no-cache responses bypass storage, and precache is anonymous. The worker exists only in an opted-in build.</div>
<!-- /vd-html -->
