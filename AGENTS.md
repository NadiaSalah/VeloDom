# VeloDom contributor instructions

Read [packages/velodom/AI_CONTEXT.md](packages/velodom/AI_CONTEXT.md) first for the
public contract and lesson map. Use [packages/velodom/docs/SYNTAX_REFERENCE.md](packages/velodom/docs/SYNTAX_REFERENCE.md)
and [FEATURE_INVENTORY.md](packages/velodom/docs/FEATURE_INVENTORY.md) for affected
syntax/capabilities, and [docs/README.md](docs/README.md) for the complete handbook.
Start with the requested files and direct dependencies; search with `rg` before
expanding scope. Read relevant lesson sections rather than repeating all docs.

## Framework identity and boundaries

- HTML-first, compiler-first, folder-first, convention-over-configuration,
  runtime-light, vanilla JavaScript/TypeScript friendly. Prefer ordinary HTML and
  small documented `vd-*` directives; no required JSX, virtual DOM or global store.
- Reusable core belongs in `packages/velodom/src`. Application behavior belongs
  in `src/pages`, `components`, `layouts`, `api`, `assets` and app-owned modules.
  Keep the backend independent; server authorization and secrets stay server-side.
- The publishable framework is `packages/velodom`. The teaching blog/store are
  consumers; do not couple Core to their fixtures, branding or backend policy.
- Use stable public imports and documented conventions; do not invent exports,
  directives, plugin services, file names or generated syntax.
- Preserve cancellation, guard-before-load, lifecycle rollback and teardown,
  owner-scoped state/data, public lazy loading and strict size gates. Client
  guards, plugin manifests and preload hints are not authorization or sandboxing.
- For affected UI, provide loading/error/empty states, accessibility and SEO.
  Do not change versions or publish npm unless release work is requested.

## Change scope and cleanup

Before editing, inspect implementation, types, tests and relevant package/lesson
contracts. Trace dependencies both ways and determine public, internal, CLI and
generated-output impacts. Fix related confirmed mismatches, not unrelated files.

After editing, search for the implementation or syntax the change replaces.
Remove proven dead, unreachable, duplicate, superseded or debug-only code created
or exposed by the change; retain active compatibility, migration tests and
historical evidence. If uncertain, preserve and report it. Consolidate equivalent
helpers only after tests demonstrate preserved behavior. Do not rewrite unrelated
subsystems, weaken security, loosen budgets or hide failures to make tests pass.

For foundational changes, inspect only affected dependents:

| Change | Dependent surfaces |
| --- | --- |
| Compiler | directives, expressions, state/events, components, router, vd-css, generated calls, maps/diagnostics, production bundle |
| Runtime/state | compiler-generated calls, bindings/conditions/loops/effects/computed, components, forms/requests, DOM, lifecycle and errors |
| Components | props, slots, events, local state, nesting, routing, styles and cleanup |
| Router | guards/links/history/params, lazy resources, request/data ownership, fallback, base path, Vite and starters |
| Styling | compiler/runtime, components, responsive/RTL/themes, production and starters |

## Public contracts, CLI and packages

For every public change, align compiler/runtime implementation, declarations,
exports, examples and documentation. Check actual package.json metadata, imports,
subpaths, files, bins and generated output when relevant. No workspace-only
feature may be described as an npm export.

For a new public capability, classify CLI impact: none, default included,
optional prompt, starter/language-specific, generated configuration/dependency,
or post-create action. If appropriate, update the shared CLI and prompts,
templates, generated dependencies/scripts and starter README/UI/examples.
Test affected combinations, including Minimal/Blog/default, JS/TS, and optional
Tailwind/ESLint/Prettier/features where applicable. Check Empty and other affected
starters too. Verify generated projects use current public imports and syntax.

## Documentation and educational content

- Canonical lessons live in `packages/velodom/docs/lessons/`. The teaching site's
  Features and Reference pages consume them. Edit the lesson once; run
  `npm run docs:sync` and `npm run docs:check`. Do not hand-edit the generated
  package `docs/LESSONS.md` index.
- For public changes update affected lesson, specialized syntax/reference,
  feature inventory, package README and AI contract/guide; keep root handbook,
  changelog, TODO and release notes accurate. Do not repeat lesson prose.
- Search affected templates/generated projects, examples, tutorial pages,
  feature cards, code snippets, demos and educational UI for obsolete syntax,
  keys, APIs or options. Preserve intentional compatibility/migration examples.
- Distinguish supported, opt-in, experimental, application-owned and planned
  behavior. Historical probes/raw reports are dated observations, not current
  assertions; keep original evidence and use maintained passing regressions.
- Build and verify the educational site when lessons or rendering change.
  Pages deploy must wait for strict release and packed Request/Form/CRUD and
  Prefetch/Lazy/Plugin gates, and
  must not publish superseded main. Verify deployment separately from the build.

## Verification and completion

Add or update focused regression/feature tests. Preserve compatibility tests;
remove tests only with intentional behavior removal. Use targeted checks while
iterating, then choose the applicable existing commands:

| Scope | Required verification |
| --- | --- |
| Every change | `npm run check` or relevant checks, plus affected tests; explain exclusions |
| Core/compiler/runtime/public contract | `npm run build`, `npm test`, strict browser matrix and package consumer/size gates |
| Request/form/CRUD | retain independent SQLite/backend and packed browser release gate |
| CLI/templates/exports | package consumer, generated starters, `npm run pack:check` and affected browser tests |
| Lessons/site | `npm run docs:sync`, `npm run docs:check`, Pages build/asset/sitemap verification and browser smoke |

Run `npm run pack:report` for shipped-file or release changes; no publishing as
part of verification. Use `docs/RELEASING.md` for the full release commands.
Never imply a local build or PR test means Pages is published.

Before reporting, confirm affected code, public types/exports, CLI/templates,
examples, tests and docs agree. Report concisely: change and cleanup, affected
contracts, CLI/template impact if any, lesson/site sync, checks actually run
and results, preserved compatibility, unresolved mismatches/blockers, and
verified publication status if relevant. Mention unaffected layers together.
Do not repeat a long checklist or assert checks that were not run.
