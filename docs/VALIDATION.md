# V1 independent validation

This runbook is for the project owner and independent participants. It does not
authorize publishing, contacting participants, provisioning services or
deploying externally. Independent human-participant results are not yet collected.
The separate [AI-assisted application benchmark evidence](BENCHMARKS.md) is
reproducible laboratory work and does not complete the human P1/APP1 studies.

## Prepare one candidate

Use a clean checkout of the chosen commit. Record its Git SHA, Node/npm versions
and the chosen VeloDom package version. Build and pack without publishing:

```bash
npm ci
npm run build
npm run pack:report
npm pack ./packages/velodom --ignore-scripts --pack-destination .
```

Record the SHA-256 of the tarball actually shared; for example on Windows use
`Get-FileHash -Algorithm SHA256 <tarball>`. Do not commit the tarball. Give all
participants the same artifact and the [package Quick Start](../packages/velodom/docs/QUICK_START.md)
from that commit. For the local procedure, provide a checkout of the same
commit (its local scaffolder is needed) and point to the pre-release section,
not to the registry install. Participants build the local scaffolder as shown
there, but skip its packing command: install the exact shared tarball rather
than generating another. A local tarball study cannot measure public npm onboarding.

Before sharing it, validate the actual tarball with the existing consumer audit:

```bash
node tools/scripts/package/check-package-consumer.mjs ./velodom-1.0.1.tgz
```

Use the real filename when it differs. The audit prints the SHA-256 of the bytes
it installs in its offline fixture. Match that fingerprint to the file shared
with participants. A passing audit is an artifact check, not a participant result.

## P1: beginner study

Recruit 3–5 independent volunteers, including beginners. Ask for consent before
recording; recording is optional. Give the task prompts below without showing
solutions or direct lesson URLs. If someone gets stuck, note where before
helping, and mark subsequent results as assisted.

1. Create the project, change the home heading, use the counter, add and render
   one component, make a CSS edit, then build and preview.
2. Add an inventory page with three synthetic records, a filter and a visible
   empty state. Note repeated setup and whether the Store reference helped.
3. Starting from the teaching site's home page, find lessons on requests,
   authentication and RTL using the site's own navigation.

Keep results private until anonymized. Copy this form per participant:

```text
Participant ID / experience band:
Commit / artifact SHA-256 / environment:
Minutes to running app / first edited page / rendered component:
Production build and preview (pass, fail, or not attempted):
Inventory filter and empty state (pass, fail, or assisted):
Requests/auth/RTL discovery (paths tried, found, or assisted):
Commands or files at the point of friction:
Exact redacted diagnostic and attempted fix:
Participant suggestion:
```

Triage repeated observations by task, severity and frequency. Distinguish
verified product defects from setup or documentation friction. Consider splitting
lessons only if users repeatedly get lost, and retain existing section URLs.

## APP1: persistent backend pilot

Confirm an independent application developer and a backend owner before
starting. Record their choice of persistence and execution environment, fixture
data/reset procedure, and the VeloDom artifact. A local persistent database
is a candidate if the participants agree; no hosted service is required to
begin. Use a separate catalog/admin application; the
[mock Store](../examples/velodom-store/README.md) is a reference only.

| Exercise | Evidence to record |
| --- | --- |
| Create/edit a synthetic record and restart the backend | Fresh client reads the persisted value after restart. |
| Expire a session during editing | Server rejects the protected write; draft and recovery behavior are visible. |
| Slow and failed reads | Loading, failure, retry and navigation-away behavior are distinguishable. |
| Edit from two clients | Stale revision is rejected; the newer server value and stale draft are not silently overwritten. |
| Submit invalid input; then submit a valid edit | Server rejects invalid data with actionable feedback; a fresh read confirms the valid write. |
| Use keyboard navigation and a production build | Record focus, any inaccessible steps, build/preview result, and deployment observations if deployment was approved. |

Record reproducible setup steps and redacted expected/actual outcomes. Put each
finding into a fix, documented boundary, or deferred item with evidence. Keep
authorization, persistence and other business rules in the application/server;
do not send secrets or use real customer data or payment services.
