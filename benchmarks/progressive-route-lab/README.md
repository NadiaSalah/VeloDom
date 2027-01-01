# Progressive route laboratory: experiment evidence, not a release

See [decision and measurements](../../docs/PROGRESSIVE_ROUTE_EXPERIMENT.md).
The evidence preserves individual candidate diffs, synthetic multi-route
fixtures, exact raw acceptance outcomes (including rejected proposals), shell
recipes and comparative harness. Binary packs and generated dist are intentionally
not checked in. No npm publication or production user data.

## Reproduce the separate experiments

- Use the earlier [Atlas Market sources](../atlas-market/README.md), identical
  public seed/API, and its shared Playwright/Chromium dependency installation.
- Rebuild the baseline from exact commit ea09554fc385445a44b20a69de52d2807601ad23
  or use original recorded baseline archive. Keep an immutable baseline.
- A: route preload active in this experimental branch as an explicit build
  option; see packages/velodom/docs/ROUTE_PRELOAD_EXPERIMENT.md. Build and pack;
  original measured candidate archive was produced before doc-only JSDoc fixes.
  Inspect preload-route-fixture/verify.mjs for route/base/guard and asset isolation.
- B: group-fixture/README.md and raw comparisons reproduce unsafe and strict
  grouping alternatives plus a CSS-only prototype. Apply
  group-artifacts/experimental-route-style-grouping.patch to a baseline
  checkout to build its patched archive, not this branch's active runtime.
- C: data-artifacts/parallel-public.patch applies to the baseline in a
  separate checkout. Build and pack the candidate, then apply
  atlas-page-data.diff to two otherwise identical copies of Atlas. Apply
  atlas-opt-in.diff only to the parallel copy. This intentionally changes
  the application to a blocking public page-data read before comparing the
  parallel config against the same serial page-data contract. It is not a
  direct causal comparison to the historical mounted-fetch app.
- D: shell-lab/README.md and five verified patches reproduce the identical
  application-owned static shell and loading slots on all peers. Supply the
  baseline archive at the location its lock expects. Combined shell + A uses
  identical VeloDom shell source, A candidate pack and explicit preload
  option only. No early private data or automatic template evaluation.
- Prepare candidate dist directories according to qa/manifest.json.
  lab/velodom-base uses the reference pack; lab/velodom-preload uses A
  and explicit root home mapping; lab/velodom-single uses baseline and
  Vite 8 build.rolldownOptions.output.codeSplitting=false
  (one-page control, rejected as multi-route default).
- From the earlier benchmarks/atlas-market/shared install pinned browser
  tooling. From this lab's qa, execute node compare.mjs and the safety scripts.
  See qa/PROTOCOL.md for manifest variants, sample/order, gate and
  measurement definitions. Harness dependencies use adjacent Atlas shared
  directory (repository-relative paths adapted from original local lab).
  The shell developer's verify script uses the original Linux Chromium binary
  path; use the independent qa shell verifier for packaged repro.

Original measured archives are identifiable by SHA-256 in the report.
Use an archive supplied with the evaluation for exact-byte reproduction;
a fresh compile with doc-only edits can produce a different tarball.
Archived raw measurements retain observed results; ephemeral host paths
are redacted if present. Do not commit generated dependencies, SQLite
databases, dist or screenshots.
