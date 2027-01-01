# Experiment D — Shell-first starter, stable loading slot

This is an **application-owned opt-in recipe**, not a compiler transformation, framework feature, static-site generator, SSR, hydration, or a strategy to evaluate application code at build time. The unchanged benchmark apps are the source of business behavior; all five frameworks receive the same HTML shell, CSS, one small external error guard and common loading-slot reservation.

## Reproduction

The five application directories are independent copies of the previous Atlas Market benchmark applications. They use the same versions and shared backend. All changes are captured in `patches/{velodom,react,vue,svelte,angular}.patch`, dry-run verified against the original apps. For a fresh copy of any original app:

1. Copy the corresponding app source and lockfile. For VeloDom, provide the exact root baseline tarball at `../artifacts/velodom-1.0.1.tgz` (SHA256 `102664b7a38fac933b6e4a892019d66ad4ab769caba376fdfb7eee99b50977eb`).
2. Apply the patch from the app root: `patch -p1 < /path/to/patches/velodom.patch` (select your framework's file).
3. Run `npm ci` and `npm run build`. Serve `dist` (Angular `dist/browser`) with the common backend at the same HTTP origin. The existing experiment copies have been built and are ready for independent browser QA.

`shell-markup.html`, `shell.css` and `shell-guard.js` are recipe reference files. Source index HTML uses the same welcome markup and one framework-appropriate base-relative public guard URL. All five source stylesheets are byte-identical (SHA256 `5305f7c605be35f3bcd5c167654dd88a3634d53b5bfbc393924b2068aedfb02b`), extending the shared benchmark CSS. App-specific catalog title and description are normalized, result/status slots and responsive loading reserve identical. A 65vh background placeholder reserves visible loading geometry; it is not a claim to reserve the exact height of a full 24-card grid.

## Safe runtime behavior

- Static welcome is separate from the live mount root and contains no duplicate product IDs, test IDs, active/dummy form controls, links, entity data, or order information. Placeholder navigation and field shapes are noninteractive and aria-hidden; a real status and a no-JS explanation are visible.
- Mount root starts hidden. Each framework hands over on first live DOM commit, not when product data finishes: React layout effect, Vue mount return, Svelte mount return, Angular bootstrap resolution, VeloDom mount resolution. The shell is removed before exposing the live root. No hydration, arbitrary template evaluation, or user input replay.
- The small same-origin external guard reports entry script load/runtime failure while the original static shell remains; no arbitrary execution or inline JavaScript is injected. All production index files contain only external scripts. If the guard itself cannot load, the static status already advises reloading.
- Angular normally emits an inline JS helper for critical CSS. In this shell experiment only, inlineCritical is disabled and optimizations remain enabled for script/style minification, so all five outputs can use external scripts/styles and no special inline-script allowance. This configuration change is disclosed as a comparison caveat against earlier Angular baseline.
- Hash-route reload initially sees a generic welcome rather than server-rendered route-specific data, then the framework renders the real route. No crawler SEO equivalence or interactive readiness without JS is claimed.
- All API calls, cart persistence, amounts, validation, checkout, error responses and order rendering remain application/framework-owned. No early API read, artificial sleep, static product data, external font, benchmark selector spoofing or disabled real features are introduced.
- A truly dynamic page (auth, prices, personalization, conditional state) must remain live-owned, not copied into a static shell. Never statically embed user data, identifiers or create active controls that imply functionality before mount.

## Verification

All five `npm run build` commands passed. `verify-shell.mjs` uses the common backend and Playwright Chromium to test disabled JavaScript, blocked **entry module** (guard remains available), shell replacement before the intentionally held API response, stable slot while loading, exact 24 real cards after API release, one header/cart link, no page errors and no mobile overflow. The held API is purely an explicit correctness test; **not** used during performance runs. The independent common functional/timing harness runs the unmodified network path.

```sh
node verify-shell.mjs
```

The test script resolves the prior shared harness relative to this experiment directory and uses its installed Playwright plus Chromium at `/tmp/chromium`. For independent comparisons use the common functional and performance scripts under the shared benchmark harness, not concurrent build timings or this artificial blocked-entry/held-API test.

### Static placeholder caveat

The frozen measured version uses the visual text `Cart (0)` in an aria-hidden, noninteractive span to match the header width. This can briefly suggest an empty local cart on a return visit even though storage has not been read. It does not represent actual state, and real cart count replaces it immediately on mount. A real product should use neutral `Cart (…)` or a fixed-width blank count placeholder. The measured experiment is left unchanged to preserve verified build checksums and avoid restarting the independent QA runs.

Additionally, a direct /#cart reload test passed for all five final builds: a product added on catalog remained one persisted cart row with same product ID and quantity 1, real cart count 1, and static shell absent after mount. See persisted-direct-cart-verification.json. No changes were made to measured builds for this test.
