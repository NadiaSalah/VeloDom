# Scoped live data lab

An application-level experiment on VeloDom exact PR #5, not shipped framework functionality. Five production apps share the exact server, transport, UI geometry and scope rules. Two modes use the same production build: `?mode=snapshot` is scoped invalidation plus full **visible projection** refetch; `?mode=delta` is invalidation plus typed projection changes. Both perform an authorized initial snapshot. Neither fetches the entire 1,200-item catalogue unless an application separately chooses to do so; the server returns first 24 visible records plus total.

See [architecture](STRATEGY.md), [backend protocol](SERVER.md), [security model](security/THREAT_MODEL.md), and [preregistered QA design](qa/PREREGISTERED-QA-PROPOSAL.md). The security assessment is for a local HTTP test fixture with fake cookie tokens, not a production authentication or distributed change-data-capture system.

## Reproduce

Requirements: Node 24 with node:sqlite, npm, Linux Chromium/Playwright. Use exact dependency locks. Regenerate the VeloDom package from repository base commit `0b3540ac578723ffda61b586f30c54ac372060ef`; the lab can remain on a checkout of the experiment branch, because core files are unchanged. From repository root:

```sh
npm ci
npm run package:build
mkdir -p benchmarks/scoped-live-lab/artifacts
npm pack -w velodom --pack-destination benchmarks/scoped-live-lab/artifacts
cd benchmarks/scoped-live-lab
# Packed artifact downloaded for original run SHA256 bf42ab098c6725fd73163d6d02b516bf0586e0437b7d7a383e61afd2fe5ec789.
# Repacking npm metadata may differ; compare source commit and build fingerprint.
for app in velodom react vue svelte angular; do
  (cd apps/$app && npm ci && npm run build)
done
node --test test/backend.test.mjs test/client.test.mjs
node --test security/backend.test.mjs security/helper.test.mjs security/integration.test.mjs
node qa/backend-independent.mjs
(cd apps/velodom && npm test)
```

The browser runner uses the exact package dependencies and production dist for each framework. It starts fresh local SQLite/auth fixture per test; server mutations are direct harness calls, not exposed HTTP mutation endpoints. No real account or production data is used. Timing tests run serially to avoid independent build/test CPU contention. See [QA runner instructions](qa/README.md) and [results](qa/RESULTS.md) for exact browser setup and measurement conditions. The [Arabic executive report](REPORT-AR.md) explains the decision and limitations.

## Security and deployment boundaries

Do not expose this fixture to the public internet. Replace static fixture cookies with production authorization/session middleware, CSRF protection for unsafe endpoints, TLS and canonical trusted origins. Use transactionally captured projection revisions and bounded event retention/outbox across production DB writers/processes, rather than this single-process fixed-scope fixture. SSE invalidations are hints; server state is authoritative. On hidden or unexpected disconnection the private projection clears; the authorized snapshot restores on resume. No persistent client cache, no app-wide connection, no hidden-route background work or framework default behavior changes. Temporary transport loss can disrupt visible data until reconnect; that is an intentional security tradeoff. Local drafts are separate from remote data and are cleared at terminal auth failure/real scope departure as specified.

A no-store static server makes a warm profile test distinct from real HTTP asset cache hit behavior. Report payload-body bytes separately from headers and lower-protocol transfer overhead. Browser OS background visibility not automatically proven by synthetic visibility events. Neither memory zero nor arbitrary all-data sync is claimed.

## Follow-on opt-in Adaptive Delivery experiment

This stacked branch adds `?mode=adaptive` and the server's authorized smaller-envelope selection. It does not replace either fixed control or alter VeloDom core. See [Arabic report](ADAPTIVE-REPORT-AR.md), [design](ADAPTIVE-DESIGN.md), [server](ADAPTIVE-SERVER.md), [security](security/ADAPTIVE_THREAT_MODEL.md), and [performance decision](qa/ADAPTIVE-DECISION.md). Reproduce the new browser study using the pinned QA dependencies and `qa/adaptive-run.mjs` with the profiles in [preregistration](qa/ADAPTIVE-PREREGISTRATION.md). After installing dependencies, `node qa/assemble-adaptive-results.mjs` reconstructs all retained functional, primary, dynamic and stress data from versioned records; `node qa/adaptive-summarize.mjs` summarizes those records. See [recovery](qa/ADAPTIVE-RECOVERY.md) for the explicitly disclosed first workspace interruption. The PR6 report is historical and remains unchanged.
