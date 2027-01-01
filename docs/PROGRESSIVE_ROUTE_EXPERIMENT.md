# Progressive route performance experiment (not a release)

**Branch:** experiment/progressive-route-performance. Baseline source commit
`ea09554fc385445a44b20a69de52d2807601ad23`, the CI-green performance-diagnosis
PR head, not main. No merge to main and no npm publication are authorized by
this experiment. Earlier comparative results remain immutable in
[BENCHMARKS.md](BENCHMARKS.md) and [PERFORMANCE_DIAGNOSIS.md](PERFORMANCE_DIAGNOSIS.md).

## Hypotheses and acceptance gates

A. **Route-specific initial preloading.** Reduce sequential module discovery
without eagerly evaluating page scripts, fetching unrelated routes, crossing
origins, breaking base paths, preloading private route data or defeating lazy
boundaries. Where route mapping is not provable, leave the baseline intact.
B. **Route grouping.** Package related production template/script/style
resources while retaining folder authoring. Measure cold and warm. Do not make
eager config import lazy page business code, break data-before-module ordering,
or combine unrelated pages into one eager bundle. If a grouping policy cannot
satisfy those semantics, it stays rejected/opt-in rather than a default.
C. **Parallel page data.** Only after an accepted route guard. Preserve transfer
data, invalidation, error/cancellation/cleanup, data-before-init, and server-side
auth/security. App must explicitly choose public read preparation where the
contract requires consent; never assume an arbitrary loader is public or pure.
D. **Shell-first / stable layout.** Trusted inert shell may precede the live app;
loading slots reserve space, real controls appear only when functional; no
duplicate IDs, event handlers or SEO claims. Use the same shell geometry across
five comparison apps and preserve an unchanged-app cohort for framework effects.
No automatically cloned/evaluated dynamic template and no unsafe HTML injection.

### Required tests

- Independent tests for each proposal plus framework full Node regression,
  strict TypeScript, lint, docs sync/link check, installed package/generated
  starters and production builds with unchanged existing performance ceilings.
- Multi-route cold/warm navigation, same-origin and deployment base, JS/TS and
  .vd where affected, lazy resource discovery, guards, superseded navigation,
  protected data, form/SEO/PWA/security regressions and browser cross-engine CI.
- Atlas Market five-framework equivalent user journeys against the same
  deterministic SQLite data, shared code-free backend, mock transactional
  checkout and 1,200 products, 24 per page. Measure actual populated catalog,
  fetch start, short-window layout shifts, initial resources, bundle bytes and
  warm route interactions. Repeated rotating trials after builds settle.
- Do not pass a skipped or failed assertion. Record first failures and repairs.
  No Lighthouse or real-user claims from local headless Chromium; no arbitrary
  increase of existing limits to make an experiment green.
- Classify each option: **eligible for review**, **opt-in/needs more evidence**,
  **reject**. Eligibility is not approval to merge. Preserve all raw data and
  exact artifact digests; note differences between framework and application
  changes.

Baseline packed distribution SHA-256:
`102664b7a38fac933b6e4a892019d66ad4ab769caba376fdfb7eee99b50977eb`.
