---
page: features
id: tooling
label: "Tooling and testing"
order: 14
eyebrow: "14 · developer experience"
---

## Project intelligence is development tooling, not browser weight.


The `vd` CLI reads the visible project structure and compiler metadata. It can diagnose, describe, graph, and measure an application without adding a telemetry service or a runtime panel to every page.


<!-- code-meta: {"title":"terminal","label":"local project intelligence"} -->
```bash
vd inspect              # pages, components, APIs, refs, state
vd inspect css          # route attribution and stylesheet advice
vd inspect assets       # local asset and image advice
vd doctor               # original file locations for navigation and template findings
vd check                # transparent static gate composition; browser not run
vd fix                  # preview preferred-syntax migrations before writing
vd explain routing      # deterministic local explanation
vd graph --mermaid      # static project relationships
vd health               # advisory quality score
vd build-report         # chunk and optimization signals
vd docs                 # generated project reference
vd types                # application-owned declarations
vd add i18n             # conflict-safe optional feature install
vd features             # managed-file compatibility report
vd remove tests         # refuses user-modified ownership
vd preset export        # data-only reusable choices
vd test unit            # real project script; no placeholder pass
vd test --browser       # test:browser or test:e2e
vd i18n check           # key parity, usage, and RTL/LTR validation
vd init my-site         # complete beginner starter
vd create page guide --demo seo
```

The CSS and asset views attribute styles to statically reachable routes, prove byte-identical files by hash, and label dynamic usage or LCP guesses as advisories for review. Release gates also build six Minimal/Blog/Empty JavaScript/TypeScript combinations, cap their bundles, and run desktop/mobile Chromium, Firefox, and desktop/mobile WebKit with unexpected browser errors treated as failures.


<!-- vd-html -->
<div class="grid gap-5 lg:grid-cols-2">
        <div class="feature-card">
          <h3 class="text-lg font-black text-slate-950">Testing</h3>
          <p class="mt-2 text-sm leading-6 text-slate-600">Use <code class="inline-code">velodom/testing</code> for compiler fixtures, route resolution, recorded request mocks, DOM interactions, accessibility smoke checks, and page/component mounts. <code class="inline-code">vd test</code> selects only real package scripts; missing layers fail clearly.</p>
        </div>
        <div class="feature-card">
          <h3 class="text-lg font-black text-slate-950">Editor intelligence</h3>
          <p class="mt-2 text-sm leading-6 text-slate-600">The compiler exposes diagnostics and directive completions for HTML and <code class="inline-code">.vd</code> documents. The optional VS Code tooling remains outside the application package.</p>
        </div>
      </div>
<!-- /vd-html -->
