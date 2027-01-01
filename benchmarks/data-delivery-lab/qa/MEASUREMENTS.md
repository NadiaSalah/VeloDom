# Independent data priority and reuse experiment

**64/64 ordinary functional browser checks; 12/12 rotated mobile performance trials completed; 6/6 priority backend checks; 19/19 independently reproduced cache scenarios.** Additional strict native-hash and direct-anchor cases have deliberately recorded baseline/candidate failures (see Safety report); these are not treated as passing. All frozen builds had desktop/mobile acceptance and three cold mobile trials before any further root builds.

## Cold mobile medians (three trials per variant)

Same Chromium, 390×844, 4× CPU throttle, 150 ms latency, 200,000 B/s down and 93,750 B/s up. Each trial fresh DB/browser context, browser HTTP cache disabled. Separate cohorts, not one ranking. Ready is actual first 24 keyed product cards with text in the DOM, not shell paint. FCP/LCP and CLS are finite-window lab observations (750 ms after ready, no field-CWV claim).

| Cohort / variant | Catalog ready ms | Primary API start ms | Primary API end ms | FCP / LCP ms | CLS | Initial critical API body bytes | Post-ready background API body bytes* |
|---|---:|---:|---:|---:|---:|---:|---:|
| Native hash baseline (stable shell + preload) | 3389.6 | 1901.191 | 3154.778 | 560 / 560 | .002 | 217,371 | 0 |
| Native hash candidate (same app + patch) | 3161.4 | 1733.817 | 3001.063 | 740 / 740 | .002 | 217,371 | 0 |
| Priority baseline full catalog | 3655.8 | 2028.529 | 3369.205 | 2196 / 2196 | .817 | 217,371 | 0 |
| Priority paged API | 2781.5 | 2367.334 | 2539.817 | 2524 / 2524 | .817 | 2,337 | 0 |

*Background is additional noncritical API body bytes observed through 750ms after readiness (not future user interactions or long-term app background traffic). The paged critical bytes include both 2,256-byte first-page summaries and 81-byte metadata. Primary API CDP timings are relative to first document network event, whereas DOM-ready and browser paints use the page timing origin. Avoid subtracting across clocks; compare corresponding measures.

All raw ready observations:
- Hash baseline: 3941.7, 3095.0, 3389.6 ms.
- Hash candidate: 3124.6, 3616.8, 3161.4 ms.
- Priority baseline: 3764.4, 3636.6, 3655.8 ms.
- Priority paged: 2530.4, 2887.7, 2781.5 ms.

Priority architecture reduced initial API body 98.925% and catalog-ready median 23.9%; primary network starts later but ends faster because transfer is smaller. FCP/LCP were actually later, and layout shift unchanged (unstabilized comparison), so not every user-perceived measure improved. A server-data architecture change is **not** a framework-runtime speedup. No hidden full catalog transfer in paged app.

Hash candidate's cold median is somewhat lower but samples vary and cold optimization is not the candidate purpose. It retains existing stable-shell CLS behavior. No general cold speed claim from three trials.

## Warm native detail → catalog transitions

Two same-document cycles per trial. Rows below use median second cycle transition timings incl real Playwright automation and wait for actual content, not CPU-only DOM cost. Every warm request is logged with route and HTTP body bytes. Additional 150ms observation after each transition records responses without adding to transition timing.

| Cohort / variant | Warm detail ms | Warm catalog ms | API requests per two-cycle sequence | Body bytes per two-cycle sequence |
|---|---:|---:|---:|---:|
| Hash baseline | 1521.2 | 1713.1 | 4, 4, 4 | 869,484 each |
| Hash candidate | 290.1 | 291.6 | 0, 0, 0 | 0 each |
| Priority baseline | 1547.4 | 1721.2 | 4, 4, 4 | 869,484 each |
| Priority paged | 330.4 | 569.0 | 12, 12, 12 | 5,217 / 5,036 / 5,217 |

Hash scope candidate eliminated all redundant data calls across the warm loops and preserved same DOM identity in explicit native Back/Forward/clearing test. In separate 6-transition non-timed history workflow it removed six reads/1,304,226 body bytes. Candidate still fails pre-existing saved anchor scroll restoration (same as baseline); direct named targets focus/scroll correctly, real query guard and cancellation succeed. The coordinator's active candidate root size budgets failed slightly (reported site total267.4/267 KiB, runtime389.2/389, largest module40.4/40) despite functional/type/lint/build passing. Preserve tested candidate evidence; do not call it merge-ready or use measured numbers for a later different binary without retesting.

Paged architecture performs more calls (targeted queries and current route detail/cart/metrics) but vastly smaller total body; matched 10-action functional traffic sequence 7 full-baseline vs 16 paged responses, 1,304,361 vs 20,491 body bytes. Local array search is replaced by backend queries; network tradeoff matters. An extra independent rapid search late-result case passed; actual paged detail/add currently makes two detail requests (future optimization). Hash fix and paged architecture were **not** combined in this frozen comparison.

## Reuse / conditional validation

Independent reproduced real HTTP test: 9 uncached reads = 9 requests, 37,116 body bytes; five concurrent plus four warm reusable reads = 1 request, 4,124 body bytes. HTTP conditional checks: full 200 body 4,124 bytes then real browser 304 zero body; mutation changes payload/ETag, returns new 200. Node JSON helper does not parse raw 304 as a value; browser cache owns revalidation. Confirmed mutation invalidation/refresh, failed mutation retention, TTL expiry, error/abort, no-store/private/no-cache and credentials handled in separate 19 scenarios.

## Recommendation boundaries

- Prioritize correcting same-page native hash/history lifecycle scope and remove redundant full API reads, but retain strict budget and saved-scroll caveats; test exact release candidate before merge.
- Use first-page summaries/meta, targeted detail/cart, server-side search/pagination, and metrics when the dataset is large. Explicitly design UI loading states and avoid overstating FCP gains; no framework-only claim.
- Public request reuse should remain explicit, TTL-bounded, mutation-invalidated and not used for private/credential-bearing data without scope policy. Let correct HTTP caching/ETag negotiation handle wire-level validators; avoid ad-hoc 304 parser workarounds.
- No universal speed ranking, no measured combination of hash + paged + reusable cache. No production capacity or security certification.

Reproduction and exact raw sample paths: qa/PROTOCOL.md, manifest.json, compare.mjs, results.json, timings.log, SAFETY-RESULTS.md, hash-safety.json, hash-anchor-fixture.json, priority-api-safety.json, priority-traffic.json, cache-repro-results.json. All raw trials and exact uncompressed HTTP response evidence retained. No source changes to measured apps.
