# Verified improvements, Request/Form/CRUD release gate

Historical PR #8 promotion evidence at `a975999`. Later lifecycle/prefetch repairs are recorded separately in [post-merge repair evidence](post-merge-compat/REPAIRS-AR.md). These results do not verify later source or authorize an npm release.

The promotion branch starts from main cf715496f728242062f12fe62336358d6c38fe46; it does not merge the stacked experimental branches wholesale. See the prior [comparison](https://github.com/NadiaSalah/VeloDom/pull/3), [progressive route experiment](https://github.com/NadiaSalah/VeloDom/pull/4), [priority/reuse lab](https://github.com/NadiaSalah/VeloDom/pull/5), [scoped-live lab](https://github.com/NadiaSalah/VeloDom/pull/6) and [adaptive delivery lab](https://github.com/NadiaSalah/VeloDom/pull/7) for their exact original evidence.

## Selected candidate

- Prepare compiler-selected directive features earlier, preserve data-before-page-module evaluation and fence failure/cancellation. A new regression reproduced the old experiment evaluating a late candidate after failure; candidate aborts the pending preparation context before waiting on old cleanup.
- Native committed fragment-only navigation retains the existing live route scope, state and data; real path/query changes still navigate and run guards. Explicit anchors retain existing browser/router priority; a manually scrolled offset within an anchored history entry is not promised to be restored, and the prior baseline limitation is not claimed fixed.
- SEO description/canonical deduplication and concrete document rendering correctness.
- **Opt-in** concrete public routePreload only; disabled by default. Skip when HTML has a base element or mapping is not proven. No page module evaluation before guard, no generic preload of unrelated routes. It is an experimental option, not an automatic bundling or all-route preload.
- Progressive form pending duplicate submission no longer falls through to native navigation/second HTTP write. Before the fix, both desktop and mobile emitted two writes; the candidate submits once. This fixes one path, not global exactly-once semantics.
- [Scoped live delivery example](../examples/scoped-live-delivery/README.md): fixed 25 ms coalescing plus server's smallest authorized envelope; app/server-owned opt-in, no new runtime or default device scheduler. Real HTTP verification observes equal final data, one read per synchronous burst, sparse 195/195B, dense 2308/2285B for fixed delta/envelope, burst 196/196B (entity only, no universal speed/bytes guarantee).
- Separate [SQLite CRUD fixture](../examples/backend-contract/crud-node/README.md) for request/form tests, with auth/CSRF/revision/idempotency and real persistence. Local test fixture, not production auth.
- Educational site deployment depends on both the complete release matrix and the Request/Form/CRUD job at the same main commit. Manual release verification invokes the same gate, no direct ungated site deploy.

## What is not promoted

Broad global bundle/grouping changes, eager/private routes, experimental parallel public data prepare, global/persistent caches, automatic SSE or device fingerprinting, device-adaptive client scheduling and claims of zero RAM. Prior measurements were mixed or failed fixed size/semantic gates. A future request-overhead-aware scheduler and longer real-device memory plateau test are work for a separate experimental branch. No npm publication or package version bump.

## Request/Form/CRUD compatibility

The main and candidate consumers install exact packed artifacts and use the same declarative VeloDom page, browser test and authenticated SQLite backend. Backend controls are direct test harness functions, not external write endpoints. A held response after committed write makes abort-vs-rollback explicit: a UI abort cannot undo a server commit. Retry a write only if server idempotency/status policy permits. Failed refresh is distinct from failed mutation; reconcile authoritative state using an authorized read. Private reads are no-store, never identity-blind cached. Existing native forms and submitter controls still work.

Baseline exact main: 34/38 cases pass; the two known defects reproduced on desktop and mobile (native second progressive POST writes twice; native same-page hash history loses identity). Candidate pre-document-compaction passed 76/76 actual Chromium cases (normal and explicit public-route preload, desktop/mobile), with no skipped candidate cases, byte-identical JavaScript across the preload on/off outputs. Candidate final checks must use final package (documentation-only changes don't justify silently skipping verification). See [independent QA](../tools/qa/request-form-crud/PREREGISTRATION.md), [baseline](../tools/qa/request-form-crud/evidence/MAIN-BASELINE.md), retained raw and test logs.

Earlier candidate failed the unchanged Minimal entry graph by 5B, corrected through equivalent simplification (122749/122880 bytes in subsequent run); that build then failed total learning site JS 268.1/267 KiB. Both rejected logs retained. Canonical lessons are compacted and synchronized; budgets are never raised. Exact final test pass/failure is authoritative; merge requires all candidate checks, full build/pack/Node tests, independent SQLite + browser gate, and GitHub release workflow green. A successful post-merge main verification triggers the learning site.
