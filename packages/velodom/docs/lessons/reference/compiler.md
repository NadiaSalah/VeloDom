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


Compiler APIs power Vite, diagnostics, editor completions, project intelligence, and optional optimizers. They do not create a second template language or execute application expressions through `eval`.
