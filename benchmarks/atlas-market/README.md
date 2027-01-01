# Atlas Market — reproducible comparative application benchmark

The five independently implemented AI-assisted client-side applications share
one contract, visual stylesheet, server and dataset. They are intentionally
outside the npm workspaces and package exports. No framework is forced to use
another framework's rendering or state primitives. See [the contract](shared/SPEC.md)
and [the comparative results](../../docs/BENCHMARKS.md).

## Reproduce locally (Linux, Node 24, npm 11)

From the repository root, build and pack VeloDom. Do not publish:

```sh
npm ci
npm run package:build
mkdir -p benchmarks/atlas-market/artifacts
npm pack --workspace velodom --ignore-scripts --pack-destination benchmarks/atlas-market/artifacts
cd benchmarks/atlas-market
# The original measured tarball is not committed. For a newly built candidate,
# refresh VeloDom's local-file lock if its integrity differs.
(cd velodom && npm install --package-lock-only --ignore-scripts && npm ci)
for app in react vue svelte angular shared; do (cd "$app" && npm ci); done
(cd shared && npm test && npm run benchmark)
```

The benchmark installs a Linux-oriented headless Chromium package, so a
supported Linux host is expected. Run the benchmark without heavy competing
jobs. The runner sequentially builds all apps, executes the same accepted
journeys in fresh server/browser contexts, rotates framework order across cold
samples, and records results to JSON. Set BENCH_SAMPLES for repeated runs.
The shared server uses in-memory SQLite by default for isolation; DB_PATH can
point to a disk file. No real orders, payment, credentials, production data or
public deployment are involved. Results represent this exact small-to-medium
SPA workload and are not a universal framework ranking.

`package-lock.json` files pin measured dependencies. Raw measured data is
`shared/benchmark-results.json`; re-running overwrites it unless BENCH_OUTPUT
points elsewhere. Do not commit generated dist, binaries, sqlite databases,
screenshots or node_modules.
