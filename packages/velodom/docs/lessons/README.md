# Authoring educational lessons

Edit the Markdown files in `features/` and `reference/`. These are shipped
with the package and rendered by the repository's educational site. The site
does not maintain a second copy of the explanations.

Each file starts with a small metadata block:

```text
---
page: features
id: requests
label: "Requests and forms"
order: 6
eyebrow: "06 · data and forms"
---
```

The filename must match `id`. Keep IDs stable because links use
`/features#id` or `/reference#id`. Orders must be unique within a page.

The site supports paragraphs, level-two/three headings, inline code, bold,
app-relative/HTTPS links and fenced code. A `code-meta` comment immediately
before a fence sets its toolbar title, label and optional test recipe:

```text
<!-- code-meta: {"title":"src/main.js","label":"bootstrap"} -->
```

Use `<!-- vd-html -->` and `<!-- /vd-html -->` only for reviewed, trusted
site markup such as a callout or table. Never insert user-provided HTML.
Code fences are escaped and protected from VeloDom interpolation.

From the repository root run:

```bash
npm run docs:sync
npm run docs:check
npm run build
```

The sync command updates the lesson index and marked link sections in package
guides. It does not generate API behavior, syntax rules or release history.
The site reads lessons directly in development and production builds.
