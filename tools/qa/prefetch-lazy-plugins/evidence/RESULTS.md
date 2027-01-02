# VeloDom post-merge independent browser compatibility

Actual Chromium 158.0.8127.0, Vite 8.4.6, previous exact package SHA256 `323ee3c45c8e449c5e00b26c0b16cd9ab0a697d1065e7b740f2e3208b94032c9`; merged package SHA256 `29bb7b253b91c9e90eb3a2fc937c8d93101e407735e3f2d98e59cdb1de6603d3`. Same production fixture, real local HTTP, fresh browser context per arm and viewport. Root recorded exact commits cf71549 and a975999b2dbdd37ef5614ade1b08e3ba76ebbad5 respectively.

| Arm | Desktop | Emulated mobile | Total |
|---|---:|---:|---:|
| Prior main | 14/14 | 14/14 | 28/28 |
| Merged main default | 14/14 | 14/14 | 28/28 |
| Merged main opt-in routePreload | 14/14 | 14/14 | 28/28 |

**84/84 pass, zero skips, exit 0.** No regression observed in this fixture. The current default and opt-in builds have 35 JS assets with identical names and SHA256 hashes.

## Observed
- Initial idle retrieved current-route data/code only, no other route, component or offscreen native image. Explicit public runtime prefetch by hover, keyboard focus (actual DOM activeElement) and touchstart event fetched code and evaluated its top-level module once without initialize/mount/page-data fetch. Repeated intent did not fetch the already loaded module again; actual navigation fetched page data and initialized exactly once.
- Unannotated lazy page and its component requested/evaluated/initialized only upon actual route activation, component cleanup on departure. Native browser image lazy fetch when approaching viewport; this does not imply arbitrary v-if or component display toggles implement lazy loading.
- Guarded unannotated route did not fetch/evaluate route script or private data. **Deliberately annotated guarded runtime prefetch evaluates module before guard** in prior and merged package: tested as known diagnostic, no init/data call, not security permission. Avoid marking private/side-effectful routes vd-prefetch; server auth remains mandatory.
- Opt-in build routePreload is distinct: direct mapped public guarded document fetched hinted modules but did not evaluate denied route script or load denied page data. Both default arms recorded eight JS request events on direct guarded navigation; preload recorded eleven. Trace identical guard → home load/eval/init. No unrelated root route requests. No speed comparison.
- Actual validation plugin blocked invalid native submit and marked `data-vd-field-invalid` and `data-vd-invalid`; progressive form HTTP422 preserved input and marked aria-invalid; HTTP201 success. Direction RTL persisted navigation; devtools bridge performed navigation. Custom setup A/B, cleanup B/A, removed old event listeners, and remount installed each once. Direction and devtools teardown observed. No runtime page errors.

## Corrected harness oracle
Original complete dry run 72/84 (12 failures across six arms). Exact evidence of the two test flaws: browser click returning from the first prefetched route positioned pointer over next focus link, legitimately warming it before the later focus test; validation plugin uses data-vd-* invalid attributes, whereas aria-invalid applies to progressive server field errors. Preserved original runner, log and raw. Corrected pointer isolation before programmatic return, asserted cold focus target plus activeElement, used correct validation attributes and retained 422 aria-invalid check. Re-ran all 84 groups; no omitted cases or framework code changes.

Raw final `results.json` SHA256 `64e10a58f0f3fd670496b7f5be4f475ba5e4a45cd713206d95a1c6edec85060a`. Original dry-run raw SHA256 `04564a60dc78ec52302b82b37373c421ae7ad1c12cc14bb7d151488d5fb30b8a`. See build/run logs, fixture, prereg and runner. Browser/context/server closed. Touch uses DOM event rather than physical Android/iOS; mobile is viewport emulation. Ordinary plugin lifecycle only, not arbitrary third-party plugin or exceptional async failure cleanup. No universal security/performance claim.
