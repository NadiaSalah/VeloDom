# Priority and reuse data experiments — reproducible evidence

See [research, measured decisions and constraints](../../docs/DATA_DELIVERY_EXPERIMENT.md).
This folder holds three independent synthetic lab experiments. No binary
archives, generated builds, credentials, databases, production data or npm
publication in the repository.

- **Cache:** From cache-lab, run sh test.sh ../artifacts/base/velodom-1.0.1.tgz
  with the measured base archive SHA in the report. Root workspace and
  benchmarks/atlas-market/shared development dependencies must be installed.
  A public API fixture demonstrates memory freshness and browser ETag, expiry,
  invalidation, no-store, private/credential/abort and failure handling.
- **Priority:** priority-lab/README.md reproduces the full vs 24-product
  paged API/app, both with identical VeloDom base package. Place the local
  tarball at the lock's specified relative path (or update the local file
  dependency and lock; record the new fingerprint). Generate production
  builds, run node --test test/backend.test.mjs, and use the same fresh
  SQLite server for both variants. No hidden full-catalog prefetch.
- **Hash:** exact stable-shell+preload app source from the progressive route
  lab; its verified shell recipe is in
  [progressive-route-lab](../progressive-route-lab/README.md). Build two copies
  under lab/hash-base and lab/hash-candidate, preserving source/config,
  changing only the installed framework package. The original measured
  candidate patch lives in hash-artifacts/native-hash.patch.
- Independent Chromium QA scripts in qa use the earlier Atlas backend and
  real package installations via repository-relative paths. See
  qa/PROTOCOL.md and qa/manifest.json. Run only after builds/test jobs are
  quiet, keep exact artifacts immutable and do not count skipped cases as
  passing. Raw observed requests, response body bytes and sample rows are
  stored with the report. Some scripts reference prior local fixtures;
  regenerate any paths exactly as described before rerunning. Do not
  interpret an HTTP 304 as a zero-byte network request or a test fixture as
  production authorization or capacity.

Use original recorded package SHA-256 for exact-byte reproduction (archives in
the delivered lab archive). Rebuilt candidate may have a different archive
fingerprint; record it. All raw numeric observations remain unmodified;
only ephemeral host paths are redacted and relative runtime imports adapted.
