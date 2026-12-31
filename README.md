# VeloDom

<p align="center">
  <img src="docs/assets/VeloDom-logo.svg" alt="VeloDom logo" width="260">
</p>

VeloDom is an HTML-first, compiler-first frontend framework with folder-based
pages, optional `.vd` files, and a lightweight reactive runtime. Framework
source is TypeScript; application authors choose Vanilla JavaScript or TypeScript.
No JSX, virtual DOM, required global store, or mandatory backend.

Current source version: `1.0.1`. This is a local release candidate, not proof
of npm availability. Publication, Git tags, GitHub pushes, and website deployment
are separate operations requiring owner approval.

## Documentation

- [Complete handbook and examples](docs/README.md)
- [Package Quick Start](packages/velodom/docs/QUICK_START.md)
- [Syntax reference](packages/velodom/docs/SYNTAX_REFERENCE.md)
- [Feature inventory and limitations](packages/velodom/docs/FEATURE_INVENTORY.md)
- [AI context](packages/velodom/AI_CONTEXT.md) and [AI guide](packages/velodom/docs/AI_GUIDE.md)
- [Current TODO](docs/TODO.md), [release checklist](docs/RELEASING.md),
  [engineering decisions](docs/NOTES.md), and [change history](docs/CHANGELOG.md)

Repository: [NadiaSalah/VeloDom](https://github.com/NadiaSalah/VeloDom).

## Technology

The package uses TypeScript and ESM, with optional Vite integration.
Repository checks use TypeScript, ESLint, Node tests, happy-dom, and Playwright.
The documentation blog uses Tailwind CSS and daisyUI; neither is required by
the framework. The Store example uses ordinary CSS.

## Run the workspace

Use a Node version compatible with the root dependencies (Node 22.13+ is the
CI baseline; Node 24 is also used locally). Package consumers have a separate
engine range declared in the package manifest.

```bash
npm ci
npm run dev
```

This builds the local framework and starts `examples/velodom-blog`.
For the independent storefront/admin reference:

```bash
npm run dev:store
```

## Create an application

After both packages have been published, the standard npm entry point is:

```bash
npm create velodom@latest my-app
cd my-app
npm run dev
```

Before publication, use the source checkout and a real local tarball:

```bash
npm run package:build
npm pack ./packages/velodom --ignore-scripts --pack-destination .
node packages/velodom/bin/create-velodom.js my-app --template minimal --javascript --css --yes --no-install
cd my-app
npm install ../velodom-1.0.1.tgz
npm run dev
```

The generated application's own version starts at `0.0.0`; its `velodom`
dependency uses the framework version. These are different identities.
Minimal, Blog, and Empty are the supported starters. The full documentation
site and Store are reference consumers, not hidden starter options.

## Repository structure

| Path | Responsibility |
| --- | --- |
| `packages/velodom/src` | Compiler, runtime, adapters, CLI and scaffolder |
| `packages/velodom/templates` | Shared starter layer and Minimal/Blog/Empty layers |
| `packages/velodom/docs` | Consumer documentation shipped in npm |
| `packages/create-velodom` | Small npm-create wrapper over the same scaffolder |
| `packages/velodom-vscode` | Private optional editor integration |
| `examples/velodom-blog` | Educational website using public package exports |
| `examples/velodom-store` | Storefront/admin reference, with a mock backend |
| `tools/scripts`, `tools/tests`, `tools/test-fixtures` | Repository verification |
| `docs` | Handbook, roadmap, decisions, release policy and history |
| `.github/workflows` | CI; not an automatic npm publishing authorization |

GitHub receives tracked source, tests, docs and the lockfile. npm receives only
the package allowlist: built ESM, declarations, binaries, templates and consumer
docs. Websites receive their production build. Never commit credentials,
`node_modules`, build output, local deployment checkouts, or tarballs.

## What is implemented

Folder and single-file pages/components, layouts, routing/guards, text bindings,
keyed loops, events, forms, request middleware/auth providers, public-data caching,
SEO/static route output, content, localization/RTL and optional developer tooling
are implemented and covered by repository tests. See the feature inventory for
the exact status of each capability.

Static SEO output uses client takeover, not automatic SSR hydration.
Browser auth helpers do not replace server authorization. The Store does not
process real payments. Lab is optional and development-only.

## Current maintenance update

The [roadmap](docs/TODO.md#desktop-and-cross-platform-delivery--opt-in-roadmap)
now records an optional cross-platform adapter contract, Electron/Tauri/mobile
feasibility and security work, shared HTTP backend recipes, and deployment,
accessibility, larger-app and editor recommendations. Native platform support
is not yet a shipped integration.

The CLI now separates source analysis, graph construction and Markdown
formatting from command dispatch. The handbook and package AI context explain
the smallest syntax choices and backend error boundaries; a local HTTP contract test covers
success, rejection and cancellation. Independent learner/backend validation
and release approval remain separate in [the roadmap](docs/TODO.md).

- Refreshed the build and test dependency lockfile after the local R1 audit.
  Project generation and the reference apps now require Vite `^8.3.7`;
  the clean install resolves Vite 8.4.6 and reports no known findings. The
  browser checkout test now checks the mock order HTTP result before the UI.
  All 450 tests, build/pack checks and nine strict local browser runs passed.

- [Local R1 candidate verification](docs/RELEASING.md#local-candidate-verification--2026-12-30):
  `e1f67b7` passed install, 450 tests, build and packing. The browser matrix
  passed 8/9 runs; Firefox checkout and dependency findings need follow-up.
  No GitHub Actions run, version change or publication was performed.

- Added a [validation runbook](docs/VALIDATION.md) for preparing a fixed local
  artifact, collecting anonymized learner feedback and verifying persistence
  in an independent app. No participants, backend choice or release approvals
  are assumed; those TODO items remain open.
  The existing consumer audit accepts a local tarball path to verify the exact
  shared artifact without repacking; the runbook gives the command.

- CLI diagnostics now point to the original `.vd` file and line, even when
  scripts precede the template. `vd explain` prints the source position and
  `vd doctor` points to the actual invalid navigation attribute. The CLI project
  index reuses the build's single-file parser instead of extracting blocks
  separately; compiler and editor tooling share the location helper.

- The Minimal/plain-CSS beginner path now aligns the generated README, package
  Quick Start, teaching site's first lesson and CLI help. The packed-consumer
  audit copies the documented JS/TS snippets and builds both projects. The
  TypeScript folder-component command now emits a typed lifecycle hook.

- Roadmap execution has started: CI retains three independent Firefox and
  WebKit runs (not retries). The shared browser fixture now returns 404 for
  missing assets instead of the SPA shell, revalidates HTML and can switch
  release directories. The browser gate now also builds two Vite releases to
  test old tabs, direct route SEO, stale chunks, offline mode and denied storage.
  See [deployment verification](docs/RELEASING.md#local-deployment-transition-check).
- Current verification (2026-12-30): 445 Node tests, static checks, build/package
  gates and all nine browser runs passed, including three consecutive Firefox
  and WebKit runs (M1). M2 added a retention regression (446 Node tests total)
  and passed all five local browser profiles.
  M3 added a [pristine Minimal baseline](docs/NOTES.md#minimal-build-baseline-m3)
  to the packed consumer report and a 25-round-trip navigation cleanup test.
  The full build and performance gates passed; P0 is 3/3 (100%).
  DX1 and DX2 are locally complete. P1 requires independent learners and APP1
  needs a persistent backend and independent application developer.
  Store monitoring, hosted-incident verification and exact-commit CI remain open.
- Consolidated current status and TODO; moved historical evidence out of active
  instructions instead of treating old CI runs as approval for this commit.
- Unified the Node-only version reader for CLI and project creation.
- Added `version:check` for manifests, local consumers, lockfile, runtime plugin
  version, and current version references in documentation/examples.
- Preserved legacy syntax and semantic-version compatibility fixtures.
- Kept the blog's bounded chunk-load recovery application-owned. A reload fallback
  is not proof that an intermittent hosting/network failure has been diagnosed.
- Made the Firefox form gate click the input and assert text delivery before
  testing async validation, without retries or a longer timeout.

Implementation changes are in `src/shared/package-version.ts`, `src/cli.ts`,
and `src/scaffolder/create-project.ts` inside `packages/velodom`, plus
`tools/scripts/package/{check-versions,version-contract}.mjs`. Blog changes are
limited to navigation recovery and the plugin-version lesson. Related tests,
the browser gate, package AI guides, and repository docs were synchronized.

## Verification

Current router maintenance: initial mounting without a hash now preserves scroll
instead of resetting it after asynchronous components/hooks finish. This avoids
moving a visible link during a click. Navigation, Back/Forward and initial hashes
retain their scroll behavior. The router, lifecycle regressions, browser failure
labels, package syntax/AI context, handbook and blog routing lesson were updated;
temporary pointer probes were removed. CLI impact: NONE; no API/version change.
The blog layout reserves space for its lazy navbar so mounting it does not shift
interactive controls. A delayed-chunk browser regression reproduced the previous
65px shift; the layout and CSS now share that reserved header boundary.
Fresh build and browser verification passed; results and evidence boundaries are
tracked in TODO and NOTES.

```bash
npm run version:check
npm run check
npm test
npm run build
npm run pack:check
npm run browser:check
```

`build` includes package consumers, generated starters and performance budgets.
`pack:check` checks both npm artifacts without publishing. Real-browser verification
requires the matching installed Playwright engines; unit tests do not replace it.
CI must pass on the exact release commit. Do not infer registry state from a local
build or a historical workflow.

Local maintenance evidence (2026-12-18): 440 tests passed; version/docs/types/lint,
production builds, six generated starter combinations, installed Blog/Store
consumers, both package artifacts, and performance budgets passed. The strict
five-target browser run passed after the form-input delivery check described
above. All 21 tracked Markdown files passed the local file/anchor link audit.
These results are local evidence, not publication approval or a new CI result.

## TODO and handoff

The optional `createHttpClient` connects to independently deployed HTTP
backends. Generated projects include `.env.example` and an optional Vite dev
proxy. `VITE_*` values are public; production proxy, CORS, authorization and
CSRF enforcement remain server-owned. See the [backend guide](docs/README.md#connect-an-independent-backend).

The CLI build-analysis helpers now live in
`packages/velodom/src/cli/build-analysis.ts`; `cli.ts` coordinates inspection
and output. The roadmap's authoring-clarity section tracks proposed human/AI
learning improvements separately from implemented syntax. Backend integration
remains an explicit HTTP boundary, not a bundled server.

The latest maintenance pass moved CLI graph serialization to
`packages/velodom/src/cli/project-graph.ts` and shared literal regex escaping
through `packages/velodom/src/shared/regexp.ts`. This removes duplicate helpers
without changing CLI syntax. See the [cleanup backlog](docs/TODO.md#code-consolidation-review--maintenance-backlog)
for larger, test-gated splits; do not remove compatibility paths based on size.

The reordered [TODO](docs/TODO.md) prioritizes browser regressions and deployment
transitions, measured runtime weight, one small beginner path, independent user
testing, and a backend-connected pilot. Reuse existing tools and
examples instead of adding parallel systems. Each task records its owner,
acceptance criteria, complexity and CLI impact. Release gates remain separate;
guide splitting and a Store/Admin starter are conditional V1.x work.
This roadmap update changes no runtime, syntax, CLI option or package version.
No new server runtime, AI provider or migration layer is implied by research.

Read `AGENTS.md` and the package AI context before editing.
For token-efficient maintenance, `AGENTS.md` directs agents to read affected
sections and test direct dependencies first, expanding checks when warranted.
Examples remain available for integration verification.
The package manifest is the source of truth for framework version; regenerate the lockfile with npm,
never reset Git history or delete compatibility code to make versions look new.
Keep application behavior outside Core and update the affected tests/docs together.
