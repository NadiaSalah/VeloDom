---
page: features
id: architecture
label: "Architecture"
order: 17
eyebrow: "17 · architecture"
---

## A small runtime is an architectural decision.

VeloDom is an HTML-first application framework with a compiler-first frontend.
Use it for a small site or a larger app such as a storefront or admin dashboard.
The browser can call an independent HTTP backend written in any language; keep
secrets, validation and authorization on that server. Static HTML can be built
ahead of time, but VeloDom does not automatically render or hydrate on a server.

VeloDom Core receives resources from adapters. It does not discover your disk, own your business data, or import a framework-specific server. This boundary keeps an application free to use JavaScript or TypeScript while framework complexity stays inside a documented TypeScript package.


<!-- code-meta: {"title":"public imports","label":"stable boundaries"} -->
```text
import {
  createApp, definePlugin, inspectPluginConformance
} from "velodom";
import { mountVeloDom } from "velodom/vite";
import { compileTemplate } from "velodom/compiler";
import {
  compileTestFixture,
  inspectAccessibilitySmoke,
  mountTestPage,
  resolveTestRoute
} from "velodom/testing";

const integration = definePlugin({
  manifest: {
    name: "example-tools",
    version: "0.1.0",
    velodom: "^1.0.1",
    capabilities: ["browser"]
  },
  setup() {}
});

inspectPluginConformance(integration, { target: "browser" });

// Do not import velodom/lib/* or packages/velodom/src/*
// Those are framework internals, not application APIs.
```


Plugin `version` is separate from its `velodom` range. Setup completes before routing; concurrent mounts share ownership. Destroy cancels mounting and cleans late results; failed setup rolls back. Do not start setup during teardown; retry after it settles. Cancel plugin-owned I/O.

### Grow by feature ownership, not another module system.

Keep discovered pages, components, layouts and API routes in their usual folders. Move reusable business behavior into explicitly imported application modules. The store reference separates catalog, cart, account UX and admin behavior; these folder names do not register framework services.


<!-- code-meta: {"title":"examples/velodom-store","label":"application ownership"} -->
```text
src/pages/              route UI, draft and recovery
src/components/         shared presentation and explicit props/events
src/layouts/            public/admin shells with one <vd-page>
src/api/                browser request names
src/domain/catalog/     public fixtures and backend/SEO helpers
src/domain/cart/        guest ids and quantities; no saved prices
src/domain/auth/        account/navigation UX, not server authorization
src/domain/admin/       backend fixture validation/revision policy
src/domain/backend/     HTTP client + app-owned contracts.d.ts
server/                 independent HTTP authority

// JavaScript can use JSDoc; TypeScript shares the same wire contracts.
import { quoteCartFromServer } from "#app/domain/backend/store-api-client.js";
const quote = await quoteCartFromServer({ lines: [
  { productId: "aurora-lamp", variantId: "midnight", quantity: 1 }
] });
// Types describe the contract. They do not validate JSON or authorize a write.
```


<!-- vd-html -->
<div class="callout"><strong>Deployment boundary:</strong> shared helpers must not import page scripts or server credentials. <code>VITE_*</code> values are public. A static build does not deploy a backend, and Vite asset <code>base</code> does not automatically prefix routes, links or API paths. The repository handbook checks the matching JavaScript/TypeScript lesson and both consumers against an installed local package.</div>
<!-- /vd-html -->


<!-- vd-html -->
<div class="callout"><strong>Explicit non-goals:</strong> VeloDom does not require JSX/TSX, a virtual DOM, a mandatory global store, SSR/hydration, a CSS framework, AI, or a React/Vue compatibility layer. Advanced server work remains optional planned research.</div>
<!-- /vd-html -->
