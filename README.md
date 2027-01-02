# VeloDom

<p align="center">
  <img src="docs/assets/VeloDom-logo.svg" alt="VeloDom logo" width="260">
</p>

<p align="center">
  <a href="https://nadiasalah.github.io/VeloDom/" target="_blank" rel="noopener noreferrer"><strong>Visit VeloDom Learning →</strong></a>
</p>

VeloDom is an HTML-first application framework for building modern web apps.
Its compiler-first frontend uses folder-based pages, optional `.vd` files, and
a lightweight reactive runtime. Framework
source is TypeScript; application authors choose Vanilla JavaScript or TypeScript.
No JSX, virtual DOM, required global store, or mandatory backend.

From a small site to a storefront or admin dashboard, connect to an independent
HTTP backend in any language. VeloDom provides client-side requests and optional
build-time static HTML; it is not an automatic full-stack SSR framework.

Current source version: `1.0.1`. This is a local release candidate, not proof
of npm availability. Publication, Git tags, GitHub pushes, and website deployment
are separate operations requiring owner approval.

## Documentation

- [Complete handbook and examples](docs/README.md)
- [Package Quick Start](packages/velodom/docs/QUICK_START.md)
- [Canonical educational lessons](packages/velodom/docs/LESSONS.md) — edit
  the linked Markdown files to update the teaching site.
- [Syntax reference](packages/velodom/docs/SYNTAX_REFERENCE.md)
- [Optional scoped live delivery recipe](examples/scoped-live-delivery/README.md) — application/backend-owned, fixed scheduling and optional smaller authorized envelopes, not a Core feature.
- [Feature inventory and limitations](packages/velodom/docs/FEATURE_INVENTORY.md)
- [Post-merge compatibility and repair evidence](docs/post-merge-compat/REPAIRS-AR.md) — exact tested artifacts, historical comparisons, and verification limits.
- [AI context](packages/velodom/AI_CONTEXT.md) and [AI guide](packages/velodom/docs/AI_GUIDE.md)
- [Current TODO](docs/TODO.md), [release checklist](docs/RELEASING.md),
  [engineering decisions](docs/NOTES.md), and [change history](docs/CHANGELOG.md)

Repository: [NadiaSalah/VeloDom](https://github.com/NadiaSalah/VeloDom).

## Project credits

Created and led by [Nadia Salah](https://github.com/NadiaSalah), in collaboration
with OpenAI Codex. VeloDom is a human-led, AI-assisted project: Codex supported
implementation, review, and documentation under the creator's direction. VeloDom
is an independent project, not an official OpenAI product.

The learning-site deployment is a reusable GitHub Pages workflow called only
after the strict release browser matrix and separate Request/Form/CRUD CI job
both succeed on `main`. To rerun manually, dispatch the release workflow on
`main`, not the deployment workflow directly. In repository **Settings → Pages →
Build and deployment**, select **GitHub Actions**. Check **Actions** for the
gate results, deployment status and published URL.
The generated site is uploaded as an Actions artifact, not committed to Git.
VeloDom's SEO build writes canonical URLs and the sitemap for the deployment
prefix; the blog does not maintain a second generator.
The deployment uses a repository subpath; see the deployment section of the
handbook for router base-path configuration.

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
Both setup modes offer Vanilla JavaScript or TypeScript. Add offline AI docs
with `--agent-docs`, or skip the copy with `--no-agent-docs` (default).
The snapshot lives in `.velodom/agent-docs/`, outside the app runtime.
After an upgrade, run `npx vd docs agent-status` and `npx vd docs agent-sync`.
Sync uses locally installed package docs (or the invoking CLI before install),
refuses modified/unowned files, and does not rewrite app source or `AGENTS.md`.
An existing project can opt in later with `agent-sync`; add a pointer to its
`AGENTS.md` manually if desired. Prefer installed references when a copy is stale.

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

## Status and handoff

- npm binary paths use `bin/` without a leading `./`, which npm's publish
  validation otherwise removes from the published manifest.

- Browser verification waits for the Store reload focus handoff before editing;
  this prevents a test interaction from racing the application's focus callback.

- Subpath hosting: `page-router.ts` now saves and restores scroll positions
  using the same browser URL. Static and client SEO keep local links under
  the configured mount; the blog reuses the framework's build output.
- Maintenance: `cli/application-declarations.ts` owns the formatter used by
  both `vd types` and `vd check`. Browser checks share one static server, and
  lesson markup uses shared CSS instead of repeating presentational classes.

- The source candidate is `1.0.1`; local checks do not establish npm publication
  or a release approval. See [release gates](docs/RELEASING.md).
- The [roadmap](docs/TODO.md) owns pending work and progress counters. Independent
  learner/backend validation, release gates and platform research are separate
  from implemented features.
- [Engineering notes](docs/NOTES.md) record architecture decisions; the
  [changelog](docs/CHANGELOG.md) records historical changes and evidence.
- The [package inventory](packages/velodom/docs/FEATURE_INVENTORY.md) distinguishes
  supported, legacy and unavailable features. Native platform adapters and
  automatic SSR/hydration are not shipped.

## Verify locally

```bash
npm run check
npm test
npm run build
npm run pack:check
```

Browser gates require the matching Playwright engines; see
[the handbook](docs/README.md#browser-support). For public API changes, synchronize
the package syntax/AI guides, CLI and starter templates, tests, and the
[educational site](examples/velodom-blog/README.md). Keep business logic in the
application, not Core. Read [AGENTS.md](AGENTS.md) before continuing work.
Do not push, tag or publish without explicit approval.

For educational changes, edit `packages/velodom/docs/lessons/`, then run
`npm run docs:sync` and `npm run docs:check`. The site renders these sources
directly; the sync command regenerates the package lesson index. Keep API types,
syntax compatibility and release history in their specialized documents.
