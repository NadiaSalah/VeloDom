# VeloDom Quick Start

<!-- lessons:generated:start -->
## Related educational lessons

- [Start here](lessons/features/start.md) — VeloDom builds web applications with HTML, small vd-* directives and optional JavaScript or TypeScript behavior. Start with a page and add routing, requests or shared layouts as your app grows; no backend language or AI service is required.
- [Pages and state](lessons/features/pages.md) — Folder mode is the default. Optional .vd co-locates template, script, style and config; both modes share compiler/runtime contracts.
- [Components](lessons/features/components.md) — Components are discovered from src/components. Use props for input, slots for markup composition, refs for deliberate parent-to-child commands, and expose for the child API. Layouts share navigation and footer shells; layout/page styles…
<!-- lessons:generated:end -->

## Recommended Beginner Journey

Complete this path before choosing optional integrations. It deliberately uses
the Minimal starter and ordinary CSS. Start with Vanilla JavaScript, or choose
TypeScript for the same steps. Save Tailwind, `.vd`, and other additions for later.

### 1. Create the Project

After the first official V1 release makes both packages available:

```bash
npm create velodom@latest my-app -- --template minimal --javascript --css --yes
cd my-app
npm run dev
```

In the interactive flow, choose **Minimal**, then **Customize**, JavaScript, and
Plain CSS to reach the same result. Do not infer npm availability from source
documentation. Before release, a repository checkout uses the local build:

```bash
npm run package:build
npm pack ./packages/velodom --ignore-scripts --pack-destination .
node packages/velodom/bin/create-velodom.js my-app --template minimal --javascript --css --yes --no-install
cd my-app
npm install ../velodom-1.0.1.tgz
npm run dev
```

Use the filename printed by `npm pack` if the local package version changes.
For TypeScript, replace `--javascript` with `--typescript` in either creation
command and use `script.ts` below.
The generated CLI prints a generic `npm install` hint, but before publication
that would try to resolve `velodom` from the registry. Installing the local
tarball replaces the generated dependency with a local file reference for
this pre-release test; do not commit that file reference as a portable app.

The generator refuses non-empty destinations and symlinked paths below the chosen project root. It composes Minimal, Blog, or
Empty with optional JavaScript/TypeScript, Tailwind, ESLint, Prettier, route
examples, English/Arabic localization, an optional PWA build, testing, Git,
install, and startup. Customize mode can also add the optional local VeloDom Lab command; selecting
No leaves the project unchanged.

Both setup modes offer Vanilla JavaScript or TypeScript. Add offline AI docs
with `--agent-docs`, or skip the copy with `--no-agent-docs` (default).
The snapshot lives in `.velodom/agent-docs/`, outside the app runtime.
After an upgrade, run `npx vd docs agent-status` and `npx vd docs agent-sync`.
Sync uses locally installed package docs (or the invoking CLI before install),
refuses modified/unowned files, and does not rewrite app source or `AGENTS.md`.
An existing project can opt in later with `agent-sync`; add a pointer to its
`AGENTS.md` manually if desired. Prefer installed references when a copy is stale.

### 2. Edit the Home Page

First, edit the heading in the generated home page and try its counter. Then
replace only the HTML and script below to build that interaction yourself.
Leave the existing route config, bootstrap and layout in place.

```html
<!-- src/pages/home/index.html -->
<main>
  <h1>My first VeloDom page</h1>
  <p aria-live="polite">Count: {{ count }}</p>
  <button type="button" vd-on:click="increment()">
    Add one
  </button>
</main>
```

```js
// src/pages/home/script.js
export const state = { count: 0 };

export function init({ state }) {
  state.increment = () => {
    state.count += 1;
  };
}
```

For TypeScript, keep the HTML and use this instead:

```ts
// src/pages/home/script.ts
import type { PageScriptContext } from "velodom";

export const state = { count: 0 };

export function init({ state }: PageScriptContext<{ count: number; increment?: () => void }>) {
  state.increment = () => {
    state.count += 1;
  };
}
```

### 3. Add a Component

Create a conventional folder component. The command writes only files owned by
your application:

```bash
npx vd create component welcome-note
```

Use `npx vd create component welcome-note --ts` for TypeScript.
Render it inside `<main>` in `src/pages/home/index.html`:

```html
<vd-component
  name="welcome-note"
  vd-prop-title="Ready to build"
></vd-component>
```

Edit `src/components/welcome-note/index.html`, `script.js` (or `script.ts`), and `style.css` as
ordinary application files. No framework-internal import is needed.

### 4. Use Ordinary CSS

Global styles live in `src/style.css`; folder component styles remain scoped to
that component. Add a small global rule and confirm it updates in development:

```css
main {
  width: min(48rem, calc(100% - 2rem));
  margin-inline: auto;
  padding-block: 4rem;
}
```

### 5. Build and Preview

Stop the development server, then verify the same application as optimized
production output:

```bash
npm run build
npm run preview
```

Open the printed local URL, click **Add one**, and confirm the component is
visible. The journey is complete when both development and preview behave the
same way.

## Continue When the First Journey Works

When the page needs data, follow the [request example](SYNTAX_REFERENCE.md#requests).
Keep the loading, error and empty states visible; no request is required for the
counter or component above.

### Add Another Page

For a quick orientation, run `npx vd help`. The interactive help includes the
most common commands first, with advanced usage listed separately. It shows the
large VeloDom CLI wordmark; use `--no-logo` in scripts or `--no-color` for plain
terminal output. On narrow terminals the logo becomes a compact title.
Use `npx vd create --help` (or `-h`) to inspect choices without generating files.

Use the CLI:

```bash
npx vd create page about
```

Or add the conventional files manually:

```text
src/pages/about/
  index.html
  script.js
  style.css
  config.js
```

For a small page, use:

```bash
npx vd create page about --single-file
```

Then link with app-relative navigation:

```html
<a href="/about" vd-nav>About</a>
```

### Inspect and Extend the Project

```bash
npx vd doctor
npx vd inspect css
npx vd inspect assets
npx vd check
npx vd fix
npx vd routes
npx vd lab --check
```

Add an existing optional first-party feature without recreating the project:

```bash
npx vd add i18n
npx vd add pwa
npx vd add tests --unit
npx vd add lab
```

After adding localization, `npx vd i18n extract` lists statically quoted keys
and `npx vd i18n check` verifies dictionary parity, usage, and locale direction.
The generated page demonstrates named parameters and native plural rules.

The installer checks conflicts before writing, rolls back owned changes on failure and records only its generated
files in `.velodom/features.json`; it never overwrites application-owned work.
PWA setup writes `src/pwa.js|ts` plus visible public icon/offline files and
updates the Vite plugin list. No worker is registered in projects that do not
opt in.

Inspect that ownership with `npx vd features`. Clean managed features can be
removed or regenerated with `npx vd remove <feature>` and
`npx vd upgrade <feature>`. Share only the data-only choices with
`npx vd preset export`; review the JSON before applying it in another project.
Export refuses unrelated existing files. An omitted test mode keeps the installed
mode; a different explicit `--unit`, `--e2e` or `--all` requires safe removal
before adding the new mode. Unknown options and extra arguments fail before writes.

If the project selected Lab, use `npm run lab`. Otherwise `npx vd lab` can
temporarily enable it through the existing Vite development command without
changing production output.

The starter uses only public imports:

```js
import { mountVeloDom } from "velodom/vite";
import { velodom } from "velodom/vite-plugin";
```

Optional scriptable alternatives remain available after the beginner path:

```bash
npm create velodom@latest my-blog -- --template blog --typescript --tailwind
```

## Where to Read Next

- `SYNTAX_REFERENCE.md` for supported template and file syntax
- `FEATURE_INVENTORY.md` for exact capability status
- `AI_GUIDE.md` for coding-assistant rules
- `../AI_CONTEXT.md` for a compact framework contract

Repository: <https://github.com/NadiaSalah/VeloDom>
