# VeloDom Release Policy

## Local deployment-transition check

After `npm run build`, `npm run browser:check` also builds a small consumer
twice in temporary directories and switches them on one local origin. It uses
the showcase's actual error-boundary policy. The check verifies direct article
SEO HTML, revalidation headers, retained immutable JavaScript, same-page hash
navigation, and a missing chunk returning plain-text 404 rather than SPA HTML.
It checks one automatic reload per tab in the retry window and the manual
fallback when offline or when session storage is denied.

For production, keep previous hashed assets through a rollout and revalidate
HTML. The local fixture does not test a deployed CDN or close a hosted incident;
verify fresh and already-open tabs against the actual deployment separately.

VeloDom follows Semantic Versioning for the public package entry points:

- `velodom`
- `velodom/compiler`
- `velodom/assets`
- `velodom/content`
- `velodom/devtools`
- `velodom/localization`
- `velodom/node`
- `velodom/pwa`
- `velodom/testing`
- `velodom/cli`
- `velodom/scaffolder`
- `velodom/vite`
- `velodom/vite-plugin`

## Version Rules

Current source version: `1.0.1`. The manifest declares
`publishConfig.access = public`, but repository state does not prove registry
availability. Verify the [npm package page](https://www.npmjs.com/package/velodom)
and dist-tags immediately before and after any approved publication.
The recorded earlier registry response marked `velodom` as unpublished; it is
historical evidence, not a live registry check. Because npm does not permit
reuse of an unpublished name/version pair, `velodom@1.0.0`
cannot be the next publishable artifact. The owner selected the local `1.0.1`
candidate for both manifests. Do not infer permission to publish or tag from
version alignment or passing CI.

Before the first official public V1 release:

- patch releases fix bugs without intentionally changing public behavior;
- minor releases may add features or make documented breaking changes;
- every breaking change must be called out in `CHANGELOG.md`.

After the first official public V1 release:

- patch releases contain backward-compatible fixes;
- minor releases add backward-compatible features;
- major releases may change public exports, directives, lifecycle contracts, or
  generated application behavior incompatibly.

Internal files that are not reachable through
`packages/velodom/package.json#exports` are not
public API. Tests, source configuration, and showcase assets must never be
included in the npm tarball. The source-controlled `templates/default/` common
files and `templates/starters/` overlays are intentional application-source
exceptions and must remain explicitly allowlisted and package-tested. Consumer-facing AI
references under `docs/` and `AI_CONTEXT.md` are also intentional package
content; repository audits and release history remain excluded.

## Release Checklist

Before packaging, build with `npm run package:build`, then inspect
`npm run pack:report`. The report validates both actual npm file lists and size
budgets (VeloDom: 800 KiB compressed / 3500 KiB unpacked / 400 files;
create-velodom: 8 KiB / 24 KiB / 10 files). A budget change needs a measured reason,
not an automatic increase. Maps are retained for debugging and measured separately
from browser runtime bytes. The artifact audit rejects known private/generated
paths, but does not replace reviewing content for secrets.

GitHub receives tracked source, docs, tests, fixtures, lockfile, and workflows.
Never commit dependencies, generated output, local account recovery material,
`.env` values, or tarballs. Inspect `git status` and the staged diff before any
owner-approved push. Package publication remains a separate approved action.

This checklist is an approval gate, not an automated publication script.
Completing local checks never implies permission to publish.

### 1. Scope and Version

- Confirm the release scope: patch, minor, major, or pre-release.
- Confirm the package version follows the rules above.
- Run `npm run version:check`; change the framework manifest, aligned consumers,
  plugin version and current install examples together, then regenerate the
  lockfile with npm. Never rewrite independent app/protocol versions or
  historical compatibility fixtures.
- Confirm `CHANGELOG.md` describes all user-visible changes.
- Confirm `README.md`, `TODO.md`, and `NOTES.md` match the current behavior.
- Confirm the Browser Policy and Current Release Decision sections in this
  file match the current browser-support, E2E, and publication state.
- Confirm public API changes, if any, were intentional and are reflected in the
  package-boundary tests.

### 2. Legal and Ownership Gates

- Confirm the MIT License and the existing `LICENSE` file are still intended
  for this release.
- Confirm the license is compatible with all runtime and package
  dependencies.
- Re-confirm ownership or availability of the intended npm package name.
- Confirm the npm publishing account, organization, access level, and 2FA
  requirements.
- Keep publication an explicit owner-approved operation. The root workspace is
  private; the two publishable packages intentionally are not. Do not invent a
  private-package flag as a release gate that the manifests do not contain.

### 3. Local Verification

Run these commands from a clean working tree:

```bash
npm test
npm run check
npm run package:check
npm run create-package:check
npm run build
npm run pack:check
npm run benchmark:check
npm run test:browser
```

With owner approval for sending lockfile dependency metadata to the npm
registry, also run `npm audit`. This is a workspace-tooling supply-chain check;
the publishable VeloDom artifact currently has no direct runtime dependencies.

The checks must confirm:

- the core documentation audit passes;
- TypeScript and ESLint pass;
- all automated tests pass;
- browser support policy is documented and the local real-browser smoke suite
  passes on an approved Chrome/Edge target;
- ESM output and declaration files build successfully;
- package exports point only to allowlisted built artifacts;
- the installed-package consumer builds from the local tarball;
- `npm pack --dry-run` contains only intended package files.

### 4. Package Boundary Review

- Confirm npm discovery metadata includes the intended author, keywords,
  repository URL and `repository.directory`, license, bugs URL, homepage,
  engines, and public access intent.
- Confirm the registry-facing package README documents installation, beginner
  setup, public subpaths, and the boundary between framework and application
  files.
- Confirm `packages/velodom/package.json#exports` exposes only:
  - `velodom`
  - `velodom/assets`
  - `velodom/compiler`
  - `velodom/content`
  - `velodom/cli`
  - `velodom/devtools`
  - `velodom/localization`
  - `velodom/node`
  - `velodom/pwa`
  - `velodom/scaffolder`
  - `velodom/testing`
  - `velodom/vite`
  - `velodom/vite-plugin`
  - `velodom/package.json`
- Confirm workspace applications, tests, source config, and local build
  scaffolding are not included in the npm tarball; only the explicit
  composable `templates/` inputs may contain application files.
- Confirm the package tarball contains its focused `README.md`, `LICENSE`,
  `AI_CONTEXT.md`, consumer `docs`, `bin`, `lib`, `types`, and verified
  `templates/default` plus `templates/starters`, but excludes workspace examples, internal audits, and
  framework TypeScript source.
- Record the final dry-run tarball file count and compressed/unpacked sizes so
  unexpected growth is visible during release review.
- Confirm public API freeze tests pass before changing any export names.

## Browser Policy

The V1 target is the latest two stable versions of Chrome, Edge, Firefox,
macOS Safari, iOS Safari, and Android Chrome. Internet Explorer, EdgeHTML,
Opera Mini, and browsers without native ES modules, `Proxy`, `AbortController`,
`URL`, `fetch`, history, or DOM events are outside the default policy.

Run the local smoke matrix with:

```bash
npm run test:browser
VELODOM_BROWSER_STRICT=1 npm run test:browser
VELODOM_BROWSER_TARGETS=chromium,mobile-chromium,firefox,webkit,mobile-webkit npm run test:browser
```

Browser launch is bounded to 20 seconds by default so a missing or unhealthy
local browser produces a clear failed target instead of an indefinitely stuck
release process. Set `VELODOM_BROWSER_LAUNCH_TIMEOUT_MS` only when a known CI
environment needs a longer startup window.

The repository includes
`.github/workflows/release-browser-matrix.yml`. It provisions Chromium,
Firefox, and WebKit on Ubuntu, builds the package, and runs the strict five-target
desktop/mobile matrix on pull requests, pushes to `main`, or manual dispatch.
Desktop Firefox and WebKit each run three times per workflow to investigate
input delivery and intermittent Store administration form submission. Every
result is retained; this is independent repetition, not retry-on-failure or
a wider browser-support promise.
Its successful run is the required replacement for an unavailable local
Firefox compositor.

The release workflow also runs a separate Request/Form/CRUD CI job, including
strict packed Prefetch/Lazy/Plugin compatibility on the same exact tarball. On
`main`, the reusable learning-site deployment workflow may run only after
both that job and the strict browser matrix succeed. Pull requests run the
test gates without deploying. For a manual rerun, dispatch the release
workflow on `main`; there is no direct deployment dispatch that bypasses
the gates. Superseded release attempts for the same ref are canceled, and the
deploy job checks that the tested SHA still matches main. The Pages artifact
check verifies every generated HTML route, local asset, canonical, sitemap and
404 fallback. Release CI also builds the prefixed Pages site and runs the
real-browser learning-site smoke via `node tools/scripts/browser/check-learning-pages.mjs`.
The candidate must still pass these CI checks; local evidence does
not assert a successful hosted deployment or npm publication.

Desktop and mobile Chromium are the default required local targets. Firefox,
WebKit, and mobile WebKit run when selected through
`VELODOM_BROWSER_TARGETS`; release CI explicitly selects all five targets in
strict mode and fails on unexpected page/console errors. `happy-dom` tests are
fast checks, not a replacement for real browsers.
VeloDom does not ship browser polyfills by default.

## Current Release Decision

Historical second-security PR head `a233e88` passed 499 regression tests, package and build gates. Its [strict browser run](https://github.com/NadiaSalah/VeloDom/actions/runs/53204984877) passed 8/9 targets: one Firefox iteration timed out in the native form lesson at step 2; cause not confirmed. Focused input/validity checks were subsequently added; retain that earlier failure as evidence without inferring root cause.

PR #8's [promotion evidence](PROMOTION.md) and the later [post-merge repair evidence](post-merge-compat/REPAIRS-AR.md) record Request/Form/CRUD, plugin lifecycle, guarded prefetch, and exact artifact checks for their tested revisions. They do not select or verify any later release candidate; require the exact selected commit to pass both CI gates.

### Verification of candidate 84b0986

- Local: 468 regression tests, full build and package/consumer checks passed.
- GitHub Actions: [strict browser matrix](https://github.com/NadiaSalah/VeloDom/actions/runs/53156923004)
  and [learning deployment](https://github.com/NadiaSalah/VeloDom/actions/runs/53156922991) passed.
- The browser test now waits for the Store's scheduled focus after reload.
- Registry queries returned 404 for both 1.0.1 packages; local `npm whoami`
  returned 401. No publication or tag was performed. Recheck ownership and
  availability immediately before an approved release.

VeloDom source is prepared for the first official public V1 release. The
local package manifests now say `1.0.1`; the earlier `1.0.0` cannot be
republished for `velodom`. The package manifest, public exports, CLI binaries, tarball
allowlist, consumer fixture, generated starter, production build, and GitHub
Actions browser matrix are release gates. Passing them prepares a release; it
does not prove or perform registry publication.

### Local candidate verification — 2026-12-30

- Selected source: `e1f67b7fc10d6ca24c62bd105be002d4332ad453` (`1.0.1`).
  Windows x64, Node 24.12.0, npm 11.7.0, Playwright 1.61.1.
- Passed: `npm ci`, `npm run check`, all 450 Node tests, `npm run build`
  and `npm run pack:check` (including both package artifacts and seven
  generated starter combinations). No tracked source or lockfile was changed
  during verification.
- Strict local browser matrix: 8/9 passed. One Firefox run timed out waiting
  for “No charge or payment provider was used.” after the mock checkout action;
  the page remained at `/checkout`. Both Chromium profiles, the other two
  Firefox runs, all three desktop WebKit runs and mobile WebKit passed.
  This is not the historical Store administration report; root cause is
  unconfirmed. Actual GitHub Actions CI for this SHA was not run.
- npm audit snapshot: 16 workspace findings (2 critical, 4 high, 10 moderate).
  `--omit=dev` retained Vite and source-map-js findings. Vite 8.1.3 is in the
  workspace and allowed by the generated starter's lower bound; the published
  framework treats Vite as an optional peer, not bundled browser code.
  Review [Vite](https://github.com/advisories/GHSA-p4f5-76q4-ffq7),
  [cross-spawn](https://github.com/advisories/GHSA-w3gc-668g-rf8f) and
  [source-map-js](https://github.com/advisories/GHSA-68fv-2mgg-jv7q).
  No automatic dependency fixes were applied.
- Decision: keep R1 open. Address the dependency findings, diagnose Firefox
  checkout, then verify any replacement candidate at its own SHA.

### Dependency follow-up

The remediation uses an updated workspace lockfile, Vite `^8.3.7` in the
scaffolder/reference manifests, and happy-dom `^21.0.4` for repository tests.
The clean install resolved Vite 8.4.6, cross-spawn 7.1.2 and source-map-js 1.3.0
and reported zero known findings, down from 16 in the recorded audit. This
does not assert that previously installed consumer lockfiles are remediated.
The checkout browser test now observes the mock POST response and still
requires the success UI. After the update, all 450 tests, build/pack checks
and all nine strict local browser runs passed, including three Firefox runs.
Both full and production-only npm audits reported zero known findings.
The prior Firefox failure was not reproduced; keep it under observation
rather than treating the improved assertion as a root-cause fix. Exact-commit
GitHub Actions verification remains open.

### Publication Policy

- Do not publish or change the `latest` tag without explicit approval for
  the exact version and registry operation.
- Record every published version and package URL in `CHANGELOG.md`.
- Run the complete package and browser gates before every future release.

## Initial Publication Gates

- Select an unused version for both packages, complete the final
  package/tarball/browser gates for that exact release commit, and verify
  registry name/version ownership and availability.
- Obtain explicit owner approval for the exact publish/tag command.
- Publish and verify `velodom` before `create-velodom`, because the wrapper's
  dependency must already resolve. Then smoke-test `npm create velodom@latest`
  from a clean directory. Never infer success from workspace linking.
