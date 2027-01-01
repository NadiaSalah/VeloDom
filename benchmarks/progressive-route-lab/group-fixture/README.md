# Route grouping experiment B (VeloDom 1.0.1, Vite 8.4.6 / Rolldown)

Experiment only, based on `ea09554fc385445a44b20a69de52d2807601ad23`. All original source folders and route semantics should stay unchanged. No remote git operations or package publication. This fixture uses packed artifacts, not framework source imports. Routes: folder JS home and JS/TS data routes, and existing `.vd` single-file route. `/shop/` is the Vite base and router base; navigation, guard, data abort, module evaluation, scoped style and resource network order are captured in Chromium. Source side effects record into `globalThis.events`.

## Results (actual emitted JS files, sum of raw and per-file gzip bytes, browser JS request count)

| Mode | JS files | Raw B | gzip B | Cold requests | Full journey requests |
|---|---:|---:|---:|---:|---:|
| Standard | 28 | 144281 | 51892 | 10 | 21 |
| Strict template+style manual grouping | 32 | 150447 | 54866 | 12 | 25 |
| Strict template+script+style grouping | 32 | 150564 | 54807 | 12 | 25 |
| Strict config-inclusive grouping | 32 | 150669 | 54767 | 14 | 25 |
| Single bundle | 1 | 143691 | 45717 | 1 | 1 |
| Naive script+template grouping | 31 | 145294 | 52477 | 11 | 24 |
| Opt-in per-folder CSS aggregation | 25 | 144270 | 51733 | 9 | 18 |

Standard, strict modes, single and CSS candidate render the JS, TS and `.vd` route, honor guard (no request), cancel slow JS data before module evaluation, preserve data completion before JS and TS script side effects, load scoped styles, and navigate under `/shop/` with no uncaught browser errors. But strict groups generate wrapper modules, costing more chunks, requests and bytes. Config-inclusive grouping fetches other route chunks at initial home (cold `page-js` and `page-ts`), despite delayed side effects. Single bundle also sends all route bytes initially; it preserves evaluation in tested Rolldown version using generated deferred wrappers, not proof across bundler versions.

**Naive counterexample**: Rolldown `strictExecutionOrder:false`, group only template/script/styles, no eager config/data included. Browser log after trying slow JS and leaving for TS contains `js-script` before `js-data-module`, `js-data-start`; `ts-script` before its data loader. Script side effects already occur on the cancelled route. This is a real behavior regression, not just chunk naming. See `naive-results.json`. Do not recommend naive grouping or generalize strict order to other bundlers.

**Experimental CSS candidate only**: `velodom({ experimentalRouteStyleGrouping: true })` aggregates same-directory page CSS imports into a single lazy virtual module, preserving individual text and path keys, with `.vd`, data, config and script imports untouched. This avoids Rolldown manual grouping wrappers and saves one initial JS request per page with two CSS files (zero expected gain for an app with only global CSS). Direct browser CSS probe compared exact scoped style texts/order, `@charset`, `@import`, relative SVG URL transformed to `/shop/assets/` and served HTTP 200, computed cascade, cleanup and `.vd` style. PASS. This candidate only targets standard client Vite builds, uses a regex matching the internal installed adapter's glob declaration, scans ordinary source directories and rejects symlinks when enabled; this is not ready for default or main promotion. It does not modify application folders, but intentionally is not broad page bundling. Future supported implementation should expose a stable virtual resource map seam rather than regex-transform an internal module and match Vite glob semantics.

## Reproduce

- Node 24, Vite 8.4.6, original package `../group-artifacts/velodom-1.0.1.tgz`; experimental package `../group-artifacts/patched/velodom-1.0.1.tgz`.
- `npm_config_cache=/tmp/vd-experiment-cache npm install ../group-artifacts/velodom-1.0.1.tgz`
- Simple fixture: `for p in home js ts; do printf 'h1 { font-size: 22px; }\n' > src/pages/$p/extra.css; done`
- `for m in standard safe scripts aggressive single naive; do GROUP_MODE=$m npm run build; done`
- `node verify.mjs standard safe scripts aggressive single` (save `results.json` as `comparison-results.json`); `node verify.mjs naive` (save as `naive-results.json`). Browser uses installed shared Chromium and Playwright as imported in `verify.mjs`.
- Install patched archive: `npm_config_cache=/tmp/vd-experiment-cache npm install ../group-artifacts/patched/velodom-1.0.1.tgz`; `GROUP_MODE=style-group npm run build`; `node verify.mjs style-group`; `node assert-results.mjs`.
- CSS probe source as currently supplied (`extra.css` containing charset/import/relative URL). `CSS_PROBE=1 GROUP_MODE=standard npm run build`; `CSS_PROBE=1 GROUP_MODE=style-group npm run build`; `node verify-css.mjs`.

The candidate patch is `../group-artifacts/experimental-route-style-grouping.patch`. Package strict build and pack succeeded. Results are developer fixture measurements, not a fair comparative Atlas app benchmark; no Atlas app effect is claimed. Browser verification results kept separately and no performance measurement run concurrently after completion.
