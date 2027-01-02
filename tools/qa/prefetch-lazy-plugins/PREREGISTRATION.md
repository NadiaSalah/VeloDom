# Post-merge independent Chromium compatibility check

Exact prior-main and merged-main tarballs installed independently with Vite 8.4.6, identical fixture and loopback server. Third arm uses merged package + opt-in build routePreload, with actual asset count determined from metadata; JS asset equality required across current default and preload. 14 groups per arm/viewport, 84 expected; desktop1280×800 and 390×844 mobile viewport in same real Chromium. No external services, no performance claim.

1. Initial idle fetches current route only, no unrelated lazy component or image.
2. Public opt-in hover fetch/evaluation but no lifecycle init/mount/data. Repeat focus/hover dedup and actual activation data once.
3. Separate explicit keyboard focus and DOM touchstart intent.
4. Unannotated lazy route and its component fetched/evaluated/mounted only on actual navigation; cleanup when leaving. This does not claim vd-if display toggles lazy-load.
5. Protected unannotated route guard runs before code/data; deliberate protected *annotated* link diagnostic demonstrates historical runtime code evaluation before guard but no page data/init. Never opt in private/side-effectful modules. This is not a security boundary; server denies private data.
6. Actual built-in validation and progressive form request/422/201, direction plugin, devtools navigation.
7. Native loading=lazy image only on viewport approach (browser feature).
8. Normal custom plugin setup registration order, reverse cleanup, listeners removed after destroy, remount and re-registration once. Built-in devtools and direction cleanup.
9. Direct mapped public-denied document preloaded JS fetched but not evaluated; private data never read. Route preload opt-in isolated, no JS byte changes, no unrelated root requests.
10. Zero uncaught runtime page errors.

Each group executes real browser actions and records actual request lists, marker traces, or API responses, not mock-based performance. Fixture checks ordinary plugin lifecycle, not arbitrary third-party plugin success nor asynchronous failure rollback. Touch intent is synthetic DOM event, not physical mobile hardware. For reproduction:

```bash
cd tools/qa/prefetch-lazy-plugins
# From repository root beforehand: npm ci && npx playwright install --with-deps chromium
PREVIOUS_TARBALL=/absolute/prior.tgz CURRENT_TARBALL=/absolute/current.tgz ./build.sh
node run.mjs
```
Alternatively CHROMIUM_PATH points at a known Chromium executable. For the pinned Linux serverless Chromium used in this experiment: run `npm ci --prefix browser` here, then `QA_SPARTICUZ=1 node run.mjs`. The local original dry-run script in evidence/ preserves its original relative import path and is forensic evidence, not the supported runner. Raw evidence under evidence/. Exit nonzero for missing case group or failed group.
