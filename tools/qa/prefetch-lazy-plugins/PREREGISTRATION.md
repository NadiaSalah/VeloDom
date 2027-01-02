# Post-merge independent Chromium compatibility check

Exact prior-main and merged-main tarballs installed independently with Vite 8.4.6, identical fixture and loopback server. Third arm uses merged package + opt-in build routePreload, with actual asset count determined from metadata; JS asset equality required across current default and preload. 16 groups per arm/viewport, 64 current-only or 96 paired expected; desktop1280×800 and 390×844 mobile viewport in same real Chromium. No external services, no performance claim.

1. Initial idle fetches current route only, no unrelated lazy component or image.
2. Public opt-in hover fetch/evaluation but no lifecycle init/mount/data. Repeat focus/hover dedup and actual activation data once.
3. Separate explicit keyboard focus and DOM touchstart intent.
4. Unannotated lazy route and its component fetched/evaluated/mounted only on actual navigation; cleanup when leaving. This does not claim vd-if display toggles lazy-load.
5. Protected unannotated and explicitly annotated runtime-intent routes must not fetch/evaluate guarded route resources or page data before guard in current builds. Only exact historical archive hashes reproduce the old guarded evaluation and protocol-relative local warming as explicit diagnostics. Server authorization remains mandatory.
6. Actual built-in validation and progressive form request/422/201, direction plugin, devtools navigation.
7. Native loading=lazy image only on viewport approach (browser feature).
8. Normal custom plugin setup registration order, reverse cleanup, listeners removed after destroy, remount and re-registration once. Built-in devtools and direction cleanup.
9. Direct mapped public-denied document preloaded JS fetched but not evaluated; private data never read. Route preload opt-in isolated, no JS byte changes, no unrelated root requests.
10. Zero uncaught runtime page errors.

Each group executes real browser actions and records actual request lists, marker traces, or API responses, not mock-based performance. Fixture checks ordinary plugin lifecycle and public createApp pending-setup destruction, cleanup failure and setup rollback, not arbitrary third-party plugin success. Touch intent is synthetic DOM event, not physical mobile hardware. For reproduction:

```bash
cd tools/qa/prefetch-lazy-plugins
# From repository root beforehand: npm ci && npx playwright install --with-deps chromium
CURRENT_TARBALL=/absolute/current.tgz ./build.sh
node run.mjs
```
Alternatively CHROMIUM_PATH points at a known Chromium executable. For the pinned Linux serverless Chromium used in this experiment: run `npm ci --prefix browser` here, then `QA_SPARTICUZ=1 node run.mjs`. The local original dry-run script in evidence/ preserves its original relative import path and is forensic evidence, not the supported runner. Current-only is the default. To reproduce the historical paired comparison, prefix **both** commands with `QA_PAIR=1` and provide `PREVIOUS_TARBALL=/absolute/prior.tgz` to the build. `QA_ARM=previous` selects only the prior arm (build and run). The original PR9 runner, now obsolete against current behavior, is archived verbatim under `evidence/legacy-pr9-run.mjs`. Generated fixture directories are reset on every build; the archive is snapshotted and verified against npm install lock integrity. New raw results default to ignored local `results.json` (override `QA_OUTPUT`); historical files under evidence/ are never overwritten by default. Exit nonzero for missing case group or failed group.
