---
page: reference
id: compiler
label: "Compiler"
order: 4
eyebrow: "04 · compiler"
---

## Validate HTML and select runtime features before delivery.


<!-- code-meta: {"title":"compiler API","label":"velodom/compiler"} -->
```text
import {
  analyzeVeloDomDocument, compileTemplate,
  createRuntimeFeatureManifest, defineTemplateOptimizer,
  getVeloDomDirectiveCompletions, runTemplateOptimizers
} from "velodom/compiler";

const result = compileTemplate('<button vd-on:click="save()">Save</button>', {
  filename: "src/pages/editor/index.html"
});

console.log(result.code, result.metadata);
console.log(createRuntimeFeatureManifest(result.metadata));
```


Vite and editors share source diagnostics. HTML entities decode once before expression checks; the compiler avoids span insertion in textarea/title. Duplicate directive aliases, unsupported modifiers, malformed loops and model paths produce warnings. Literal executable link/form URLs report `VD_SECURITY_JAVASCRIPT_URL`; direct URLs in named `vd-request` report `VD_SECURITY_REQUEST_ROUTE_URL`. This is not a general sanitizer; use only developer-authored templates.
