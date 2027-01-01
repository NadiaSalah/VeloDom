# Independent functional and production-browser safety results

## Final Atlas builds (three distinct cohorts)

All 11 frozen variants completed the same 16 functional assertions (8 desktop + 8 mobile), including actual products, sort/filter/pagination, cart persistence, qty/subtotal/checkout/order history, dashboard and runtime errors: **176/176 passed, 0 failed/skipped**. Source and production artifact checksum recorded. Initial baseline test had one asynchronous detail-readiness race (container visible before expected text). The original evidence is retained in baseline-first-run.json; the final harness explicitly waits for expected detail content, not merely container, and all retested variants passed. Preliminary shell builds passed before external guard/security refinement; final immutable shell builds were separately retested.

The six shell variants passed **18/18** additional cases (JS-disabled static truthful notice/no live controls/API; JS entry abort retains shell/no controls/API; normal handoff removes shell and renders exactly one set of 24 live products). The shell's inert Cart (0) preview may not reflect an existing saved cart; neutral wording would be preferable. This is acknowledged UI preview caveat, not a functional cart assertion.

## A — explicit top-level route modulepreload

Installed package, actual generated multi-page fixture, four direct routes × disabled/enabled: **8/8 passed**. Root, catalog, notes (.vd), guarded admin→catalog redirect all render; catalog counter works. No unrelated route executable marker bytes, no unexpected API or admin script evaluation. **Important**: enabled, explicitly mapped direct /admin document downloads its own static code bytes before router guard even though script does not evaluate and guard redirects. This is known preload semantics; never map sensitive/protected routes and do not imply preloads enforce authorization. Static public code is not private API data. No claim of automatic route prediction.

## B — grouping counterexamples and narrow style candidate

Actual compiled fixture under /shop/ with JS, TS, .vd, scoped style variants and data/cancel guard evidence; seven checks per variant. Strict criteria include no unrelated executable route bytes on home, no unrelated module evaluation, rejected guard no data/script, old accepted slow loader abort and no stale commit, successful data-before-script order, .vd CSS, and no page errors.

| Build | Pass / total | Initial distinct JS requests | Interpretation |
|---|---:|---:|---|
| standard | 7/7 | 10 | reference |
| safe strict grouping | 7/7 | 12 | worse request count; not beneficial |
| scripts grouping | 7/7 | 12 | worse request count; not beneficial |
| aggressive grouping | 6/7 | 14 | downloads unrelated route code on home |
| single bundle | 6/7 | 1 | downloads all route code on home; intentional lost lazy bytes |
| naïve full-route aggregate | 6/7 | 11 | breaks data-before-script module evaluation; script side effect occurs on canceled old route |
| style-only aggregate | 7/7 | 9 | narrow improvement when multiple route inline styles exist |

The single-bundle fixture still passes ordinary render/guard/commit checks, but strict lazy-byte test fails. No recommendation as general multi-page default. Style grouping does not apply to original Atlas (no multiple route-specific inline CSS resources); therefore it is excluded from Atlas timing cohort. Request-count evidence alone does not establish a latency improvement.

## C — explicit public page-data overlap

Exact installed candidate in a separate browser fixture with JS routes, guard, slow signal-aware loader, and .vd; control and explicit parallel configuration: **14/14 passed**. Rejected guard does not run data/script; superseded accepted slow loader aborts with signal and never commits stale route; newer route commits, accepted load precedes script evaluation. Timer-based synthetic loader tests runtime signal behavior, not transport-layer abort. Secondary route was ported from TS to JS for this fixture because the Atlas-installed package did not include TypeScript; TS compatibility is covered by separate B fixture. No general authorization/caching guarantee: caller must opt in only for public read loaders and enforce backend authorization. The separately migrated Atlas C paired comparison uses identical page-data implementation and differs only in prepareData configuration, not mixed with original init-fetch Atlas.

Raw independent logs: results.json, shell-safety-results.json, preload-safety-results.json, group-safety-results.json, data-guard-safety-results.json. Initial failed/blocked observations are preserved rather than erased. No source changes to candidate repos or GitHub writes by QA.
