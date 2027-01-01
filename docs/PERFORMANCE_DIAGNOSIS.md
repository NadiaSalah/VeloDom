# Atlas Market performance diagnosis — 2027-01-02

This follow-up preserves the original [five-framework baseline](BENCHMARKS.md).
It investigates VeloDom's slower cold catalog load, not whether it can implement
the functionality (original 80/80 acceptance cases passed). The shared backend
and asset server, 1,200 products, 24 initial cards, viewport, CPU/network
throttling and versions were the same as the baseline. Separate three-sample
rotating runs; browser instrumentation adds some overhead, so compare within
each run instead of directly comparing separate runs as exact promotion gates.
The measurements below are local browser lab observations, not Lighthouse
scores, real-user metrics, or a universal framework ranking.

## 1. Actual critical path

Cold mobile (390×844, 4× CPU throttle, 150 ms latency, 1.6 Mbps down), three
samples per variant. CDP network events record request initiation/finish,
and a MutationObserver marks the exact 24 expected populated product cards.
Fetch and body read timestamps are observed. Median milliseconds unless noted.

| Variant | First catalog shell | Start products fetch | Catalog ready | Initial JS requests | Initial shift sum |
| --- | ---: | ---: | ---: | ---: | ---: |
| VeloDom baseline | 1509.3 | 1827.7 | 3187.6 | 14 | 0.9811 |
| VeloDom same source, one JS chunk | 1220.3 | 1253.6 | 2609.6 | 1 | 0.8168 |
| Vue | 823.5 | 816.7 | 2108.7 | 1 | 0.4259 |
| Svelte | 661.9 | 658.0 | 2009.5 | 1 | 0.1245 |

The baseline request trace shows the initial entry/dependencies first, then
the lazy page template, then its page script, then selected directive runtime
chunks, then the named API request started by the page mounted hook. In one
representative sample: entry request 192–1067 ms; page template 1154–1337 ms;
page script 1351–1525 ms; conditional/text/binding/event/loop chunks requested
around 1544–1549 ms; products API initiated at 1862 ms. Several requests are
parallel within each wave; it is the sequential discovery waves, not the raw
count alone, that matter.

Observed products fetch-to-network-completion medians were 1243, 1245, 1249 and
1247 ms, respectively. The backend and API data size were identical. Approximate
network-completion-to-ready medians (CDP clock aligned to first navigation
request) were 96, 74, 44 and 80 ms. Thus the largest measured gap was **before
the products request**, not a demonstrated inability to render a large list.
VeloDom's larger initial loaded JS body (152,058 B versus Vue 76,658 and Svelte
52,944) and more discovery waves delay application startup.

Disabling code splitting in the actual Vite 8 build while leaving app source
unchanged saved 578 ms (18.1%) in this run. Single chunk is an option for this
small, effectively one-page workload, not a blanket recommended default:
larger multi-route apps benefit from lazy features, caching and route bundles.
It still did not beat Vue or Svelte here. No application or framework semantic
change is implied by this control experiment.

## 2. Runtime improvement without discarding lazy boundaries

The compiler already identifies required features from the accepted page/layout
manifest. Previously the router inserted the markup and only then awaited the
directive imports before calling mounted. The candidate prepares those selected
features concurrently with page resource preparation, before HTML insertion.
Data-before-module ordering, cancellation and feature selection remain intact;
there is no blanket import of unrelated route features when a manifest exists.
Two new regressions cover manifest selection/abort and lifecycle ordering;
**504/504** framework tests passed.

| Same follow-up run | Products fetch start (ms) | Ready (ms) | Observed shift sum |
| --- | ---: | ---: | ---: |
| Original VeloDom | 1743.4 | 3082.6 | 0.9811 |
| Runtime feature preparation | 1658.7 | 3029.6 | 0.8168 |
| Candidate runtime + earlier app-owned load in init | 1640.2 | 2985.7 | 0.8168 |

The core-only catalog reduction is modest (53 ms, ~1.7%; small-sample noise
could explain some of it). The first large pre-binding layout shift disappeared
consistently; the remaining shift was triggered by data arrival. Starting the
app's request earlier is a separate app modification, not a framework result.
Both split candidate variants passed 16/16 common journeys each (32/32).

## 3. Stabilize the app's loading layout

A layout-shift entry identified the catalog, paging and footer moving after
the loading status was removed and cards arrived. Keep a fixed status slot
and reserve initial grid space while data loads. The controlled experiment
changes only the candidate app's template/CSS, not shared competitor CSS or
the historical baseline.

| Same stability run | Ready (ms) | Observed shift sum |
| --- | ---: | ---: |
| Candidate runtime, original app | 2992.2 | 0.8168 |
| Candidate runtime, stable loading layout | 3093.7 | 0.0012 |

The layout treatment improved visual stability markedly, not download speed.
The stable split app passed 16/16 functional cases. In a separately timed
combined candidate + stable layout + one-chunk production build, the median
ready was 2570.8 ms and shift sum 0.0012. Do not compare these separate runs as
a strict head-to-head speed ranking; they suggest the direction of improvement.
The combined single variant initially passed 13, failed one immediate detail-text assertion and skipped two dependent cases. The detail container became visible before its populated text. Waiting for the same expected product text (not relaxing the assertion) yielded 16/16 on retry. Both raw records and the common wait-based test harness are retained. No claim of eliminating timing races from a single retry.

The package tested for the core candidate (before supplementary documentation)
had archive SHA-256 d06b5d141e03a26f4e34ba24ace14ac0bd7f97461851ccde6a8c4593c67552d1.
The baseline archive digest is recorded in BENCHMARKS.md. A later documentation
change does not change measured browser runtime code.

## 4. Next architectural optimization, in priority order

1. Generate route-aware modulepreload information for the initial concrete
   route at build time. Parallelize the serial template/script/feature waves
   without preloading every page or breaking lazy/abort semantics. Measure
   against the existing compiler graph, installed consumer tests and budgets.
2. Profile initial runtime and request-router chunks for unused capability
   bytes on one-page startup; keep lazy optional subsystems off the critical
   path. Preserve the framework's HTML-first API and security boundaries.
3. Document stable loading-state patterns and early application-owned reads.
   Do not claim Core automatically solves a page author's layout sizing.
4. Compare the same five apps again with identical stable loading shells and
   repeat mobile/high-latency/cache-warm/multi-route cases. Do not turn off
   lazy splitting globally or claim a general win based on this fixture.

Raw event traces, variants, harness and reproduction instructions:
[experiments](../benchmarks/atlas-market/experiments/README.md) and
[profiling script](../benchmarks/atlas-market/shared/profile.mjs).
