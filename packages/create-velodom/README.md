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

Both interactive setup modes offer Vanilla JavaScript or TypeScript and an optional offline AI documentation snapshot. Pass `--agent-docs` to copy the package AI context and canonical lessons into `.velodom/agent-docs/` with a VERSION marker, or `--no-agent-docs` (default) to avoid an extra copy. The short `AGENTS.md` points to the selected references. After dependency upgrades, prefer installed package docs if the version differs. Neither option adds a runtime dependency or browser code.

Pass `--lab` to add `npm run lab`, or `--no-lab` to keep the generated project
at the minimum development surface. Neither choice changes production output.

The implementation delegates to the same scaffolder used by `vd create`, so
the package contains no browser runtime and no duplicate generation logic.

Framework documentation: <https://github.com/NadiaSalah/VeloDom>
