---
page: features
id: lab
label: "VeloDom Lab"
order: 15
eyebrow: "15 · optional visual inspection"
---

## VeloDom Lab explains a running app without becoming part of it.

Lab is an experimental, read-only Vite development layer. It displays the current route, nested page/component ownership, safe state snapshots and recent diffs, a payload-free request waterfall, correlated route transitions, directive/source locations, and copyable local diagnostic commands. Deleted templates leave the source index. No AI, telemetry, or hosted backend.


<!-- code-meta: {"title":"terminal","label":"recommended"} -->
```bash
vd lab --check
vd lab

# Generated projects that selected --lab
npm run lab
```

<!-- code-meta: {"title":"custom host","label":"velodom/devtools"} -->
```text
import {
  mountVeloDomErrorOverlay,
  mountVeloDomLab,
  VELODOM_DEVTOOLS_PROTOCOL_VERSION
} from "velodom/devtools";

const lab = mountVeloDomLab({ open: true });
const errors = mountVeloDomErrorOverlay({ limit: 25 });
await lab.refresh();
```


<!-- vd-html -->
<div class="callout"><strong>Production boundary:</strong> normal builds inject neither the Lab bootstrap nor its local metadata endpoint. The event buffer is bounded, getters are not evaluated, and request bodies, credentials, response payloads, and mutable state controls are intentionally absent.</div>
<!-- /vd-html -->
