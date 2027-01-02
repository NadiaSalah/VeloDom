# VeloDom scoped live-update fixture

This is an application-level experiment, not a new VeloDom API. It uses the exact packaged PR6 VeloDom 1.0.1, ordinary page lifecycle hooks, `ctx.signal`, `ctx.onCleanup`, accepted `ctx.route.hash`, and existing `vd-key`. All five framework fixtures use the shared transport and backend protocol.

- `#catalog` (default) selects catalog-home; `#office`, `#all`, and `#detail` select other bounded scopes. All catalog scopes are top 24, not full 1,200 DOM records.
- `#inactive` releases the active transport and rows while retaining the shell/global draft. Actual `/inactive` unmounts the page and releases drafts. Mode query `?mode=snapshot` selects full scoped revalidation, `?mode=adaptive` opts into the shared adaptive delivery policy; omitted, ambiguous or other values keep the original typed-delta control. No application-level polling, device profiling, deferred paint loop or core changes.
- VeloDom state is shallow. The app preserves same-ID row object references (including changed fields), validates membership/order before writing, copies only fixed authoritative fields, and commits a new top-level view once per accepted update. `vd-key` can then retain DOM rather than recreate changed rows. Drafts are client-owned, cleared on scope departure and membership removal.
- The shared helper owns transport, bounded retry, revision validation and abort. Per-view generation, actual page signal and accepted route hash fence commits. Hidden/pagehide clears tenant-private remote rows and pauses transport; resume requires an authorized snapshot. Terminal auth/protocol failure clears local drafts too.
- Initial static boot shell is neutral and shares layout CSS across frameworks; no private data in HTML.

`npm test` checks reference retention, rejected base/order atomicity, and scope allowlisting. `npm run build` uses Vite 8.4.6. `node browser-smoke.mjs snapshot|delta|adaptive` exercises a fresh local SQLite fixture in Chromium (requires installed lab Playwright and `/tmp/chromium`); pagehide/pageshow are explicitly simulated. Logs and build input hashes are retained beside the fixture.
