# VeloDom Roadmap

Current source version: `1.0.1`.

This is the active roadmap, not a chronological build log. VeloDom remains
HTML-first, compiler-first, folder-first, convention-over-configuration,
runtime-light and Vanilla friendly. Preserve JS/TS parity and existing public APIs.

Completed capability details belong in the
[feature inventory](../packages/velodom/docs/FEATURE_INVENTORY.md) and
[handbook](README.md). Historical work remains in [CHANGELOG](CHANGELOG.md)
and Git history. Old green CI runs do not verify a new commit.

## V1 local baseline

Progress: **6/6 capability groups implemented (100%)**.
This measures source implementation, not release approval or ecosystem maturity.

- [x] Compiler, preferred directives, safe expressions, folder and optional `.vd` authoring.
- [x] Runtime state, components/slots, keyed loops, lifecycle and cleanup.
- [x] Routing, guards, params/query/hash navigation and explicit page-data freshness.
- [x] Requests, middleware, auth-provider hooks, native/progressive forms and public caching.
- [x] Build-time content, SEO/static output, localization/RTL, optional PWA and diagnostics.
- [x] CLI, composable starters, language tooling, installed-consumer tests and reference apps.

## Release gates — do these next

Progress: **0/4 final release gates closed (0%)**.
Local checks and previous deployments are evidence, not substitutes for these gates.

- [ ] **R1 — Exact-commit verification.** Run `npm ci`, `npm run check`,
  `npm test`, `npm run build`, `npm run pack:check`, and the strict
  Chromium/mobile Chromium/Firefox/WebKit/mobile WebKit workflow on the exact
  candidate commit. Record the SHA and results in the release record.
  Keep the intermittent Store administration form report under observation;
  do not close it solely because one retry passed.
- [ ] **R2 — Registry and ownership check.** Immediately before an approved
  release, confirm both package names, owner account, authentication and version
  availability. The previous `velodom@1.0.0` unpublish is historical evidence;
  neither a 404 nor this repository guarantees that a name/version is reusable.
- [ ] **R3 — Explicit publication approval and clean-install smoke.** Publish
  `velodom` first, then the matching `create-velodom`. Verify registry
  dist-tags and create/build an app from an empty directory using npm, not
  workspace links or a local tarball.
- [ ] **R4 — Official release record.** After verification and owner approval,
  create the matching tag/release and move verified notes from `Unreleased`
  into a dated CHANGELOG section. Do not reset source history or claim npm
  publication from a website deployment.

## Quality and adoption — evidence before expansion

Progress: **0/3 external/conditional follow-ups closed (0%)**.
These preserve the previous P1, P2 and C08 tasks; consolidation does not mark
them implemented.

- [ ] **P1 — Independent beginner study.** Observe 3–5 volunteers building a
  first page/component and a small catalog/dashboard. Record time, unclear
  errors, manual setup, production surprises, and ability to find request/auth/RTL
  lessons. Use the unfilled protocol in [NOTES](NOTES.md). Agent-run tests cannot
  stand in for independent participants.
- [ ] **P2 — Teaching navigation.** Split the long guide into smaller lessons
  only if the study demonstrates navigation friction. Preserve existing
  `/features#...` links, literal code samples and the canonical syntax reference.
  Complexity: medium; CLI impact: NONE.
- [ ] **C08 — Optional Store/Admin starter.** Promote only a minimal proven
  subset of the reference app after users demonstrate repeated setup costs.
  Reuse existing installers and JS/TS options; verify packed builds and feature
  combinations. Complexity: medium; CLI impact: STARTER_SPECIFIC if approved.
  No Store/Admin template flag exists today.

## Maintenance validation

- [x] **2026-12-18 maintenance pass:** remove duplicate version readers; add
  manifest/lock/runtime/documentation version checks; consolidate current docs;
  synchronize the blog's version lesson and bounded navigation recovery;
  verify 440 tests, package/consumer builds and the strict five-browser matrix
  locally. This does not close R1's exact-commit CI requirement or diagnose the
  separately reported hosted module-load failure.

- Keep `npm run version:check` passing when changing release metadata. The
  framework manifest is authoritative; app `0.0.0` versions and protocol/schema
  version numbers must not be replaced with the framework version.
- Keep compiler/runtime/types/exports, starter code, blog examples and package
  docs synchronized. Compatibility inputs remain supported.
- Test deployment from an already-open tab as well as a fresh direct route.
  Revalidate HTML and retain prior hashed assets during rollout. The blog's
  bounded reload fallback does not diagnose network/auth/CDN failures.
- Do not claim the hosted navigation report is resolved without an authenticated
  browser check. The reported chunk was present in the saved artifact; its
  original browser/network failure has not been reproduced conclusively.

## Future research — not promised APIs

| Topic | Decision and prerequisite | Complexity / CLI impact |
| --- | --- | --- |
| C10 API-contract generation | Future-major investigation. Need a real local OpenAPI consumer, deterministic ownership and refusal to overwrite user handlers; keep manual JS and backend validation valid | High / POST_CREATE_STEP only if approved |
| Fine-grained reactivity | No promotion without a traced bottleneck and a measured net runtime benefit; preserve shallow-state semantics | High / NONE |
| SSR, hybrid rendering and hydration | Not implemented. Need per-request isolation, serialization, cache/security and takeover semantics before an optional server contract | High / undecided |
| Islands and partial hydration | Depend on a proven server-rendered fragment contract; current lazy routes are not hydration | High / undecided |
| Streaming and Edge adapters | Need a named platform and abort/backpressure/cookie tests; current Node adapter is a buffered HTTP bridge | High / optional integration |
| Critical CSS | Need route-level LCP evidence and cascade-safe build analysis; current CSS advice is not extraction | High / optional build configuration |
| Optional AI providers and migrations | Separate opt-in tooling only, consent/redaction/reviewable diffs, no required services or compatibility runtime | High / separate tooling if approved |
| CMS vendor adapters and request-time locale policy | Use existing typed content/dictionary contracts first; require a real backend/domain policy | Medium–high / optional |
| Virtual lists | Need measured pagination limits plus keyboard/focus/screen-reader proofs | High / NONE |
| Realtime recipes | Start with application-owned native SSE/WebSocket, reconnect, auth changes, bounded buffers and cleanup | Medium–high / NONE |

The prior research tasks were evaluations, not completed implementations.
No research item authorizes a new directive, dependency, CLI flag or runtime.

## Rejected directions

Mandatory JSX/TSX, virtual DOM, global store, AI/telemetry, server runtime,
framework-specific CSS, or React/Vue/Angular compatibility layers.
Payments, inventory authority, tenant authorization and backend credentials
remain application/server responsibilities, never Core conveniences.

## Public package map

Checked against `packages/velodom/package.json#exports` by `docs:check`:

```text
velodom
velodom/compiler
velodom/content
velodom/localization
velodom/node
velodom/assets
velodom/pwa
velodom/devtools
velodom/vite
velodom/vite-plugin
velodom/testing
velodom/cli
velodom/scaffolder
velodom/package.json
```

## Completion rules

A checked item needs implementation or external evidence matching its acceptance
criteria. Never count a research decision as a shipped feature, a local test as
browser CI, or a packed tarball as a published npm package. Future tasks should
name the owner, developer value, complexity, CLI impact and verification needed.
