# Independent packed consumer QA (promotion gate)
Both production builds come from the identical fixture source and independently installed exact main/candidate tarballs; verify SHA256 and installed version/build logs. Candidate opt-in preload separately enabled; no arbitrary network external. Real Chromium desktop and mobile viewports; fresh SQLite fixture on each test; same test IDs, server, data and backend. Gate all common cases pass (any pre-existing failure must be identified and separately accepted; no silently skipped). Candidate expected same-hash preservation, guarded preload never evaluates denied script, no unrelated route request. Tests: declarative request URL serialization/latest response/cancellation; native form invalid/no write; real POST, GET, PUT, DELETE and SQLite persistent state; draft preserved after error; auth and CSRF rejection; concurrent duplicate submit not duplicate write; conflict and retry; guard and route cancellation; native hash/back/forward DOM identity/draft/read/mount; layout mobile overflow; unexpected page error.
Server constraints belong to app, not VeloDom-provided CRUD/security. The independent fixture server uses local test session/CSRF and optimistic revision, not production security certification. Existing full framework suite additionally covers request middleware, runtime, forms, store admin, checkout, error recovery and release browsers. No timing superiority claim. 

## Reproduction
Runner folder can be copied to `tools/qa/request-form-crud` in repository with `QA_BACKEND_MODULE` set to absolute file URL or absolute path of the backend. From runner directory with repo npm dependencies installed and Playwright Chromium installed:
```bash
VELODOM_TEST_TARBALL=/absolute/velodom-1.0.1.tgz ./build.sh
QA_BACKEND_MODULE=/absolute/repo/examples/backend-contract/crud-node/server.mjs node run.mjs
```
Optional `CHROMIUM_PATH=/tmp/chromium` for verified local serverless executable. Optional `QA_PAIR=1` selects local main+candidate artifacts under ../artifacts plus candidate preload arm. Candidate failures or missing candidate test groups exit nonzero; baseline failures remain separate evidence.
