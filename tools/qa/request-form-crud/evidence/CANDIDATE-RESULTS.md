# Independent packed browser promotion result

Actual Chromium 158.0.8127.0, Vite 8.4.6, Node SQLite and loopback HTTP; 1280×800 desktop and emulated 390×844 mobile viewport. Same fixture source and per-viewport fresh file SQLite. Main archive SHA256 `323ee3c45c8e449c5e00b26c0b16cd9ab0a697d1065e7b740f2e3208b94032c9`; final candidate `abc89516018d7a7314507f458c575cd52b544e3a0b5bbff45655a0289885a5a2`.

| Arm | Desktop | Mobile | Total |
|---|---:|---:|---:|
| Exact main | 17/19 | 17/19 | 34/38 |
| Candidate, default | 19/19 | 19/19 | 38/38 |
| Candidate, route preload opt-in | 19/19 | 19/19 | 38/38 |

Candidate **76/76 pass, zero failures/skips**. Paired total 110/114, with the four repeated, known main failures documented in MAIN-BASELINE.md; the runner exited zero because all strict candidate gates passed. The opt-in build's 19 JS assets had identical filenames and SHA256 digests to candidate default, with route-specific HTML hints added separately. Initial route tests confirmed no unrelated page resources; direct guarded route fetched its mapped public hint but did not evaluate denied page script.

## Request / Form / CRUD
- Named HTML request bindings performed real GET with encoded query, stale delayed GET superseded by a new filter, POST, PATCH, DELETE. Scope leave did not allow old response to populate new DOM.
- Native required validation prevented a POST; progressive form 422 kept draft and exposed aria-invalid field error. In both candidate modes and viewports, a real second submit while first write was pending produced exactly one HTTP POST, one accepted durable row, and success state (main sent two, committed two and navigated away).
- Real CRUD rows persisted across database close/reopen; stale revision update returned 409 without clobbering user draft; bad CSRF returned 403; anonymous and cross-tenant reads denied, viewer write denied. An already committed write survived later client abort. Native 303 fallback tested with a same-origin standalone HTML form and JavaScript disabled, not a claim that the SPA server-renders its forms.
- Native fragment back/forward retained exact input DOM node, draft, selection [1,4], active mount count 1, and no repeated page-data GET; input focus moved as normal browser fragment behavior (focused=false). Real query navigation loaded new route data/scope. Denied route script not evaluated. No uncaught browser page errors or viewport horizontal overflow in final checks.
- The fixture backend's auth, CSRF, idempotency, revision checks, persistence and write retry policy are application/backend responsibilities, not provided by the framework. This test is not a production security certification.

Raw `paired-final-results.json` SHA256 `6e636eec295852aa3a57af07855c398f56632f1d4afaaa7bf0e60544998aaceb`, build and run logs alongside. No timing superiority or general RAM claim. Only this independent Chromium gate is approved; merge also requires the root's complete release/build/size/browser CI gates.
