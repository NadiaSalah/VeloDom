# create-velodom

The official Node-only project scaffolder for the HTML-first VeloDom framework.

Use the command below after both `velodom` and `create-velodom` are available
from npm. A source checkout or a local version number does not prove publication;
see the repository Quick Start for local-tarball verification.

```bash
npm create velodom@latest
```

The command offers Minimal, Blog, and Empty starters; JavaScript or TypeScript;
and optional Tailwind, ESLint, Prettier, route examples, localization, testing,
the local read-only VeloDom Lab command, Git initialization, dependency
installation, and dev-server startup.

For automation:

```bash
npm create velodom@latest my-app -- --template minimal --typescript --recommended
```

Both setup modes offer Vanilla JavaScript or TypeScript. Add offline AI docs
with `--agent-docs`, or skip the copy with `--no-agent-docs` (default).
The snapshot lives in `.velodom/agent-docs/`, outside the app runtime.
After an upgrade, run `npx vd docs agent-status` and `npx vd docs agent-sync`.
Sync uses locally installed package docs (or the invoking CLI before install),
refuses modified/unowned files, and does not rewrite app source or `AGENTS.md`.
An existing project can opt in later with `agent-sync`; add a pointer to its
`AGENTS.md` manually if desired. Prefer installed references when a copy is stale.

Pass `--lab` to add `npm run lab`, or `--no-lab` to keep the generated project
at the minimum development surface. Neither choice changes production output.

The implementation delegates to the same scaffolder used by `vd create`, so
the package contains no browser runtime and no duplicate generation logic.

Framework documentation: <https://github.com/NadiaSalah/VeloDom>
