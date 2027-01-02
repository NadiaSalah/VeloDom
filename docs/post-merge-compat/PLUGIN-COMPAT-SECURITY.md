# Plugin compatibility security / lifecycle verification

Merged HEAD: a975999. Baseline: cf71549 (before promotion).
No core changes or remote writes. Third-party plugins are trusted executable
application code, not sandboxed by a manifest or browser route guard.

## Passing coverage

`tools/tests/integration/plugin-navigation-compat.test.js` adds three
integration tests:
- completed manager lifetimes install only once, clean up in reverse order and
  reinstall correctly after teardown;
- combined custom listener, shared-state and direction plugins retain state
  across hash-only navigation, old page scope cleans up on route change,
  denied page never loads/evaluates any of its HTML/script/data/manifest/style
  resources, accepted route loads once, all app plugins clean up at destroy;
- validation and progressive forms coexist with hash navigation and pending
  duplicate submit protection. Route exit cancels pending form signal and a
  transport ignoring cancellation cannot publish late success or navigate.

Targeted plugin/registry/API/security suites: 207 passed, 0 failed/skipped
(`plugin-security-suite.txt`). They include public API/package contracts,
plugin conformance, feature installer, built-ins, route preload, authorization,
CSRF, safe URLs, duplicate forms, request state and navigation cancellation.

## Separately reproduced baseline defects (not a promotion regression)

Exploratory tests intentionally remain **outside passing repository CI**:
`adversarial-plugin-races.mjs` and logs `adversarial-plugin-baseline.txt` /
`adversarial-plugin-merged.txt`. All three fail identically in both exact versions:

1. Manager destroy during delayed plugin setup completes before late setup
   returns its cleanup. Cleanup counter remains 0, expected 1.
2. A cleanup throws while traversing the reverse cleanup list. Earlier plugin
   cleanup is skipped; observed order ["second"], expected ["second","first"].
3. App destroy while plugin setup is delayed returns, but previously pending
   app.mount later resumes router.init and loads page (observed one load,
   expected zero); plugin cleanup is orphaned.

Actual source hashes identical at both commits:
- plugins.ts 8e7d613a27a8e156c9dd76a112272de55d3083ca1a78cd79fd58b49735492458
- velodom.ts 0b3f92a6ee5095ad0adc7dad8d72a20226d909dee57480165b5d2b69675768d9

Risk: listeners, network subscriptions or state from a disposed owner could
remain active; a destroyed app can unexpectedly mount again. This is a real
lifecycle defect, but not evidence of a newly introduced plugin regression.
Separate fix should coordinate setup and destroy generations, wait/fence
pending mount, release late cleanup exactly once, attempt all cleanups even
when some reject, and retain precise error reporting. No compatibility/security
claim covers these failing race paths. Route guard does not make emitted public
assets confidential; explicit modulepreload fetches without executing guarded
app code, as expected.

Reproduce from repository root (these exploratory assertions intentionally fail in both versions):
```sh
node --test docs/post-merge-compat/adversarial-plugin-races.mjs
PROBE_SOURCE=/path/to/cf71549-checkout/packages/velodom/src node --test docs/post-merge-compat/adversarial-plugin-races.mjs
```
