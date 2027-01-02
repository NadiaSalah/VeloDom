# Independent scoped live-data QA reproduction

Run from this directory after building the five applications under ../apps using the pinned package/lockfiles and common ../server.mjs, ../shared/scoped-sync.mjs, CSS and boot script. Node 24; browser dependency fallback during original lab used genuine Chromium 158.0.8127.0 and Playwright 1.61.1. To reproduce independently install this directory's pinned devDependencies (`npm install --no-audit --no-fund`). If browser binary packaging is unsupported on your host, use equivalent Chromium and document changed environment; no synthetic browser results.

- `node backend-independent.mjs`: independent actual HTTP/backend 10 cases.
- `QA_MODE=functional QA_FRESH=1 node run.mjs`: 5 frameworks × 2 arms × desktop/mobile × 13 cases.
- `node browser-races.mjs`: actual VeloDom/browser delayed wrong-scope/invalid payload tests, 4 cases.
- `QA_MODE=performance QA_SAMPLES=3 node run.mjs`: sequential rotated mobile trial, only artifact checksum frozen/functionally eligible variants. Set `QA_RESUME=1` to preserve completed sample iterations after interruption. No build/test concurrency during timing. 
- For VeloDom-only extended stress, `QA_MODE=stress QA_ARM=snapshot node run.mjs velodom`, repeat delta. Original two stress arms executed concurrently on independent browser processes and DBs with separate output JSON, non-timed correctness only. Do not run it concurrently with comparative performance timing.
- `node adaptive-envelope.mjs`: actual independent HTTP typed-delta vs reset-envelope size audit (illustration, no adaptive implementation in this cohort).
- `node summarize.mjs`: summarize raw results.json.
- Optional `QA_OUTPUT=/path/to/results.json` selects independent output; preserve initial functional artifact freeze in that file before performance/stress.

Original benchmark interruption preserved 9 completed iterations and resumed remaining 21; see INTERRUPTION.md. Initial corrected terminal-denial and wrong-scope oracle mistakes retained. Native hidden-tab behavior could not be induced in this headless Chromium; the visibility-change test explicitly simulates document hidden/state plus event. Core/security tests supplement rather than duplicate these browser tests. No real auth, network-scale or production security certification. All private data synthetic fixture only.

Repository copy: the exact parsed final raw observations are split into `../evidence/final/` by framework/arm, with metadata; run `node assemble-results.mjs` to reconstruct results.json. Earlier timing interruption checkpoint and first oracle-failure evidence are retained separately under ../evidence. Logs have .txt suffix to keep them tracked. The separately delivered archive retains original raw JSON and screenshots. All test sources run offline after dependencies are installed. 
